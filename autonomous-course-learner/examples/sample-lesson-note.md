# Lesson notes: Filtering a report

- **Course:** Sample course for testing (fictional)
- **Module:** 1. Report controls
- **Order:** 01
- **Source:** `examples/sample-transcript.vtt` (own test material, MIT)
- **Duration:** 1:04
- **Accessed:** 2026-12-11
- **Sources used:** captions (VTT)
- **Status:** processed

> This is the test output used in `TESTS.md`. It shows the depth expected by
> `references/learning-methodology.md`: the transcript is 158 words, the note explains the topic in
> the agent's own words and adds the decision rule and the mistake that the transcript only names.

## Objectives

- Add a filter control to a report page and set its scope.
- Choose between a filter and a highlight for a given goal.
- Check that a page filter reaches every chart on the page.

## Explanation

A filter is applied before the chart is built. The removed rows never reach the calculation, so the
totals and averages change to describe only the kept rows. A highlight works the other way: all rows
stay in the calculation and the colours show the selected group, so totals still cover everything.
That difference is the whole lesson: **filter = different data, highlight = same data, different
colour**.

The control itself is an object on the page, not a property of one chart. You insert it, bind it to
a field, give it a name a reader understands, and set its scope. Scope is the trap: a control placed
for one chart affects only that chart, while a control bound to the page affects every chart on the
page. The instructor's example shows scorecards at the top of the page still showing all regions
after a chart-level filter was added, which looks like a bug but is the expected result of the wrong
scope.

## Important concepts

| Concept | Meaning | Why it matters |
| --- | --- | --- |
| Filter | Removes rows before aggregation | Changes totals, averages and counts |
| Highlight | Keeps all rows, dims the rest | Keeps totals, shows comparison |
| Scope | The set of charts a control affects | The most common cause of "wrong numbers" |
| Control name | The reader-facing label | Makes the report self-explaining |

## Terminology

- **Filter control** - a page object bound to a field that limits the rows used by the charts in its
  scope.
- **Scope** (page / chart) - how far a control's effect reaches.
- **Highlight** - visual emphasis without removing data from the calculation.

## Step-by-step procedure

1. Open the **Insert** menu.
2. Choose **Filter control**.
3. Choose the field to filter on (for example `Region`).
4. Rename the control so it states its purpose ("Region", not "Filter 1").
5. Place it on the page, not inside a single chart.
6. Set the scope to the whole page.
7. Check the total row: it must equal the sum of the visible groups.
8. To compare instead of exclude, change the control to a highlight.

Expected result: every chart in scope shows the same subset, and the total row matches the visible
values.

## Examples

- Instructor demo: a chart-level region filter left the scorecards unfiltered. (00:00:34)
- Fix demo: the same control moved to the page, scope set to page, and all charts updated. (00:00:41)

## Instructor recommendations

- Always name a control for the reader, never leave "Filter 1".
- Decide first whether the goal is to exclude data (filter) or to compare (highlight).

## Common mistakes

| Mistake | Symptom | Fix |
| --- | --- | --- |
| Filter added to a chart instead of the page | Scorecards and other charts ignore the selection | Put the control on the page and set the scope to page |
| Unnamed control | Report is hard to read; scope is unclear | Rename it to the field or the purpose |
| Filtering when the goal was comparison | Totals disappear, the comparison is lost | Use a highlight instead |

## Key takeaways

- A filter changes the data; a highlight only changes the colour.
- Scope decides which charts a control affects, and that is the usual root cause of wrong totals.
- Name every control for the reader.

## Questions and answers

- **Q:** Why do the scorecards still show all regions after adding a filter?
  **A:** The control was bound to one chart. Set the scope to the page.
- **Q:** Do highlights change totals?
  **A:** No. All rows stay in the calculation.

## Timestamps

| Time | What happens |
| --- | --- |
| 00:00 | Lesson start, filter versus remove rows |
| 00:13 | Filter compared with highlight |
| 00:20 | Inserting a filter control |
| 00:34 | The scope mistake shown |
| 00:41 | Page-level fix |
| 00:56 | Exercise brief |

## References

- Sample transcript: `examples/sample-transcript.vtt`

## What I can now do

Add a page-scoped filter control to a report and explain when a highlight is the better choice.

## Gaps

The transcript does not show the exact dialog labels for scope, so step 6 is written generically.
