# Test record

Run on 2026-12-11. Environment: Linux x64, Node.js 24.22.1, Playwright 1.66 with Chromium 160
(headless shell), no root access.

Commands assume the repository root. The test library was `/tmp/acl-lib`, set with
`ACL_LIBRARY_DIR=/tmp/acl-lib`.

## Summary

| # | Test | Result |
| --- | --- | --- |
| 1 | `SKILL.md` validity (frontmatter, name, description, referenced files) | **PASS** |
| 2 | Directory structure matches the specification | **PASS** |
| 3 | Browser diagnostics: backend detection and honest failure reporting | **PASS** (reports that Chromium cannot start here) |
| 4 | Browser navigation on a permitted demo site | **NOT RUN** - this Linux VM cannot start Chromium (see note) |
| 5 | Transcript processing with sample material | **PASS** |
| 6 | Lesson note generation | **PASS** |
| 7 | Course index updates | **PASS** |
| 8 | Knowledge library persistence and no-overwrite | **PASS** |
| 9 | Progress recording and recovery | **PASS** |
| 10 | Final course reporting (honest counts) | **PASS** (template check only) |
| 11 | `install.sh` syntax | **PASS** |
| 12 | `install.ps1` | **NOT RUN** - no PowerShell on this machine |

## 1. `SKILL.md` validity

```
node -e '<frontmatter and link check>'
```

Result:

```
PASS frontmatter block found
PASS name = autonomous-course-learner
PASS description length 538 (<=1024)
PASS all 11 referenced files exist
body words: 2184
```

The body is 2,184 words, under the 5,000-word guidance for a skill that loads references on demand.

## 2. Directory structure

```
autonomous-course-learner/
  SKILL.md  README.md  LICENSE
  references/{browser-automation,video-understanding,learning-methodology,knowledge-management}.md
  templates/{lesson-notes,course-summary,completion-report}.md
  scripts/{browser-diagnostics,initialize-library,update-index}.js
  examples/{example-course-assignment.md,sample-transcript.vtt,sample-lesson-note.md}
install.ps1  install.sh  README.md  LICENSE  .gitignore  TESTS.md
```

All files from the specification are present. The two extra example files are the sample material
used by tests 5 and 6.

## 3. Browser diagnostics

```
node autonomous-course-learner/scripts/browser-diagnostics.js
node autonomous-course-learner/scripts/browser-diagnostics.js --url https://example.com
```

Result:

```
Playwright lib:  .../.autonomous-course-learner/tools/node_modules/playwright
Chromium:        .../ms-playwright/chromium-1259/chrome-linux64/chrome
Can launch:      no (browserType.launch: Target page, context or browser has been closed)
Advice:
  - Chromium is installed but system libraries are missing (Linux only). Run:
    npx playwright install --with-deps chromium, or install libglib2.0-0, libnss3, ...
  - Until the browser starts, use the host agent's browser tool or Playwright MCP ...
EXIT=1
```

The script found the Playwright install and the Chromium build, proved the browser cannot start, and
printed the exact fix. It exits with code 1, so an agent can branch on it. This is the failure path
working as designed; a first test run exposed a real bug (the launcher was handed the wrong object)
and it was fixed before this run.

## 4. Browser navigation - not run

`https://example.com` could not be opened in a browser here. The VM has no `libglib-2.0.so.0` or
other Chromium system libraries, and `npx playwright install --with-deps chromium` cannot install
them because sudo is blocked by the container policy ("no new privileges"). No browser exists
(`which chromium google-chrome firefox` returns nothing), so navigation, screenshot capture and the
DOM probe could not be exercised.

Not tested here: page load, video and caption-track detection, transcript-control detection, lesson
link extraction, screenshot output. The script code for these paths is written and its failure path
is verified, but it has not run against a live page.

To run it on a machine with a working browser:

```
npx playwright install --with-deps chromium
node autonomous-course-learner/scripts/browser-diagnostics.js --url https://example.com --screenshot page.png
```

Expected: exit code 0, `status: 200`, a title, `videos: 0`, and a screenshot file.

## 5. Transcript processing

Source: `autonomous-course-learner/examples/sample-transcript.vtt` (written for this repository, MIT,
no real course material). A VTT cleaner dropped the header, `NOTE` block, cue numbers and timing
lines, then joined wrapped lines.

```
cues: 9  words: 158  first: 00:00:00.000  last: 00:01:04.000
TRANSCRIPT_EXIT=0
```

## 6. Lesson note generation

The 158-word transcript produced `examples/sample-lesson-note.md`: 866 words, 14 of 14 template
sections, timestamps kept, a decision rule added ("filter = different data, highlight = same data,
different colour"), a mistake table, and an explicit gap ("the transcript does not show the exact
dialog labels for scope").

```
template sections: 14  note sections: 14
PASS: sample note has every template section
note words: 866
```

## 7. Index updates

```
node autonomous-course-learner/scripts/initialize-library.js --course "Introduction to SQL" ...
node autonomous-course-learner/scripts/initialize-library.js --course "Looker Studio Basics" ...
node autonomous-course-learner/scripts/update-index.js --course-dir /tmp/acl-lib/courses/introduction-to-sql \
  --status complete --date 2026-12-11 --capabilities "Write SELECT queries; join tables; use indexes"
node autonomous-course-learner/scripts/update-index.js --course-dir /tmp/acl-lib/courses/introduction-to-sql \
  --status complete --date 2026-12-12 --capabilities "Write SELECT queries; join tables; use indexes; explain plans"
```

Result: two course rows, four table lines (header, divider, two courses). The second run for the same
course **updated** its row and did not add a duplicate. The other course row was unchanged.

Error path: `update-index.js` without `--course-dir` exits with code 2 and an error message.

## 8. Library persistence

- `initialize-library.js` created 10 files for a new course, including `metadata.json`,
  `progress.json`, all seven course documents and `lesson-notes/`.
- A line was appended to `everything-learned.md`, then `initialize-library.js` was run again for the
  same course: the line survived (`PASS: existing notes survived re-initialize`).
- `md5sum -c` on another course's `key-concepts.md` after the second run: `OK`
  (`PASS: other course untouched`).

## 9. Progress and recovery

After recording lessons `01-welcome` (processed), `02-select` (partial, "no captions") and
`03-joins` (inaccessible, "paid tier"):

```
counts: {"total":3,"processed":1,"partial":1,"inaccessible":1,"not_completed":0,...}
last_lesson: 03-joins
```

`progress.json` held the per-lesson status, note file, sources and reason. An agent resuming reads
this file and continues at the first lesson that is not `processed`, which is the documented behaviour
in `SKILL.md` Phase 1. The script side is verified; the agent deciding to resume was not exercised
end to end because no course could be opened without a browser.

## 10. Completion reporting

Template check: `completion-report.md` contains separate **Processed**, **Inaccessible** and
**Not completed** rows, plus **Honest statement**, **Knowledge gaps** and **Saved files**.
`SKILL.md` also contains the platform limits (paywall, DRM), the backend names (Playwright), the
library path, `MASTER-LEARNING-INDEX.md`, `progress.json` and the word `inaccessible`.

Generating a real report needs a real course run, so only the template and the instructions were
checked.

## 11. Installer scripts

```
bash -n install.sh
```

`PASS: install.sh syntax`. Not executed, because it would overwrite the local skill copies used by
the tests. `install.ps1` was not executed: there is no PowerShell on this Linux machine. Its commands
are plain `npm`, `npx` and `Copy-Item` calls, and it checks Node ≥ 18 before doing anything.

## Not tested, and why

- Live browser navigation, screenshots, video and caption detection (see 4).
- Real captions, Whisper transcription, and course platforms (no authorised course was used, as
  instructed).
- An agent following `SKILL.md` end to end: that needs a host agent with a working browser. The files
  and the scripts it calls are tested; the model behaviour is not.
- `install.ps1` on Windows.

## Re-running the tests

```bash
export ACL_LIBRARY_DIR=/tmp/acl-lib
rm -rf /tmp/acl-lib
node autonomous-course-learner/scripts/initialize-library.js --course "Test Course" --provider "Test" --source "https://example.com"
node autonomous-course-learner/scripts/update-index.js --course-dir /tmp/acl-lib/courses/test-course --lesson "01-intro" --lesson-status processed
node autonomous-course-learner/scripts/update-index.js --course-dir /tmp/acl-lib/courses/test-course --status complete --date 2026-12-11 --capabilities "Test capability"
node autonomous-course-learner/scripts/browser-diagnostics.js --url https://example.com --json
```
