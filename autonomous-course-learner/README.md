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
  references/
    browser-automation.md      # backends, sessions, selectors, recovery
    video-understanding.md     # transcript, captions, Whisper, screenshots
    learning-methodology.md    # how to write notes worth keeping
    knowledge-management.md    # library layout, index format, progress schema
  templates/
    lesson-notes.md            # 16 sections per lesson
    course-summary.md
    completion-report.md       # honest counts: processed / inaccessible / not completed
  scripts/
    browser-diagnostics.js     # what browser tooling exists, plus a page probe
    initialize-library.js      # create or extend a course folder, never overwrite
    update-index.js            # record a lesson, or upsert the course index row
  examples/
    example-course-assignment.md
```

## Install

Universal install, once the repository is on GitHub under your account:

```
npx skills add <your-github-username>/autonomous-course-learner --all -g
```

Without a published repository, copy this folder into your agent's skills directory, for example
`~/.claude/skills/autonomous-course-learner` or `~/.agents/skills/autonomous-course-learner`.

Install the browser dependency (Playwright and a Chromium build):

PowerShell:

```powershell
iwr -useb https://raw.githubusercontent.com/<your-github-username>/autonomous-course-learner/main/install.ps1 -OutFile install.ps1
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Linux or macOS:

```bash
bash install.sh
```

The scripts put Playwright in `~/.autonomous-course-learner/tools` so the skill folder stays clean
and can be replaced by an update.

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

Set `ACL_LIBRARY_DIR` to use a different place. Updating or deleting the skill never touches it.

## Licence and responsible use

MIT. The skill deliberately does not bypass paywalls, DRM, logins, region blocks or anti-bot
protection, and it tells the agent to respect platform terms. Notes are the agent's own summaries,
not copies of course material.
