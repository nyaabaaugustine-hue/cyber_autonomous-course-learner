# Signed-in course sessions

For courses the user owns or is enrolled in, when the host has no logged-in browser it can share.
The user signs in; the skill only reuses the resulting session.

## Hard rules

- Never ask for, read, type, log or store a password or one-time code.
- No stealth plugins, fingerprint spoofing, CAPTCHA solving or other bot-detection evasion.
- Only the user's own account and enrolled courses.
- Human pace: one page at a time, never parallel.

## Commands

Run from the skill folder. Needs `pip install playwright` and `playwright install chromium`.

```
python scripts/login_session.py login  --site NAME --url LOGIN_URL
python scripts/login_session.py open   --site NAME --url LESSON_URL --out page.txt
python scripts/login_session.py logout --site NAME
```

- `login` opens a visible browser. It must be run by the user in their own terminal; they sign in
  and press Enter.
- `open` loads one page with the saved session. `--out` saves the visible text to a new file;
  `--keep-open` leaves the window up until Enter is pressed. Save page text outside the repository
  and delete it once the notes are written.
- `logout` deletes the local session. Signing out on the site also revokes it.

To drive the same session from another Playwright script, use
`browser.new_context(storage_state=".sessions/NAME.json")`. Never print or copy that file.

## The session file

`.sessions/NAME.json` holds live login cookies. Anyone with the file may be able to use the account.
It is git-ignored: never commit, upload or paste it. Sessions expire; when one does, ask the user to
run `login` again. Some sites keep sign-in state outside cookies and local storage, so reuse can fail
for them.

## When a site blocks automation

A CAPTCHA loop, "browser not secure" message, 403 or 429 means stop. Do not retry in another way.
Fall back, in order:

1. An official export, download or API.
2. Transcripts or notes the user pastes.
3. A screen recording the user makes, if the site's terms allow it.
