import { useEffect, useRef, useState } from 'react';

import { ArrowUpRight, ScanText, Sparkles, Tags } from 'lucide-react';

const icons = { ner: ScanText, next: Sparkles, pos: Tags };
const captions = { ner: 'Find named entities', next: 'Predict a continuation', pos: 'Identify parts of speech' };
const tasks = {
  ner: ['Entities', 'महात्मा गांधी का जन्म गुजरात में हुआ था।'],
  next: ['Next word', 'भारत सरकार ने'],
  pos: ['Grammar', 'भारत सरकार ने नई योजना शुरू की।'],
};

export default function Studio() {
  const [catalog, setCatalog] = useState({});
  const [task, setTask] = useState('ner');
  const [model, setModel] = useState('');
  const [text, setText] = useState(tasks.ner[1]);
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('Loading models…');
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/models', { signal: controller.signal }).then(r => {
      if (!r.ok) throw new Error('Cannot load models.');
      return r.json();
    }).then(models => {
      setCatalog(models);
      setModel(models.ner.find(m => m.ready)?.id || '');
      setMessage('');
    }).catch(e => { if (!controller.signal.aborted) setMessage(e.message); });
    return () => { controller.abort(); request.current?.abort(); };
  }, []);

  function reset() {
    request.current?.abort();
    setBusy(false);
    setData(null);
    setMessage('');
  }

  async function analyze(value) {
    reset();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    try {
      const response = await fetch('/api/analyze/' + task, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({model, text:value}), signal:controller.signal,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : 'Check your input.');
      if (!controller.signal.aborted) setData(result);
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <main className="relative z-10 mx-auto max-w-[1120px] px-5 py-10 text-[#18182f] md:px-12 lg:py-16">
    <header className="relative mb-8">
      <span aria-hidden="true" className="pointer-events-none absolute right-1 top-0 select-none font-devanagari text-8xl leading-none text-violet-500/20 md:text-9xl">अ</span>
      <h1 className="relative font-serif-display text-5xl leading-tight md:text-7xl">Hindi <em className="text-[#6d28d9]">NLP Studio</em></h1>
      <p className="relative mt-3 max-w-md text-sm leading-relaxed text-[#4e4d63]">Explore how language models read a Hindi sentence. Choose a tool and try your own words.</p>
    </header>
    <div role="group" aria-label="Analysis tool" className="mb-5 grid gap-2 sm:grid-cols-3">{Object.entries(tasks).map(([id, [label, example]]) => {
      const Icon = icons[id];
      return <button key={id} aria-pressed={task===id} className={'flex items-center gap-3 rounded-2xl border p-4 text-left transition '+(task===id?'border-[#4c1d95] bg-[#4c1d95] text-white shadow-lg':'border-violet-100 bg-white/80 hover:border-violet-300')} onClick={()=>{
        reset(); setTask(id); setText(example); setModel(catalog[id]?.find(m=>m.ready)?.id || '');
      }}><Icon size={20}/><span><strong className="block">{label}</strong><small>{captions[id]}</small></span></button>;
    })}</div>
    <section className="grid overflow-hidden rounded-3xl border border-white bg-white/80 shadow-[0_18px_60px_-30px_#4c1d9566] backdrop-blur-xl md:grid-cols-2"><div className="min-w-0 p-5 md:p-8">
      <label className="block font-serif-display text-2xl">Hindi text<textarea lang="hi" maxLength={1200} className="mt-3 block min-h-32 w-full rounded-xl border border-violet-200 bg-white p-4 font-devanagari text-xl" value={text} onChange={e=>{reset();setText(e.target.value);}} /></label>
      <div className="my-4 flex flex-wrap items-center gap-4"><label>Model <select className="max-w-full rounded-lg border p-2 text-sm" value={model} onChange={e=>{reset();setModel(e.target.value);}}>
        {(catalog[task] || []).map(m=><option key={m.id} disabled={!m.ready} value={m.id}>{m.id}{m.ready?'':' · '+m.reason}</option>)}
      </select></label><button className="rounded-full bg-violet-800 px-6 py-2 text-white disabled:opacity-50" disabled={!model || !text.trim() || busy} onClick={()=>analyze(text)}>Analyze</button></div>
      </div><div className="min-w-0 border-t border-violet-100 bg-violet-50/65 p-5 md:border-l md:border-t-0 md:p-8" aria-live="polite"><h2 className="mb-4 font-serif-display text-2xl">Analysis results</h2>{!busy && !message && !data && <p className="text-sm text-[#64647a]">Run the analysis to see {task === "next" ? "suggested next words" : task === "pos" ? "each word’s grammatical role" : "the entities in your sentence"} here.</p>}{busy?'Analyzing…':message}
        {data?.segments && <p lang="hi" className="text-xl leading-loose">{data.segments.map((s,i)=>s.kind?<mark key={i} title={s.kind} className="rounded bg-violet-100 px-1">{s.text}<small> {s.kind}</small></mark>:s.text)}</p>}
        {data?.tags && <div className="flex flex-wrap gap-2">{data.words.map((w,i)=><span key={i} className="rounded-lg bg-violet-50 p-2">{w} <small>{data.tags[i]}</small></span>)}</div>}
        {data?.predictions?.map(p=><button className="m-1 rounded-xl bg-violet-100 p-2" key={p.word} onClick={()=>{const value=text.trimEnd()+' '+p.word;if(value.length<=1200){setText(value);analyze(value);}}}>{p.word} · {(p.probability*100).toFixed(1)}%</button>)}
      </div>
    </section><a className="mt-6 inline-block text-violet-700" href="/studio.html">Keyboard &amp; model evaluation <ArrowUpRight className="inline" size={16}/></a>
  </main>;
}
