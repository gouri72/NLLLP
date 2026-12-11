#!/usr/bin/env python3
"""Sync NLP/artifacts outputs into the React UI data & figures folders."""
import csv
import json
import shutil
from pathlib import Path

UI_DIR = Path(__file__).resolve().parent.parent
ARTIFACTS_DIR = UI_DIR.parent / "artifacts"
OUT_DATA = UI_DIR / "src" / "data" / "corpusData.json"
OUT_FIGS = UI_DIR / "public" / "figures"


def read_csv(path: Path, limit: int | None = None) -> list[dict[str, str]]:
    rows = []
    with path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            if limit and i >= limit:
                break
            rows.append(row)
    return rows


def build_curve(items: list[tuple[int, str, int]], total_tokens: int) -> list[dict]:
    pts = []
    acc = 0
    checkpoints = set(
        list(range(1, 50))
        + [int(1.25**k) for k in range(1, 70) if int(1.25**k) <= len(items)]
        + [len(items)]
    )
    for rk, _, fr in items:
        acc += fr
        if rk in checkpoints:
            pts.append({"types": rk, "pct": round(acc / total_tokens * 100, 3)})
    return pts


def main() -> None:
    OUT_DATA.parent.mkdir(parents=True, exist_ok=True)
    OUT_FIGS.mkdir(parents=True, exist_ok=True)

    for png in ARTIFACTS_DIR.glob("*.png"):
        shutil.copy2(png, OUT_FIGS / png.name)

    summary = json.loads((ARTIFACTS_DIR / "summary.json").read_text(encoding="utf-8"))

    clean_freq = [
        {"rank": i + 1, "type": r["type"], "frequency": int(r["frequency"])}
        for i, r in enumerate(read_csv(ARTIFACTS_DIR / "clean_frequency.csv", 250))
    ]
    raw_freq = [
        {"rank": i + 1, "type": r["type"], "frequency": int(r["frequency"])}
        for i, r in enumerate(read_csv(ARTIFACTS_DIR / "raw_frequency.csv", 100))
    ]

    all_clean = [
        (i, r["type"], int(r["frequency"]))
        for i, r in enumerate(read_csv(ARTIFACTS_DIR / "clean_frequency.csv"), 1)
    ]
    step_indices = sorted(
        set(
            list(range(1, 51))
            + [int(1.18**k) for k in range(1, 80) if int(1.18**k) <= len(all_clean)]
            + [len(all_clean)]
        )
    )
    zipf_points = [
        {"rank": all_clean[idx - 1][0], "type": all_clean[idx - 1][1], "frequency": all_clean[idx - 1][2]}
        for idx in step_indices
    ]

    clean_curve = build_curve(all_clean, summary["clean"]["tokens"])
    all_raw = [
        (i, r["type"], int(r["frequency"]))
        for i, r in enumerate(read_csv(ARTIFACTS_DIR / "raw_frequency.csv"), 1)
    ]
    raw_curve = build_curve(all_raw, summary["raw"]["tokens"])

    growth = [
        {"tokens": int(r["tokens"]), "types": int(r["types"])}
        for r in read_csv(ARTIFACTS_DIR / "vocabulary_growth.csv")
    ]
    if len(growth) > 90:
        step = max(1, len(growth) // 90)
        growth_sampled = growth[::step]
        if growth_sampled[-1] != growth[-1]:
            growth_sampled.append(growth[-1])
    else:
        growth_sampled = growth

    bundle = {
        "summary": summary,
        "topClean": clean_freq,
        "topRaw": raw_freq,
        "zipfPoints": zipf_points,
        "cleanCurve": clean_curve,
        "rawCurve": raw_curve,
        "cleanCoverage": [
            {"percentage": int(r["percentage"]), "types": int(r["types"])}
            for r in read_csv(ARTIFACTS_DIR / "clean_coverage.csv")
        ],
        "rawCoverage": [
            {"percentage": int(r["percentage"]), "types": int(r["types"])}
            for r in read_csv(ARTIFACTS_DIR / "raw_coverage.csv")
        ],
        "vocabGrowth": growth_sampled,
        "sentenceLength": [
            {"length": int(r["length"]), "frequency": int(r["frequency"])}
            for r in read_csv(ARTIFACTS_DIR / "sentence_length.csv")
            if int(r["length"]) <= 60
        ],
        "codepointLength": [
            {"length": int(r["length"]), "frequency": int(r["frequency"])}
            for r in read_csv(ARTIFACTS_DIR / "word_codepoint_length.csv")
            if int(r["length"]) <= 20
        ],
        "graphemeLength": [
            {"length": int(r["length"]), "frequency": int(r["frequency"])}
            for r in read_csv(ARTIFACTS_DIR / "word_grapheme_length.csv")
            if int(r["length"]) <= 12
        ],
        "reportMd": (ARTIFACTS_DIR / "report.md").read_text(encoding="utf-8"),
    }

    OUT_DATA.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")
    print(f"Synced {OUT_DATA} ({OUT_DATA.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
