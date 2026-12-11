# Changelog

## 1.1.0

Breaking change for anyone with old commands: in lesson mode `update-index.js` now needs
`--lesson-status` (there is no default) and rejects `--status`.

### Fixed
- Lessons could be recorded as `processed` by mistake: `SKILL.md` said `--status`, the script read
  `--lesson-status` and defaulted to `processed`.
- `~` in paths was passed literally on Windows shells and created a folder named `~`.
- Lesson counts now add up to `total`: curriculum items without an entry are counted as `pending`.
- Course titles with no Latin letters all became the slug `course`; they now get a hash suffix, and
  two different courses can no longer share a folder.
- A corrupt `progress.json` or `metadata.json` was silently replaced; it now stops with an error.
- `--status complete` is refused unless every lesson is `processed`.
- `{{slug}}` was left unfilled in `course-summary.md`.
- `browser-diagnostics.js` did not close its browser context, and matched buttons such as "Account"
  as caption controls.
- The README referenced `install.ps1`, `install.sh` and `TESTS.md`, which did not exist.

### Added
- `install.ps1`, `install.sh`, `TESTS.md`, `CHANGELOG.md`, `.gitignore`, `.gitattributes`.
- `scripts/_common.js`: one implementation of argument parsing, `~` expansion, slugs, library
  resolution and safe JSON reads and writes.
- `tests/scripts.test.js`, runnable with `node --test tests/scripts.test.js`.
- A "Where commands run" section in `SKILL.md` (script paths are relative to the skill folder).

### Changed
- One library resolution order everywhere: `--library`, `ACL_LIBRARY_DIR`, `~/AI-Knowledge-Library`.
  The sibling-folder option was removed.
- Audio transcription only when the platform itself offers the audio; removed the "platform API
  endpoint" step.
- The `faster-whisper` example is now a Python snippet (it is a library, not a command).
- Persistent browser profiles should be dedicated folders, not the everyday Chrome profile.
- Curriculum entries carry an `id` that is also the lesson key and note file name.

## 1.0.0

Initial release.
