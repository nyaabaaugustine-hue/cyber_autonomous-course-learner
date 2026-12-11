<#
.SYNOPSIS
  Installs the browser dependency for the autonomous-course-learner skill on Windows.

.DESCRIPTION
  Puts Playwright and a Chromium build in %USERPROFILE%\.autonomous-course-learner\tools, outside
  the skill folder, so updating or replacing the skill never removes it. scripts\browser-diagnostics.js
  looks for it there.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\install.ps1
#>
[CmdletBinding()]
param(
  [string]$ToolsDir = (Join-Path $env:USERPROFILE '.autonomous-course-learner\tools'),
  [switch]$SkipDiagnostics
)

$ErrorActionPreference = 'Stop'

function Require-Command([string]$Name, [string]$Hint) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "$Name was not found. $Hint"
  }
}

Require-Command 'node' 'Install Node.js 18 or newer from https://nodejs.org and open a new terminal.'
Require-Command 'npm' 'npm ships with Node.js. Reinstall Node.js and open a new terminal.'

$nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 18) {
  throw "Node.js 18 or newer is required (found $(node -v))."
}

Write-Host "Tools folder: $ToolsDir"
New-Item -ItemType Directory -Force -Path $ToolsDir | Out-Null

$packageJson = Join-Path $ToolsDir 'package.json'
if (-not (Test-Path $packageJson)) {
  '{ "name": "acl-tools", "version": "1.0.0", "private": true }' | Set-Content -Path $packageJson -Encoding ascii
}

Write-Host 'Installing Playwright...'
npm install --prefix "$ToolsDir" playwright
if ($LASTEXITCODE -ne 0) { throw 'npm install playwright failed.' }

$cli = Join-Path $ToolsDir 'node_modules\playwright\cli.js'
if (-not (Test-Path $cli)) { throw "Playwright CLI not found at $cli" }

Write-Host 'Installing the Chromium build (this can take a few minutes)...'
node "$cli" install chromium
if ($LASTEXITCODE -ne 0) { throw 'playwright install chromium failed.' }

if (-not $SkipDiagnostics) {
  $diagnostics = Join-Path $PSScriptRoot 'scripts\browser-diagnostics.js'
  if (Test-Path $diagnostics) {
    Write-Host ''
    Write-Host 'Checking the install...'
    node "$diagnostics"
  }
}

Write-Host ''
Write-Host 'Done. The skill finds Playwright in the tools folder above.'
Write-Host 'To use another location, set ACL_PLAYWRIGHT_DIR to the node_modules folder that holds playwright.'
