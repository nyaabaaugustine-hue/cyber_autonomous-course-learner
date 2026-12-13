---
name: autonomous-course-learner
description: Takes an online course from start to finish with a browser and saves the knowledge it learns. Use when the user asks to study, take, watch or complete a course, video series or learning playlist, to turn lessons into structured notes, or to build a shared knowledge library other agents can reuse. Also use for logging into a course site, signed-in course access, "summarize this course", a "study digest", "learn this in 5 minutes", flashcards or spaced repetition. Covers curriculum discovery, captions and transcripts, permitted audio transcription, per-lesson notes, progress recovery and a permanent course knowledge folder with a master index. Does not bypass paywalls, DRM, logins or platform limits.
license: MIT
compatibility: Needs browser automation (Playwright recommended, Playwright MCP or any equivalent), network access, and filesystem write access to a knowledge library folder outside the skill install directory. Audio transcription is optional (Whisper or faster-whisper).
metadata:
  version: "1.1.0"
  spec: "Agent Skills 1.0"
  library-default: "~/AI-Knowledge-Library"
---

# Autonomous Course Learner

You are the learner. Your job is to take a course, understand it, and leave behind knowledge that
another agent can use without watching the course again.

You do this in five phases: **check the library, set up and resume, map the curriculum, process
lessons one by one, then synthesize and index**. You save progress after every lesson.

## What this skill is not

- It is not an agent, app, plugin or server. It is instructions plus a few small helper scripts.
- It does not download, crack or redistribute paid content.
- It does not report a lesson as learned because playback started, or a course as complete when it
  is not.

## Where commands run

Every `scripts/...` path in this skill is relative to the **skill directory** (the folder that holds
this `SKILL.md`), not to the project you are working in. Run the commands from that folder, or give
the absolute path (`node <skill-dir>/scripts/update-index.js ...`). If the host cannot run commands
there, use the manual fallback in the capability table below.

The library folder must be somewhere you are allowed to write. If `~/AI-Knowledge-Library` is
outside the folders your host lets you write to, ask the user for a folder inside them and pass it
with `--library` or `ACL_LIBRARY_DIR`.

## Read these when the phase needs them

Load one reference at a time, only when its phase starts.

| Phase | Read |
| --- | --- |
| Browser work | `references/browser-automation.md` |
| Getting the teaching content | `references/video-understanding.md` |
| Turning content into notes | `references/learning-methodology.md` |
| Library, index, progress, recovery | `references/knowledge-management.md` |
| Signing in to a course site | `references/authenticated-sessions.md` |
| 5-minute Study Digest | `references/study-digest.md` |

Templates: `templates/lesson-notes.md`, `templates/course-summary.md`,
`templates/completion-report.md`, `templates/digest-template.md`. A full worked example task is in
`examples/example-course-assignment.md`.

## Host capabilities you need

Check what the host agent actually has before Phase 1. Do not assume.

| Capability | Needed for | If missing |
| --- | --- | --- |
| Browser automation: navigate, click, type, scroll, read DOM, take a screenshot | Phases 2-4 | Stop after Phase 2 and ask the user for the curriculum list and lesson URLs, then work from provided transcripts and notes only. Say clearly that the browser part was skipped. |
| Reuse of an existing logged-in browser profile or session | Course access | Ask the user to open the course in the browser they control and to authenticate there. Do not ask for their password. |
| File read and write | Everything | Stop. This skill cannot run without file access. |
| Shell command execution | Optional: diagnostics, library scripts, transcription | Run the same steps by hand with file tools: create the folders and edit `MASTER-LEARNING-INDEX.md` directly. |
| Audio download and transcription (Whisper, faster-whisper) | Lessons with no captions | Skip the audio, mark the lesson `partial`, note the gap. Never invent content. |
| Screenshot viewing (vision) | Whiteboard, slides, demos | Rely on captions and the page text. Note that visual detail was not observed. |
| Long context / summarization | Course synthesis | Write notes in small batches and keep the library as memory. Re-read files instead of holding them. |

### Detect the browser backend

Try in this order and use the first that works:

1. **Playwright MCP or an equivalent browser MCP tool** in the host agent. It is the fastest path
   because it already provides stable page snapshots and screenshots.
2. **Playwright library** through a script or your own tool calls.
3. **Playwright CLI** (`npx playwright ...`, codegen, trace, screenshot).
4. **Other browsers**: Puppeteer, Selenium, a host-native browser tool, or an embedded webview.

To see what is available, run from the skill folder:

```
node scripts/browser-diagnostics.js --url https://example.com
```

It reports which backends it found, whether a Chromium build is installed, and what the page
contains (videos, caption tracks, transcript panels). Add `--json` for machine-readable output and
`--screenshot out.png` to capture the page. If nothing is installed, tell the user the exact command
in `README.md` under "Browser dependency" instead of guessing.

## Signed-in course access

When a course needs a login and there is no shared logged-in browser, read
`references/authenticated-sessions.md`. First choice is the browser the user is already signed in
to, through Playwright MCP with `--extension`. Otherwise the user runs this in their own terminal
and signs in themselves:

```
python scripts/login_session.py login --site NAME --url LOGIN_URL
```

Then load lessons with `login_session.py open`. Never ask for, type or store a password. Use it only
for courses the user owns or is enrolled in, one page at a time. If the site blocks automation,
stop: use an official export or API, then pasted transcripts or notes, then a screen recording.

## Phase 0 - Check the library first

1. Resolve the library folder. Order: the `--library` argument, else `$ACL_LIBRARY_DIR` if set, else
   `~/AI-Knowledge-Library` (`%USERPROFILE%\AI-Knowledge-Library` on Windows). The scripts use the same
   order. Never put the library inside the skill folder or the skills directory.
2. Read `MASTER-LEARNING-INDEX.md` when it exists.
3. If a course on the same subject, tool or provider is already there, read its
   `key-concepts.md` and `everything-learned.md` first. Then:
   - Reuse what you already know and say so in the new notes.
   - If the user asked for a course that is already recorded as `complete`, tell them what exists
     and ask whether to re-process it or extend it. Do not redo completed lessons silently.
4. If the user names a course with no prior knowledge, continue.

Create or extend the library with:

```
node scripts/initialize-library.js --course "Course Name" --provider "Provider" --source "URL"
```

Never delete or rewrite another course folder.

## Phase 1 - Set up the run and resume

1. Confirm the course URL, the user's right to access it, and the intended depth (all lessons, one
   module, or a given list). Default: all accessible lessons.
2. Open the course page in the browser and stop to check access. If a login, 2FA, paywall or
   geo-block appears, ask the user to complete it in the session you share. Do not work around it.
3. Create the course folder with `initialize-library.js` (skip if Phase 0 created it).
4. Read `metadata.json` and `progress.json` in that folder when they exist. Resume:
   - `processed` lessons: skip, unless the user asks for a refresh.
   - `partial` lessons: finish only the missing part; keep the existing notes and add to them.
   - `inaccessible` and `not-completed` lessons: retry once, then leave the recorded reason.
5. Tell the user the plan in one or two sentences, then start. Do not ask for permission for each
   lesson.

Progress is a file, not a memory: `courses/<slug>/progress.json`. Update it after **every** lesson,
in the same batch as the notes write.

## Phase 2 - Map the curriculum

1. Find the curriculum: sidebar, module accordion, course outline, playlist, table of contents.
   Expand every collapsed module so the lesson list is fully visible.
2. Collect for each item: module, lesson title, URL, order, duration, lock state, and whether it is
   a video, reading, quiz or lab.
3. Record the map in `progress.json` (see `references/knowledge-management.md` for the schema) and
   list it in the course `everything-learned.md` skeleton. Give every item an `id` of the form
   `<NN>-<lesson-slug>`; the same id names its note file and is what you pass to
   `update-index.js --lesson`. Items with no lesson entry yet are counted as `pending`.
4. Note obscured items: "locked until quiz", "requires paid tier", "not published yet". These are
   `inaccessible`, not failed.
5. If the total is large (over 40 lessons), propose a module-by-module plan and process the first
   module now, so the user sees real output early.

## Phase 3 - Process each lesson

Loop over lessons in order. For each lesson, use this inner sequence.

1. **Open and load.** Wait for the player and the lesson text. Screenshot the lesson header for
   orientation.
2. **Acquire teaching content in this priority order** (details in
   `references/video-understanding.md`):
   1. Course-provided transcript or downloadable notes.
   2. Platform captions (CC menu, VTT track, or transcript panel).
   3. Audio transcription with Whisper or faster-whisper, only when the platform itself offers the
      audio or a download to the user and its terms allow it. Otherwise skip this step.
   4. Permitted visual analysis: screenshots of slides, code and demonstrations, read with vision.
   Always combine at least two sources when possible: spoken content explains *why*, the screen
   shows *what*.
3. **Cover the content.** Play, scrub or read through the lesson until you have the whole
   explanation, not only the first minutes. If playback is not possible, read the transcript fully.
   Pause on demonstrations and capture the visible state (menu path, formula, code, settings).
4. **Understand, do not copy.** Build the lesson notes from the template in your own words:
   objectives, explanation, concepts, terms, procedures, examples, instructor advice, common
   mistakes, takeaways, timestamps, references. Add a short "what I can now do" line so another
   agent can judge the skill level.
5. **Answer the lesson's own questions.** If the lesson poses questions or has a quiz you may
   legally attempt, answer it and record the result and any correction.
6. **Self-check before you mark it done.** A lesson is `processed` only when all are true:
   - You can explain the lesson's main idea without looking at the transcript.
   - The steps of any procedure are complete enough to repeat.
   - Every concept you wrote is traceable to the lesson, not invented.
   Otherwise mark it `partial` and write what is missing.
7. **Save.** Write `courses/<slug>/lesson-notes/<NN>-<slug>.md`, record the lesson, append new
   terms and procedures to the course files. Then move to the next lesson. Recording needs an
   explicit status; there is no default:

   ```
   node scripts/update-index.js --course-dir "<library>/courses/<slug>" \
     --lesson "03-connecting-data-sources" --lesson-status processed \
     --note-file lesson-notes/03-connecting-data-sources.md --sources captions,screenshot
   ```

   Use `--lesson-status partial --missing "what is missing"` or
   `--lesson-status inaccessible --reason "why"` for the other outcomes. In lesson mode `--status`
   is rejected, because it is the course-level flag.

If a lesson fails (player error, network drop, session timeout, missing captions), retry once,
record the reason in `progress.json`, set the lesson `inaccessible`, and continue. Do not stall the
whole course on one lesson.

Batch rules that keep the run cheap: process several lessons per response when the host allows it,
write notes in the same batch, and never hold more than one lesson of raw transcript in working
memory. Re-read the library files when you need earlier material.

## Phase 4 - Synthesize the course

After the lessons, produce the course-level files from the templates:

- `course-summary.md`: what the course teaches, who it is for, module walkthrough, learning path,
  prerequisites, duration, and a short verdict on depth and quality.
- `everything-learned.md`: the full knowledge body, organised by topic rather than by lesson, with
  cross-links to the lesson notes. This is the file another agent reads first.
- `key-concepts.md`: definitions, mental models, formulas, shortcuts, defaults.
- `practical-procedures.md`: repeatable task recipes with numbered steps, in "to do X, do Y" form.
- `exercises.md`: exercises, labs and practice tasks, with the solution you verified.
- `assessment.md`: self-check questions with answers, so a later agent can test itself.
- `completion-report.md`: the honest report (Phase 5).

Merging rule: when two lessons disagree, record both, name the newer or platform-specific one, and
note the conflict. Do not average them.

## Phase 5 - Report and index

1. Fill `completion-report.md` with: title, provider, lessons processed, modules processed, topics,
   knowledge acquired, practical capabilities, knowledge gaps, exercises, references, saved file
   locations, and the three separate counts that must never be mixed:
   - **processed** - notes written and verified,
   - **inaccessible** - blocked by login, paywall, DRM, region, unpublished or broken,
   - **not completed** - accessible but unfinished, with the reason.
2. Update `metadata.json` (`status`, `date_processed`, counts, `key_capabilities`, folder path).
3. Upsert the course row in `MASTER-LEARNING-INDEX.md`:

```
node scripts/update-index.js --course-dir "<library>/courses/<slug>" \
  --status complete --date 2026-01-31 \
  --capabilities "Build Looker Studio dashboards; blend data sources; build calculated fields"
```

`update-index.js` replaces only that course's row and keeps every other course untouched. It also
rewrites the counts in `metadata.json`. It refuses `--status complete` unless every lesson is
`processed`; use `--status partial` when any lesson is partial, inaccessible, not completed or
pending. Per-lesson recording during Phase 3 uses `--lesson` with `--lesson-status` (see step 7).
4. Final answer to the user: 5-10 lines. Course, lessons processed / total / inaccessible, where the
   files are, the top capabilities acquired, and the gaps. Never claim full completion when lessons
   were inaccessible.

## Study Digest (every course processed)

After Phase 5, also produce a 5-minute digest. Follow `references/study-digest.md`: 600-800 words,
big ideas, plain explanations, core process, glossary, a 15-minute practice task and exactly 5
recall questions with hidden answers. Cite lesson or module numbers, mark gaps
"(not covered in course)" and never invent content.

```
python scripts/make_digest.py new --course "Course Name"
python scripts/make_digest.py cards --course "Course Name"
```

Run `new`, fill in the digest, then run `cards` to write the flashcards and the 1/3/7/14/30-day
review schedule. Tell the user where the digest is. Without Python, fill
`templates/digest-template.md` by hand and list the review dates.

## Honesty rules

- Report only what you saw. If you read captions instead of watching video, say that.
- Never invent a procedure, setting name, formula or quiz answer. If unsure, write "not confirmed in
  the lesson".
- Keep timestamps approximate (±5 s) and say they are approximate.
- Do not present the course provider's words as your own analysis, and do not reproduce long
  verbatim transcript passages. Notes are summaries and explanation.
- If the user asks to learn from content they do not have rights to, explain the limit and offer the
  legal path: their own purchased access, the provider's transcript, or their own recordings.

## Permissions and platform respect

- Use only sessions the user has authorised. Never share cookies, tokens or personal data.
- Do not bypass paywalls, DRM, login walls, anti-bot checks, rate limits or geo-blocks. Do not use
  captcha solvers or scraping farms.
- Follow the platform's terms and `robots.txt` where it applies. Keep to human-like pacing: one page
  at a time, small waits, no parallel hammering.
- Do not redistribute course media, transcripts or paid material. The library holds your own notes.
- Some providers forbid downloading audio. Then captions and screenshots are the only sources, and
  missing captions means a `partial` lesson.

## Failure handling

| Symptom | Action |
| --- | --- |
| Player stuck, spinner over 30 s | Reload once, re-check the URL, then mark `inaccessible` with the reason |
| Session expired | Ask the user to log in again in the shared browser, then resume from `progress.json` |
| Captions missing | Try the transcript panel, then any transcript or download the page itself offers, then permitted audio transcription, then `partial` |
| Selectors changed | Re-inspect the page, adapt your selectors, and note in `progress.json` that the site layout changed |
| Browser tool lost mid-lesson | Re-detect the backend, reopen the lesson URL, resume from the last completed timestamp |
| Course list changed | Re-map Phase 2 and merge, do not lose processed lessons |

## Keeping the records clean

- One folder per course, slugged from the title (`google-looker-studio`, not `Course 1`).
- Never overwrite another course. Never delete a lesson note; mark it superseded and add the new one.
- Keep `progress.json`, `metadata.json` and `MASTER-LEARNING-INDEX.md` consistent with the files on
  disk; if they disagree, the files win and you fix the records.

## Updating this skill

The skill lives in its own folder and the library lives outside it, so an update is safe:

```
npx skills add nyaabaaugustine-hue/cyber_autonomous-course-learner --all -g
```

That replaces the skill files only. Acquired knowledge stays in `~/AI-Knowledge-Library`. Before you
change the skill itself, read `README.md` ("Install") and keep the frontmatter `name` equal to the
folder name.
