# Study Digest: how to write it

A digest lets the user learn the core of a course in 5 minutes. Write it after the course files
exist, using only your lesson notes and `everything-learned.md`.

## Rules

- **Length:** 600-800 words, including the recall answers.
- **80/20:** pick the few ideas that explain most of the course. Three to five big ideas.
- **Plain language:** short sentences; define a term the first time you use it.
- **Core process:** the main workflow as numbered steps a beginner can follow.
- **Glossary:** only terms needed to understand the rest.
- **Practice task:** doable in 15 minutes, with an observable "done when".
- **Recall check:** exactly 5 questions that test understanding, answers inside `<details>`.
- **Citations:** name the lesson or module number for every idea, step and answer, as
  "(Lesson 3)" or "(Module 2)".
- **Gaps:** mark anything a learner would expect but the course does not teach as
  "(not covered in course)". Say which lessons were partial or inaccessible.
- **Never invent content.** No facts, steps or examples that are not in the notes. A practice task
  may combine things the course taught, but must not require anything it did not teach.

## Steps

From the skill folder:

```
python scripts/make_digest.py new --course "Course Name"
```

Fill in `digests/<course-slug>/digest.md`, replacing every `{{placeholder}}`. Keep the headings and
the `### Q1.` plus `<details>` layout, because the script reads them. Then:

```
python scripts/make_digest.py cards --course "Course Name"
```

This writes `flashcards.csv` (front, back; importable into Anki) and `review-schedule.md`
(1, 3, 7, 14 and 30 days after study). Fix any warning it prints.
