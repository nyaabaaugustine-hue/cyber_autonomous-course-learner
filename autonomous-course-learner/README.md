# autonomous-course-learner

An Agent Skill that lets a compatible AI agent take a course, learn it, and save the knowledge.

## What it does

Give an agent a course URL and a goal. The skill tells it how to:

1. Check the shared knowledge library for prior learning on the subject.
2. Open the course in a browser session the user authorised.
3. Map every module and lesson.
4. Take each lesson: read the transcript, captions or permitted audio, look at the screen.
5. Write structured notes in its own words.
6. Save progress after every lesson, so a crash costs one lesson.
7. Synthesize the course and write an honest completion report.
8. Update the master index in the permanent library.

## Files

```
autonomous-course-learner/
  SKILL.md                     # the skill: frontmatter + the five phases
  README.md                    # this file
  LICENSE                      # MIT
  install.ps1                  # Windows: install Playwright and Chromium outside the skill folder
  install.sh                   # Linux/macOS: same
  TESTS.md                     # smoke tests for the scripts
  CHANGELOG.md                 # what changed between versions
  .gitignore
  .gitattributes
  tests/
    scripts.test.js            # automated tests for the three scripts (node --test)
  references/
    browser-automation.md      # backends, sessions, selectors, recovery
    video-understanding.md     # transcript, captions, Whisper, screenshots
    learning-methodology.md    # how to write notes worth keeping
    knowledge-management.md    # library layout, index format, progress schema
  templates/
    lesson-notes.md            # 14 sections per lesson
    course-summary.md
    completion-report.md       # honest counts: processed / inaccessible / not completed
  scripts/
    _common.js                 # shared helpers: args, ~ expansion, slugs, library path, safe JSON
    browser-diagnostics.js     # what browser tooling exists, plus a page probe
    initialize-library.js      # create or extend a course folder, never overwrite
    update-index.js            # record a lesson, or upsert the course index row
  examples/
    example-course-assignment.md
    sample-lesson-note.md      # a filled-in lesson note
    sample-transcript.vtt      # a sample caption file for practising the cleaning steps
```

## Install

The skill is the `autonomous-course-learner/` folder inside this repository
(`https://github.com/nyaabaaugustine-hue/cyber_autonomous-course-learner`).

Manual install (works with any agent): clone the repository, then copy the inner skill folder into
your agent's skills directory, for example `~/.claude/skills/` or `~/.agents/skills/`.

```powershell
git clone https://github.com/nyaabaaugustine-hue/cyber_autonomous-course-learner.git
Copy-Item -Recurse .\cyber_autonomous-course-learner\autonomous-course-learner "$env:USERPROFILE\.claude\skills\"
```

With the `skills` CLI, if your agent supports it:

```
npx skills add nyaabaaugustine-hue/cyber_autonomous-course-learner --all -g
```

To update later, run `git pull` in the clone and copy the folder again. The knowledge library lives
outside the skill folder, so it is not touched.

## Browser dependency

Requires Node.js 18 or newer. Run the installer from this folder; it puts Playwright and a Chromium
build in `~/.autonomous-course-learner/tools` (on Windows `%USERPROFILE%\.autonomous-course-learner\tools`),
so the skill folder stays clean and can be replaced by an update.

PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Linux or macOS:

```bash
bash install.sh              # add --with-deps on Linux to install system libraries (needs sudo)
```

Then check it:

```
node scripts/browser-diagnostics.js
```

Set `ACL_PLAYWRIGHT_DIR` to a `node_modules` folder if Playwright lives somewhere else. If the host
agent already has a browser tool (for example Playwright MCP), you can skip this step.

## Use

Ask the agent, in plain words:

> Take the Google Looker Studio course at https://example.com/course. Study every lesson you can
> access, write notes, and save everything to the knowledge library.

The agent reads `SKILL.md` and works through the phases. You only need to log in once in the shared
browser window.

## Requirements from the host agent

- Browser automation: Playwright MCP, the Playwright library, the Playwright CLI, or any browser tool.
- File read and write, outside the skill folder.
- Optional: shell access, Whisper or faster-whisper, screenshot viewing.

`SKILL.md` has a fallback for each missing capability.

## Knowledge library

The library lives outside the skill folder:

```
~/AI-Knowledge-Library/
  MASTER-LEARNING-INDEX.md
  courses/<course-slug>/...
```

Set `ACL_LIBRARY_DIR` (or pass `--library`) to use a different place. Resolution order, everywhere:
`--library`, then `ACL_LIBRARY_DIR`, then `~/AI-Knowledge-Library` (`%USERPROFILE%\AI-Knowledge-Library`
on Windows). Updating or deleting the skill never touches it.

The library must be in a folder your agent is allowed to write to. If your agent can only write to
certain folders, point the library at one of them, for example in PowerShell:

```powershell
$env:ACL_LIBRARY_DIR = "C:\Users\<you>\Documents\AI-Knowledge-Library"
```

All `scripts/...` commands are meant to be run from the skill folder (the one containing `SKILL.md`).

## Tests

```
node --test tests/scripts.test.js
```

No dependencies are needed. See `TESTS.md` for what is covered and what is not.

## Licence and responsible use

MIT. The skill deliberately does not bypass paywalls, DRM, logins, region blocks or anti-bot
protection, and it tells the agent to respect platform terms. Notes are the agent's own summaries,
not copies of course material.
