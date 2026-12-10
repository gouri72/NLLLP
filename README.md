# अक्षर · Akshar Hindi NLP Studio

A local web app for exploring Hindi named entities, probable next words, and parts of speech. Switch models in one workspace, try the built-in Hindi examples, or paste your own text. Each trained model has an evaluation panel with measurements from its held-out test set. The interface and Hindi fonts are bundled for local use.

## Run on Windows

Install Python 3.11 or 3.12 and Git. Open PowerShell and run the following commands. A CPU is sufficient for inference and baseline training.

```powershell
git clone https://github.com/gouri72/NLLLP.git
cd NLLLP
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install "transformers>=4.51,<5" sentencepiece
.\.venv\Scripts\python.exe -m uvicorn app:app
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). On macOS and Linux, use `python3 -m venv .venv` and replace `.\.venv\Scripts\python.exe` with `.venv/bin/python`. For the CRFs and N-gram alone, install only `requirements.txt`.

## Tasks and evaluation

| Task | Models | Evaluation |
| --- | --- | --- |
| Named entity recognition | IndicBERT v2, MuRIL, multilingual BERT, CRF | Strict entity-span precision, recall, F1 |
| Next-word prediction | Smoothed trigram with bigram and unigram backoff, LSTM, GRU | Perplexity, top-1 accuracy, top-5 accuracy |
| Part-of-speech tagging | Linear-chain CRF, word-level BiLSTM, IndicBERT v2 | Token accuracy, macro precision, recall, F1 |

NER uses BIO labels for person, organization, and location. The interface also highlights common numeric and Hindi month-name date formats using a separate pattern. Dates are outside the WikiANN label set and entity evaluation. The POS models predict Universal POS tags such as NOUN, PROPN, VERB, ADJ, and PRON. Next-word evaluation includes unknown words and punctuation in the model vocabulary. The UI filters these from the five clickable suggestions. Candidate scores are the underlying probabilities before filtering.

## Results from the included checkpoints

| Task | Strongest included result for the metric |
| --- | --- |
| Named entity recognition | CRF, 84.43% entity F1 |
| Next-word prediction | N-gram, 32.47% top-1 and 55.77% top-5. GRU, 60.91 perplexity. |
| Part-of-speech tagging | CRF, 95.82% token accuracy and 91.04% macro F1 |

## Public data and attribution

| Source | Use | Terms |
| --- | --- | --- |
| [WikiANN Hindi / PAN-X](https://huggingface.co/datasets/unimelb-nlp/wikiann), Pan et al. (2017) and Rahimi et al. (2019) | BIO entity labels | The dataset card lists no confirmed dataset-wide license. Training files are downloaded from the original publisher on demand. |
| [Universal Dependencies Hindi HDTB r2.17](https://github.com/UniversalDependencies/UD_Hindi-HDTB/tree/r2.17) | Universal POS labels and Hindi text for next-word training | CC BY-NC-SA 4.0. Use the HDTB-derived artifacts for noncommercial purposes under the same terms. |

Source corpus files are cached under `data/`. Training uses the published train partition and evaluation uses the published test partition. Reports under `artifacts/` record sample counts and configuration. No API key is needed. User input stays in the local application. Font licenses are included in `static/fonts/`.

## Reproduce training

With the dependencies installed, use the virtual environment's Python for the commands below. Run them from the repository root.

```text
python train.py ner crf
python train.py next ngram
python train.py next lstm --batch-size 64 --threads 2 --epochs 2
python train.py next gru --batch-size 64 --threads 2 --epochs 2
python train.py pos crf
python train.py pos bilstm --batch-size 64 --threads 2
python train.py ner indicbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
python train.py ner muril --freeze-encoder --balance-tags --encoder-layer=-2 --train-limit 1100 --batch-size 32 --threads 3 --epochs 8
python train.py ner mbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
python train.py pos indicbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
```

Transformer training downloads the public base encoder. These benchmark heads use reduced training partitions, so their scores are comparisons of the shipped configurations. `--freeze-encoder` trains and saves a compact classification head. Its first inference also needs the matching encoder in the local Hugging Face cache or an internet connection to retrieve it. Omit the flag to fine-tune and save the full model. Use smaller `--train-limit` and `--test-limit` values for a quick run. Restart the server after replacing a trained model. Load only trusted project checkpoints.

For Phase 1 corpus reuse, pass `--corpus path/to/sentences.txt` to any next-word training command. Use UTF-8 text with one sentence per line. The trainer deduplicates sentences and uses a seeded 90/10 train/test split.

## API

- `GET /api/models` lists model readiness and available evaluation reports.
- `POST /api/analyze/{task}` accepts a JSON body such as `{"text":"भारत सरकार ने","model":"ngram"}`. Task values are `ner`, `next`, and `pos`.
- Interactive API documentation is at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).
