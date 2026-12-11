# Tests

Two layers: an automated suite for the scripts, and a short manual checklist for what cannot be
automated here.

## Automated

```
node --test tests/scripts.test.js
```

Needs Node.js 18 or newer and no packages. It covers checks 1 to 11 below (rows 12 and 13 need a real
browser and are manual). Every test uses a temporary home and library folder, so nothing real is
touched. Expected result: all tests pass.

## Manual smoke tests

The same behaviour by hand, with a throwaway library folder. Run from the skill folder. PowerShell
syntax is shown; on Linux or macOS use the same commands with `$HOME` and `/tmp`.

```powershell
$lib = Join-Path $env:TEMP 'acl-test-lib'
Remove-Item -Recurse -Force $lib -ErrorAction SilentlyContinue
node scripts/initialize-library.js --course "Tiny Course" --library $lib
$c = Join-Path $lib 'courses\tiny-course'
```

## What must hold

| # | Command | Expected |
| --- | --- | --- |
| 1 | `initialize-library.js --course "..." --library "~/X"` | Folder is created under your home directory, no folder named `~` appears in the current directory |
| 2 | Two different Arabic/Chinese titles | Two different slugs (`course-<hash>`), never both `course` |
| 3 | Same slug, different course title | Exit code 3 and an error; nothing is overwritten |
| 4 | `update-index.js --course-dir $c --lesson 01-a --status partial` | Rejected: `--status` is not a lesson flag |
| 5 | `update-index.js --course-dir $c --lesson 01-a` | Rejected: no default lesson status |
| 6 | `--lesson-status inaccessible` without `--reason`, or `partial` without `--missing` | Rejected |
| 7 | Curriculum of 5 ids, 1 processed, 1 partial, 1 inaccessible | `counts`: total 5, pending 2 (statuses add up to total) |
| 8 | `--status complete` while any lesson is unfinished | Exit code 3; `--status partial` is accepted |
| 9 | Repeated index updates for two courses | Exactly one row per course, other rows untouched |
| 10 | Corrupt `progress.json` | Error message, file left exactly as it was |
| 11 | Index file with CRLF line endings | Update works, no duplicated block |
| 12 | `browser-diagnostics.js --url <page> --profile ~/p --screenshot s.png` | Probe prints, screenshot written, process exits (profile released) |
| 13 | A page with a button called "Account" | It is **not** listed under "transcript UI" |

## Sample material

`examples/sample-transcript.vtt` is a 64-second fictional caption file. `examples/sample-lesson-note.md`
is the note an agent should produce from it: it explains the idea in its own words, adds the
decision rule, and records what the transcript did not show (the exact dialog labels).

## Not covered here

`install.ps1` and `install.sh` need network access and a real machine. Run them once and confirm
that `node scripts/browser-diagnostics.js` then reports "Backend ready".
