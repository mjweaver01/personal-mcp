# Personal MCP

Give Claude Desktop access to **your own documents** so it can use them as context — a personal knowledge base that knows what you know.

You drop files into one folder on your computer. Claude can then read, summarize, and work with anything in that folder.

---

## What you need

1. A computer (Mac or Windows).
2. **Claude Desktop** installed — download it free from [claude.ai/download](https://claude.ai/download).
3. This folder (you're reading its instructions right now).

That's it. The installer handles everything else automatically, including installing Node.js if you don't already have it.

---

## How to install

### Step 1 — Download this project

If you're reading this on GitHub:

1. Click the green **`Code`** button near the top of the page.
2. Click **`Download ZIP`**.
3. Find the downloaded ZIP (usually in your **Downloads** folder) and **unzip it** (double-click it).

You'll get a folder named something like `personal-mcp`.

### Step 2 — Run the installer

#### 🍎 On a Mac

1. Open the unzipped folder.
2. **Right-click** `install-mac.command` → click **Open** → click **Open** again.
   - (Right-clicking the first time is needed so macOS lets it run. After that you can just double-click.)
3. A black window appears and sets everything up. Follow any on-screen prompts.

#### 🪟 On Windows

1. Open the unzipped folder.
2. **Double-click** `install-windows.bat`.
3. If you see a blue **"Windows protected your PC"** box, click **More info** → **Run anyway**.
4. A black window appears and sets everything up. Follow any on-screen prompts.

> If the installer says it needs **Node.js**, let it install (or follow the link it opens), then run the installer **one more time** to finish.

### Step 3 — Choose which folder Claude can see

During setup, a **"Choose folder"** window pops up. You have two options:

- **Pick an existing folder** you already use (e.g. your `Documents` folder, a project folder, a Dropbox/OneDrive folder). Claude will read the files already in it — **nothing is copied or moved.**
- **Press Cancel** and the installer creates a fresh, dedicated folder called **`ClaudePersonalMCP`** in your home/user folder and opens it for you. Drop documents into it whenever you like.

Either way, you can add or remove files later — Word docs, PDFs, text files, notes, spreadsheets, etc. Subfolders are fine too.

### Step 4 — Restart Claude Desktop

**Quit Claude Desktop completely and open it again.** (On Mac, use Claude → Quit. On Windows, close it from the system tray.)

### Step 5 — Try it

Ask Claude something like:

- *"What's in my Personal MCP folder?"*
- *"Summarize the documents in my Personal MCP folder."*
- *"Using my notes, help me draft a reply to this email…"*

---

## How it works (the short version)

This uses the official [Filesystem MCP server](https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem) from Anthropic's Model Context Protocol project. The installer simply:

1. Makes sure Node.js is installed.
2. Asks which folder you want to share (or creates the dedicated `ClaudePersonalMCP` folder if you Cancel).
3. Tells Claude Desktop it's allowed to read that folder (and nothing else on your computer).

Claude can only ever see what's inside the folder you chose.

---

## Adding or removing documents later

Just add or remove files in the folder you connected, whenever you want. **You don't need to reinstall or restart Claude** to add/remove files — Claude sees the latest contents each time you ask.

Want to switch to a different folder later? Just run the installer again and pick the new one.

---

## Frequently asked questions

**Where is my folder?**
Whichever folder you picked during setup. If you pressed Cancel, it's the dedicated folder:
- Mac: `/Users/<you>/ClaudePersonalMCP`
- Windows: `C:\Users\<you>\ClaudePersonalMCP`

**Do I have to copy my files into a special folder?**
No. You can point setup at a folder you already use and Claude reads it in place — nothing is copied or moved. The dedicated folder is just the option for people who prefer a clean, separate spot.

**Is this safe? Can Claude see my whole computer?**
No. Claude is only given access to the one folder you chose. Nothing else on your computer is shared.

**Can Claude change or delete my files?**
The filesystem server allows reading and writing in the connected folder, so if you explicitly ask Claude to edit or create a file there, it can. If you'd rather be cautious, point it at a dedicated folder of **copies** rather than your only originals.

**It's not working after install.**
1. Make sure you fully **quit and reopened** Claude Desktop.
2. Make sure **Claude Desktop is installed** ([claude.ai/download](https://claude.ai/download)) and you opened it at least once.
3. Run the installer again.

---

## Uninstall

1. Open Claude Desktop's config file and remove the `"personal-mcp"` block under `mcpServers` (or restore one of the `claude_desktop_config.backup-*.json` files the installer created next to it).
   - Mac: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
2. Delete the `ClaudePersonalMCP` folder if you no longer want it.
3. Restart Claude Desktop.

---

## License

MIT — see [LICENSE](LICENSE).
