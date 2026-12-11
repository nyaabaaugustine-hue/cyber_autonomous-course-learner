# Browser automation for course sites

Read this before Phase 2. The goal is a reliable, resumable browser session that the host agent
controls, on a course site that may change its layout at any time.

## 1. Pick a backend

Try in this order, keep the first that works, and remember which one you used so a resume uses the
same path.

| Backend | When to use | Typical call |
| --- | --- | --- |
| Browser MCP (Playwright MCP or similar) | Host provides it. Best default: stable snapshots, built-in screenshots | host tool, e.g. `browser_navigate`, `browser_snapshot`, `browser_click` |
| Playwright library | You can run scripts or the host has a code tool | `chromium.launch()`, `page.goto(url)` |
| Playwright CLI | Only shell access | `npx playwright screenshot --wait-for-timeout=3000 URL out.png` |
| Other (Puppeteer, Selenium, host browser tool) | Nothing else available | translate the same steps |

`scripts/browser-diagnostics.js` reports what exists. Run it once at the start of a run:

```
node scripts/browser-diagnostics.js --url <course-url> --screenshot lesson-1.png
```

## 2. Keep the user's session

Course sites usually need a login. Options, best first:

1. The host browser is already logged in - just navigate.
2. Launch with a **dedicated** persistent profile folder (not the user's everyday Chrome profile;
   recent Chrome versions restrict automation on the default profile and can lock it):
   `chromium.launchPersistentContext(userDataDir)`. Create a new folder for it, let the user log in
   once in the visible window, and reuse the folder on later runs.
3. Storage state file the user provides (`storageState` JSON). Treat it as a secret: never print it,
   never commit it.

Rules: never ask for a password, never type credentials into an untrusted page, never save cookies
into the knowledge library, and never share a session with another host or agent.

## 3. Page interaction patterns that survive redesigns

Prefer, in this order:

1. **Accessible names and roles** - `getByRole('button', { name: /next lesson/i })`.
2. **Visible text** - `getByText('Module 2')`.
3. **Stable attributes** - `[data-testid]`, `aria-label`, `href` patterns.
4. **Structural guesses last** - CSS classes with hashes break on every deploy.

For any list, read the DOM and extract a structured array (title, href, locked flag) instead of
clicking blind. One DOM read beats ten guessed clicks.

## 4. Course-specific moves

- **Collapse/expand:** many platforms hide lessons until the module is expanded. Click each module
  header, wait for the lesson count to grow, then read.
- **Iframe players:** check `page.frames()`; the player is often in a nested frame. Get the frame
  first, then look for `video`, `button[aria-label*="play"]`, `.vjs-*`, `.jw-*`.
- **Video elements:** read `duration`, `currentTime`, `paused`, `readyState`, `textTracks` via
  `video.evaluate(...)`. `textTracks[i].mode = 'showing'` makes the captions readable from the DOM.
- **Transcript panels:** look for buttons or tabs named "Transcript", "Notes", "Resources",
  "Subtitles", "CC". Some platforms expose a JSON endpoint behind that panel; only fetch endpoints
  the page itself calls, and only when the site permits it.
- **Completion detection:** a check mark, `aria-checked="true"`, "completed" label, progress bar
  value, or the "Next" button becoming enabled. Completion in the site's UI is not proof you learned
  the content - your own self-check decides that.
- **Quizzes and labs:** attempt only where the user's licence allows and the answers come from the
  course. Record scores honestly.
- **Multi-tab courses:** some open lessons in new tabs. Close each tab after its notes are saved to
  keep memory and context small.

## 5. Waiting and stability

- Wait for a condition, never a fixed sleep: `waitForSelector`, `waitForLoadState('networkidle')`
  with a cap, or "text contains lesson title".
- Cap every wait at 30 s, then treat it as a failure and apply the failure table in `SKILL.md`.
- After a click that changes the page, confirm the change (URL, title, or heading) before reading.
- Use small random waits (1-2 s) between pages. Do not open many lessons at once.

## 6. Capturing evidence

- Screenshot the lesson header, the key slide or demo, and any on-screen step list.
- Name files `lesson-<NN>-<what>.png` in the course folder's `assets/` subfolder, or keep screenshots
  outside the library if the platform's terms forbid storing its images. When in doubt, describe the
  screen in words instead of storing the frame.
- Read screenshots with vision to extract text and layout, then write that into the notes. Do not
  paste a screenshot where a written procedure belongs.

## 7. Recovery

- Store the last good URL with the lesson in `progress.json`. On any crash, reopen that URL.
- Use `browser.newContext()` for a clean retry if the page is corrupted; reuse the same
  `storageState` so the login survives.
- If the layout changed and selectors fail, re-inspect once, adapt, and record in the run log that
  the site changed.
- Close pages you no longer need. Long runs fail on memory more often than on logic.

## 8. Limits - always enforced

No paywall, DRM, login-wall, captcha or anti-bot bypass. No credential sharing. No download of paid
media unless the platform offers it to the user and permits it. No scraping at a rate a human would
not use. If the site blocks automation, stop, tell the user, and offer the manual path: they watch
and paste transcripts, you do the notes.
