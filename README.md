# शब्ददर्पण · Hindi Corpus Dashboard and NLP Studio

Open the homepage to explore the ShabdDarpan corpus dashboard from the NLP repository. Choose **NLP Studio** in the header to use the live models. The bundled React build runs on the same FastAPI server. See [the corpus guide](CORPUS.md) for Phase 1 analysis and artifact generation. To rebuild the frontend, run `npm ci` and `npm run build` inside `ui/`; then copy the contents of `ui/dist/` into `static/`.

A local web app for exploring Hindi named entities, probable next words, and parts of speech. Switch models in one workspace, try the built-in Hindi examples, or paste your own text. Each trained model has an evaluation panel with measurements from its held-out test set. The interface and Hindi fonts are bundled for local use.

## Run the complete studio

Install Git and Python 3.11 or 3.12. Run the commands from the repository root after cloning. The included checkpoints let you start the UI and use the models without retraining.

### Windows PowerShell

The PowerShell function below runs commands with this project's virtual environment. Run the function again in any new terminal that needs the `akshar` command.

```powershell
git clone https://github.com/gouri72/NLLLP.git
cd NLLLP
py -3.12 -m venv .venv
function akshar { & .\.venv\Scripts\python.exe @args }
akshar -m pip install "torch>=2.6,<3" --index-url https://download.pytorch.org/whl/cpu
akshar -m pip install -r requirements-neural.txt
akshar -m uvicorn app:app --host 127.0.0.1 --port 8000
```

If you installed Python 3.11, use `py -3.11 -m venv .venv` in the third line.

### macOS or Linux

```bash
git clone https://github.com/gouri72/NLLLP.git
cd NLLLP
python3.12 -m venv .venv
akshar() { .venv/bin/python "$@"; }
```

Run this additional command on Linux for the CPU build of PyTorch.

```bash
akshar -m pip install "torch>=2.6,<3" --index-url https://download.pytorch.org/whl/cpu
```

Then run these commands on either macOS or Linux. Use `python3.11` in the setup block if that is your installed version.

```bash
akshar -m pip install -r requirements-neural.txt
akshar -m uvicorn app:app --host 127.0.0.1 --port 8000
```

### Open and use the app

Keep Uvicorn running and open [the studio](http://127.0.0.1:8000). FastAPI serves the frontend and the inference API on the same port. Choose **Entity recognition**, **Next-word prediction**, or **POS tagging**, then select a model and click **Analyze**. Open **Hindi keyboard** to insert Devanagari characters directly into the editor. **Model evaluation** shows test scores for the selected model. Choose a percentage metric and hover over or focus a legend item to highlight its share in the waffle chart. Use **Ctrl+C** in the server terminal to stop it.

The bundled CRF, N-gram, LSTM, GRU, and BiLSTM checkpoints run locally once dependencies are installed. IndicBERT v2, MuRIL, and multilingual BERT need internet on first use to download their base encoders if the files are missing from the Hugging Face cache. No API key is required.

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

Run these commands from the repository root using the `akshar` function from your setup section. Stop the server first if it is running. Each command trains one model, evaluates it on the test partition, and writes its checkpoint and JSON metrics under `artifacts/`, replacing that model's included files. Datasets are downloaded automatically on the first training run.

```text
akshar train.py ner crf
akshar train.py next ngram
akshar train.py next lstm --batch-size 64 --threads 2 --epochs 2
akshar train.py next gru --batch-size 64 --threads 2 --epochs 2
akshar train.py pos crf
akshar train.py pos bilstm --batch-size 64 --threads 2
akshar train.py ner indicbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
akshar train.py ner muril --freeze-encoder --balance-tags --encoder-layer=-2 --train-limit 1100 --batch-size 32 --threads 3 --epochs 8
akshar train.py ner mbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
akshar train.py pos indicbert --freeze-encoder --train-limit 1100 --batch-size 32 --threads 2 --epochs 2
```

Transformer training downloads the public base encoder. These benchmark heads use reduced training partitions, so their scores are comparisons of the shipped configurations. `--freeze-encoder` trains and saves a compact classification head. Its first inference also needs the matching encoder in the local Hugging Face cache or an internet connection to retrieve it. Omit the flag to fine-tune and save the full model. Use smaller `--train-limit` and `--test-limit` values for a quick run. Restart the server after replacing a trained model. Load only trusted project checkpoints.

For Phase 1 corpus reuse, pass `--corpus` to any next-word training command, for example `akshar train.py next ngram --corpus ./sentences.txt`. Use UTF-8 text with one sentence per line. The trainer deduplicates sentences and uses a seeded 90/10 train/test split.

## Test the API

Keep Uvicorn running and open a second terminal. To test without typing commands, use [interactive API docs](http://127.0.0.1:8000/docs). `GET /api/models` lists checkpoints and evaluation reports. The three analysis routes take a JSON object with `text` and `model`.

### Windows PowerShell

```powershell
$base = 'http://127.0.0.1:8000'
Invoke-RestMethod "$base/api/models" | ConvertTo-Json -Depth 8

function Invoke-AksharAnalysis($task, $model, $text) {
    $body = @{ model = $model; text = $text } | ConvertTo-Json -Compress
    Invoke-RestMethod "$base/api/analyze/$task" -Method Post -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body)) |
        ConvertTo-Json -Depth 8
}

Invoke-AksharAnalysis 'ner' 'crf' 'महात्मा गांधी का जन्म गुजरात में हुआ था।'
Invoke-AksharAnalysis 'next' 'ngram' 'भारत सरकार ने'
Invoke-AksharAnalysis 'pos' 'crf' 'भारत सरकार ने नई योजना शुरू की।'
```

### macOS or Linux

```bash
base=http://127.0.0.1:8000
curl -fsS "$base/api/models"
curl -fsS "$base/api/analyze/ner" -H 'Content-Type: application/json' -d '{"model":"crf","text":"महात्मा गांधी का जन्म गुजरात में हुआ था।"}'
curl -fsS "$base/api/analyze/next" -H 'Content-Type: application/json' -d '{"model":"ngram","text":"भारत सरकार ने"}'
curl -fsS "$base/api/analyze/pos" -H 'Content-Type: application/json' -d '{"model":"crf","text":"भारत सरकार ने नई योजना शुरू की।"}'
```
