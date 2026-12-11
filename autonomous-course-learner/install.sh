#!/usr/bin/env bash
# Installs the browser dependency for the autonomous-course-learner skill on Linux or macOS.
#
# Puts Playwright and a Chromium build in ~/.autonomous-course-learner/tools, outside the skill
# folder, so updating or replacing the skill never removes it. scripts/browser-diagnostics.js looks
# for it there.
#
# Usage:
#   bash install.sh                 # install
#   bash install.sh --with-deps     # Linux: also install system libraries (needs sudo/root)
#   TOOLS_DIR=/some/dir bash install.sh

set -euo pipefail

TOOLS_DIR="${TOOLS_DIR:-$HOME/.autonomous-course-learner/tools}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WITH_DEPS=""
for arg in "$@"; do
  case "$arg" in
    --with-deps) WITH_DEPS="--with-deps" ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

command -v node >/dev/null 2>&1 || { echo "node not found. Install Node.js 18 or newer from https://nodejs.org" >&2; exit 1; }
command -v npm  >/dev/null 2>&1 || { echo "npm not found. It ships with Node.js." >&2; exit 1; }

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 18 ]; then
  echo "Node.js 18 or newer is required (found $(node -v))." >&2
  exit 1
fi

echo "Tools folder: $TOOLS_DIR"
mkdir -p "$TOOLS_DIR"
if [ ! -f "$TOOLS_DIR/package.json" ]; then
  printf '{ "name": "acl-tools", "version": "1.0.0", "private": true }\n' > "$TOOLS_DIR/package.json"
fi

echo "Installing Playwright..."
npm install --prefix "$TOOLS_DIR" playwright

CLI="$TOOLS_DIR/node_modules/playwright/cli.js"
[ -f "$CLI" ] || { echo "Playwright CLI not found at $CLI" >&2; exit 1; }

echo "Installing the Chromium build (this can take a few minutes)..."
# shellcheck disable=SC2086
node "$CLI" install $WITH_DEPS chromium

if [ -f "$SCRIPT_DIR/scripts/browser-diagnostics.js" ]; then
  echo
  echo "Checking the install..."
  node "$SCRIPT_DIR/scripts/browser-diagnostics.js" || true
fi

echo
echo "Done. The skill finds Playwright in the tools folder above."
echo "To use another location, set ACL_PLAYWRIGHT_DIR to the node_modules folder that holds playwright."
