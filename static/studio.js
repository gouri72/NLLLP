const examples = {
  ner: [
    ["अंतरिक्ष", "१५ अगस्त २०२३ को नरेंद्र मोदी ने नई दिल्ली में इसरो के वैज्ञानिकों से मुलाकात की।"],
    ["खेल", "सचिन तेंदुलकर मुंबई में भारतीय क्रिकेट कंट्रोल बोर्ड के कार्यक्रम में शामिल हुए।"],
    ["समाचार", "रतन टाटा ने 12/03/2024 को दिल्ली में टाटा समूह के प्रतिनिधियों से मुलाकात की।"],
  ],
  next: [
    ["मौसम", "आज दिल्ली में मौसम"],
    ["समाचार", "भारत सरकार ने"],
    ["यात्रा", "हम कल सुबह"],
  ],
  pos: [
    ["बगीचा", "छोटा बच्चा सुंदर बगीचे में धीरे-धीरे दौड़ रहा है।"],
    ["किताब", "उसने बाजार से दो नई किताबें खरीदीं।"],
    ["बारिश", "अगर बारिश होगी तो हम घर पर रहेंगे।"],
  ],
};

const names = {
  crf: "CRF", indicbert: "IndicBERT", muril: "MuRIL", mbert: "Multilingual BERT",
  ngram: "N-gram", lstm: "LSTM", gru: "GRU", bilstm: "BiLSTM",
};
const entityNames = {PER: "Person", LOC: "Location", ORG: "Organization", DATE: "Date"};
const posNames = {
  ADJ: "Adjective", ADP: "Adposition", ADV: "Adverb", AUX: "Auxiliary",
  CCONJ: "Coordinating conjunction", DET: "Determiner", INTJ: "Interjection",
  NOUN: "Noun", NUM: "Numeral", PART: "Particle", PRON: "Pronoun", PROPN: "Proper noun",
  PUNCT: "Punctuation", SCONJ: "Subordinating conjunction", SYM: "Symbol", VERB: "Verb", X: "Other",
};
const metricNames = {
  precision: "Precision", recall: "Recall", f1: "F1 score", accuracy: "Accuracy",
  perplexity: "Perplexity", top1: "Top-1 accuracy", top5: "Top-5 accuracy",
};
const $ = (selector) => document.querySelector(selector);
const input = $("#input");
const selection = $("#model");
const run = $("#run");
const result = $("#result");
const status = $("#status");
const taskButtons = [...document.querySelectorAll("[data-task]")];
const drafts = Object.fromEntries(Object.entries(examples).map(([key, items]) => [key, items[0][1]]));
const presets = {};
let task = "ner";
let catalog = {};
let pending;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formatProbability(value) {
  return new Intl.NumberFormat("en", {style: "percent", maximumFractionDigits: 1}).format(value);
}

function updateCount() {
  $("#count").textContent = `${input.value.length} / 1200`;
  run.disabled = !catalog[task]?.some((item) => item.id === selection.value && item.ready) ||
    !input.value.trim() || Boolean(pending);
}

function renderEvaluation() {
  const report = catalog[task]?.find((item) => item.id === selection.value)?.report;
  $("#evaluation-model").textContent = names[selection.value] || "";
  const panel = $("#evaluation");
  panel.replaceChildren();
  if (!report) {
    panel.append(element("p", "Evaluation appears here after the selected model is trained."));
    return;
  }
  panel.append(element("p", `${report.dataset} · ${report.train_sentences.toLocaleString()} training sentences · ${report.test_sentences.toLocaleString()} test sentences`));
  const metrics = element("div", undefined, "metrics");
  for (const [metric, value] of Object.entries(report.metrics)) {
    if (!metricNames[metric]) continue;
    const item = element("div", metricNames[metric], "metric");
    item.append(element("strong", metric === "perplexity" ? value.toFixed(2) : formatProbability(value)));
    metrics.append(item);
  }
  panel.append(metrics);
  const definition = {
    ner: "Exact-match entity spans and types. Dates use a separate pattern and are excluded from these model scores.",
    next: "Scores use the full model vocabulary, including punctuation and the unknown-word class.",
    pos: "Token accuracy and macro-averaged precision, recall, and F1 across POS labels.",
  };
  panel.append(element("p", definition[task]));
}

function selectTask(nextTask) {
  pending?.abort();
  pending = undefined;
  drafts[task] = input.value || drafts[task];
  task = nextTask;
  input.value = drafts[task];
  for (const button of taskButtons) button.setAttribute("aria-pressed", String(button.dataset.task === task));
  const examplesContainer = $("#examples");
  examplesContainer.replaceChildren();
  for (const [label, text] of examples[task]) {
    const button = element("button", label);
    button.type = "button";
    button.lang = "hi";
    button.addEventListener("click", () => {
      input.value = text;
      updateCount();
      analyze();
    });
    examplesContainer.append(button);
  }
  selection.replaceChildren();
  for (const item of catalog[task] || []) {
    const option = new Option(names[item.id] + (item.ready ? "" : " · training required"), item.id);
    option.disabled = !item.ready;
    selection.add(option);
  }
  selection.value = presets[task] ?? catalog[task]?.find((item) => item.ready)?.id ?? "";
  selection.disabled = !selection.value;
  renderEvaluation();
  updateCount();
  if (selection.value) analyze();
  else {
    status.textContent = "Setup needed";
    result.replaceChildren(element("p", "Train a model for this task using the project setup instructions.", "placeholder"));
  }
}

function badge(word, label, kind) {
  const item = element("span", undefined, "tag");
  if (kind) item.dataset.kind = kind;
  const surface = element("strong", word);
  surface.lang = "hi";
  item.append(surface, element("small", label));
  return item;
}

function showEntities(data) {
  const annotation = element("div", undefined, "annotation");
  annotation.lang = "hi";
  let cursor = 0;
  for (const span of data.entities) {
    if (span.start > cursor) annotation.append(data.words.slice(cursor, span.start).join(" ") + " ");
    const highlight = element("mark", span.text, "highlight");
    highlight.dataset.kind = span.kind;
    highlight.title = entityNames[span.kind];
    annotation.append(highlight, " ");
    cursor = span.end;
  }
  annotation.append(data.words.slice(cursor).join(" "));
  result.append(annotation);
  if (!data.entities.length) {
    result.append(element("p", "No entities found in this passage.", "placeholder"));
    return;
  }
  const list = element("div", undefined, "item-list");
  for (const span of data.entities) {
    const label = entityNames[span.kind] + (span.source === "model" ? "" : " · pattern");
    list.append(badge(span.text, label, span.kind));
  }
  result.append(list);
}

function showPOS(data) {
  const list = element("div", undefined, "item-list");
  for (let i = 0; i < data.words.length; i++) {
    const tag = data.tags[i];
    const item = badge(data.words[i], tag);
    item.title = posNames[tag] || tag;
    item.querySelector("small").textContent = posNames[tag] || tag;
    list.append(item);
  }
  result.append(list);
}

function showPredictions(data) {
  for (const {word, probability} of data.predictions) {
    const row = element("div", undefined, "prediction");
    const button = element("button", word);
    button.lang = "hi";
    button.title = "Append to text";
    button.addEventListener("click", () => {
      input.value = `${input.value.trimEnd()} ${word}`.slice(0, input.maxLength);
      analyze();
    });
    const meter = element("meter");
    meter.min = 0;
    meter.max = 1;
    meter.value = probability;
    meter.setAttribute("aria-label", `Probability for ${word}`);
    row.append(button, meter, element("span", formatProbability(probability)));
    result.append(row);
  }
}

async function analyze() {
  if (!selection.value || !input.value.trim()) return;
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  status.textContent = "Analyzing…";
  result.replaceChildren();
  updateCount();
  try {
    const response = await fetch(`/api/analyze/${task}`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({text: input.value, model: selection.value}),
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok) throw Error(typeof data.detail === "string" ? data.detail : "Check the input and try again.");
    if (pending !== controller) return;
    if (task === "ner") showEntities(data);
    else if (task === "pos") showPOS(data);
    else showPredictions(data);
    status.textContent = task === "ner" ? `${data.entities.length} found` : task === "pos" ? `${data.words.length} tokens` : "Click a word to append it";
  } catch (error) {
    if (pending !== controller) return;
    status.textContent = "Analysis unavailable";
    result.append(element("p", error.message, "placeholder"));
  } finally {
    if (pending === controller) {
      pending = undefined;
      updateCount();
    }
  }
}

for (const button of taskButtons) button.addEventListener("click", () => selectTask(button.dataset.task));
$("#editor").addEventListener("submit", (event) => {
  event.preventDefault();
  analyze();
});
input.addEventListener("input", updateCount);
selection.addEventListener("change", () => {
  presets[task] = selection.value;
  renderEvaluation();
  analyze();
});
input.value = drafts[task];
updateCount();
fetch("/api/models")
  .then((response) => {
    if (!response.ok) throw Error("The model catalog is unavailable.");
    return response.json();
  })
  .then((models) => {
    catalog = models;
    selectTask(task);
  })
  .catch((error) => {
    status.textContent = "Setup needed";
    result.append(element("p", error.message, "placeholder"));
  });
