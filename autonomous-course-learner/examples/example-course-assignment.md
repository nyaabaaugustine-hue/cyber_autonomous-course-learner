# Example course assignment

A full, worked example of what the user says and what the agent must do. Copy this shape when you
assign a real course.

## What the user says

> Take this complete Google Looker Studio course: https://example.com/courses/looker-studio .
> Study every lesson, understand the material, document what you learn, and save the knowledge so
> other agents can use it. My account is already logged in in the browser. Some lessons are for
> paying members only - skip what is blocked and tell me.

## How the agent starts

1. **Library first.** Read `~/AI-Knowledge-Library/MASTER-LEARNING-INDEX.md`. Suppose it already has
   `courses/introduction-to-data-studio/`. Read its `key-concepts.md` so the new notes build on it
   instead of repeating it.
2. **Access check.** Navigate to the course URL. If a login page shows, ask the user to log in in the
   visible browser. Never ask for the password.
3. **Create the folder:**

```
node scripts/initialize-library.js --course "Google Looker Studio: From Beginner to Pro" \
  --provider "Example Academy" --source "https://example.com/courses/looker-studio" \
  --subject "Analytics and reporting"
```

4. **Map the curriculum.** Expand all modules, read the DOM, write the map into `progress.json`:

```
Modules: 6  Lessons: 42  Locked: 3 (paid tier)  Quizzes: 2
```

5. **Process lesson 1.** Turn on captions, read them, screenshot the editor, follow the demo, write
   `lesson-notes/01-welcome-to-looker-studio.md` from `templates/lesson-notes.md`, then record it:

```
node scripts/update-index.js --course-dir ~/AI-Knowledge-Library/courses/google-looker-studio \
  --lesson "01-welcome-to-looker-studio" --lesson-status processed \
  --note-file lesson-notes/01-welcome-to-looker-studio.md --sources captions,screenshot
```

6. **Continue.** One lesson at a time, notes saved in the same batch. Unfinished lessons are recorded
   honestly, and the script insists on the reason:

```
node scripts/update-index.js --course-dir ~/AI-Knowledge-Library/courses/google-looker-studio \
  --lesson "27-scheduled-delivery" --lesson-status partial --missing "no captions after 12:30"
node scripts/update-index.js --course-dir ~/AI-Knowledge-Library/courses/google-looker-studio \
  --lesson "31-advanced-sharing" --lesson-status inaccessible --reason "requires the paid tier"
```

   If the browser dies, reopen the URL from `progress.json` and continue at the first lesson that is
   not `processed`.

## What the agent writes after the course

- `everything-learned.md` - the course knowledge, organised by topic: data sources, blending,
  calculated fields, charts, filters, sharing.
- `practical-procedures.md` - for example "Task: blend two Google Sheets sources", steps and checks.
- `completion-report.md` - 38 processed, 1 partial (no captions on lesson 27), 3 inaccessible (paid
  tier). Says plainly that the course was not fully completed.
- Index row:

```
node scripts/update-index.js --course-dir ~/AI-Knowledge-Library/courses/google-looker-studio \
  --status partial --date 2026-02-01 \
  --capabilities "Connect data sources; blend sources; calculated fields; build and share dashboards"
```

## What the agent says to the user at the end

> Processed 38 of 42 lessons. 3 lessons need the paid tier and 1 had no audio or captions, so its
> notes cover only the visible demo. Notes are in `~/AI-Knowledge-Library/courses/google-looker-studio`
> and the master index is updated. Main capabilities: connecting and blending sources, calculated
> fields, and building shareable dashboards. Gap: scheduled email delivery, which the paid lessons
> covered.

## Bad behaviour this example rules out

- Marking a lesson done because the video started.
- Writing "course completed" when lessons were blocked.
- Copying the transcript into the library.
- Rebuilding a course folder that already held notes.
- Screenshotting paid slides into a public repository.
