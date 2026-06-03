#!/bin/bash
#
# Personal MCP — Mac installer
#
# Double-click this file to set everything up. If macOS blocks it the first
# time, right-click the file → Open → Open. (This only happens once.)
#

# Always run from the folder this script lives in.
cd "$(dirname "$0")" || exit 1

set -u

BOLD="\033[1m"
GREEN="\033[32m"
YELLOW="\033[33m"
RED="\033[31m"
CYAN="\033[36m"
RESET="\033[0m"

echo ""
echo -e "${BOLD}Personal MCP — Mac Setup${RESET}"
echo "--------------------------------------"
echo ""

# ---------------------------------------------------------------------------
# 1. Make sure Node.js is installed (npx ships with it).
# ---------------------------------------------------------------------------
if command -v node >/dev/null 2>&1; then
  echo -e "${GREEN}✓${RESET} Node.js is already installed ($(node --version))."
else
  echo -e "${YELLOW}•${RESET} Node.js is not installed. It's required (it's free and safe)."
  echo ""

  if command -v brew >/dev/null 2>&1; then
    echo "    Installing Node.js with Homebrew…"
    brew install node
  fi

  # Re-check after a possible brew install.
  if ! command -v node >/dev/null 2>&1; then
    echo ""
    echo -e "${YELLOW}    I'll open the official Node.js download page for you.${RESET}"
    echo "    1. Download the 'LTS' installer (the big green button)."
    echo "    2. Open it and click through (Continue → Install)."
    echo "    3. When it's done, run THIS installer again."
    echo ""
    open "https://nodejs.org/en/download" >/dev/null 2>&1
    echo -e "${BOLD}Press Return to close this window…${RESET}"
    read -r _
    exit 0
  fi
fi

# ---------------------------------------------------------------------------
# 2. Run the cross-platform setup (creates folder + wires up Claude config).
# ---------------------------------------------------------------------------
echo ""
if node "scripts/setup.mjs"; then
  echo -e "${GREEN}${BOLD}Setup finished successfully.${RESET}"
else
  echo ""
  echo -e "${RED}Something went wrong during setup.${RESET}"
  echo "Take a screenshot of this window and send it to whoever shared this with you."
fi

echo ""
echo -e "${BOLD}You can close this window now.${RESET}"
echo -e "(Press Return to close.)"
read -r _
