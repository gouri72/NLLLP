"""Local Hindi NLP studio and inference API."""
from functools import lru_cache
import json
from pathlib import Path
import re

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
import joblib
from pydantic import BaseModel, Field

from language import ngram_distribution, sentence_features, tokenize

ROOT = Path(__file__).resolve().parent
ARTIFACTS = ROOT / "artifacts"
MODELS = {
    "ner": ("indicbert", "muril", "mbert", "crf"),
    "next": ("ngram", "lstm", "gru"),
    "pos": ("crf", "bilstm", "indicbert"),
}
BASELINES = {"crf", "ngram"}
RECURRENT = {"bilstm", "lstm", "gru"}
MONTHS = "जनवरी फरवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर सितम्बर अक्टूबर नवंबर नवम्बर दिसंबर दिसम्बर".split()
DATE = re.compile(r"\b\d{1,2}\s*([/.-])\s*\d{1,2}\s*\1\s*\d{2,4}\b|\b\d{1,2}\s+(?:" +
                  "|".join(MONTHS) + r")(?:\s+\d{4})?(?=\s|$)")
app = FastAPI(title="अक्षर · Hindi NLP Studio")


class Request(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    model: str


def location(task, architecture):
    path = ARTIFACTS / f"{task}-{architecture}"
    if architecture in BASELINES:
        return path.with_suffix(".joblib")
    if architecture in RECURRENT:
        return path.with_suffix(".pt")
    return path


def available(task, architecture):
    path = location(task, architecture)
    if architecture in BASELINES | RECURRENT:
        return path.is_file()
    return (path / "model.safetensors").is_file() or path.with_suffix(".head.pt").is_file()


@lru_cache(maxsize=5)
def load(task, architecture):
    path = location(task, architecture)
    if architecture in BASELINES:
        return joblib.load(path)
    if architecture in RECURRENT:
        from neural import recurrent_load

        return recurrent_load(path, architecture)
    from transformers import AutoModelForTokenClassification, AutoTokenizer

    if (path / "model.safetensors").is_file():
        return AutoModelForTokenClassification.from_pretrained(path).eval(), AutoTokenizer.from_pretrained(path)
    import torch
    from neural import ENCODERS

    head = torch.load(path.with_suffix(".head.pt"), map_location="cpu", weights_only=True)
    source, labels = ENCODERS[architecture], head["labels"]
    options = {"revision": head["revision"]} if head["revision"] else {}
    network = AutoModelForTokenClassification.from_pretrained(
        source, id2label=dict(enumerate(labels)), label2id={label: i for i, label in enumerate(labels)}, **options
    )
    network.classifier.load_state_dict(head["state"])
    return network.eval(), AutoTokenizer.from_pretrained(source, **options)


@app.get("/api/models")
def models():
    result = {}
    for task, architectures in MODELS.items():
        result[task] = []
        for architecture in architectures:
            report = ARTIFACTS / f"{task}-{architecture}.json"
            ready = available(task, architecture)
            result[task].append(dict(id=architecture, ready=ready,
                                     report=json.loads(report.read_text(encoding="utf-8")) if ready and report.is_file() else None))
    return result


def tag(task, architecture, words):
    model = load(task, architecture)
    if architecture == "crf":
        return list(model.predict_single(sentence_features(words)))
    import torch
    from neural import encode, transformer_batch

    with torch.inference_mode():
        if architecture in RECURRENT:
            network, vocabulary, labels = model
            ids = torch.tensor([encode(words, vocabulary)])
            return [labels[index] for index in network(ids)[0].argmax(-1).tolist()]
        network, tokenizer = model
        batch, positions = transformer_batch(tokenizer, [words])
        if len(positions[0]) != len(words):
            raise HTTPException(422, "This passage exceeds the transformer context. Try a shorter passage.")
        predicted = network(**batch).logits[0].argmax(-1).tolist()
        return [network.config.id2label[predicted[piece]] for piece, _ in positions[0]]


def entities(words, tags):
    spans = []
    for index, label in enumerate(tags):
        if label == "O":
            continue
        prefix, kind = label.split("-", 1)
        if prefix == "I" and spans and spans[-1]["kind"] == kind and spans[-1]["end"] == index:
            spans[-1]["end"] += 1
        else:
            spans.append(dict(start=index, end=index + 1, kind=kind, source="model"))

    joined = " ".join(words)
    starts, cursor = [], 0
    for word in words:
        starts.append(cursor)
        cursor += len(word) + 1
    for match in DATE.finditer(joined):
        indices = [index for index, start in enumerate(starts) if match.start() <= start < match.end()]
        start, end = indices[0], indices[-1] + 1
        spans = [span for span in spans if span["end"] <= start or span["start"] >= end]
        spans.append(dict(start=start, end=end, kind="DATE", source="date pattern"))
    for span in spans:
        span["text"] = " ".join(words[span["start"]:span["end"]])
    return sorted(spans, key=lambda span: span["start"])


def predict(architecture, words):
    model = load("next", architecture)
    if architecture == "ngram":
        scores = ngram_distribution(model, words)
    else:
        import torch
        from neural import encode

        network, vocabulary, labels = model
        ids = torch.tensor([encode(["<start>"] + words, vocabulary)])
        with torch.inference_mode():
            probabilities = network(ids)[0, -1].softmax(-1).tolist()
        scores = dict(zip(labels, probabilities))
    ranked = sorted(scores, key=scores.get, reverse=True)
    candidates = [word for word in ranked if not word.startswith("<") and any(char.isalpha() for char in word)]
    return [dict(word=word, probability=scores[word]) for word in candidates[:5]]


@app.post("/api/analyze/{task}")
def analyze(task: str, request: Request):
    if request.model not in MODELS.get(task, ()):
        raise HTTPException(404, "Unknown task or model")
    words = list(tokenize(request.text))
    if not words or len(words) > 150:
        raise HTTPException(422, "Enter text with 1–150 tokens.")
    if not available(task, request.model):
        raise HTTPException(503, f"Train this model with python train.py {task} {request.model}")
    if task == "next":
        return {"predictions": predict(request.model, words)}
    tags = tag(task, request.model, words)
    return {"words": words, "entities": entities(words, tags)} if task == "ner" else {"words": words, "tags": tags}


app.mount("/", StaticFiles(directory=ROOT / "static", html=True), name="studio")
