"""Fetch original public corpora on demand and preserve their published splits."""
import json
from pathlib import Path
from urllib.request import urlopen

import pyarrow.parquet as parquet

ROOT = Path(__file__).resolve().parent
UD = "https://raw.githubusercontent.com/UniversalDependencies/UD_Hindi-HDTB/r2.17"
WIKIANN = "https://huggingface.co/api/datasets/unimelb-nlp/wikiann/parquet/hi"
NER_LABELS = ["O", "B-PER", "I-PER", "B-ORG", "I-ORG", "B-LOC", "I-LOC"]


def fetch(url, filename):
    destination = ROOT / "data" / filename
    if not destination.exists():
        destination.parent.mkdir(exist_ok=True)
        with urlopen(url, timeout=90) as response:
            content = response.read()
        temporary = destination.with_suffix(".tmp")
        temporary.write_bytes(content)
        temporary.replace(destination)
    return destination


def ud_data(split):
    filename = fetch(f"{UD}/hi_hdtb-ud-{split}.conllu", f"hi-{split}.conllu")
    for sentence in filename.read_text(encoding="utf-8").strip().split("\n\n"):
        rows = [line.split("\t") for line in sentence.splitlines() if not line.startswith("#")]
        pairs = [(row[1], row[3]) for row in rows if row[0].isdigit()]
        if pairs:
            yield tuple(map(list, zip(*pairs)))


def ner_data(split):
    files = sorted((ROOT / "data").glob(f"ner-{split}-*.parquet"))
    if not files:
        with urlopen(WIKIANN, timeout=60) as response:
            result = json.load(response)
        urls = result.get(split) if isinstance(result, dict) else None
        if urls is None:
            with urlopen(f"{WIKIANN}/{split}", timeout=60) as response:
                urls = json.load(response)
        files = [fetch(url, f"ner-{split}-{index}.parquet") for index, url in enumerate(urls)]
    for path in files:
        source = parquet.ParquetFile(path)
        for batch in source.iter_batches(columns=["tokens", "ner_tags"]):
            for row in batch.to_pylist():
                yield row["tokens"], [NER_LABELS[tag] for tag in row["ner_tags"]]
