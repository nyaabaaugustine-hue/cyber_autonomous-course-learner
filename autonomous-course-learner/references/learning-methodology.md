# Turning lessons into knowledge

Read this in Phase 3 and Phase 4. Notes that only restate the video are useless to another agent.
The goal is a compact, correct, reusable model of the subject.

## 1. The five-pass method per lesson

1. **Skim** - title, description, duration, on-screen outline. Predict what the lesson teaches.
2. **Absorb** - read or watch the whole thing without writing, to get the shape of the argument.
3. **Extract** - second pass with notes: one line per idea, with a timestamp.
4. **Explain** - write the lesson in your own words, as if teaching a competent colleague who has
   never opened the tool. No jargon left undefined.
5. **Test** - ask yourself the three self-check questions from `video-understanding.md` section 6.
   Fix the gaps before saving.

## 2. What a good lesson note contains

Use `templates/lesson-notes.md`. In order: title, module, source URL, duration, objectives,
explanation, concepts, terms, procedure, examples, instructor advice, common mistakes, takeaways,
Q&A, timestamps, references, "what I can now do", status.

Rules of thumb:

- **Objectives** - written as outcomes: "build a blended chart from two sources", not "learn about
  blending".
- **Explanation** - 150-400 words. Cause and effect, not a feature list.
- **Procedure** - numbered, starting from the UI state the learner will actually see, and naming
  every button. A procedure another agent can follow without the video.
- **Common mistakes** - name the exact symptom and the fix. These are the highest-value lines in the
  whole library.
- **Takeaways** - 3-5 one-line statements, each independently true.

## 3. Write for another agent, not for a human reader

- Be explicit about defaults, units, required permissions and platform differences.
- Use exact UI labels in quotes, with the likely path: "Insert > Chart".
- State preconditions: "requires the editor role", "only in the paid tier".
- Mark uncertainty inline: `(not confirmed in the lesson)`, `(instructor said 'about', no source)`.
- Avoid "simply", "just", "obviously". They hide steps.

## 4. Concepts and terminology

- One line per term: term - plain definition - why it matters - where it appeared.
- Keep the course's vocabulary, but add the common synonym in brackets.
- If two lessons define a term differently, keep both and name the difference.

## 5. Procedures and practice

- Promote any repeated sequence into `practical-procedures.md` as `## Task: <verb phrase>`.
- Add inputs, steps, expected result, and a check ("you should see X").
- For exercises and labs, record the task, your solution, and whether it worked. A solution you did
  not verify is marked "untested".

## 6. Synthesis across the course

After the lessons:

1. Cluster lessons by topic, not by order.
2. Write the topic once, in `everything-learned.md`, linking to lesson notes for evidence.
3. Build the mental model: what are the three or four big ideas that make the rest predictable?
4. Build the decision guide: "if you need X, use Y, because Z".
5. Collect the instructor's repeated advice - repetition signals what matters.
6. List knowledge gaps honestly: what the course skipped, what was shown but not explained, what you
   could not access.

## 7. Quality checks before you finish

- Can another agent perform the course's main task from `practical-procedures.md` alone?
- Does every claim have a source (lesson number, timestamp, or "instructor statement")?
- Are all three completion counts correct and separate?
- Are the conflicts between lessons recorded?
- Is anything copied verbatim for more than a sentence? If yes, rewrite or quote it properly.

## 8. Keep the run cheap

- One lesson per pass, notes written immediately.
- Do not re-read the whole library every lesson: read the index, then only the files you need.
- Reuse the templates; do not invent a new structure per lesson.
- When a lesson is tangential, write short notes and say why they are short.
