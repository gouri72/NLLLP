#!/usr/bin/env python3
"""ShabdDarpan: reproducible Hindi corpus analysis.
Install: python -m pip install datasets==3.6.0 regex==2024.11.6 matplotlib==3.10.3
Run: python phase1.py --self-test
Run: python phase1.py --limit 10000
Full corpus: python phase1.py --limit 0
Outputs: artifacts/ (do not redistribute corpus without attribution and applicable license).
Dataset: https://huggingface.co/datasets/wikimedia/wikipedia
Snapshot: 20231101.hi, revision c295f8620cf6f3f220912b7d6de0f98f4dc4696d.
Source licenses CC BY-SA 3.0 / GFDL; see dataset card and original article URLs.
"""
import argparse
import csv
import hashlib
import html
import json
import math
import statistics
import unicodedata as ud
from collections import Counter
from pathlib import Path
import regex as re

SOURCE = "wikimedia/wikipedia"
CONFIG = "20231101.hi"
REVISION = "c295f8620cf6f3f220912b7d6de0f98f4dc4696d"
WORD = re.compile(r"[\p{Script=Devanagari}&&\p{L}][\p{Script=Devanagari}\p{M}\u200c\u200d]*", re.V1)
# Require each match to contain letters/marks only, not digits or danda.
WORD = re.compile(r"[\p{Script=Devanagari}&&\p{L}](?:[\p{Script=Devanagari}&&[\p{L}\p{M}]]|[\u200c\u200d])*", re.V1)
RAW = re.compile(r"\S+")
BOUNDARY = re.compile(r"[।॥!?]+|(?<!\d)\.(?!\d)|\.(?!\d)(?=\s|$)")
ABBR = re.compile(r"(?:डॉ|श्री|प्रो|सुश्री|श्रीमती|सं|उदा|क्र|ई|वि|डि)\.")
THRESHOLDS = (10,25,50,75,90,95,99,100)

def clean(text):
    text = ud.normalize("NFC", html.unescape(text.replace("\r\n","\n").replace("\r","\n")))
    text = re.sub(r"</?[A-Za-z][^>\n]*>", " ", text)
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)
    text = re.sub(r"\[\s*\d+\s*\]", " ", text)
    text = "".join(c if c in "\n\t\u200c\u200d" or ud.category(c) not in ("Cc","Cf") else " " for c in text)
    # Wikipedia's isolated heading lines are heuristic, not reliably identifiable.
    return text

def tokens(text):
    return WORD.findall(text)

def sentences(text):
    # Protect known abbreviations and decimal dots; split paragraphs independently.
    for paragraph in re.split(r"\n\s*\n", text):
        protected = ABBR.sub(lambda m:m.group().replace(".","\ue000"), paragraph)
        protected = re.sub(r"(?<=\d)\.(?=\d)", "\ue000", protected)
        start = 0
        for match in BOUNDARY.finditer(protected):
            end = match.end()
            s = " ".join(protected[start:end].replace("\ue000",".").split())
            if tokens(s): yield s
            start = end
        s = " ".join(protected[start:].replace("\ue000",".").split())
        if tokens(s): yield s

def ranked(counter):
    return sorted(counter.items(), key=lambda kv:(-kv[1],kv[0]))

def coverage(counter):
    total = sum(counter.values())
    result = {}
    running = 0
    pending = iter(THRESHOLDS)
    target = next(pending,None)
    for rank,(_,freq) in enumerate(ranked(counter),1):
        running += freq
        while target is not None and running*100 >= target*total:
            result[str(target)] = rank
            target = next(pending,None)
    return result

def write_csv(path, header, rows):
    with path.open("w",encoding="utf-8",newline="") as f:
        writer=csv.writer(f,lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)

def metrics(counter):
    n=sum(counter.values())
    return dict(tokens=n,types=len(counter),ttr=len(counter)/n if n else 0,
                hapax=sum(v==1 for v in counter.values()),coverage=coverage(counter))

def weighted_mean(hist):
    return sum(k*v for k,v in hist.items())/sum(hist.values()) if hist else 0

def graph(out, raw, vocab, sl, wl, gl, growth):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    def save(name,xlabel,ylabel,draw):
        fig,ax=plt.subplots(figsize=(9,5))
        draw(ax)
        ax.set(xlabel=xlabel,ylabel=ylabel,title=name.replace("_"," ").title())
        fig.tight_layout()
        fig.savefig(out/(name+".png"),dpi=160)
        plt.close(fig)
    def curve(ax,c,label):
        n=sum(c.values())
        acc=0; xs=[]; ys=[]
        for i,(_,v) in enumerate(ranked(c),1):
            acc+=v; xs.append(i); ys.append(acc/n*100)
        if xs: ax.plot(xs,ys,label=label)
    def both(ax):
        curve(ax,raw,"Raw whitespace")
        curve(ax,vocab,"Clean Hindi")
        ax.legend()
    save("coverage","Vocabulary size","Token coverage (%)",both)
    save("zipf","Rank","Frequency",lambda ax:ax.loglog(range(1,len(vocab)+1),[v for _,v in ranked(vocab)]))
    for name,hist in [("sentence_length",sl),("word_codepoint_length",wl),("word_grapheme_length",gl)]:
        save(name,"Length","Occurrences",lambda ax,h=hist:ax.bar(sorted(h),[h[k] for k in sorted(h)]))
    save("vocabulary_growth","Tokens","Unique types",lambda ax:ax.plot([x[0] for x in growth],[x[1] for x in growth]))

def self_test():
    assert tokens("भारत १२३ English, हिंदी।")==["भारत","हिंदी"]
    assert tokens(clean("क\u093c"))==tokens(clean("क़"))
    assert list(sentences("डॉ. शर्मा आए। मूल्य 3.14 है। ठीक!"))==["डॉ. शर्मा आए।","मूल्य 3.14 है।","ठीक!"]
    assert coverage(Counter({"क":9,"ख":1}))["90"]==1
    assert coverage(Counter({"क":9,"ख":1}))["95"]==2
    assert coverage(Counter())=={}
    assert clean("<p>भारत</p>\r\n[1]")==" भारत \n "
    print("Self-tests passed")

def run(args):
    from datasets import load_dataset
    out=Path(args.output)
    out.mkdir(parents=True,exist_ok=True)
    ds=load_dataset(SOURCE,CONFIG,revision=REVISION,split="train",streaming=True)
    raw=Counter(); vocab=Counter(); sl=Counter(); wl=Counter(); gl=Counter()
    noise=Counter(); growth=[]; seen=set(); docs=0; skipped=0; total=0; next_checkpoint=10000
    with (out/"raw.txt").open("w",encoding="utf-8",newline="\n") as rf, (out/"clean.txt").open("w",encoding="utf-8",newline="\n") as cf, (out/"sentences.txt").open("w",encoding="utf-8",newline="\n") as sf, (out/"provenance.jsonl").open("w",encoding="utf-8",newline="\n") as pf:
        for index,row in enumerate(ds):
            if args.limit and index>=args.limit: break
            original=row["text"].replace("\r\n","\n").replace("\r","\n")
            digest=hashlib.sha256(original.encode()).hexdigest()
            if digest in seen: skipped+=1; continue
            seen.add(digest); docs+=1
            rf.write(original+"\n\n")
            raw.update(RAW.findall(original))
            text=clean(original)
            for ch in text:
                if ch.isspace(): continue
                if ch.isdigit(): noise["numeric_characters"]+=1
                elif ud.category(ch).startswith("P"): noise["punctuation_characters"]+=1
                elif ud.category(ch).startswith("S"): noise["symbol_characters"]+=1
                elif ch.isalpha() and not re.fullmatch(r"\p{Script=Devanagari}",ch): noise["non_devanagari_letters"]+=1
            for sentence in sentences(text):
                words=tokens(sentence)
                # Preserve punctuation and mixed-script context in sentence corpus for later NER.
                sf.write(sentence+"\n")
                cf.write(" ".join(words)+"\n")
                sl[len(words)]+=1
                for word in words:
                    vocab[word]+=1; total+=1
                    wl[len(word)]+=1; gl[len(re.findall(r"\X",word))]+=1
                    if total>=next_checkpoint:
                        growth.append((total,len(vocab))); next_checkpoint+=10000
            pf.write(json.dumps({"id":row["id"],"url":row["url"],"title":row["title"],"raw_sha256":digest},ensure_ascii=False)+"\n")
    if not total: raise RuntimeError("No Hindi tokens collected")
    if not growth or growth[-1][0]!=total: growth.append((total,len(vocab)))
    assert sum(vocab.values())==sum(k*v for k,v in sl.items())==sum(wl.values())==sum(gl.values())
    for name,c in [("raw",raw),("clean",vocab)]:
        write_csv(out/(name+"_frequency.csv"),["type","frequency"],ranked(c))
        write_csv(out/(name+"_coverage.csv"),["percentage","types"],coverage(c).items())
    for name,hist in [("sentence_length",sl),("word_codepoint_length",wl),("word_grapheme_length",gl)]:
        write_csv(out/(name+".csv"),["length","frequency"],sorted(hist.items()))
    write_csv(out/"vocabulary_growth.csv",["tokens","types"],growth)
    stats={"dataset":SOURCE,"configuration":CONFIG,"revision":REVISION,"requested_limit":args.limit,"articles":docs,"duplicate_articles_removed":skipped,"raw":metrics(raw),"clean":metrics(vocab),"sentences":sum(sl.values()),"mean_sentence_words":weighted_mean(sl),"mean_word_codepoints":weighted_mean(wl),"mean_word_graphemes":weighted_mean(gl),"noise_character_counts":dict(noise),"top_clean_types":ranked(vocab)[:30]}
    graph(out,raw,vocab,sl,wl,gl,growth)
    (out/"summary.json").write_text(json.dumps(stats,ensure_ascii=False,indent=2),encoding="utf-8")
    a,b=stats["raw"],stats["clean"]
    report=f"""# ShabdDarpan — Phase 1 empirical report

## Dataset and objective
Hindi Wikipedia, {CONFIG}, pinned revision {REVISION}. {docs:,} unique articles, {skipped:,} exact duplicates excluded. Original article attribution in provenance.jsonl. Investigate preprocessing and lexical coverage.

## Method
UTF-8 LF export; NFC normalization; HTML-like tag, URL and citation marker removal; paragraph-aware sentence splitting; abbreviation and decimal protection; Devanagari word-form extraction without stemming or stopword removal. Raw whitespace baseline is deliberately noisy. Frequency sorting uses descending count and lexical tie-break. Coverage is minimum ranked vocabulary reaching each threshold. Word length uses both Unicode code points and extended grapheme clusters.

## Observations
- Raw tokens: {a['tokens']:,}; raw types: {a['types']:,}; TTR: {a['ttr']:.6f}.
- Clean Hindi tokens: {b['tokens']:,}; types: {b['types']:,}; TTR: {b['ttr']:.6f}.
- Raw 95% coverage requires {a['coverage']['95']:,} types; clean 95% requires {b['coverage']['95']:,}.
- Clean hapax types: {b['hapax']:,} ({100*b['hapax']/b['types']:.2f}% of types).
- Sentences: {stats['sentences']:,}; mean Hindi words per sentence: {stats['mean_sentence_words']:.2f}.
- Mean code points: {stats['mean_word_codepoints']:.2f}; mean grapheme clusters: {stats['mean_word_graphemes']:.2f}.

## Coverage comparison
| Coverage | Raw types | Clean types |
|---|---:|---:|
"""
    for p in THRESHOLDS:
        report+=f"| {p}% | {a['coverage'][str(p)]} | {b['coverage'][str(p)]} |\n"
    report+="""
## Figures
![Coverage](coverage.png)
![Rank-frequency](zipf.png)
![Vocabulary growth](vocabulary_growth.png)
![Sentence length](sentence_length.png)
![Word code points](word_codepoint_length.png)
![Word graphemes](word_grapheme_length.png)

## Inference and limitations
The coverage table quantifies the vocabulary cost of retaining rare forms. Differences between raw and clean counts reflect tokenization as well as filtering; they do not independently measure linguistic quality. TTR is sample-size dependent. A rank-frequency plot can suggest a heavy tail but is not a statistical proof of Zipf's law. Devanagari filtering is not a Hindi language identifier, and mixed-script words, numbers and named entities may be lost from the lexical corpus. The contextual sentences file retains such context for later NER. Wikipedia is encyclopedic, not representative of spoken Hindi. Exact deduplication does not remove near duplicates. Grapheme clusters are not necessarily linguistic aksharas. Heading removal and spelling correction are not guaranteed; manual review is required. Sentence boundaries are heuristic and should be checked against a manually annotated sample. Team members should inspect the top types, rare forms and sentence boundaries and record their independent observations before submission.

## Reuse in Phase 2
Split by document, not sentence, before fitting vocabularies or models. Preserve article provenance and use contextual text for NER. No model is trained in Phase 1.

## Source
https://huggingface.co/datasets/wikimedia/wikipedia — CC BY-SA 3.0 / GFDL, subject to source terms.
"""
    (out/"report.md").write_text(report,encoding="utf-8")
    print(json.dumps(stats,ensure_ascii=False,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--limit",type=int,default=10000,help="Source articles; 0 means all")
    p.add_argument("--output",default="artifacts")
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.limit<0: p.error("--limit must be nonnegative")
    if args.self_test: self_test()
    else: run(args)
