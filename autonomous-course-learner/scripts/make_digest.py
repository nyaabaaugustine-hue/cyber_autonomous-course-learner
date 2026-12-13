#!/usr/bin/env python3
"""Create a 5-minute Study Digest, then flashcards and a review schedule.

  make_digest.py new   --course "Name"
  make_digest.py cards --course "Name" [--digest PATH] [--start YYYY-MM-DD]

Output goes to digests/<course-slug>/ inside the skill folder. No dependencies.
"""
import argparse
import csv
import datetime as dt
import re
import sys
import unicodedata
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
TEMPLATE = SKILL_DIR / "templates" / "digest-template.md"
DIGESTS_DIR = SKILL_DIR / "digests"
REVIEW_DAYS = (1, 3, 7, 14, 30)

QUESTION = re.compile(
    r"^### Q(\d+)\.[ \t]*(.+?)[ \t]*\n\s*<details>\s*<summary>.*?</summary>(.*?)</details>",
    re.MULTILINE | re.DOTALL,
)
PLACEHOLDER = re.compile(r"\{\{.+?\}\}", re.DOTALL)


def slugify(name):
    text = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    if not slug:
        sys.exit("--course needs at least one ASCII letter or digit")
    return slug[:80]


def cmd_new(args):
    target = DIGESTS_DIR / slugify(args.course) / "digest.md"
    if target.exists():
        sys.exit(f"Already exists, not overwriting: {target}")
    content = TEMPLATE.read_text(encoding="utf-8").replace("{{course}}", args.course)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")
    print(f"Created {target}\nFill it in following references/study-digest.md.")


def glossary_rows(text):
    match = re.search(r"^## Glossary[ \t]*\n(.*?)(?=^## |\Z)", text, re.MULTILINE | re.DOTALL)
    if not match:
        return []
    rows = []
    for line in match.group(1).splitlines():
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 2 or cells[0] == "Term" or set(cells[0]) <= set("-: "):
            continue
        rows.append((cells[0], cells[1]))
    return rows


def cmd_cards(args):
    folder = DIGESTS_DIR / slugify(args.course)
    digest = Path(args.digest) if args.digest else folder / "digest.md"
    if not digest.is_file():
        sys.exit(f"Digest not found: {digest}")
    text = digest.read_text(encoding="utf-8-sig")

    questions = QUESTION.findall(text)
    if len(questions) != 5:
        sys.exit(f"The digest needs exactly 5 recall questions with hidden answers; found {len(questions)}.")
    start = None
    if args.start:
        try:
            start = dt.date.fromisoformat(args.start)
        except ValueError:
            sys.exit("--start must be YYYY-MM-DD")

    folder.mkdir(parents=True, exist_ok=True)
    cards = folder / "flashcards.csv"
    with cards.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["front", "back"])
        for _, question, answer in questions:
            writer.writerow([question, answer.strip()])
        for term, meaning in glossary_rows(text):
            writer.writerow([f"What does '{term}' mean?", meaning])
    print(f"Wrote {cards}")

    schedule = folder / "review-schedule.md"
    if schedule.exists() and not start:
        print(f"Kept existing {schedule} (pass --start to reset it)")
    else:
        start = start or dt.date.today()
        lines = [f"# Review schedule: {args.course}", "", f"Studied: {start.isoformat()}", ""]
        for day in REVIEW_DAYS:
            due = start + dt.timedelta(days=day)
            lines.append(f"- [ ] Day {day}: {due.isoformat()} - answer the 5 questions from memory")
        schedule.write_text("\n".join(lines) + "\n", encoding="utf-8")
        print(f"Wrote {schedule}")

    if PLACEHOLDER.search(text):
        print("Warning: the digest still has unfilled {{placeholders}}.")
        return
    words = len(re.sub(r"<!--.*?-->|<[^>]+>|[|#*`>-]", " ", text, flags=re.DOTALL).split())
    print(f"Digest length: {words} words")
    if not 600 <= words <= 800:
        print("Warning: aim for 600-800 words.")
    if not re.search(r"\b(Lesson|Module)s? \d", text):
        print("Warning: no lesson or module numbers are cited.")


def main():
    parser = argparse.ArgumentParser(description="5-minute Study Digest tools.")
    sub = parser.add_subparsers(dest="command", required=True)
    new = sub.add_parser("new")
    new.add_argument("--course", required=True)
    new.set_defaults(func=cmd_new)
    cards = sub.add_parser("cards")
    cards.add_argument("--course", required=True)
    cards.add_argument("--digest")
    cards.add_argument("--start", help="study date, YYYY-MM-DD (default: today)")
    cards.set_defaults(func=cmd_cards)
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
