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

import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync } from "node:fs";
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

/**
 * On Windows, the Microsoft Store / packaged ("MSIX") build of Claude does NOT
 * read the normal %APPDATA%\Roaming\Claude folder. Windows redirects a packaged
 * app's Roaming folder to:
 *   %LOCALAPPDATA%\Packages\<PackageFamilyName>\LocalCache\Roaming\Claude
 * Our installer runs outside the package, so we must detect and write there too.
 * Returns the packaged config paths (may be empty).
 */
function getWindowsPackagedConfigPaths() {
  const localAppData = process.env.LOCALAPPDATA || path.join(homedir(), "AppData", "Local");
  const packagesDir = path.join(localAppData, "Packages");
  const results = [];
  let entries;
  try {
    entries = readdirSync(packagesDir, { withFileTypes: true });
  } catch {
    return results; // No Packages folder (not a Store app system).
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (!/claude/i.test(entry.name)) continue;
    const roaming = path.join(packagesDir, entry.name, "LocalCache", "Roaming");
    if (existsSync(roaming)) {
      results.push(path.join(roaming, "Claude", "claude_desktop_config.json"));
    }
  }
  return results;
}

/**
 * Resolve EVERY Claude Desktop config path we should write to for this OS.
 * Returns an array because Windows can have both a standard install and a
 * Microsoft Store (packaged) install with different config locations.
 */
function getConfigPaths() {
  const home = homedir();
  switch (process.platform) {
    case "darwin":
      return [path.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json")];
    case "win32": {
      const standard = path.join(
        process.env.APPDATA || path.join(home, "AppData", "Roaming"),
        "Claude",
        "claude_desktop_config.json",
      );
      // De-duplicate while keeping the standard path first.
      return [...new Set([standard, ...getWindowsPackagedConfigPaths()])];
    }
    default:
      // Linux / others (Claude Desktop is unofficial here, but support it anyway)
      return [path.join(home, ".config", "Claude", "claude_desktop_config.json")];
  }
}

/**
 * Safely merge our server entry into a single config file:
 *  - creates the folder if needed
 *  - preserves any other servers/settings
 *  - backs up a valid existing config first
 */
function writeConfigFile(configPath, serverEntry) {
  const configDir = path.dirname(configPath);
  if (!existsSync(configDir)) {
    mkdirSync(configDir, { recursive: true });
  }

  let config = {};
  if (existsSync(configPath)) {
    const raw = readFileSync(configPath, "utf8").trim();
    if (raw.length > 0) {
      try {
        config = JSON.parse(raw);
      } catch {
        const broken = `${configPath}.broken-${Date.now()}.bak`;
        copyFileSync(configPath, broken);
        info(`A config wasn't valid JSON. Backed it up to: ${broken}`);
        config = {};
      }
      const backup = `${configPath}.backup-${Date.now()}.json`;
      copyFileSync(configPath, backup);
    }
  }

  if (typeof config !== "object" || config === null || Array.isArray(config)) {
    config = {};
  }
  if (typeof config.mcpServers !== "object" || config.mcpServers === null) {
    config.mcpServers = {};
  }

  config.mcpServers[SERVER_KEY] = serverEntry;
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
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

  // 2. Find EVERY Claude config location (handles the Microsoft Store build,
  //    which uses a redirected folder) and write our server entry to each.
  const serverEntry = buildServerEntry(documentsDir);
  const configPaths = getConfigPaths();

  for (const configPath of configPaths) {
    writeConfigFile(configPath, serverEntry);
    info(`Updated config: ${configPath}`);
  }
  ok(`Connected the folder to Claude Desktop (${configPaths.length} config location${configPaths.length === 1 ? "" : "s"}).`);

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
