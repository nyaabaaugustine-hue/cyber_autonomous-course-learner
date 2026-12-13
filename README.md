# autonomous-course-learner

A portable **Agent Skill** that teaches an AI agent how to take an online course, understand it,
and save what it learned into a permanent shared knowledge library.

It is not an app, an agent, a plugin or a server. It is a `SKILL.md` folder with references,
templates and three small helper scripts. Any agent that can drive a browser and write files can use
it.

- Spec: [Agent Skills](https://agentskills.io/specification)
- Licence: MIT
- Version: 1.0.0
- Runtime needs: Node.js 18+ (scripts), Playwright (browser), optional Whisper (audio)

## What it does

An instruction such as:

> Take this complete Google Looker Studio course. Study every lesson, understand the material,
> document everything you learn and save the knowledge so other AI agents can use it.

makes the agent work through five phases:

| Phase | Work |
| --- | --- |
| 0 | Check the knowledge library for earlier learning on the subject |
| 1 | Set up the run, check access, resume from `progress.json` if it exists |
| 2 | Map every module and lesson, including locked ones |
| 3 | Per lesson: get the content (transcript, captions, permitted audio, screenshots), write notes in its own words, save progress |
| 4 | Synthesize: summary, concepts, procedures, exercises, assessment |
| 5 | Write an honest completion report and update `MASTER-LEARNING-INDEX.md` |

The knowledge library is separate from the skill folder:

```
AI-Knowledge-Library/
  MASTER-LEARNING-INDEX.md
  courses/
    <course-slug>/
      metadata.json  progress.json
      course-summary.md  everything-learned.md  key-concepts.md
      practical-procedures.md  exercises.md  assessment.md
      completion-report.md
      lesson-notes/*.md
```

Updating or removing the skill does not touch acquired knowledge. Other courses are never overwritten.

## Repository layout

```
autonomous-course-learner/     # the skill (this is what an agent loads)
  SKILL.md                     # frontmatter + instructions
  README.md  LICENSE
  references/                  # browser automation, video understanding, learning, knowledge
  templates/                   # lesson notes, course summary, completion report
  scripts/                     # browser-diagnostics.js, initialize-library.js, update-index.js
  examples/example-course-assignment.md
install.ps1                    # Windows installer + PowerShell command
install.sh                     # Linux/macOS installer
TESTS.md                       # what was tested, the commands and the results
```

## Install

### Universal, with the Vercel Skills CLI

The repository must be published first (see "Publishing your own copy"). Replace
`your-github-username` with the account that holds it:

```
npx skills add nyaabaaugustine-hue/cyber_autonomous-course-learner --all -g
```

`--all -g` installs every skill in the repository for all detected agents, globally. Without a
published repository, this command will fail: use one of the local installs below.

### Windows (PowerShell)

From the repository folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

From a published repository:

```powershell
iwr -useb https://raw.githubusercontent.com/nyaabaaugustine-hue/cyber_autonomous-course-learner/main/install.ps1 -OutFile install.ps1
powershell -ExecutionPolicy Bypass -File .\install.ps1 -Repo nyaabaaugustine-hue/cyber_autonomous-course-learner
```

### Linux and macOS

```bash
bash install.sh
ACL_REPO=nyaabaaugustine-hue/cyber_autonomous-course-learner bash install.sh   # from GitHub
```

### Manual copy

Put the `autonomous-course-learner` folder in any skills directory your agent reads, for example:

```
~/.claude/skills/autonomous-course-learner/      # Claude Code
~/.agents/skills/autonomous-course-learner/      # shared agent location
.github/skills/autonomous-course-learner/        # project-scoped
```

## Browser dependency

The skill prefers a browser MCP tool when the host has one, then Playwright. Install Playwright and a
Chromium build:

PowerShell:

```powershell
mkdir "$HOME\.autonomous-course-learner\tools" -Force
cd "$HOME\.autonomous-course-learner\tools"
npm init -y
npm install playwright
npx playwright install chromium
```

Linux and macOS:

```bash
mkdir -p ~/.autonomous-course-learner/tools && cd ~/.autonomous-course-learner/tools
npm init -y && npm install playwright && npx playwright install chromium
```

On a bare Linux machine, add the system libraries with `npx playwright install --with-deps chromium`
(needs root). The scripts find Playwright in the working directory, in
`~/.autonomous-course-learner/tools`, or wherever `ACL_PLAYWRIGHT_DIR` points.

Check the setup:

```
node autonomous-course-learner/scripts/browser-diagnostics.js --url https://example.com
```

## Supported agents

The skill uses only the open Agent Skills format: YAML frontmatter with `name` and `description`, a
Markdown body, and optional `references/`, `templates/`, `scripts/`. It has no dependency on one
model, vendor or framework.

Known-good categories of host agent:

- Claude Code and other agents reading `~/.claude/skills`
- GitHub Copilot coding agent (`skills/`, `.github/skills`)
- Agent runtimes that read `~/.agents/skills`
- Any custom agent that loads a `SKILL.md` and can call a browser plus a file system

Required from the host: browser automation, file read/write, and the ability to run a shell command
for the optional helper scripts. Missing parts have explicit fallbacks in `SKILL.md`.

## Example use

> Take the free "Looker Studio basics" playlist at https://example.com/playlist. You are already
> logged in. Study what you can access, write notes, save the knowledge to the library and tell me
> what you could not access.

What you should see: a new folder under `~/AI-Knowledge-Library/courses/`, one note per lesson, a
summary, procedures, and a new row in `MASTER-LEARNING-INDEX.md`. A full worked assignment is in
[`autonomous-course-learner/examples/example-course-assignment.md`](autonomous-course-learner/examples/example-course-assignment.md).

## New capabilities

Signed-in course access and a 5-minute Study Digest. Both use Python 3.8+. Install:

```
pip install playwright
playwright install chromium
```

Run the commands from the `autonomous-course-learner/` skill folder.

Sign-in sessions (you sign in yourself in the browser that opens):

```
python scripts/login_session.py login  --site NAME --url LOGIN_URL
python scripts/login_session.py open   --site NAME --url LESSON_URL
python scripts/login_session.py logout --site NAME
```

Study Digest (fill in the digest between the two commands):

```
python scripts/make_digest.py new --course "Course Name"
python scripts/make_digest.py cards --course "Course Name"
```

Safety notes:

- The scripts never ask for or store your password.
- `.sessions/` holds live login cookies. Never commit or share it.
- Use only your own accounts and enrolled courses, at human speed.
- There is no stealth or CAPTCHA solving. If a site blocks automation, use an official export or
  API, then pasted transcripts or notes, then a screen recording.

## What it will not do

- No paywall, DRM, login-wall, captcha, geo-block or anti-bot bypass.
- No credential capture; the user logs in themselves.
- No redistribution of course media or transcripts. The library holds the agent's own notes.
- No claim of completion when lessons were inaccessible. The report always shows three counts:
  processed, inaccessible, not completed.

## Updating

```
npx skills add nyaabaaugustine-hue/cyber_autonomous-course-learner --all -g
```

or re-run `install.ps1` / `install.sh`. Only the skill folder is replaced. `~/AI-Knowledge-Library`
is untouched because it lives outside the skill.

To change the skill itself: edit `SKILL.md` or the reference files, keep the frontmatter `name` equal
to the folder name, keep `description` under 1,024 characters, then run the checks in `TESTS.md`.

## Troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| `npx skills add` says it cannot find the repo | Repository not published, or wrong owner | Publish it, then use `--list` first: `npx skills add owner/name --list` |
| Skills CLI finds nothing though the repo exists | The skill sits in a subfolder | Add `--full-depth`: `npx skills add owner/name --all -g --full-depth` |
| Agent never uses the skill | `description` does not match the request | Ask explicitly: "use the autonomous-course-learner skill"; check the frontmatter |
| `Playwright is not installed` | Browser dependency missing | Run the Browser dependency steps above |
| `Executable doesn't exist ... chromium` | Libraries or browser build missing | `npx playwright install chromium`, or `--with-deps` on Linux |
| Login page loops | Session not shared | Use a persistent profile (`--profile ./browser-profile`) and let the user log in there |
| Lesson marked inaccessible too early | Player needs a reload or a click | Retry once with `--headful`, then record the reason |
| Notes look like a transcript | Content copied instead of explained | Re-read `references/learning-methodology.md` and rewrite in your own words |
| Library missing after update | `ACL_LIBRARY_DIR` changed | Check the variable; the default is `~/AI-Knowledge-Library` |

## Tests

`TESTS.md` records what was tested, the commands, and the results.

## Publishing your own copy

```bash
git init -b main
git add .
git commit -m "Add autonomous-course-learner skill"
gh repo create autonomous-course-learner --public --source=. --push   # needs your GitHub login
```

After that, the `npx skills add <owner>/autonomous-course-learner --all -g` command works. Do not
give out that command with a placeholder owner: it will fail.

## Licence

MIT. See [LICENSE](LICENSE).
