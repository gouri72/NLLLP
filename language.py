"""Hindi tokenization, readable POS features, and a backoff trigram model."""
from collections import Counter, defaultdict
import unicodedata

MODELS = {
    "ner": ("crf", "indicbert", "muril", "mbert"),
    "next": ("ngram", "lstm", "gru"),
    "pos": ("crf", "bilstm", "indicbert"),
}


def tokenize(text):
    word = []
    for char in unicodedata.normalize("NFC", text):
        if unicodedata.category(char)[0] in "LMN" or char in "\u200c\u200d":
            word.append(char)
        else:
            if word:
                yield "".join(word)
                word.clear()
            if not char.isspace():
                yield char
    if word:
        yield "".join(word)


def features(words, index):
    word = words[index]
    return {
        "word": word,
        "prefix": word[:2],
        "suffix2": word[-2:],
        "suffix3": word[-3:],
        "numeric": word.isdigit(),
        "previous": words[index - 1] if index else "<start>",
        "following": words[index + 1] if index + 1 < len(words) else "<end>",
    }


def sentence_features(words):
    return [features(words, index) for index in range(len(words))]


def fit_ngram(sentences, vocab_size):
    frequency = Counter(word for sentence in sentences for word in sentence)
    vocab = sorted(word for word, _ in frequency.most_common(vocab_size - 1))
    known = set(vocab)
    counts = defaultdict(Counter)
    for sentence in sentences:
        history = ["<start>", "<start>"]
        for raw in sentence:
            word = raw if raw in known else "<unk>"
            for order in range(3):
                context = tuple(history[-order:]) if order else ()
                counts[context][word] += 1
            history.append(word)
    return vocab + ["<unk>"], dict(counts)


def ngram_distribution(model, history):
    vocab, counts = model
    known = set(vocab)
    context = ["<start>", "<start>"] + [word if word in known else "<unk>" for word in history[-2:]]
    probability = dict.fromkeys(vocab, 1 / len(vocab))
    for key in ((), tuple(context[-1:]), tuple(context[-2:])):
        observed = counts.get(key, {})
        total = sum(observed.values())
        if total:
            smoothing = 5
            probability = {
                word: (observed.get(word, 0) + smoothing * backoff) / (total + smoothing)
                for word, backoff in probability.items()
            }
    return probability
