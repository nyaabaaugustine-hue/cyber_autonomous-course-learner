# The knowledge library

Read this in Phase 0, Phase 1 and Phase 5. The library is the reason this skill exists: the course
run is temporary, the library is permanent.

## 1. Location

The library must live **outside** the skill folder, so updating or removing the skill cannot delete
knowledge.

Resolution order used by the scripts and by you:

1. `--library` argument, if given.
2. `$ACL_LIBRARY_DIR` (or `%ACL_LIBRARY_DIR%` on Windows).
3. `~/AI-Knowledge-Library` (`$HOME` or `%USERPROFILE%`).

A library folder is identified by the presence of `MASTER-LEARNING-INDEX.md`.

If two libraries exist (for example one per project), ask the user which is the master and say which
path you will use. Never split the same course across two libraries.

## 2. Structure

```
AI-Knowledge-Library/
  MASTER-LEARNING-INDEX.md          # the shared index, one row per course
  courses/
    <course-slug>/
      metadata.json                 # machine-readable course record
      progress.json                 # run state, lesson by lesson (recovery)
      course-summary.md
      everything-learned.md
      key-concepts.md
      practical-procedures.md
      exercises.md
      assessment.md
      completion-report.md
      lesson-notes/
        01-<lesson-slug>.md
        02-<lesson-slug>.md
      assets/                       # optional screenshots, only if the platform allows
```

Course slug: lowercase title, letters and digits, hyphens, no stop words (`google-looker-studio`).
Lesson file: two-digit order plus slug from the lesson title.

## 3. `metadata.json`

```json
{
  "course": "Google Looker Studio: From Beginner to Pro",
  "provider": "Example Academy",
  "source_url": "https://example.com/courses/looker-studio",
  "slug": "google-looker-studio",
  "subject": "Analytics and reporting",
  "status": "in-progress",
  "started_at": "2026-01-12T09:00:00Z",
  "date_processed": null,
  "library_folder": "courses/google-looker-studio",
  "counts": { "total": 42, "processed": 6, "partial": 1, "inaccessible": 2, "not_completed": 33 },
  "key_capabilities": [],
  "notes": "Module 3 requires the paid tier."
}
```

`status` is one of `in-progress`, `complete`, `partial` (finished the run, some lessons inaccessible),
`abandoned`.

## 4. `progress.json`

```json
{
  "slug": "google-looker-studio",
  "updated_at": "2026-01-12T11:30:00Z",
  "last_lesson": "03-connecting-data-sources",
  "backend": "playwright-mcp",
  "curriculum": [
    { "order": 1, "module": "Getting started", "title": "Welcome", "url": "https://...", "kind": "video", "duration": "4:12", "locked": false }
  ],
  "lessons": {
    "01-welcome": { "status": "processed", "note_file": "lesson-notes/01-welcome.md", "sources": ["captions", "screenshot"], "last_timestamp": "04:05", "updated_at": "..." },
    "02-dashboard-tour": { "status": "partial", "missing": "last 6 minutes had no captions", "updated_at": "..." },
    "03-connecting-data-sources": { "status": "inaccessible", "reason": "player error after reload", "updated_at": "..." }
  }
}
```

Lesson status values: `pending`, `in-progress`, `processed`, `partial`, `inaccessible`,
`not-completed`.

Write this file after every lesson. It is the only thing that makes a resume correct.

## 5. `MASTER-LEARNING-INDEX.md`

Keep exactly one table between the markers, so the script can update one row without touching the
rest:

```markdown
# Master Learning Index

Knowledge acquired by agents using the autonomous-course-learner skill. Add new courses at the end.

<!-- ACL-INDEX:START -->
| Course | Subject | Source | Status | Date processed | Key capabilities | Folder |
| --- | --- | --- | --- | --- | --- | --- |
| Introduction to SQL | Databases | Example Academy | complete | 2026-01-05 | Write joins; build indexes | `courses/introduction-to-sql/` |
<!-- ACL-INDEX:END -->
```

Rules:

- One row per course, matched by the folder path. Update the existing row, never add a duplicate.
- Put the most useful capability list in the row, two to four short items separated by semicolons.
- Keep older rows even if a course is a newer version; rename with the year if needed.
- Do not reorder or reformat other rows.

The script does this safely:

```
node scripts/update-index.js --course-dir ~/AI-Knowledge-Library/courses/introduction-to-sql \
  --status complete --date 2026-01-05 --capabilities "Write joins; build indexes"
```

During the run, record each lesson as it finishes:

```
node scripts/update-index.js --library ~/AI-Knowledge-Library \
  --course-dir ~/AI-Knowledge-Library/courses/introduction-to-sql \
  --lesson "01-welcome" --lesson-status processed --note-file lesson-notes/01-welcome.md
```

## 6. Preserving existing knowledge

- Read before you write. Never replace a file you did not create in this run.
- Append to shared lists (terms, procedures) instead of rewriting them.
- If a lesson note exists, add a `## Revisit <date>` section rather than deleting the old text.
- If the same course is already in the library with a different URL, treat it as a new version: same
  folder, `metadata.json` history array appended, and say so in the report.
- A new course never touches another course's folder.

## 7. Recovery

On resume:

1. Read `metadata.json` and `progress.json`.
2. Compare with the files on disk. Files win: a note file with real content means the lesson is at
   least `partial`.
3. Re-map the curriculum (cheap) and merge new lessons in as `pending`.
4. Continue from the first lesson that is not `processed`, and retry `partial` lessons once.

If the library is on a different machine or path than the one in `progress.json`, use the library
path as it is now and state it in the report. Do not silently fork the knowledge.

## 8. Privacy and licensing

- The library holds your own notes, not provider media or long transcript passages.
- Do not store credentials, cookies or personal data from the course platform.
- Screenshots of paid material: keep only if the user's licence allows it, otherwise describe the
  screen in words.
