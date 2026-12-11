'use strict';

// Run with: node --test tests/scripts.test.js
// No dependencies. Every test uses a throwaway home and library folder.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPTS = path.join(__dirname, '..', 'scripts');
const INIT = path.join(SCRIPTS, 'initialize-library.js');
const UPDATE = path.join(SCRIPTS, 'update-index.js');
const { slugify, expandHome } = require(path.join(SCRIPTS, '_common.js'));

function sandbox() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'acl-home-'));
  const lib = path.join(home, 'lib');
  return { home, lib };
}

function run(script, args, home, cwd) {
  const env = Object.assign({}, process.env, { HOME: home, USERPROFILE: home });
  delete env.ACL_LIBRARY_DIR;
  const result = spawnSync(process.execPath, [script, ...args], { env, cwd: cwd || home, encoding: 'utf8' });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function setup(courseName) {
  const { home, lib } = sandbox();
  const r = run(INIT, ['--course', courseName || 'Tiny Course', '--library', lib, '--json'], home);
  assert.strictEqual(r.code, 0, r.out);
  const info = JSON.parse(r.out);
  return { home, lib, dir: info.courseDir, slug: info.slug };
}

test('expandHome expands ~ and leaves other paths alone', () => {
  assert.strictEqual(expandHome('~'), os.homedir());
  assert.strictEqual(expandHome('~/x'), path.join(os.homedir(), 'x'));
  assert.strictEqual(expandHome('/abs/x'), '/abs/x');
  assert.strictEqual(expandHome('a~b'), 'a~b');
});

test('slugify: ASCII titles, and non-Latin titles do not collide', () => {
  assert.strictEqual(slugify('Google Looker Studio: Beginner to Pro!'), 'google-looker-studio-beginner-to-pro');
  const a = slugify('دورة تحليل البيانات', 'course');
  const b = slugify('课程数据分析', 'course');
  assert.notStrictEqual(a, b);
  assert.match(a, /^course-[0-9a-f]{8}$/);
  assert.strictEqual(slugify('课程数据分析', 'course'), b, 'stable for the same title');
});

test('initialize: tilde in --library is expanded, no literal ~ folder', () => {
  const { home } = sandbox();
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'acl-cwd-'));
  const r = run(INIT, ['--course', 'Tilde Course', '--library', '~/TildeLib'], home, cwd);
  assert.strictEqual(r.code, 0, r.out);
  assert.ok(fs.existsSync(path.join(home, 'TildeLib', 'courses', 'tilde-course', 'metadata.json')));
  assert.ok(!fs.existsSync(path.join(cwd, '~')));
});

test('initialize: default library is under the home directory', () => {
  const { home } = sandbox();
  const r = run(INIT, ['--course', 'Default Lib'], home);
  assert.strictEqual(r.code, 0, r.out);
  assert.ok(fs.existsSync(path.join(home, 'AI-Knowledge-Library', 'MASTER-LEARNING-INDEX.md')));
});

test('initialize: a different course on the same slug is refused', () => {
  const { home, lib } = sandbox();
  assert.strictEqual(run(INIT, ['--course', 'First', '--slug', 'shared', '--library', lib], home).code, 0);
  const r = run(INIT, ['--course', 'Second', '--slug', 'shared', '--library', lib], home);
  assert.strictEqual(r.code, 3, r.out);
  assert.strictEqual(readJson(path.join(lib, 'courses', 'shared', 'metadata.json')).course, 'First');
});

test('initialize: re-running keeps existing notes and files', () => {
  const { home, lib, dir } = setup('Keep Me');
  const key = path.join(dir, 'key-concepts.md');
  fs.writeFileSync(key, 'my own content');
  assert.strictEqual(run(INIT, ['--course', 'Keep Me', '--library', lib], home).code, 0);
  assert.strictEqual(fs.readFileSync(key, 'utf8'), 'my own content');
});

test('initialize: no leftover {{slug}} in course-summary.md', () => {
  const { dir } = setup('Summary Check');
  assert.ok(!fs.readFileSync(path.join(dir, 'course-summary.md'), 'utf8').includes('{{slug}}'));
});

test('lesson mode: no default status, --status rejected, reasons enforced', () => {
  const { home, dir } = setup();
  const base = ['--course-dir', dir, '--lesson', '01-a'];
  assert.notStrictEqual(run(UPDATE, base, home).code, 0, 'no status at all');
  assert.notStrictEqual(run(UPDATE, [...base, '--status', 'partial'], home).code, 0, '--status is not a lesson flag');
  assert.notStrictEqual(run(UPDATE, [...base, '--lesson-status', 'inaccessible'], home).code, 0, 'needs --reason');
  assert.notStrictEqual(run(UPDATE, [...base, '--lesson-status', 'partial'], home).code, 0, 'needs --missing');
  assert.notStrictEqual(run(UPDATE, [...base, '--lesson-status', 'bogus'], home).code, 0, 'unknown status');
  assert.deepStrictEqual(readJson(path.join(dir, 'progress.json')).lessons, {}, 'nothing was recorded');
});

test('counts add up to total, with unvisited curriculum items as pending', () => {
  const { home, dir } = setup();
  const progressPath = path.join(dir, 'progress.json');
  const progress = readJson(progressPath);
  progress.curriculum = [1, 2, 3, 4, 5].map((n) => ({ id: `0${n}-l`, order: n }));
  fs.writeFileSync(progressPath, JSON.stringify(progress));
  const ok = (args) => assert.strictEqual(run(UPDATE, ['--course-dir', dir, ...args], home).code, 0);
  ok(['--lesson', '01-l', '--lesson-status', 'processed']);
  ok(['--lesson', '02-l', '--lesson-status', 'partial', '--missing', 'no captions']);
  ok(['--lesson', '03-l', '--lesson-status', 'inaccessible', '--reason', 'paid tier']);
  const c = readJson(path.join(dir, 'metadata.json')).counts;
  assert.deepStrictEqual(
    [c.total, c.processed, c.partial, c.inaccessible, c.pending],
    [5, 1, 1, 1, 2]
  );
  const sum = c.processed + c.partial + c.inaccessible + c.not_completed + c.pending + c.in_progress;
  assert.strictEqual(sum, c.total);
});

test('index: "complete" refused while unfinished, accepted when all processed', () => {
  const { home, lib, dir } = setup();
  const u = (args) => run(UPDATE, ['--course-dir', dir, '--library', lib, ...args], home);
  assert.strictEqual(u(['--lesson', '01-a', '--lesson-status', 'processed']).code, 0);
  assert.strictEqual(u(['--lesson', '02-b', '--lesson-status', 'inaccessible', '--reason', 'paid']).code, 0);
  assert.strictEqual(u(['--status', 'complete']).code, 3);
  assert.strictEqual(u(['--status', 'partial', '--date', '2026-12-11']).code, 0);
  assert.strictEqual(u(['--lesson', '02-b', '--lesson-status', 'processed']).code, 0);
  assert.strictEqual(u(['--status', 'complete', '--date', '2026-12-12']).code, 0);
  assert.strictEqual(readJson(path.join(dir, 'metadata.json')).status, 'complete');
});

test('index: one row per course, other rows untouched, repeat updates are idempotent', () => {
  const { home, lib, dir } = setup('Course One');
  const second = JSON.parse(run(INIT, ['--course', 'Course Two', '--library', lib, '--json'], home).out).courseDir;
  const u = (d, args) => assert.strictEqual(run(UPDATE, ['--course-dir', d, '--library', lib, ...args], home).code, 0);
  u(second, ['--status', 'in-progress']);
  u(dir, ['--status', 'in-progress', '--capabilities', 'A; B']);
  u(dir, ['--status', 'abandoned']);
  u(dir, ['--status', 'abandoned']);
  const rows = fs.readFileSync(path.join(lib, 'MASTER-LEARNING-INDEX.md'), 'utf8').split('\n').filter((l) => l.includes('`courses/'));
  assert.strictEqual(rows.length, 2);
  assert.ok(rows.some((l) => l.includes('Course Two') && l.includes('in-progress')));
  assert.ok(rows.some((l) => l.includes('Course One') && l.includes('abandoned')));
});

test('index: an index file with CRLF line endings is updated, not duplicated', () => {
  const { home, lib, dir } = setup();
  const indexPath = path.join(lib, 'MASTER-LEARNING-INDEX.md');
  const crlf = fs.readFileSync(indexPath, 'utf8').replace(/\r?\n/g, '\r\n');
  fs.writeFileSync(indexPath, crlf);
  const u = () => run(UPDATE, ['--course-dir', dir, '--library', lib, '--status', 'in-progress'], home);
  assert.strictEqual(u().code, 0);
  assert.strictEqual(u().code, 0);
  const text = fs.readFileSync(indexPath, 'utf8');
  assert.strictEqual(text.split('ACL-INDEX:START').length - 1, 1);
  assert.strictEqual(text.split('\n').filter((l) => l.includes('`courses/')).length, 1);
});

test('a corrupt progress.json is reported and left untouched', () => {
  const { home, dir } = setup();
  const progressPath = path.join(dir, 'progress.json');
  fs.writeFileSync(progressPath, '{ broken');
  const r = run(UPDATE, ['--course-dir', dir, '--lesson', '01-a', '--lesson-status', 'processed'], home);
  assert.notStrictEqual(r.code, 0);
  assert.match(r.out, /not valid JSON/);
  assert.strictEqual(fs.readFileSync(progressPath, 'utf8'), '{ broken');
});

test('every script parses (node --check)', () => {
  for (const file of fs.readdirSync(SCRIPTS).filter((f) => f.endsWith('.js'))) {
    const r = spawnSync(process.execPath, ['--check', path.join(SCRIPTS, file)], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `${file}: ${r.stderr}`);
  }
});
