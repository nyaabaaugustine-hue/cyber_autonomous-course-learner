#!/usr/bin/env bash
# Installs the autonomous-course-learner skill and its Playwright browser dependency.
#
#   bash install.sh                       # from the repository folder
#   ACL_REPO=owner/name bash install.sh   # from a published repository
#   ACL_NO_BROWSER=1 bash install.sh      # skip Playwright (e.g. you use Playwright MCP)
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; RED='\033[0;31m'; YELLOW='\033[0;33m'; NC='\033[0m'
step() { printf "${CYAN}==> %s${NC}\n" "$1"; }
fail() { printf "${RED}ERROR: %s${NC}\n" "$1"; exit 1; }
warn() { printf "${YELLOW}%s${NC}\n" "$1"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOL_DIR="$HOME/.autonomous-course-learner/tools"
REPO="${ACL_REPO:-}"

printf "${GREEN}autonomous-course-learner installer${NC}\n"

step "Checking Node.js"
command -v node >/dev/null 2>&1 || fail "Node.js is not installed. Install Node.js 18 or newer (https://nodejs.org)."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] || fail "Node.js 18 or newer is required. Found $(node --version)."
echo "    Node.js $(node --version) found."

if [ "${ACL_NO_BROWSER:-0}" = "1" ]; then
  step "Skipping Playwright (ACL_NO_BROWSER=1)"
else
  step "Installing Playwright into $TOOL_DIR"
  mkdir -p "$TOOL_DIR"
  [ -f "$TOOL_DIR/package.json" ] || (cd "$TOOL_DIR" && npm init -y >/dev/null)
  (cd "$TOOL_DIR" && npm install playwright --no-audit --no-fund) || fail "npm install playwright failed. Check the network."
  step "Downloading the Chromium browser build"
  if ! (cd "$TOOL_DIR" && npx playwright install chromium); then
    warn "Chromium download failed. On a bare Linux host you may need system libraries:"
    warn "  cd \"$TOOL_DIR\" && npx playwright install --with-deps chromium"
  fi
fi

step "Installing the skill"
if [ -n "$REPO" ]; then
  npx -y skills add "$REPO" --all -g || fail "The skills CLI could not install from $REPO. Check the repository name and that it is public."
else
  [ -f "$SCRIPT_DIR/autonomous-course-learner/SKILL.md" ] || fail "SKILL.md not found. Run this script from the repository root or set ACL_REPO."
  for target in "$HOME/.claude/skills" "$HOME/.agents/skills"; do
    mkdir -p "$target"
    if [ -d "$target/autonomous-course-learner" ]; then
      echo "    Updating $target/autonomous-course-learner"
      cp -R "$SCRIPT_DIR/autonomous-course-learner/." "$target/autonomous-course-learner/"
    else
      echo "    Copying to $target/autonomous-course-learner"
      cp -R "$SCRIPT_DIR/autonomous-course-learner" "$target/"
    fi
  done
fi

step "Checking the installed skill"
FOUND=0
for f in "$HOME/.claude/skills/autonomous-course-learner/SKILL.md" "$HOME/.agents/skills/autonomous-course-learner/SKILL.md"; do
  if [ -f "$f" ] && head -n 5 "$f" | grep -q 'name: autonomous-course-learner'; then
    echo "    OK: $f"; FOUND=1
  fi
done
[ "$FOUND" = "1" ] || warn "Could not verify a local install. A published-repository install is managed by the skills CLI."

printf "\n${GREEN}Done.${NC}\n"
echo "Next steps:"
echo "  1. Ask your agent: 'Take this course: <URL>. Study every lesson, write notes, save the knowledge.'"
echo "  2. Knowledge goes to $HOME/AI-Knowledge-Library (change with ACL_LIBRARY_DIR)."
echo "  3. Test the browser backend: node \"$SCRIPT_DIR/autonomous-course-learner/scripts/browser-diagnostics.js\" --url https://example.com"
echo "  4. Playwright lives in $TOOL_DIR; the skill finds it automatically."
