"""Train and evaluate one model on official Hindi corpus splits."""
import argparse
from collections import Counter
from itertools import islice
import json
import math
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from seqeval.metrics import precision_score, recall_score, f1_score
from seqeval.scheme import IOB2

from data_sources import ner_data, ud_data
from language import fit_ngram, ngram_distribution, sentence_features, tokenize

ROOT = Path(__file__).resolve().parent / "artifacts"
MODELS = {
    "ner": ("crf", "indicbert", "muril", "mbert"),
    "pos": ("crf", "bilstm", "indicbert"),
    "next": ("ngram", "lstm", "gru"),
}


def tag_metrics(task, expected, predictions):
    if task == "ner":
        return {
            key: function(expected, predictions, mode="strict", scheme=IOB2, zero_division=0)
            for key, function in (("precision", precision_score), ("recall", recall_score), ("f1", f1_score))
        }
    expected = [label for sentence in expected for label in sentence]
    predictions = [label for sentence in predictions for label in sentence]
    precision, recall, f1, _ = precision_recall_fscore_support(
        expected, predictions, average="macro", zero_division=0
    )
    return dict(accuracy=accuracy_score(expected, predictions), precision=precision, recall=recall, f1=f1)


def next_metrics(loss, top1, top5, total):
    return dict(perplexity=math.exp(loss / total), top1=top1 / total, top5=top5 / total, tokens=total)


def train_baseline(args, train, test, destination):
    if args.model == "crf":
        import sklearn_crfsuite

        model = sklearn_crfsuite.CRF(
            algorithm="lbfgs", c1=0.1, c2=0.1, max_iterations=args.iterations,
            all_possible_transitions=True,
        )
        model.fit([sentence_features(words) for words, _ in train], [labels for _, labels in train])
        predicted = model.predict([sentence_features(words) for words, _ in test])
        metrics = tag_metrics(args.task, [labels for _, labels in test], predicted)
    else:
        model = fit_ngram([words for words, _ in train], args.vocab_size)
        vocab = set(model[0])
        loss = top1 = top5 = total = 0
        from functools import lru_cache

        @lru_cache(maxsize=4096)
        def scores(context):
            distribution = ngram_distribution(model, context)
            ranked = sorted(distribution, key=distribution.get, reverse=True)[:5]
            return np.array(list(distribution.values())), ranked

        ids = {word: index for index, word in enumerate(model[0])}
        for words, _ in test:
            history = []
            for word in words:
                target = word if word in vocab else "<unk>"
                probabilities, ranked = scores(tuple(history[-2:]))
                loss -= math.log(probabilities[ids[target]])
                top1 += target == ranked[0]
                top5 += target in ranked
                total += 1
                history.append(target)
        metrics = next_metrics(loss, top1, top5, total)
    joblib.dump(model, destination.with_suffix(".joblib"), compress=3)
    return metrics


def vocabulary_for(train, size):
    counts = Counter(word for words, _ in train for word in words)
    words = ["<pad>", "<unk>", "<start>"] + [word for word, _ in counts.most_common(size - 3)]
    return {word: index for index, word in enumerate(words)}


def train_recurrent(args, train, test, destination):
    import torch
    from torch.nn.utils.rnn import pad_sequence
    from neural import Recurrent, encode

    torch.manual_seed(args.seed)
    torch.set_num_threads(args.threads)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    predicting = args.task == "next"
    vocabulary = vocabulary_for(train, args.vocab_size)
    labels = list(vocabulary) if predicting else sorted({label for _, tags in train for label in tags})
    label_ids = {label: index for index, label in enumerate(labels)}
    model = Recurrent(args.model, len(vocabulary), len(labels)).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    criterion = torch.nn.CrossEntropyLoss(ignore_index=-100, reduction="sum")

    def batches(rows, shuffle=False):
        order = torch.randperm(len(rows)).tolist() if shuffle else range(len(rows))
        for start in range(0, len(rows), args.batch_size):
            words, tags = zip(*(rows[index] for index in order[start:start + args.batch_size]))
            inputs = [torch.tensor(encode((["<start>"] + sentence[:-1]) if predicting else sentence, vocabulary))
                      for sentence in words]
            targets = [torch.tensor(encode(sentence, vocabulary)) for sentence in words] if predicting else [
                torch.tensor([label_ids.get(tag, -100) for tag in sentence]) for sentence in tags
            ]
            yield pad_sequence(inputs, batch_first=True).to(device), pad_sequence(
                targets, batch_first=True, padding_value=-100
            ).to(device), tags

    for epoch in range(args.epochs):
        model.train()
        for inputs, targets, _ in batches(train, shuffle=True):
            optimizer.zero_grad()
            logits = model(inputs)
            loss = criterion(logits.transpose(1, 2), targets) / targets.ne(-100).sum()
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
        print(f"Finished epoch {epoch + 1}/{args.epochs}", flush=True)

    model.eval()
    loss = top1 = top5 = total = 0
    expected, predicted = [], []
    with torch.inference_mode():
        for inputs, targets, tags in batches(test):
            logits = model(inputs)
            if predicting:
                valid = targets.ne(-100)
                ranked = logits[valid].topk(min(5, len(labels)), dim=-1).indices
                truth = targets[valid].unsqueeze(1)
                loss += criterion(logits.transpose(1, 2), targets).item()
                top1 += (ranked[:, :1] == truth).sum().item()
                top5 += (ranked == truth).any(1).sum().item()
                total += len(ranked)
            else:
                expected.extend(tags)
                predicted.extend([labels[index] for index in row[:len(tag)]] for row, tag in
                                 zip(logits.argmax(-1).tolist(), tags))
    torch.save(dict(state=model.cpu().state_dict(), labels=labels, vocabulary=vocabulary), destination.with_suffix(".pt"))
    return next_metrics(loss, top1, top5, total) if predicting else tag_metrics(args.task, expected, predicted)


def train_transformer(args, train, test, destination):
    import torch
    from transformers import AutoModelForTokenClassification, AutoTokenizer
    from neural import ENCODERS, transformer_batch

    torch.manual_seed(args.seed)
    torch.set_num_threads(args.threads)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    labels = sorted({label for _, tags in train for label in tags})
    label_ids = {label: index for index, label in enumerate(labels)}
    tokenizer = AutoTokenizer.from_pretrained(ENCODERS[args.model], use_fast=True)
    if not tokenizer.is_fast:
        raise RuntimeError("Training requires a fast tokenizer with word alignment")
    model = AutoModelForTokenClassification.from_pretrained(
        ENCODERS[args.model], num_labels=len(labels), id2label=dict(enumerate(labels)), label2id=label_ids
    ).to(device)
    if args.freeze_encoder:
        model.base_model.requires_grad_(False)
    optimizer = torch.optim.AdamW(
        (parameter for parameter in model.parameters() if parameter.requires_grad),
        lr=0.003 if args.freeze_encoder else 3e-5,
    )
    for epoch in range(args.epochs):
        model.train()
        if args.freeze_encoder:
            model.base_model.eval()
        order = torch.randperm(len(train)).tolist()
        for start in range(0, len(order), args.batch_size):
            words, tags = zip(*(train[index] for index in order[start:start + args.batch_size]))
            batch, _ = transformer_batch(tokenizer, list(words), list(tags), label_ids)
            optimizer.zero_grad()
            model(**batch.to(device)).loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
        print(f"Finished epoch {epoch + 1}/{args.epochs}", flush=True)
    model.eval()
    expected, predicted = [], []
    with torch.inference_mode():
        for start in range(0, len(test), args.batch_size):
            words, tags = zip(*test[start:start + args.batch_size])
            batch, positions = transformer_batch(tokenizer, list(words))
            output = model(**batch.to(device)).logits.argmax(-1).tolist()
            for row, gold, indices in zip(output, tags, positions):
                expected.append([gold[word] for _, word in indices])
                predicted.append([labels[row[piece]] for piece, _ in indices])
    if args.freeze_encoder:
        torch.save({
            "state": model.classifier.cpu().state_dict(),
            "labels": labels,
            "revision": model.config._commit_hash,
        }, destination.with_suffix(".head.pt"))
    else:
        model.save_pretrained(destination)
        tokenizer.save_pretrained(destination)
    return tag_metrics(args.task, expected, predicted)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", choices=MODELS)
    parser.add_argument("model")
    parser.add_argument("--train-limit", type=int)
    parser.add_argument("--test-limit", type=int)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--vocab-size", type=int, default=2000)
    parser.add_argument("--iterations", type=int, default=60)
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--freeze-encoder", action="store_true", help="Train and save only the transformer classifier head")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--corpus", type=Path, help="Optional UTF-8 next-word corpus, one sentence per line")
    args = parser.parse_args()
    if args.model not in MODELS[args.task]:
        parser.error(f"Choose one of {', '.join(MODELS[args.task])} for {args.task}")
    if args.corpus and args.task != "next":
        parser.error("--corpus is only available for next-word training")
    if any(value is not None and value < 1 for value in (
        args.train_limit, args.test_limit, args.epochs, args.batch_size, args.iterations, args.threads
    )) or args.vocab_size < 8:
        parser.error("Limits and training settings must be positive, with a vocabulary of at least 8")
    source = ner_data if args.task == "ner" else ud_data
    if args.corpus:
        import random

        unique = dict.fromkeys(tuple(tokenize(line)) for line in args.corpus.read_text(encoding="utf-8").splitlines())
        rows = [(list(words), []) for words in unique if words]
        random.Random(args.seed).shuffle(rows)
        cutoff = int(len(rows) * 0.9)
        train, test = rows[:cutoff][:args.train_limit], rows[cutoff:][:args.test_limit]
    else:
        train = list(islice(source("train"), args.train_limit))
        test = list(islice(source("test"), args.test_limit))
    if not train or not test:
        parser.error("Both the training and test partitions must contain sentences")
    ROOT.mkdir(exist_ok=True)
    destination = ROOT / f"{args.task}-{args.model}"
    print(f"Training {args.task}/{args.model} on {len(train)} sentences", flush=True)
    if args.model in ("crf", "ngram"):
        metrics = train_baseline(args, train, test, destination)
    elif args.model in ("lstm", "gru", "bilstm"):
        metrics = train_recurrent(args, train, test, destination)
    else:
        metrics = train_transformer(args, train, test, destination)
    report = dict(dataset="Custom corpus" if args.corpus else "WikiANN Hindi" if args.task == "ner"
                  else "UD Hindi HDTB r2.17", train_sentences=len(train), test_sentences=len(test),
                  settings={key: value for key, value in vars(args).items() if key != "corpus"}, metrics=metrics)
    destination.with_suffix(".json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
