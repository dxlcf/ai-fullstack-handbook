"""Safely initialize learning front matter for new tutorials, never reset existing data."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PREFIX = b"---\nread_date: null\nis_read: false\nmastery: null\n---\n\n"
PATH = re.compile(r"docs/\d{2}-[a-z0-9-]+/\d{2}-[a-z0-9-]+\.md$")
BOM = b"\xef\xbb\xbf"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="write only files without front matter")
    args = parser.parse_args()
    pending = []
    for path in sorted((ROOT / "docs").glob("*/*.md")):
        if not PATH.fullmatch(path.relative_to(ROOT).as_posix()):
            continue
        original = path.read_bytes()
        bom = BOM if original.startswith(BOM) else b""
        body = original[len(bom):]
        if re.match(rb"^---[ \t]*\r?\n", body):
            continue
        eol = b"\r\n" if b"\r\n" in body else b"\n"
        pending.append((path, bom + PREFIX.replace(b"\n", eol) + body))
    for path, content in pending:
        print(path.relative_to(ROOT))
        if args.apply:
            path.write_bytes(content)
    print(f"{len(pending)} files {'initialized' if args.apply else 'would be initialized'}; existing metadata untouched.")


if __name__ == "__main__":
    main()
