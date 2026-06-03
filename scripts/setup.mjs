#!/usr/bin/env node
/**
 * Connects Claude Desktop to a folder on this computer.
 *
 * The platform installer may pass a folder path as the first argument (the
 * folder the user chose in a "Choose folder" dialog). If none is passed, we
 * fall back to creating a dedicated folder in the user's home directory.
 *
 * What it does:
 *   1. Uses the chosen folder, or creates a dedicated one if none was given.
 *   2. Safely merges a "filesystem" MCP server entry into Claude Desktop's
 *      config, pointing it at that folder. Any existing servers are preserved.
 *   3. Backs up the existing config before writing.
 *   4. Opens the folder so the user can immediately drop documents in.
 *
 * This runs only AFTER the platform installer has confirmed Node.js exists,
 * so we can rely on Node being present here.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const FOLDER_NAME = "ClaudePersonalMCP";
const SERVER_KEY = "personal-mcp";
const NPM_PACKAGE = "@modelcontextprotocol/server-filesystem";

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  bold: "\x1b[1m",
};

function log(msg) {
  console.log(msg);
}
function ok(msg) {
  console.log(`${colors.green}✓${colors.reset} ${msg}`);
}
function info(msg) {
  console.log(`${colors.cyan}•${colors.reset} ${msg}`);
}

/** Resolve the Claude Desktop config path for the current OS. */
function getConfigPath() {
  const home = homedir();
  switch (process.platform) {
    case "darwin":
      return path.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json");
    case "win32":
      return path.join(process.env.APPDATA || path.join(home, "AppData", "Roaming"), "Claude", "claude_desktop_config.json");
    default:
      // Linux / others (Claude Desktop is unofficial here, but support it anyway)
      return path.join(home, ".config", "Claude", "claude_desktop_config.json");
  }
}

/** Build the MCP server entry. Windows needs to launch npx via cmd. */
function buildServerEntry(documentsDir) {
  if (process.platform === "win32") {
    return {
      command: "cmd",
      args: ["/c", "npx", "-y", NPM_PACKAGE, documentsDir],
    };
  }
  return {
    command: "npx",
    args: ["-y", NPM_PACKAGE, documentsDir],
  };
}

/** Open a folder in the OS file explorer (best effort). */
function openFolder(dir) {
  let cmd;
  let args;
  if (process.platform === "darwin") {
    cmd = "open";
    args = [dir];
  } else if (process.platform === "win32") {
    cmd = "explorer";
    args = [dir];
  } else {
    cmd = "xdg-open";
    args = [dir];
  }
  try {
    const child = spawn(cmd, args, { stdio: "ignore", detached: true });
    child.on("error", () => {});
    child.unref();
  } catch {
    // Non-fatal — the user can open the folder manually.
  }
}

function main() {
  console.log("");
  console.log(`${colors.bold}Setting up your Personal MCP…${colors.reset}`);
  console.log("");

  // 1. Determine which folder to connect.
  //    - If the installer passed a chosen folder, use it (no copying needed).
  //    - Otherwise, create a dedicated folder in the user's home directory.
  const requested = (process.argv[2] || "").trim();
  let documentsDir;
  let usingExisting = false;

  if (requested) {
    documentsDir = path.resolve(requested);
    if (existsSync(documentsDir)) {
      usingExisting = true;
      ok(`Using your chosen folder: ${documentsDir}`);
    } else {
      mkdirSync(documentsDir, { recursive: true });
      ok(`Created the folder you chose: ${documentsDir}`);
    }
  } else {
    documentsDir = path.join(homedir(), FOLDER_NAME);
    if (!existsSync(documentsDir)) {
      mkdirSync(documentsDir, { recursive: true });
      ok(`Created a dedicated folder: ${documentsDir}`);
    } else {
      info(`Dedicated folder already exists: ${documentsDir}`);
    }
  }

  // Drop a friendly welcome note inside the DEDICATED folder only — we don't
  // want to litter a user's existing folder (e.g. their Documents) with files.
  if (!usingExisting) {
    const welcomePath = path.join(documentsDir, "READ ME FIRST.txt");
    if (!existsSync(welcomePath)) {
      writeFileSync(
        welcomePath,
        [
          "This is your Personal MCP folder.",
          "",
          "Anything you put in this folder becomes available to Claude Desktop",
          "as context. Drop in documents, notes, PDFs, spreadsheets, etc.",
          "",
          "Examples of what you can ask Claude after adding files here:",
          '  • "Summarize the documents in my Personal MCP folder."',
          '  • "Using my notes, draft a reply to this email…"',
          '  • "What did I say about the Q3 budget in my files?"',
          "",
          "You can organize files into subfolders however you like.",
          "To stop sharing a file, just remove it from this folder.",
          "",
          "Tip: After adding or removing files, you do NOT need to restart Claude.",
        ].join("\n"),
        "utf8",
      );
      ok("Added a welcome note to the folder.");
    }
  }

  // 2. Locate (and prepare) the Claude Desktop config.
  const configPath = getConfigPath();
  const configDir = path.dirname(configPath);
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
    info("Created the Claude config folder (Claude Desktop may not be installed yet).");
  }

  // 3. Load existing config, preserving any other servers the user has.
  let config = {};
  if (existsSync(configPath)) {
    const raw = readFileSync(configPath, "utf8").trim();
    if (raw.length > 0) {
      try {
        config = JSON.parse(raw);
      } catch {
        // Corrupt/non-JSON config: back it up and start clean rather than crash.
        const backup = `${configPath}.broken-${Date.now()}.bak`;
        copyFileSync(configPath, backup);
        info(`Existing config wasn't valid JSON. Backed it up to: ${backup}`);
        config = {};
      }
    }
    // Always back up a valid existing config before modifying it.
    if (raw.length > 0) {
      const backup = `${configPath}.backup-${Date.now()}.json`;
      copyFileSync(configPath, backup);
      info(`Backed up your existing Claude config to: ${backup}`);
    }
  }

  if (typeof config !== "object" || config === null || Array.isArray(config)) {
    config = {};
  }
  if (typeof config.mcpServers !== "object" || config.mcpServers === null) {
    config.mcpServers = {};
  }

  // 4. Add / update our server entry.
  config.mcpServers[SERVER_KEY] = buildServerEntry(documentsDir);

  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  ok(`Connected the folder to Claude Desktop.`);
  info(`Config file: ${configPath}`);

  // 5. Open the dedicated folder so the user can drop files in. We skip this
  //    when using an existing folder they already know about.
  if (!usingExisting) {
    openFolder(documentsDir);
  }

  console.log("");
  console.log(`${colors.green}${colors.bold}All set!${colors.reset}`);
  console.log("");
  console.log(`${colors.bold}What to do next:${colors.reset}`);
  console.log(`  Claude can now read this folder:`);
  console.log(`     ${colors.cyan}${documentsDir}${colors.reset}`);
  if (!usingExisting) {
    console.log(`     (it just opened for you — drop documents in there)`);
  }
  console.log(`  Then: ${colors.yellow}Quit Claude Desktop completely and reopen it.${colors.reset}`);
  console.log(`  Finally, ask Claude: "What files can you see?"`);
  console.log("");
}

main();
