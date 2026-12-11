#!/usr/bin/env node
/**
 * initialize-library.js
 *
 * Creates or extends an AI-Knowledge-Library folder for one course.
 * Idempotent: existing files are never overwritten unless --force-skeleton is given.
 *
 * Usage:
 *   node scripts/initialize-library.js --course "Google Looker Studio" \
 *     --provider "Example Academy" --source "https://example.com/course" \
 *     [--subject "Analytics"] [--library "D:/AI-Knowledge-Library"] [--json]
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const SKILL_DIR = path.resolve(__dirname, '..');
const TEMPLATE_DIR = path.join(SKILL_DIR, 'templates');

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

function resolveLibrary(explicit) {
  if (explicit && explicit !== true) return path.resolve(String(explicit));
  if (process.env.ACL_LIBRARY_DIR) return path.resolve(process.env.ACL_LIBRARY_DIR);
  const besideSkill = path.join(path.dirname(SKILL_DIR), 'AI-Knowledge-Library');
  const inHome = path.join(os.homedir(), 'AI-Knowledge-Library');
  if (fs.existsSync(path.join(besideSkill, 'MASTER-LEARNING-INDEX.md'))) return besideSkill;
  return inHome;
}

const INDEX_MARKERS = '<!-- ACL-INDEX:START -->';

function indexContent() {
  return [
    '# Master Learning Index',
    '',
    'Knowledge acquired by agents using the `autonomous-course-learner` skill.',
    'One row per course. Keep the markers: `scripts/update-index.js` writes between them.',
    '',
    INDEX_MARKERS,
    '| Course | Subject | Source | Status | Date processed | Key capabilities | Folder |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '<!-- ACL-INDEX:END -->',
    '',
  ].join('\n');
}

function writeIfMissing(file, content) {
  if (fs.existsSync(file)) return 'kept';
  fs.writeFileSync(file, content, 'utf8');
  return 'created';
}

function skeleton(meta) {
  return {
    'course-summary.md': null, // filled from template
    'everything-learned.md': `# ${meta.course}: everything learned\n\nKnowledge organised by topic, not by lesson order. Each section links to the lesson note that\nevidence it.\n\n## Big ideas\n\n_To be written during Phase 4._\n\n## Topics\n\n_To be written during Phase 4._\n\n## Conflicts between lessons\n\n_None recorded._\n\n## Knowledge gaps\n\n_To be written during Phase 4._\n`,
    'key-concepts.md': `# ${meta.course}: key concepts\n\n| Concept | Meaning | Why it matters | Lesson |\n| --- | --- | --- | --- |\n| _None yet_ | | | |\n\n## Terminology\n\n- _None yet_\n`,
    'practical-procedures.md': `# ${meta.course}: practical procedures\n\nRepeatable recipes. Format: task, inputs, steps, expected result, check.\n\n## Task: _add the first procedure here_\n\n- **Inputs:**\n- **Steps:**\n  1. _step_\n- **Expected result:**\n- **Check:**\n`,
    'exercises.md': `# ${meta.course}: exercises\n\n| Exercise | Lesson | Task | Solution | Verified |\n| --- | --- | --- | --- | --- |\n| _None yet_ | | | | |\n`,
    'assessment.md': `# ${meta.course}: assessment\n\nSelf-check questions a later agent can use to test itself.\n\n1. _Question_\n   <details><summary>Answer</summary>_Answer, with lesson reference_</details>\n`,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    console.log('Usage: node scripts/initialize-library.js --course "Name" [--provider P] [--source URL] [--subject S] [--library DIR] [--force-skeleton] [--json]');
    return;
  }
  if (!args.course || args.course === true) {
    console.error('ERROR: --course "Course name" is required.');
    process.exit(2);
  }

  const library = resolveLibrary(args.library);
  const slug = slugify(args['slug'] || args.course, 'course');
  const courseDir = path.join(library, 'courses', slug);
  const notesDir = path.join(courseDir, 'lesson-notes');
  const created = [];
  const kept = [];

  fs.mkdirSync(notesDir, { recursive: true });
  fs.mkdirSync(path.join(courseDir, 'assets'), { recursive: true });

  const indexPath = path.join(library, 'MASTER-LEARNING-INDEX.md');
  const indexResult = writeIfMissing(indexPath, indexContent());
  (indexResult === 'created' ? created : kept).push(indexPath);

  const metaPath = path.join(courseDir, 'metadata.json');
  if (!fs.existsSync(metaPath)) {
    const meta = {
      course: String(args.course),
      provider: args.provider && args.provider !== true ? String(args.provider) : '',
      source_url: args.source && args.source !== true ? String(args.source) : '',
      slug,
      subject: args.subject && args.subject !== true ? String(args.subject) : '',
      status: 'in-progress',
      started_at: new Date().toISOString(),
      date_processed: null,
      library_folder: `courses/${slug}`,
      counts: { total: 0, processed: 0, partial: 0, inaccessible: 0, not_completed: 0 },
      key_capabilities: [],
      notes: '',
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
    created.push(metaPath);
  } else {
    kept.push(metaPath);
  }

  const progressPath = path.join(courseDir, 'progress.json');
  if (!fs.existsSync(progressPath)) {
    fs.writeFileSync(
      progressPath,
      JSON.stringify({ slug, updated_at: new Date().toISOString(), last_lesson: null, backend: null, curriculum: [], lessons: {} }, null, 2) + '\n',
      'utf8'
    );
    created.push(progressPath);
  } else {
    kept.push(progressPath);
  }

  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const files = skeleton(meta);
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(courseDir, name);
    if (args['force-skeleton'] && fs.existsSync(target) && content) {
      fs.writeFileSync(target, content, 'utf8');
      created.push(target);
      continue;
    }
    if (name === 'course-summary.md') {
      const tpl = path.join(TEMPLATE_DIR, 'course-summary.md');
      const text = fs.existsSync(tpl)
        ? fs.readFileSync(tpl, 'utf8').replace(/\{\{course_name\}\}/g, meta.course)
        : `# ${meta.course}: course summary\n`;
      (writeIfMissing(target, text) === 'created' ? created : kept).push(target);
      continue;
    }
    (writeIfMissing(target, content) === 'created' ? created : kept).push(target);
  }

  const reportTpl = path.join(TEMPLATE_DIR, 'completion-report.md');
  const reportPath = path.join(courseDir, 'completion-report.md');
  const reportText = fs.existsSync(reportTpl)
    ? fs.readFileSync(reportTpl, 'utf8').replace(/\{\{course_name\}\}/g, meta.course).replace(/\{\{slug\}\}/g, slug)
    : `# Completion report: ${meta.course}\n`;
  (writeIfMissing(reportPath, reportText) === 'created' ? created : kept).push(reportPath);

  // Refresh lessons folder README-less; nothing to add there.

  const summary = {
    ok: true,
    library,
    courseDir,
    lessonNotesDir: notesDir,
    index: indexPath,
    created: created.length,
    kept: kept.length,
    createdFiles: created,
    keptFiles: kept,
  };

  if (args.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  console.log(`Library:     ${library}`);
  console.log(`Course dir:  ${courseDir}`);
  console.log(`Created:     ${created.length} file(s)`);
  console.log(`Kept as-is:  ${kept.length} file(s)`);
  console.log('');
  console.log('Next: read progress.json if it has lessons, then start Phase 2 (map the curriculum).');
}

main();
