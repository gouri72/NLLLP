import { useEffect, useRef, useState } from 'react';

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

  return <main className="relative z-10 mx-auto max-w-5xl px-6 py-16 text-[#18182f]">
    <a className="text-violet-700" href="/">← Corpus overview</a>
    <h1 className="my-6 text-5xl font-bold">Hindi NLP Studio</h1>
    <div className="mb-5 flex flex-wrap gap-2">{Object.entries(tasks).map(([id, [label, example]]) =>
      <button key={id} aria-pressed={task===id} className={'rounded-full border px-5 py-2 '+(task===id?'bg-violet-800 text-white':'bg-white')} onClick={()=>{
        reset(); setTask(id); setText(example); setModel(catalog[id]?.find(m=>m.ready)?.id || '');
      }}>{label}</button>)}</div>
    <section className="rounded-3xl border border-violet-100 bg-white/90 p-6 shadow-lg">
      <label className="block font-semibold">Hindi text<textarea lang="hi" maxLength={1200} className="mt-3 block min-h-32 w-full rounded-xl border border-violet-200 p-4 text-xl" value={text} onChange={e=>{reset();setText(e.target.value);}} /></label>
      <div className="my-4 flex flex-wrap items-center gap-4"><label>Model <select className="rounded-lg border p-2" value={model} onChange={e=>{reset();setModel(e.target.value);}}>
        {(catalog[task] || []).map(m=><option key={m.id} disabled={!m.ready} value={m.id}>{m.id}{m.ready?'':' · '+m.reason}</option>)}
      </select></label><button className="rounded-full bg-violet-800 px-6 py-2 text-white disabled:opacity-50" disabled={!model || !text.trim() || busy} onClick={()=>analyze(text)}>Analyze</button></div>
      <div aria-live="polite">{busy?'Analyzing…':message}
        {data?.segments && <p lang="hi" className="text-xl leading-loose">{data.segments.map((s,i)=>s.kind?<mark key={i} title={s.kind} className="rounded bg-violet-100 px-1">{s.text}<small> {s.kind}</small></mark>:s.text)}</p>}
        {data?.tags && <div className="flex flex-wrap gap-2">{data.words.map((w,i)=><span key={i} className="rounded-lg bg-violet-50 p-2">{w} <small>{data.tags[i]}</small></span>)}</div>}
        {data?.predictions?.map(p=><button className="m-1 rounded-xl bg-violet-100 p-2" key={p.word} onClick={()=>{const value=text.trimEnd()+' '+p.word;if(value.length<=1200){setText(value);analyze(value);}}}>{p.word} · {(p.probability*100).toFixed(1)}%</button>)}
      </div>
    </section><a className="mt-6 inline-block text-violet-700" href="/studio.html">Open detailed studio with keyboard and model evaluation →</a>
  </main>;
}
