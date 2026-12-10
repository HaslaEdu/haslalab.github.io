"""Apply fixes.jsonl to an archived Goldstein records file (records/goldstein.jsonl).

Each fix line is a full record in the archive schema plus a "fix" object:
  {"action": "replace" | "insert_after", "target": "<record id>", ...}
The "fix" key is dropped from the output. fixes.jsonl contains textbook text and is kept in the private R2 bucket
(textbook-intake/2026-11-21/goldstein-fix-20261210/), not in Git. Keep inputs and outputs outside the repository.

    python tools/problem-bank/goldstein-fix/apply_fixes.py \
        --records /private/intake/records/goldstein.jsonl \
        --fixes /private/goldstein-fix-20261210/fixes.jsonl \
        --output /private/new-intake/records/goldstein.jsonl
"""
import argparse
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]


def read_jsonl(path):
    with path.open(encoding="utf-8-sig") as stream:
        return [json.loads(line) for line in stream if line.strip()]


def apply(records, fixes):
    out = list(records)
    for fix in fixes:
        meta = fix.get("fix") or {}
        row = {k: v for k, v in fix.items() if k != "fix"}
        ids = [r["id"] for r in out]
        target = meta.get("target")
        if target not in ids:
            raise ValueError(f"Unknown fix target: {target}")
        at = ids.index(target)
        if meta.get("action") == "replace":
            if row["id"] != target:
                raise ValueError(f"Replacement changes the record id: {target}")
            out[at] = row
        elif meta.get("action") == "insert_after":
            if row["id"] in ids:
                raise ValueError(f"Record already present: {row['id']}")
            out.insert(at + 1, row)
        else:
            raise ValueError(f"Unknown fix action for {row['id']}")
    if len({r["id"] for r in out}) != len(out):
        raise ValueError("Duplicate record ids after applying fixes")
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--records", type=Path, required=True)
    parser.add_argument("--fixes", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.output.resolve().is_relative_to(REPO) or args.records.resolve().is_relative_to(REPO):
        parser.error("Keep archived records outside the public worktree")
    if args.output.exists():
        parser.error("Choose a new output path")
    rows = apply(read_jsonl(args.records), read_jsonl(args.fixes))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", encoding="utf-8") as stream:
        for row in rows:
            stream.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(json.dumps({"records": len(rows)}))


if __name__ == "__main__":
    main()
