#!/usr/bin/env node
/**
 * update-index.js
 *
 * Two jobs, both safe to repeat:
 *   1. Record one lesson in progress.json and refresh metadata.json counts.
 *   2. Upsert this course's single row in MASTER-LEARNING-INDEX.md.
 * Other courses are never modified.
 *
 * Lesson mode:
 *   node scripts/update-index.js --course-dir <lib>/courses/<slug> \
 *     --lesson "03-connecting-data-sources" --lesson-status processed \
 *     [--note-file lesson-notes/03-connecting-data-sources.md] [--reason "..." ] [--sources captions,screenshot]
 *
 * Index mode:
 *   node scripts/update-index.js --course-dir <lib>/courses/<slug> \
 *     --status complete --date 2026-01-31 --capabilities "A; B; C"
 *
 * Common: --library DIR (inferred from --course-dir), --json, --help
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const START = '<!-- ACL-INDEX:START -->';
const END = '<!-- ACL-INDEX:END -->';
const HEADER = '| Course | Subject | Source | Status | Date processed | Key capabilities | Folder |';
const DIVIDER = '| --- | --- | --- | --- | --- | --- | --- |';
const LESSON_STATUSES = ['pending', 'in-progress', 'processed', 'partial', 'inaccessible', 'not-completed'];

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function slugify(value, fallback) {
  const slug = String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return slug || fallback;
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', 'utf8');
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

function resolveLibrary(explicit) {
  if (explicit && explicit !== true) return path.resolve(String(explicit));
  if (process.env.ACL_LIBRARY_DIR) return path.resolve(process.env.ACL_LIBRARY_DIR);
  const besideSkill = path.join(path.dirname(path.resolve(__dirname, '..')), 'AI-Knowledge-Library');
  if (fs.existsSync(path.join(besideSkill, 'MASTER-LEARNING-INDEX.md'))) return besideSkill;
  return path.join(os.homedir(), 'AI-Knowledge-Library');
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
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trim() === START);
  const end = lines.findIndex((line) => line.trim() === END);

  const block = [START, HEADER, DIVIDER];
  let existingRows = [];
  let tail = [];

  if (start === -1 || end === -1 || end < start) {
    // Malformed index: keep the old content, append a managed block at the end.
    tail = [''];
    const out = text.replace(/\s*$/, '') + '\n\n' + [...block, row, END, ''].join('\n');
    fs.writeFileSync(indexFile, out, 'utf8');
    return { action: 'created-block' };
  }

  const inner = lines.slice(start + 1, end);
  const dataRows = inner.filter((line) => line.trim().startsWith('|'));
  const headerRows = dataRows.slice(0, 2); // header + divider, if present
  existingRows = dataRows.slice(2);

  let action = 'appended';
  let matched = false;
  const updated = existingRows.map((line) => {
    if (matched) return line;
    if (line.replace(/\s+/g, ' ').includes('`' + folderPath + '`') || line.includes(folderPath)) {
      matched = true;
      action = 'updated';
      return row;
    }
    return line;
  });
  if (!matched) updated.push(row);

  const rebuilt = [
    ...lines.slice(0, start + 1),
    ...(headerRows.length === 2 ? headerRows : [HEADER, DIVIDER]),
    ...updated,
    ...lines.slice(end),
  ].join('\n');
  fs.writeFileSync(indexFile, rebuilt, 'utf8');
  return { action };
}

function recomputeCounts(progress) {
  const lessons = progress.lessons || {};
  const counts = { total: Object.keys(lessons).length, processed: 0, partial: 0, inaccessible: 0, not_completed: 0, pending: 0, in_progress: 0 };
  for (const entry of Object.values(lessons)) {
    const status = entry && entry.status;
    if (status === 'processed') counts.processed += 1;
    else if (status === 'partial') counts.partial += 1;
    else if (status === 'inaccessible') counts.inaccessible += 1;
    else if (status === 'not-completed') counts.not_completed += 1;
    else if (status === 'in-progress') counts.in_progress += 1;
    else counts.pending += 1;
  }
  if (Array.isArray(progress.curriculum) && progress.curriculum.length > counts.total) {
    counts.total = progress.curriculum.length;
  }
  return counts;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    console.log('Usage: node scripts/update-index.js --course-dir DIR [--lesson ID --lesson-status STATUS] [--status complete --date YYYY-MM-DD --capabilities "A; B"] [--json]');
    return;
  }

  const library = resolveLibrary(args.library);
  const indexPath = path.join(library, 'MASTER-LEARNING-INDEX.md');
  fs.mkdirSync(library, { recursive: true });

  let courseDir = args['course-dir'] && args['course-dir'] !== true ? path.resolve(String(args['course-dir'])) : null;
  if (!courseDir && args.slug) courseDir = path.join(library, 'courses', slugify(args.slug, 'course'));
  if (!courseDir) {
    console.error('ERROR: give --course-dir (or --library with --slug).');
    process.exit(2);
  }

  const metaPath = path.join(courseDir, 'metadata.json');
  const progressPath = path.join(courseDir, 'progress.json');
  const meta = readJson(metaPath, null);
  if (!meta) {
    console.error(`ERROR: ${metaPath} not found. Run scripts/initialize-library.js first.`);
    process.exit(2);
  }
  const progress = readJson(progressPath, { slug: meta.slug, curriculum: [], lessons: {} });

  // --- Lesson mode -------------------------------------------------------
  if (args.lesson && args.lesson !== true) {
    const lessonId = String(args.lesson);
    const status = String(args['lesson-status'] || 'processed');
    if (!LESSON_STATUSES.includes(status)) {
      console.error(`ERROR: --lesson-status must be one of ${LESSON_STATUSES.join(', ')}`);
      process.exit(2);
    }
    const entry = Object.assign({}, progress.lessons[lessonId] || {}, {
      status,
      updated_at: new Date().toISOString(),
    });
    if (args['note-file'] && args['note-file'] !== true) entry.note_file = String(args['note-file']);
    if (args.reason && args.reason !== true) entry.reason = String(args.reason);
    if (args.sources && args.sources !== true) entry.sources = String(args.sources).split(',').map((s) => s.trim()).filter(Boolean);
    if (args.missing && args.missing !== true) entry.missing = String(args.missing);
    progress.lessons[lessonId] = entry;
    progress.last_lesson = lessonId;
    progress.updated_at = new Date().toISOString();

    writeJson(progressPath, progress);
    meta.counts = recomputeCounts(progress);
    meta.notes = meta.notes || '';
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
  ensureIndex(indexPath);

  const status = args.status && args.status !== true ? String(args.status) : meta.status || 'in-progress';
  const date = args.date && args.date !== true ? String(args.date) : status === 'complete' || status === 'partial' ? today() : meta.date_processed || '';
  const capabilities = args.capabilities && args.capabilities !== true
    ? String(args.capabilities)
    : Array.isArray(meta.key_capabilities) ? meta.key_capabilities.join('; ') : '';

  if (args.course && args.course !== true) meta.course = String(args.course);
  if (args['source-url'] && args['source-url'] !== true) meta.source_url = String(args['source-url']);
  if (args.subject && args.subject !== true) meta.subject = String(args.subject);
  if (args.provider && args.provider !== true) meta.provider = String(args.provider);

  meta.status = status;
  if (date) meta.date_processed = date;
  if (capabilities) {
    meta.key_capabilities = capabilities.split(';').map((s) => s.trim()).filter(Boolean);
  }
  const counts = recomputeCounts(progress);
  if (Array.isArray(meta.counts) === false) meta.counts = Object.assign({}, meta.counts, counts);
  writeJson(metaPath, meta);

  const folderPath = `courses/${meta.slug}/`;
  const row = `| ${cell(meta.course)} | ${cell(meta.subject)} | ${cell(meta.provider || meta.source_url)} | ${cell(status)} | ${cell(date || '-')} | ${cell(capabilities || 'see course folder')} | \`${folderPath}\` |`;
  const result = upsertRow(indexPath, row, folderPath);

  const out = { ok: true, mode: 'index', action: result.action, row: row.replace(/\|/g, '|'), index: indexPath, counts, library };
  if (args.json) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`Index ${result.action}: ${folderPath}`);
    console.log(`Status: ${status}${date ? ` (${date})` : ''}`);
    console.log(`Index file: ${indexPath}`);
  }
}

main();
