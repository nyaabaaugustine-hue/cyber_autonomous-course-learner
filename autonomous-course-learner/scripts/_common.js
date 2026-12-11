/**
 * _common.js
 *
 * Small helpers shared by the scripts in this folder. No dependencies.
 *
 * Library resolution order (the only one used anywhere in this skill):
 *   1. --library argument
 *   2. $ACL_LIBRARY_DIR  (%ACL_LIBRARY_DIR% on Windows)
 *   3. ~/AI-Knowledge-Library  (%USERPROFILE%\AI-Knowledge-Library on Windows)
 */

'use strict';

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

/** Minimal --key value / --flag parser. */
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

/** True when the argument was given with a real value (not missing, not a bare flag). */
function hasValue(value) {
  return value !== undefined && value !== true && String(value).length > 0;
}

/**
 * Expand a leading "~" to the home directory. Windows shells (PowerShell, cmd) do not reliably do
 * this for native programs, so "~/AI-Knowledge-Library" would otherwise become "<cwd>\~\...".
 */
function expandHome(value) {
  const text = String(value);
  if (text === '~') return os.homedir();
  if (/^~[\\/]/.test(text)) return path.join(os.homedir(), text.slice(2));
  return text;
}

function resolvePath(value) {
  return path.resolve(expandHome(value));
}

/**
 * Lowercase ASCII slug. If nothing usable is left (for example a title written only in Arabic,
 * Chinese or Cyrillic) the slug is `<fallback>-<8 hex chars of a hash of the title>`, so two
 * different non-Latin titles never end up in the same folder.
 */
function slugify(value, fallback) {
  const text = String(value || '');
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '');
  if (slug) return slug;
  const hash = crypto.createHash('sha1').update(text.trim().toLowerCase()).digest('hex').slice(0, 8);
  return `${fallback || 'course'}-${hash}`;
}

function resolveLibrary(explicit) {
  if (hasValue(explicit)) return resolvePath(explicit);
  if (process.env.ACL_LIBRARY_DIR) return resolvePath(process.env.ACL_LIBRARY_DIR);
  return path.join(os.homedir(), 'AI-Knowledge-Library');
}

/**
 * Read a JSON file.
 * - missing file: returns `fallback`
 * - unreadable or corrupt file: throws, so a caller never silently overwrites real data
 */
function readJson(file, fallback) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return fallback;
    throw err;
  }
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new Error(`${file} is not valid JSON (${err.message}). Fix or restore it; it was left untouched.`);
  }
}

/** Write JSON through a temp file, so a crash cannot leave a half-written progress file. */
function writeJson(file, value) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

module.exports = { parseArgs, hasValue, expandHome, resolvePath, slugify, resolveLibrary, readJson, writeJson };
