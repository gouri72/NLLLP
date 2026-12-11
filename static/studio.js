const examples = {
  ner: [
    ["अंतरिक्ष", "१५ अगस्त २०२३ को नरेंद्र मोदी ने नई दिल्ली में इसरो के वैज्ञानिकों से मुलाकात की।"],
    ["इतिहास", "महात्मा गांधी का जन्म गुजरात में हुआ था।"],
    ["समाचार", "रतन टाटा ने 12/03/2024 को दिल्ली में टाटा समूह के प्रतिनिधियों से मुलाकात की।"],
  ],
  next: [
    ["मौसम", "आज दिल्ली में मौसम"],
    ["समाचार", "भारत सरकार ने"],
    ["यात्रा", "हम कल सुबह"],
  ],
  pos: [
    ["सरकार", "भारत सरकार ने नई योजना शुरू की।"],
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
const setStatus = (text, state = "") => {
  status.dataset.state = state;
  const label = status.querySelector(".status-text");
  if (label) label.textContent = text;
  else status.textContent = text;
};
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

function renderWaffle(metrics) {
  const available = Object.keys(metrics).filter((metric) =>
    metricNames[metric] && metric !== "perplexity" && metrics[metric] >= 0 && metrics[metric] <= 1
  );
  if (!available.length) return document.createDocumentFragment();

  const panel = element("div", undefined, "score-chart");
  const waffle = element("div", undefined, "waffle");
  waffle.setAttribute("aria-hidden", "true");
  const legend = element("div", undefined, "chart-legend");
  const metricSelect = element("select");
  metricSelect.setAttribute("aria-label", "Waffle chart metric");
  for (const metric of available) metricSelect.add(new Option(metricNames[metric], metric));
  metricSelect.value = {ner: "f1", next: "top5", pos: "accuracy"}[task];
  if (!metricSelect.value) metricSelect.selectedIndex = 0;
  const shares = {score: element("button"), remaining: element("button")};

  for (const [key, button] of Object.entries(shares)) {
    button.type = "button";
    button.dataset.share = key;
    button.addEventListener("pointerenter", () => waffle.dataset.focus = key);
    button.addEventListener("pointerleave", () => waffle.dataset.focus = "");
    button.addEventListener("focus", () => waffle.dataset.focus = key);
    button.addEventListener("blur", () => waffle.dataset.focus = "");
  }

  function showShare() {
    const metric = metricSelect.value;
    const score = metrics[metric];
    shares.score.textContent = `${metricNames[metric]} · ${formatProbability(score)}`;
    shares.remaining.textContent = `Remaining to 100% · ${formatProbability(1 - score)}`;
    waffle.replaceChildren();
    for (let index = 0; index < 100; index++) {
      const cell = element("span");
      cell.dataset.share = index < Math.round(score * 100) ? "score" : "remaining";
      waffle.append(cell);
    }
  }

  metricSelect.addEventListener("change", showShare);
  legend.append(metricSelect, shares.score, shares.remaining);
  panel.append(waffle, legend);
  showShare();
  return panel;
}

function renderKeyboard() {
  const keys = "अ आ इ ई उ ऊ ए ऐ ओ औ क ख ग घ च ज ट ड त द न प ब म य र ल व श स ह ा ि ी ु ू े ै ो ौ ् ं ँ ।".split(" ");
  const keyboard = $("#keys");
  for (const key of [...keys, " "]) {
    const button = element("button", key === " " ? "␣" : key, key === " " ? "glass-key key-space" : "glass-key");
    button.type = "button";
    button.lang = "hi";
    button.setAttribute("aria-label", key === " " ? "Space" : key);
    button.addEventListener("pointerdown", (event) => {
      if (document.activeElement === input) event.preventDefault();
    });
    button.addEventListener("pointermove", (event) => {
      const bounds = button.getBoundingClientRect();
      button.style.setProperty("--x", `${event.clientX - bounds.left}px`);
      button.style.setProperty("--y", `${event.clientY - bounds.top}px`);
    });
    button.addEventListener("click", () => {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      if (input.value.length - (end - start) + key.length > input.maxLength) return;
      input.setRangeText(key, start, end, "end");
      updateCount();
      button.querySelector(".key-ripple")?.remove();
      const ripple = element("span", undefined, "key-ripple");
      ripple.setAttribute("aria-hidden", "true");
      ripple.addEventListener("animationend", () => ripple.remove());
      button.append(ripple);
    });
    keyboard.append(button);
  }
}

function renderEvaluation() {
  const report = catalog[task]?.find((item) => item.id === selection.value)?.report;
  $("#evaluation-model").textContent = names[selection.value] || "";
  const panel = $("#evaluation");
  panel.replaceChildren();
  if (!report) {
    panel.append(element("p", "Evaluation appears here after the selected model is trained.", "placeholder"));
    return;
  }
  const meta = element("div", undefined, "eval-meta");
  meta.append(
    element("span", report.dataset),
    element("span", `${report.train_sentences.toLocaleString()} training sentences`),
    element("span", `${report.test_sentences.toLocaleString()} test sentences`)
  );
  panel.append(meta);
  const metrics = element("div", undefined, "metrics");
  for (const [metric, value] of Object.entries(report.metrics)) {
    if (!metricNames[metric]) continue;
    const item = element("div", metricNames[metric], "metric");
    item.append(element("strong", metric === "perplexity" ? value.toFixed(2) : formatProbability(value)));
    metrics.append(item);
  }
  panel.append(metrics, renderWaffle(report.metrics));
  const definition = {
    ner: "Exact-match entity spans and types. Dates use a separate pattern and are excluded from these model scores.",
    next: "Scores use the full model vocabulary, including punctuation and the unknown-word class.",
    pos: "Token accuracy and macro-averaged precision, recall, and F1 across POS labels.",
  };
  panel.append(element("p", definition[task], "eval-note"));
}

function selectTask(nextTask) {
  pending?.abort();
  pending = undefined;
  drafts[task] = input.value;
  task = nextTask;
  input.value = drafts[task];
  for (const button of taskButtons) {
    const active = button.dataset.task === task;
    button.setAttribute("aria-pressed", String(active));
    const pill = button.querySelector(".task-pill");
    if (pill) pill.textContent = active ? "Active" : "Select";
  }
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
    const option = new Option(names[item.id] + (item.ready ? "" : ` · ${item.reason}`), item.id);
    option.disabled = !item.ready;
    selection.add(option);
  }
  selection.value = presets[task] ?? catalog[task]?.find((item) => item.ready)?.id ?? "";
  selection.disabled = !selection.value;
  renderEvaluation();
  updateCount();
  if (selection.value) analyze();
  else {
    setStatus("Setup needed", "error");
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
  for (const segment of data.segments) {
    if (!segment.kind) {
      annotation.append(segment.text);
      continue;
    }
    const highlight = element("mark", segment.text, "highlight");
    highlight.dataset.kind = segment.kind;
    highlight.title = entityNames[segment.kind];
    annotation.append(highlight);
  }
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
  result.append(element("p", "Detected entities", "result-subheading"), list);
}

function showPOS(data) {
  const list = element("div", undefined, "item-list");
  for (let i = 0; i < data.words.length; i++) {
    const tag = data.tags[i];
    const item = badge(data.words[i], tag, tag);
    item.title = posNames[tag] || tag;
    item.querySelector("small").textContent = posNames[tag] || tag;
    list.append(item);
  }
  result.append(element("p", "Token tags", "result-subheading"), list);
}

function showPredictions(data) {
  if (!data.predictions.length) {
    result.append(element("p", "No word suggestions available for this context.", "placeholder"));
    return;
  }
  result.append(element("p", "Click a candidate word to append it to your text.", "prediction-hint"));
  const list = element("div", undefined, "predictions-list");
  data.predictions.forEach(({word, probability}, index) => {
    const row = element("div", undefined, "prediction");
    const rank = element("span", String(index + 1), "pred-rank");
    rank.setAttribute("aria-hidden", "true");
    const button = element("button", word);
    button.type = "button";
    button.lang = "hi";
    button.title = "Append to text";
    button.addEventListener("click", () => {
      input.value = `${input.value.trimEnd()} ${word}`.slice(0, input.maxLength);
      updateCount();
      analyze();
    });
    const track = element("div", undefined, "pred-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", `Probability for ${word}`);
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(Math.round(probability * 100)));
    const fill = element("span", undefined, "pred-fill");
    fill.style.width = `${Math.max(2, Math.min(100, probability * 100))}%`;
    track.append(fill);
    row.append(rank, button, track, element("span", formatProbability(probability), "pred-score"));
    list.append(row);
  });
  result.append(list);
}

async function analyze() {
  if (!selection.value || !input.value.trim()) return;
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  setStatus("Analyzing…", "busy");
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
    setStatus(task === "ner" ? `${data.entities.length} found` : task === "pos" ? `${data.words.length} tokens` : `${data.predictions.length} suggestions`, "ready");
  } catch (error) {
    if (pending !== controller) return;
    setStatus("Analysis unavailable", "error");
    result.append(element("p", error.message, "placeholder"));
  } finally {
    if (pending === controller) {
      pending = undefined;
      updateCount();
    }
  }
}

for (const button of taskButtons) {
  button.addEventListener("click", () => {
    selectTask(button.dataset.task);
    $("#workspace").scrollIntoView({block: "start"});
  });
}
renderKeyboard();
$("#editor").addEventListener("submit", (event) => {
  event.preventDefault();
  analyze();
});
input.addEventListener("input", updateCount);
$("#clear-input")?.addEventListener("click", () => {
  pending?.abort();
  pending = undefined;
  input.value = "";
  updateCount();
  setStatus("Ready");
  result.replaceChildren(element("p", "Enter or select a Hindi sentence to inspect the output.", "placeholder"));
  input.focus();
});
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
    setStatus("Setup needed", "error");
    result.append(element("p", error.message, "placeholder"));
  });
