<#
.SYNOPSIS
  Installs the autonomous-course-learner skill and its Playwright browser dependency.

.DESCRIPTION
  1. Checks Node.js (18 or newer).
  2. Installs Playwright plus a Chromium build into %USERPROFILE%\.autonomous-course-learner\tools,
     so the skill folder stays small and updatable.
  3. Installs the skill itself: from a published GitHub repository when -Repo is given, otherwise
     from this local folder.
  4. Creates nothing inside the knowledge library. That happens at run time.

.PARAMETER Repo
  GitHub slug of the published repository, for example "your-name/autonomous-course-learner".
  Omit it to install from the folder that contains this script.

.PARAMETER NoBrowser
  Skip the Playwright install (you already have a browser backend, for example Playwright MCP).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\install.ps1

.EXAMPLE
  .\install.ps1 -Repo your-name/autonomous-course-learner
#>
[CmdletBinding()]
param(
  [string]$Repo = $env:ACL_REPO,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'

function Write-Step($text) { Write-Host "==> $text" -ForegroundColor Cyan }
function Fail($text) { Write-Host "ERROR: $text" -ForegroundColor Red; exit 1 }

Write-Host "autonomous-course-learner installer" -ForegroundColor Green

# --- 1. Node -----------------------------------------------------------------
Write-Step "Checking Node.js"
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Fail "Node.js is not installed. Get it from https://nodejs.org (LTS, 18 or newer)." }
$nodeVersion = (& node --version).TrimStart('v')
if ([int]($nodeVersion.Split('.')[0]) -lt 18) { Fail "Node.js 18 or newer is required. Found $nodeVersion." }
Write-Host "    Node.js $nodeVersion found."

# --- 2. Browser dependency ---------------------------------------------------
$ToolDir = Join-Path $HOME '.autonomous-course-learner\tools'
if ($NoBrowser) {
  Write-Step "Skipping Playwright (-NoBrowser)"
} else {
  Write-Step "Installing Playwright into $ToolDir"
  New-Item -ItemType Directory -Force -Path $ToolDir | Out-Null
  if (-not (Test-Path (Join-Path $ToolDir 'package.json'))) {
    Push-Location $ToolDir
    & npm init -y | Out-Null
    Pop-Location
  }
  Push-Location $ToolDir
  & npm install playwright --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Pop-Location; Fail "npm install playwright failed. Check the network and the npm proxy settings." }
  Write-Step "Downloading the Chromium browser build"
  & npx playwright install chromium
  if ($LASTEXITCODE -ne 0) { Write-Host "    Chromium download failed. Retry later with:" -ForegroundColor Yellow; Write-Host "    cd `"$ToolDir`"; npx playwright install chromium" -ForegroundColor Yellow }
  Pop-Location
}

# --- 3. Skill ----------------------------------------------------------------
$LocalSkill = Join-Path $PSScriptRoot 'autonomous-course-learner'
$IsPlaceholder = $true
if ($Repo) { $IsPlaceholder = ($Repo -match 'YOUR-|your-username|<') }

if (-not $IsPlaceholder) {
  Write-Step "Installing the skill from GitHub: $Repo"
  & npx -y skills add $Repo --all -g
  if ($LASTEXITCODE -ne 0) { Fail "The skills CLI could not install from $Repo. Check the repository name and that it is public." }
} else {
  if (-not (Test-Path (Join-Path $LocalSkill 'SKILL.md'))) {
    Fail "SKILL.md not found in $LocalSkill. Run this script from the repository root, or pass -Repo owner/name."
  }
  Write-Step "Installing the skill from the local folder"
  $targets = @(
    (Join-Path $HOME '.claude\skills'),
    (Join-Path $HOME '.agents\skills')
  )
  foreach ($target in $targets) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    $dest = Join-Path $target 'autonomous-course-learner'
    if (Test-Path $dest) {
      Write-Host "    Updating $dest"
      Copy-Item -Path (Join-Path $LocalSkill '*') -Destination $dest -Recurse -Force
    } else {
      Write-Host "    Copying to $dest"
      Copy-Item -Path $LocalSkill -Destination $target -Recurse -Force
    }
  }
}

# --- 4. Verify ---------------------------------------------------------------
Write-Step "Checking the installed skill"
$verified = @()
foreach ($target in @((Join-Path $HOME '.claude\skills\autonomous-course-learner\SKILL.md'), (Join-Path $HOME '.agents\skills\autonomous-course-learner\SKILL.md'))) {
  if (Test-Path $target) {
    $head = Get-Content $target -TotalCount 5 -ErrorAction SilentlyContinue
    if ($head -contains '---' -and ($head -join "`n") -match 'name:\s*autonomous-course-learner') { $verified += $target }
  }
}
if ($verified.Count -eq 0) { Write-Host "    Could not verify a local install. If you used a published repository, the skills CLI managed the copy." -ForegroundColor Yellow }
else { $verified | ForEach-Object { Write-Host "    OK: $_" } }

Write-Host ""
Write-Host "Done." -ForegroundColor Green
Write-Host "Next steps:"
Write-Host "  1. Ask your agent: 'Take this course: <URL>. Study every lesson, write notes, save the knowledge.'"
Write-Host "  2. Knowledge goes to $HOME\AI-Knowledge-Library (change with `$env:ACL_LIBRARY_DIR)."
Write-Host "  3. Test the browser backend:  node `"$LocalSkill\scripts\browser-diagnostics.js`" --url https://example.com"
Write-Host "  4. Playwright lives in $ToolDir; the skill finds it automatically."
