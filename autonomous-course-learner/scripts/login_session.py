#!/usr/bin/env python3
"""Human-in-the-loop sign-in sessions for course sites.

The user signs in themselves in a visible browser. This script never asks for,
reads, types or logs a password. It saves the browser session (cookies and local
storage) to .sessions/<site>.json so it can be reused.

There is deliberately no stealth, fingerprint spoofing or CAPTCHA handling. If a
site blocks automation, stop and use an export, transcripts or a recording.

  login_session.py login  --site NAME --url URL
  login_session.py open   --site NAME --url URL [--out page.txt] [--keep-open]
  login_session.py logout --site NAME
"""
import argparse
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

SKILL_DIR = Path(__file__).resolve().parent.parent
SESSIONS_DIR = SKILL_DIR / ".sessions"


def session_path(site):
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", site):
        sys.exit("--site may only contain letters, digits, '-' and '_'")
    return SESSIONS_DIR / f"{site}.json"


def check_url(url):
    parts = urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        sys.exit("--url must be a full http(s) URL")
    if parts.username or parts.password:
        sys.exit("Do not put credentials in the URL")


def playwright():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit("Playwright is missing. Run: pip install playwright && playwright install chromium")
    return sync_playwright


def save_session(context, path):
    SESSIONS_DIR.mkdir(mode=0o700, exist_ok=True)
    # A second safety net in case the project .gitignore is changed.
    (SESSIONS_DIR / ".gitignore").write_text("*\n", encoding="utf-8")
    context.storage_state(path=str(path))
    try:
        os.chmod(path, 0o600)  # limited effect on Windows
    except OSError:
        pass


def cmd_login(args):
    check_url(args.url)
    path = session_path(args.site)
    if not sys.stdin or not sys.stdin.isatty():
        sys.exit("Run 'login' in your own terminal: you must sign in and press Enter yourself.")
    with playwright()() as p:
        browser = p.chromium.launch(headless=False)
        context = browser.new_context()
        context.new_page().goto(args.url)
        print("\nA browser window is open. Sign in there yourself (including any 2FA).")
        print("Do not type your password into this terminal or into a chat.")
        input("When you are signed in, leave the window open and press Enter here... ")
        try:
            save_session(context, path)
        except Exception as error:
            sys.exit(f"Could not save the session (was the browser closed?): {error}")
        browser.close()
    print(f"Session saved: {path}")
    print("This file holds live login cookies. Never share or commit it.")


def cmd_open(args):
    check_url(args.url)
    path = session_path(args.site)
    if not path.exists():
        sys.exit(f"No saved session for '{args.site}'. Run the login command first.")
    with playwright()() as p:
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(storage_state=str(path))
        page = context.new_page()
        response = page.goto(args.url)
        page.wait_for_timeout(3000)  # human pace, and time for the page to render
        status = response.status if response else None
        print(f"URL: {page.url}\nTitle: {page.title()}\nHTTP status: {status}")
        if status in (401, 403, 429):
            browser.close()
            sys.exit("The site refused access. Stop here: sign in again, or use an export or transcripts.")
        if args.out:
            out = Path(args.out)
            if out.exists():
                browser.close()
                sys.exit(f"Refusing to overwrite {out}")
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(page.inner_text("body"), encoding="utf-8")
            print(f"Page text saved: {out}")
        if args.keep_open:
            input("Press Enter to close the browser... ")
        save_session(context, path)  # keep refreshed cookies
        browser.close()


def cmd_logout(args):
    path = session_path(args.site)
    if path.exists():
        path.unlink()
        print(f"Deleted the local session for '{args.site}'. Also sign out on the site to revoke it.")
    else:
        print(f"No saved session for '{args.site}'.")


def main():
    parser = argparse.ArgumentParser(description="Sign-in sessions; you sign in yourself.")
    sub = parser.add_subparsers(dest="command", required=True)
    for name, func in (("login", cmd_login), ("open", cmd_open), ("logout", cmd_logout)):
        cmd = sub.add_parser(name)
        cmd.add_argument("--site", required=True)
        if name != "logout":
            cmd.add_argument("--url", required=True)
        if name == "open":
            cmd.add_argument("--out", help="save the visible page text to this new file")
            cmd.add_argument("--keep-open", action="store_true")
        cmd.set_defaults(func=func)
    args = parser.parse_args()
    try:
        args.func(args)
    except KeyboardInterrupt:
        sys.exit("\nCancelled. No new session was saved.")


if __name__ == "__main__":
    main()
