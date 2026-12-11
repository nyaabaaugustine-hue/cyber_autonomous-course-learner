#!/usr/bin/env node
/**
 * browser-diagnostics.js
 *
 * Tells the agent what browser automation it actually has, and optionally inspects a page:
 * status, title, video players, caption tracks, transcript panels, lesson-like links.
 *
 * Nothing here bypasses access control. It opens a normal page and reads what a user would see.
 *
 * Usage:
 *   node scripts/browser-diagnostics.js
 *   node scripts/browser-diagnostics.js --url https://example.com --screenshot page.png
 *   node scripts/browser-diagnostics.js --url <course> --json
 *   node scripts/browser-diagnostics.js --url <course> --headful --profile ./browser-profile
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else {
        args[key] = next;
        i += 1;
      }
    } else args._.push(token);
  }
  return args;
}

/** Try to load playwright from the usual places. */
function loadPlaywright() {
  const candidates = [];
  if (process.env.ACL_PLAYWRIGHT_DIR) candidates.push(process.env.ACL_PLAYWRIGHT_DIR);
  candidates.push(path.join(process.cwd(), 'node_modules'));
  candidates.push(path.join(os.homedir(), '.autonomous-course-learner', 'tools', 'node_modules'));
  candidates.push(path.join(__dirname, '..', 'node_modules'));

  for (const dir of candidates) {
    for (const pkg of ['playwright', 'playwright-core']) {
      const entry = path.join(dir, pkg);
      if (fs.existsSync(entry)) {
        try {
          return { module: require(entry), source: entry, package: pkg };
        } catch (err) {
          // keep looking
        }
      }
    }
  }
  try {
    return { module: require('playwright'), source: 'resolve:playwright', package: 'playwright' };
  } catch (err) {
    // not installed
  }
  return null;
}

function detectCli() {
  const probe = spawnSync('npx', ['--no-install', 'playwright', '--version'], {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 20000,
  });
  const text = `${probe.stdout || ''}${probe.stderr || ''}`.trim();
  return { found: probe.status === 0 && /Version/i.test(text), version: text.split('\n')[0] || '' };
}

function chromiumState(playwright) {
  if (!playwright) return { installed: false, path: null };
  try {
    const browserType = playwright.module.chromium || (playwright.module.default && playwright.module.default.chromium);
    if (!browserType || typeof browserType.executablePath !== 'function') return { installed: false, path: null };
    const exe = browserType.executablePath();
    return { installed: Boolean(exe && fs.existsSync(exe)), path: exe || null };
  } catch (err) {
    return { installed: false, path: null };
  }
}

function probeMpc() {
  const hints = [];
  for (const key of Object.keys(process.env)) {
    if (/mcp|playwright/i.test(key)) hints.push(key);
  }
  return {
    note: 'If the host agent has a browser MCP tool (for example Playwright MCP), prefer it over these scripts.',
    envHints: hints,
  };
}

async function inspectPage(browser, args, info) {
  const headful = Boolean(args.headful);
  const launchOptions = { headless: !headful };
  const profile = args.profile && args.profile !== true ? path.resolve(String(args.profile)) : null;
  let context;
  if (profile) {
    fs.mkdirSync(profile, { recursive: true });
    context = await browser.chromium.launchPersistentContext(profile, launchOptions);
  } else {
    const instance = await browser.chromium.launch(launchOptions);
    context = await instance.newContext();
    info._instance = instance;
  }

  const page = context.pages()[0] || (await context.newPage());
  const url = String(args.url);
  const started = Date.now();
  let response;
  try {
    response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  } catch (err) {
    info.page = { url, error: String(err.message || err), navigated: false };
    return page;
  }
  await page.waitForTimeout(1500);

  const data = await page.evaluate(() => {
    const textOf = (el) => (el && (el.innerText || el.textContent || '')).trim().replace(/\s+/g, ' ').slice(0, 80);
    const videos = Array.from(document.querySelectorAll('video'));
    const captionTracks = videos.reduce((sum, v) => sum + (v.textTracks ? v.textTracks.length : 0), 0);
    const transcriptWords = /transcript|subtitles|captions|show transcript|cc\b/i;
    const buttons = Array.from(document.querySelectorAll('button, a, [role="button"], [role="tab"]'));
    const transcriptControls = buttons
      .filter((el) => transcriptWords.test(textOf(el)) || transcriptWords.test(el.getAttribute('aria-label') || ''))
      .slice(0, 10)
      .map((el) => textOf(el) || el.getAttribute('aria-label') || '');
    const lessonWords = /lesson|module|chapter|section|unit|episode|lecture/i;
    const lessonLinks = Array.from(document.querySelectorAll('a[href], [role="link"]'))
      .filter((el) => lessonWords.test(textOf(el)) || lessonWords.test(el.getAttribute('href') || ''))
      .slice(0, 25)
      .map((el) => ({ title: textOf(el), href: el.getAttribute('href') || '' }));
    const iframes = Array.from(document.querySelectorAll('iframe')).slice(0, 10).map((el) => el.getAttribute('src') || '');
    const progressBars = Array.from(document.querySelectorAll('progress, [role="progressbar"]')).slice(0, 5).map((el) => el.getAttribute('aria-valuenow') || el.value || '');
    return {
      title: document.title,
      heading: textOf(document.querySelector('h1')),
      videos: videos.length,
      videoDurations: videos.map((v) => Number(v.duration) || null),
      captionTracks,
      iframes,
      transcriptControls,
      lessonLinks,
      progressBars,
      hasLoginForm: Boolean(document.querySelector('input[type="password"]')),
      textLength: (document.body ? document.body.innerText || '' : '').length,
    };
  });

  info.page = Object.assign(
    {
      requestedUrl: url,
      finalUrl: page.url(),
      status: response ? response.status() : null,
      navigated: true,
      elapsedMs: Date.now() - started,
    },
    data
  );

  if (args.screenshot && args.screenshot !== true) {
    const out = path.resolve(String(args.screenshot));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out, fullPage: false });
    info.page.screenshot = out;
  }
  return page;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const playwright = loadPlaywright();
  const chromium = chromiumState(playwright);
  const info = {
    ok: true,
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    playwright: playwright ? { found: true, source: playwright.source, package: playwright.package } : { found: false },
    chromium,
    playwrightCli: detectCli(),
    mcp: probeMpc(),
    page: null,
    advice: [],
  };

  if (!playwright) {
    info.ok = false;
    info.advice.push('Playwright is not installed. Run: npm install --prefix ~/.autonomous-course-learner/tools playwright && npx --prefix ~/.autonomous-course-learner/tools playwright install chromium');
    info.advice.push('Or use the host agent\'s browser tool or Playwright MCP instead, then read references/browser-automation.md.');
  } else if (!chromium.installed) {
    info.ok = false;
    info.advice.push('Playwright is installed but no Chromium build was found. Run: npx playwright install chromium');
  } else {
    // A browser binary on disk is not enough: prove it can actually start.
    try {
      const probe = await playwright.module.chromium.launch({ headless: true });
      await probe.close();
      info.chromium.launchable = true;
      info.advice.push('Backend ready: Playwright library with Chromium. Persistent sessions are supported via --profile.');
    } catch (err) {
      const message = String((err && err.message) || err);
      info.chromium.launchable = false;
      info.chromium.launchError = message.split('\n')[0];
      info.ok = false;
      if (/shared libraries|libglib|libnss|libatk/i.test(message)) {
        info.advice.push('Chromium is installed but system libraries are missing (Linux only). Run: npx playwright install --with-deps chromium, or install libglib2.0-0, libnss3, libnspr4, libatk1.0-0, libatk-bridge2.0-0, libcups2, libdrm2, libxkbcommon0, libxcomposite1, libxdamage1, libxfixes3, libxrandr2, libgbm1, libpango-1.0-0, libasound2 with your package manager.');
      } else if (/no new privileges|sudo/i.test(message)) {
        info.advice.push('The environment blocks sudo, so browser dependencies cannot be installed here. Install them as root, or use a machine where Playwright already runs.');
      } else {
        info.advice.push(`Chromium did not start: ${info.chromium.launchError}`);
      }
      info.advice.push('Until the browser starts, use the host agent\'s browser tool or Playwright MCP, or run the course from a machine where Playwright works.');
    }
  }

  if (args.url && playwright && chromium.installed && info.chromium.launchable !== false) {
    try {
      await inspectPage(playwright.module, args, info);
      if (info.page && info.page.hasLoginForm) {
        info.advice.push('A login form is visible. Ask the user to authenticate in a shared/visible session. Do not enter their password yourself.');
      }
      if (info.page && info.page.videos > 0) {
        info.advice.push('Video player found. Read textTracks for captions, or use the transcript control.');
      }
      if (info.page && info.page.videos === 0 && !info.page.error) {
        info.advice.push('No <video> element on this page. The player may be in an iframe, or this page is reading text only.');
      }
    } catch (err) {
      info.ok = false;
      info.page = { error: String(err.message || err) };
      info.advice.push('Page inspection failed. Check the URL, the network, and try --headful to see the browser.');
    } finally {
      if (info._instance) {
        try {
          await info._instance.close();
        } catch (err) {}
      }
    }
  } else if (args.url) {
    info.advice.push('Skipped page inspection because the browser backend is not ready.');
  }

  if (info.page && info.page.error) info.ok = false;

  delete info._instance;

  if (args.json) {
    console.log(JSON.stringify(info, null, 2));
  } else {
    console.log('Browser diagnostics');
    console.log(`  Node:            ${info.node} (${info.platform})`);
    console.log(`  Playwright lib:  ${info.playwright.found ? info.playwright.source : 'not found'}`);
    console.log(`  Chromium:        ${chromium.installed ? chromium.path : 'not installed'}`);
    if (chromium.installed) console.log(`  Can launch:      ${info.chromium.launchable === undefined ? 'not tested' : info.chromium.launchable ? 'yes' : `no (${info.chromium.launchError || 'unknown error'})`}`);
    console.log(`  Playwright CLI:  ${info.playwrightCli.found ? info.playwrightCli.version : 'not available'}`);
    if (info.page) {
      const p = info.page;
      console.log('Page:');
      if (p.error) console.log(`  error:           ${p.error}`);
      else {
        console.log(`  url:             ${p.finalUrl}`);
        console.log(`  status:          ${p.status}`);
        console.log(`  title:           ${p.title}`);
        console.log(`  videos:          ${p.videos} (caption tracks: ${p.captionTracks})`);
        console.log(`  iframes:         ${p.iframes.length}`);
        console.log(`  transcript UI:   ${p.transcriptControls.length ? p.transcriptControls.join(' | ') : 'none found'}`);
        console.log(`  lesson links:    ${p.lessonLinks.length}`);
        console.log(`  login form:      ${p.hasLoginForm ? 'yes' : 'no'}`);
        if (p.screenshot) console.log(`  screenshot:      ${p.screenshot}`);
      }
    }
    console.log('Advice:');
    for (const line of info.advice) console.log(`  - ${line}`);
  }

  process.exit(info.ok ? 0 : 1);
}

main().catch((err) => {
  console.error('Fatal:', err && err.stack ? err.stack : err);
  process.exit(1);
});
