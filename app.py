"""Local Hindi NLP studio and inference API."""
from functools import lru_cache
from importlib.util import find_spec
import json
from pathlib import Path
import re
import unicodedata

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
import joblib
from pydantic import BaseModel, Field

from language import MODELS, ngram_distribution, sentence_features, tokenize

ROOT = Path(__file__).resolve().parent
ARTIFACTS = ROOT / "artifacts"
BASELINES = {"crf", "ngram"}
RECURRENT = {"bilstm", "lstm", "gru"}
MONTHS = "जनवरी फरवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर सितम्बर अक्टूबर नवंबर नवम्बर दिसंबर दिसम्बर".split()
DATE = re.compile(
    r"\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\s*([/.-])\s*\d{1,2}\s*\1\s*\d{2,4})\b"
    r"|\b\d{1,2}\s+(?:" + "|".join(MONTHS) + r")(?:\s+\d{4})?(?!\w)"
)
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


@lru_cache(maxsize=6)
def load(task, architecture):
    path = location(task, architecture)
    if architecture in BASELINES:
        return joblib.load(path)
    from neural import recurrent_load

    return recurrent_load(path, architecture)


@lru_cache(maxsize=1)
def load_transformer(architecture, path):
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
    network.config.akshar_encoder_layer = head.get("layer", -1)
    return network.eval(), AutoTokenizer.from_pretrained(source, **options)


def dependencies_ready(architecture):
    if architecture in BASELINES:
        return True
    if architecture in RECURRENT:
        return find_spec("torch") is not None
    return all(find_spec(name) is not None for name in ("torch", "transformers", "sentencepiece"))


@app.get("/api/models")
def models():
    result = {}
    for task, architectures in MODELS.items():
        result[task] = []
        for architecture in architectures:
            report = ARTIFACTS / f"{task}-{architecture}.json"
            trained = available(task, architecture)
            reason = None
            if not trained:
                reason = "training required"
            elif not dependencies_ready(architecture):
                reason = "install neural dependencies"
            result[task].append(dict(
                id=architecture,
                ready=reason is None,
                reason=reason,
                report=json.loads(report.read_text(encoding="utf-8")) if trained and report.is_file() else None,
            ))
    return result


def tag(task, architecture, words):
    if architecture in BASELINES | RECURRENT:
        model = load(task, architecture)
    else:
        try:
            model = load_transformer(architecture, location(task, architecture))
        except (ImportError, OSError) as error:
            raise HTTPException(
                503, "Install the neural dependencies and connect to the internet to load the base encoder."
            ) from error
    if architecture == "crf":
        return list(model.predict_single(sentence_features(words)))
    import torch
    from neural import encode, transformer_batch, transformer_logits

    with torch.inference_mode():
        if architecture in RECURRENT:
            network, vocabulary, labels = model
            ids = torch.tensor([encode(words, vocabulary)])
            return [labels[index] for index in network(ids)[0].argmax(-1).tolist()]
        network, tokenizer = model
        batch, positions = transformer_batch(tokenizer, [words])
        if len(positions[0]) != len(words):
            raise HTTPException(422, "This passage exceeds the transformer context. Try a shorter passage.")
        layer = getattr(network.config, "akshar_encoder_layer", -1)
        predicted = transformer_logits(network, batch, layer)[0].argmax(-1).tolist()
        return [network.config.id2label[predicted[piece]] for piece, _ in positions[0]]


def entities(text, words, tags):
    spans = []
    for index, label in enumerate(tags):
        if label == "O":
            continue
        prefix, kind = label.split("-", 1)
        if prefix == "I" and spans and spans[-1]["kind"] == kind and spans[-1]["end"] == index:
            spans[-1]["end"] += 1
        else:
            spans.append(dict(start=index, end=index + 1, kind=kind, source="model"))

    offsets, cursor = [], 0
    for word in words:
        start = text.index(word, cursor)
        cursor = start + len(word)
        offsets.append((start, cursor))
    for match in DATE.finditer(text):
        indices = [index for index, (start, end) in enumerate(offsets)
                   if start < match.end() and end > match.start()]
        start, end = indices[0], indices[-1] + 1
        spans = [span for span in spans if span["end"] <= start or span["start"] >= end]
        spans.append(dict(start=start, end=end, kind="DATE", source="date pattern"))

    cursor = 0
    segments = []
    spans.sort(key=lambda span: span["start"])
    for span in spans:
        start, end = offsets[span["start"]][0], offsets[span["end"] - 1][1]
        if cursor < start:
            segments.append({"text": text[cursor:start]})
        span["text"] = text[start:end]
        segments.append({"text": span["text"], "kind": span["kind"]})
        cursor = end
    if cursor < len(text):
        segments.append({"text": text[cursor:]})
    return dict(words=words, entities=spans, segments=segments)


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
    text = unicodedata.normalize("NFC", request.text)
    words = list(tokenize(text))
    if not words or len(words) > 150:
        raise HTTPException(422, "Enter text with 1–150 tokens.")
    if not available(task, request.model):
        raise HTTPException(503, f"Train this model with python train.py {task} {request.model}")
    if not dependencies_ready(request.model):
        raise HTTPException(503, "Install requirements-neural.txt to use this model.")
    if task == "next":
        return {"predictions": predict(request.model, words)}
    tags = tag(task, request.model, words)
    return entities(text, words, tags) if task == "ner" else {"words": words, "tags": tags}


app.mount("/", StaticFiles(directory=ROOT / "static", html=True), name="studio")
