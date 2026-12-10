"""Word-level recurrent models and pretrained-encoder token classifiers."""
import torch
from torch import nn
from torch.nn.utils.rnn import pack_padded_sequence, pad_packed_sequence

ENCODERS = {
    "indicbert": "ai4bharat/IndicBERTv2-MLM-only",
    "muril": "google/muril-base-cased",
    "mbert": "google-bert/bert-base-multilingual-cased",
}


class Recurrent(nn.Module):
    def __init__(self, architecture, vocabulary_size, output_size):
        super().__init__()
        self.embedding = nn.Embedding(vocabulary_size, 64, padding_idx=0)
        self.bidirectional = architecture == "bilstm"
        cell = nn.GRU if architecture == "gru" else nn.LSTM
        self.recurrent = cell(64, 96, batch_first=True, bidirectional=self.bidirectional)
        self.output = nn.Linear(192 if self.bidirectional else 96, output_size)

    def forward(self, ids):
        embedded = self.embedding(ids)
        if self.bidirectional:
            lengths = ids.ne(0).sum(1).cpu()
            packed = pack_padded_sequence(embedded, lengths, batch_first=True, enforce_sorted=False)
            values, _ = self.recurrent(packed)
            values, _ = pad_packed_sequence(values, batch_first=True, total_length=ids.shape[1])
        else:
            values, _ = self.recurrent(embedded)
        return self.output(values)


def encode(words, vocabulary):
    return [vocabulary.get(word, vocabulary["<unk>"]) for word in words]


def recurrent_load(path, architecture):
    checkpoint = torch.load(path, map_location="cpu", weights_only=True)
    model = Recurrent(architecture, len(checkpoint["vocabulary"]), len(checkpoint["labels"]))
    model.load_state_dict(checkpoint["state"])
    return model.eval(), checkpoint["vocabulary"], checkpoint["labels"]


def transformer_batch(tokenizer, words, labels=None, label_ids=None):
    batch = tokenizer(words, is_split_into_words=True, padding=True, truncation=True,
                      max_length=256, return_tensors="pt")
    first_pieces = []
    for index in range(len(words)):
        previous = None
        positions = []
        for piece, word_id in enumerate(batch.word_ids(index)):
            if word_id is not None and previous != word_id:
                positions.append((piece, word_id))
            previous = word_id
        first_pieces.append(positions)
    if labels is not None:
        targets = torch.full_like(batch["input_ids"], -100)
        for index, positions in enumerate(first_pieces):
            for piece, word_id in positions:
                targets[index, piece] = label_ids[labels[index][word_id]]
        batch["labels"] = targets
    return batch, first_pieces


def transformer_states(model, batch, layer):
    encoded = model.base_model(**batch, output_hidden_states=layer != -1)
    return encoded.last_hidden_state if layer == -1 else encoded.hidden_states[layer]


def transformer_logits(model, batch, layer):
    if layer == -1:
        return model(**batch).logits
    return model.classifier(model.dropout(transformer_states(model, batch, layer)))
