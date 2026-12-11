# Completion report: {{course_name}}

- **Course title:** {{course_name}}
- **Course provider:** {{provider}}
- **Source:** {{course_url}}
- **Authorised access:** {{access_basis}} <!-- own account, employer licence, free course, etc. -->
- **Run started:** {{started_at}}
- **Run finished:** {{finished_at}}
- **Knowledge folder:** `courses/{{slug}}/`

## Lesson counts

| Status | Count | Meaning |
| --- | --- | --- |
| Total in curriculum | {{total}} | Every item found in the curriculum |
| Processed | {{processed}} | Content consumed, notes written, self-check passed |
| Partial | {{partial}} | Some content missing, notes say what is missing |
| Inaccessible | {{inaccessible}} | Blocked or broken before content could be consumed |
| Not completed | {{not_completed}} | Accessible but not finished in this run |

**Honest statement:** {{honest_statement}} <!-- e.g. "38 of 42 lessons processed. 3 lessons require the paid tier and 1 video was broken." -->

## Modules processed

| Module | Lessons processed | Lessons skipped | Reason |
| --- | --- | --- | --- |
| {{module}} | {{n}} | {{m}} | {{reason}} |

## Topics learned

- {{topic}}

## Detailed knowledge acquired

{{knowledge_summary}} <!-- organised by topic, pointing to everything-learned.md and key-concepts.md -->

## Practical capabilities demonstrated

- {{capability}} - demonstrated by {{exercise_or_demo}}

## Exercises completed

| Exercise | Status | Result |
| --- | --- | --- |
| {{exercise}} | {{done_or_skipped}} | {{result}} |

## Knowledge gaps

- {{gap}} <!-- what the course did not cover, what was blocked, what stayed unclear -->

## Important references

- {{reference}} <!-- official docs, templates, datasets the instructor pointed to -->

## Saved files

- `courses/{{slug}}/course-summary.md` - overview
- `courses/{{slug}}/everything-learned.md` - full knowledge body
- `courses/{{slug}}/key-concepts.md` - concepts and terms
- `courses/{{slug}}/practical-procedures.md` - repeatable recipes
- `courses/{{slug}}/lesson-notes/` - {{processed}} lesson notes
- `courses/{{slug}}/exercises.md` - exercises and solutions
- `courses/{{slug}}/assessment.md` - self-check questions
- `AI-Knowledge-Library/MASTER-LEARNING-INDEX.md` - updated index row

## Method and limits

- Content sources: {{sources}}
- Browser backend: {{backend}}
- Restrictions respected: {{restrictions}} <!-- no paywall or DRM bypass, no redistribution -->
- What was not done: {{not_done}}
