#!/usr/bin/env node
/**
 * update-index.js
 *
 * Two jobs, both safe to repeat:
 *   1. Record one lesson in progress.json and refresh the counts in metadata.json.
 *   2. Upsert this course's single row in MASTER-LEARNING-INDEX.md.
 * Other courses are never modified.
 *
 * Lesson mode (needs --lesson AND --lesson-status; there is no default status):
 *   node scripts/update-index.js --course-dir <lib>/courses/<slug> \
 *     --lesson "03-connecting-data-sources" --lesson-status processed \
 *     [--note-file lesson-notes/03-connecting-data-sources.md] [--reason "..."] \
 *     [--missing "..."] [--sources captions,screenshot]
 *
 * Index mode:
 *   node scripts/update-index.js --course-dir <lib>/courses/<slug> \
 *     --status complete --date 2026-01-31 --capabilities "A; B; C"
 *
 * Common: --library DIR, --slug NAME (instead of --course-dir), --json, --help
 *
 * In lesson mode `--status` is rejected on purpose: it is the COURSE status flag, and mixing the two
 * used to record unfinished lessons as processed.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { parseArgs, hasValue, resolvePath, slugify, resolveLibrary, readJson, writeJson } = require('./_common');

const START = '<!-- ACL-INDEX:START -->';
const END = '<!-- ACL-INDEX:END -->';
const HEADER = '| Course | Subject | Source | Status | Date processed | Key capabilities | Folder |';
const DIVIDER = '| --- | --- | --- | --- | --- | --- | --- |';
const LESSON_STATUSES = ['pending', 'in-progress', 'processed', 'partial', 'inaccessible', 'not-completed'];
const COURSE_STATUSES = ['in-progress', 'complete', 'partial', 'abandoned'];

function fail(message, code) {
  console.error(`ERROR: ${message}`);
  process.exit(code || 2);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function cell(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function ensureIndex(file) {
  if (fs.existsSync(file)) return;
  fs.writeFileSync(
    file,
    [
      '# Master Learning Index',
      '',
      'Knowledge acquired by agents using the `autonomous-course-learner` skill.',
      'One row per course. Keep the markers: `scripts/update-index.js` writes between them.',
      '',
      START,
      HEADER,
      DIVIDER,
      END,
      '',
    ].join('\n'),
    'utf8'
  );
}

function upsertRow(indexFile, row, folderPath) {
  const text = fs.readFileSync(indexFile, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === START);
  const end = lines.findIndex((line) => line.trim() === END);

  if (start === -1 || end === -1 || end < start) {
    // Markers missing or damaged: keep all existing content and append a fresh managed block.
    const out = text.replace(/\s*$/, '') + eol + eol + [START, HEADER, DIVIDER, row, END, ''].join(eol);
    fs.writeFileSync(indexFile, out, 'utf8');
    return { action: 'created-block' };
  }

  let rows = lines.slice(start + 1, end).filter((line) => line.trim().startsWith('|'));
  if (rows.length >= 2 && /^\|\s*Course\s*\|/i.test(rows[0]) && /^\|\s*:?-/.test(rows[1])) {
    rows = rows.slice(2);
  }

  const marker = '`' + folderPath + '`';
  let action = 'appended';
  let matched = false;
  const updated = rows.map((line) => {
    if (!matched && line.includes(marker)) {
      matched = true;
      action = 'updated';
      return row;
    }
    return line;
  });
  if (!matched) updated.push(row);

  const rebuilt = [...lines.slice(0, start + 1), HEADER, DIVIDER, ...updated, ...lines.slice(end)].join(eol);
  fs.writeFileSync(indexFile, rebuilt, 'utf8');
  return { action };
}

/**
 * Honest counts. `total` is the larger of the curriculum length and the number of lessons that have
 * an entry. Lessons that are in the curriculum but have no entry yet count as `pending`, so the
 * statuses always add up to `total`.
 */
function recomputeCounts(progress) {
  const lessons = progress.lessons || {};
  const entries = Object.values(lessons);
  const curriculumLength = Array.isArray(progress.curriculum) ? progress.curriculum.length : 0;
  const total = Math.max(curriculumLength, entries.length);

  const counts = { total, processed: 0, partial: 0, inaccessible: 0, not_completed: 0, pending: 0, in_progress: 0 };
  for (const entry of entries) {
    const status = entry && entry.status;
    if (status === 'processed') counts.processed += 1;
    else if (status === 'partial') counts.partial += 1;
    else if (status === 'inaccessible') counts.inaccessible += 1;
    else if (status === 'not-completed') counts.not_completed += 1;
    else if (status === 'in-progress') counts.in_progress += 1;
    else counts.pending += 1;
  }
  counts.pending += Math.max(0, total - entries.length);
  return counts;
}

function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    console.log('Usage:');
    console.log('  Lesson: node scripts/update-index.js --course-dir DIR --lesson ID --lesson-status STATUS [--note-file F] [--reason R] [--missing M] [--sources a,b]');
    console.log(`          STATUS is one of: ${LESSON_STATUSES.join(', ')}`);
    console.log('  Index:  node scripts/update-index.js --course-dir DIR --status complete|partial|in-progress|abandoned [--date YYYY-MM-DD] [--capabilities "A; B"] [--allow-unverified]');
    console.log('  Common: [--library DIR] [--slug NAME] [--json]');
    return;
  }

  const library = resolveLibrary(args.library);
  const indexPath = path.join(library, 'MASTER-LEARNING-INDEX.md');

  let courseDir = hasValue(args['course-dir']) ? resolvePath(args['course-dir']) : null;
  if (!courseDir && hasValue(args.slug)) courseDir = path.join(library, 'courses', slugify(args.slug, 'course'));
  if (!courseDir) fail('give --course-dir (or --slug, optionally with --library).');

  const metaPath = path.join(courseDir, 'metadata.json');
  const progressPath = path.join(courseDir, 'progress.json');
  const meta = readJson(metaPath, null);
  if (!meta) fail(`${metaPath} not found. Run scripts/initialize-library.js first.`);
  const progress = readJson(progressPath, { slug: meta.slug, curriculum: [], lessons: {} });
  if (!progress.lessons || typeof progress.lessons !== 'object') progress.lessons = {};

  // --- Lesson mode -------------------------------------------------------
  if (hasValue(args.lesson)) {
    if (!hasValue(args['lesson-status'])) {
      const hint = hasValue(args.status) ? ' You passed --status, which is the COURSE status flag and is ignored here.' : '';
      fail(`lesson mode needs --lesson-status (${LESSON_STATUSES.join(' | ')}). There is no default.${hint}`);
    }
    if (hasValue(args.status)) fail('use --lesson-status in lesson mode. --status is only for index mode.');

    const lessonId = String(args.lesson);
    const status = String(args['lesson-status']);
    if (!LESSON_STATUSES.includes(status)) fail(`--lesson-status must be one of ${LESSON_STATUSES.join(', ')}`);
    if ((status === 'inaccessible' || status === 'not-completed') && !hasValue(args.reason)) {
      fail(`--reason is required for "${status}" so the report can say why.`);
    }
    if (status === 'partial' && !hasValue(args.missing)) {
      fail('--missing is required for "partial" so the report can say what is missing.');
    }

    const entry = Object.assign({}, progress.lessons[lessonId] || {}, { status, updated_at: new Date().toISOString() });
    if (hasValue(args['note-file'])) entry.note_file = String(args['note-file']);
    if (hasValue(args.reason)) entry.reason = String(args.reason);
    if (hasValue(args.missing)) entry.missing = String(args.missing);
    if (hasValue(args.sources)) entry.sources = String(args.sources).split(',').map((s) => s.trim()).filter(Boolean);
    if (status === 'processed') {
      delete entry.reason;
      delete entry.missing;
    }
    progress.lessons[lessonId] = entry;
    progress.last_lesson = lessonId;
    progress.updated_at = new Date().toISOString();
    writeJson(progressPath, progress);

    meta.counts = recomputeCounts(progress);
    writeJson(metaPath, meta);

    const out = { ok: true, mode: 'lesson', lesson: lessonId, status, counts: meta.counts, progress: progressPath };
    if (args.json) console.log(JSON.stringify(out, null, 2));
    else {
      console.log(`Lesson "${lessonId}" -> ${status}`);
      console.log(`Counts: ${JSON.stringify(meta.counts)}`);
      console.log('Index row not changed. Use index mode when the course finishes.');
    }
    return;
  }

  // --- Index mode --------------------------------------------------------
  const status = hasValue(args.status) ? String(args.status) : meta.status || 'in-progress';
  if (!COURSE_STATUSES.includes(status)) fail(`--status must be one of ${COURSE_STATUSES.join(', ')}`);

  const counts = recomputeCounts(progress);
  const unfinished = counts.partial + counts.inaccessible + counts.not_completed + counts.pending + counts.in_progress;
  if (status === 'complete' && !args['allow-unverified'] && (counts.total === 0 || unfinished > 0)) {
    fail(
      `cannot mark the course "complete": ${JSON.stringify(counts)}. ` +
        'Every lesson must be processed. Use --status partial, or fix progress.json. ' +
        '(--allow-unverified overrides this and should only be used when progress.json is known to be incomplete.)',
      3
    );
  }

  if (hasValue(args.date) && !/^\d{4}-\d{2}-\d{2}$/.test(String(args.date))) fail('--date must look like 2026-01-31');
  const date = hasValue(args.date)
    ? String(args.date)
    : status === 'complete' || status === 'partial'
      ? today()
      : meta.date_processed || '';
  const capabilities = hasValue(args.capabilities)
    ? String(args.capabilities)
    : Array.isArray(meta.key_capabilities)
      ? meta.key_capabilities.join('; ')
      : '';

  if (hasValue(args.course)) meta.course = String(args.course);
  if (hasValue(args['source-url'])) meta.source_url = String(args['source-url']);
  if (hasValue(args.subject)) meta.subject = String(args.subject);
  if (hasValue(args.provider)) meta.provider = String(args.provider);

  meta.status = status;
  if (date) meta.date_processed = date;
  if (capabilities) meta.key_capabilities = capabilities.split(';').map((s) => s.trim()).filter(Boolean);
  meta.counts = counts;
  writeJson(metaPath, meta);

  fs.mkdirSync(library, { recursive: true });
  ensureIndex(indexPath);
  const folderPath = `courses/${meta.slug}/`;
  const row = `| ${cell(meta.course)} | ${cell(meta.subject)} | ${cell(meta.provider || meta.source_url)} | ${cell(status)} | ${cell(date || '-')} | ${cell(capabilities || 'see course folder')} | \`${folderPath}\` |`;
  const result = upsertRow(indexPath, row, folderPath);

  const out = { ok: true, mode: 'index', action: result.action, row, index: indexPath, counts, library };
  if (args.json) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`Index ${result.action}: ${folderPath}`);
    console.log(`Status: ${status}${date ? ` (${date})` : ''}`);
    console.log(`Counts: ${JSON.stringify(counts)}`);
    console.log(`Index file: ${indexPath}`);
  }
}

try {
  run();
} catch (err) {
  console.error(`ERROR: ${err && err.message ? err.message : err}`);
  process.exit(1);
}
