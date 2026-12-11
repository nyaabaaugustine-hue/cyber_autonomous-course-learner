#!/usr/bin/env node
/**
 * initialize-library.js
 *
 * Creates or extends an AI-Knowledge-Library folder for one course.
 * Idempotent: existing files are never overwritten unless --force-skeleton is given, and then only
 * the empty skeleton files (never lesson notes, metadata or progress).
 *
 * Usage:
 *   node scripts/initialize-library.js --course "Google Looker Studio" \
 *     --provider "Example Academy" --source "https://example.com/course" \
 *     [--subject "Analytics"] [--slug custom-slug] [--library "D:/AI-Knowledge-Library"] [--json]
 *
 * Library location: --library, else $ACL_LIBRARY_DIR, else ~/AI-Knowledge-Library.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { parseArgs, hasValue, slugify, resolveLibrary, readJson, writeJson } = require('./_common');

const SKILL_DIR = path.resolve(__dirname, '..');
const TEMPLATE_DIR = path.join(SKILL_DIR, 'templates');
const INDEX_START = '<!-- ACL-INDEX:START -->';
const INDEX_END = '<!-- ACL-INDEX:END -->';

function indexContent() {
  return [
    '# Master Learning Index',
    '',
    'Knowledge acquired by agents using the `autonomous-course-learner` skill.',
    'One row per course. Keep the markers: `scripts/update-index.js` writes between them.',
    '',
    INDEX_START,
    '| Course | Subject | Source | Status | Date processed | Key capabilities | Folder |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    INDEX_END,
    '',
  ].join('\n');
}

function writeIfMissing(file, content) {
  if (fs.existsSync(file)) return 'kept';
  fs.writeFileSync(file, content, 'utf8');
  return 'created';
}

/** Fill the placeholders this script knows; leave the rest for the agent to fill later. */
function fillTemplate(text, values) {
  return text.replace(/\{\{(\w+)\}\}/g, (whole, key) => (Object.prototype.hasOwnProperty.call(values, key) && values[key] ? values[key] : whole));
}

function skeleton(meta) {
  return {
    'everything-learned.md': `# ${meta.course}: everything learned\n\nKnowledge organised by topic, not by lesson order. Each section links to the lesson note that\nsupports it.\n\n## Big ideas\n\n_To be written during Phase 4._\n\n## Topics\n\n_To be written during Phase 4._\n\n## Conflicts between lessons\n\n_None recorded._\n\n## Knowledge gaps\n\n_To be written during Phase 4._\n`,
    'key-concepts.md': `# ${meta.course}: key concepts\n\n| Concept | Meaning | Why it matters | Lesson |\n| --- | --- | --- | --- |\n| _None yet_ | | | |\n\n## Terminology\n\n- _None yet_\n`,
    'practical-procedures.md': `# ${meta.course}: practical procedures\n\nRepeatable recipes. Format: task, inputs, steps, expected result, check.\n\n## Task: _add the first procedure here_\n\n- **Inputs:**\n- **Steps:**\n  1. _step_\n- **Expected result:**\n- **Check:**\n`,
    'exercises.md': `# ${meta.course}: exercises\n\n| Exercise | Lesson | Task | Solution | Verified |\n| --- | --- | --- | --- | --- |\n| _None yet_ | | | | |\n`,
    'assessment.md': `# ${meta.course}: assessment\n\nSelf-check questions a later agent can use to test itself.\n\n1. _Question_\n   <details><summary>Answer</summary>_Answer, with lesson reference_</details>\n`,
  };
}

function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    console.log('Usage: node scripts/initialize-library.js --course "Name" [--provider P] [--source URL] [--subject S] [--slug SLUG] [--library DIR] [--force-skeleton] [--json]');
    return;
  }
  if (!hasValue(args.course)) {
    console.error('ERROR: --course "Course name" is required.');
    process.exit(2);
  }

  const course = String(args.course);
  const provider = hasValue(args.provider) ? String(args.provider) : '';
  const source = hasValue(args.source) ? String(args.source) : '';
  const subject = hasValue(args.subject) ? String(args.subject) : '';

  const library = resolveLibrary(args.library);
  const slug = slugify(hasValue(args.slug) ? args.slug : course, 'course');
  const courseDir = path.join(library, 'courses', slug);
  const notesDir = path.join(courseDir, 'lesson-notes');
  const metaPath = path.join(courseDir, 'metadata.json');
  const progressPath = path.join(courseDir, 'progress.json');
  const created = [];
  const kept = [];
  const notes = [];

  // Refuse to merge two different courses into one folder.
  const existing = readJson(metaPath, null);
  if (existing && existing.course && existing.course.trim().toLowerCase() !== course.trim().toLowerCase()) {
    console.error(`ERROR: ${courseDir} already holds a different course ("${existing.course}").`);
    console.error('Pick another folder name with --slug, or use the exact same course title to extend it.');
    process.exit(3);
  }

  fs.mkdirSync(notesDir, { recursive: true });
  fs.mkdirSync(path.join(courseDir, 'assets'), { recursive: true });

  const indexPath = path.join(library, 'MASTER-LEARNING-INDEX.md');
  (writeIfMissing(indexPath, indexContent()) === 'created' ? created : kept).push(indexPath);

  if (!existing) {
    const meta = {
      course,
      provider,
      source_url: source,
      slug,
      subject,
      status: 'in-progress',
      started_at: new Date().toISOString(),
      date_processed: null,
      library_folder: `courses/${slug}`,
      counts: { total: 0, processed: 0, partial: 0, inaccessible: 0, not_completed: 0, pending: 0, in_progress: 0 },
      key_capabilities: [],
      history: [],
      notes: '',
    };
    writeJson(metaPath, meta);
    created.push(metaPath);
  } else {
    kept.push(metaPath);
    // Same course, new URL: treat it as a new version and keep the old one in the history.
    if (source && existing.source_url && existing.source_url !== source) {
      existing.history = Array.isArray(existing.history) ? existing.history : [];
      if (!existing.history.some((h) => h && h.source_url === source)) {
        existing.history.push({ source_url: source, seen_at: new Date().toISOString() });
        writeJson(metaPath, existing);
        notes.push(`Same course title with a different source URL: recorded in metadata.json history (kept ${existing.source_url} as primary).`);
      }
    } else if (source && !existing.source_url) {
      existing.source_url = source;
      writeJson(metaPath, existing);
    }
  }

  if (!fs.existsSync(progressPath)) {
    writeJson(progressPath, { slug, updated_at: new Date().toISOString(), last_lesson: null, backend: null, curriculum: [], lessons: {} });
    created.push(progressPath);
  } else {
    kept.push(progressPath);
  }

  const meta = readJson(metaPath, null);
  const values = {
    course_name: meta.course,
    slug,
    provider: meta.provider,
    course_url: meta.source_url,
    subject: meta.subject,
  };

  for (const [name, content] of Object.entries(skeleton(meta))) {
    const target = path.join(courseDir, name);
    if (args['force-skeleton'] && fs.existsSync(target)) {
      fs.writeFileSync(target, content, 'utf8');
      created.push(target);
    } else {
      (writeIfMissing(target, content) === 'created' ? created : kept).push(target);
    }
  }

  for (const [templateName, outName] of [['course-summary.md', 'course-summary.md'], ['completion-report.md', 'completion-report.md']]) {
    const tpl = path.join(TEMPLATE_DIR, templateName);
    const target = path.join(courseDir, outName);
    const text = fs.existsSync(tpl) ? fillTemplate(fs.readFileSync(tpl, 'utf8'), values) : `# ${meta.course}: ${outName.replace('.md', '').replace('-', ' ')}\n`;
    (writeIfMissing(target, text) === 'created' ? created : kept).push(target);
  }

  const summary = {
    ok: true,
    library,
    slug,
    courseDir,
    lessonNotesDir: notesDir,
    index: indexPath,
    created: created.length,
    kept: kept.length,
    createdFiles: created,
    keptFiles: kept,
    notes,
  };

  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  console.log(`Library:     ${library}`);
  console.log(`Course dir:  ${courseDir}`);
  console.log(`Created:     ${created.length} file(s)`);
  console.log(`Kept as-is:  ${kept.length} file(s)`);
  for (const note of notes) console.log(`Note:        ${note}`);
  console.log('');
  console.log('Next: read progress.json if it has lessons, then start Phase 2 (map the curriculum).');
}

try {
  run();
} catch (err) {
  console.error(`ERROR: ${err && err.message ? err.message : err}`);
  process.exit(1);
}
