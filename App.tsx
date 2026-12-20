import {useCallback,useEffect,useRef,useState} from 'react';
import Sidebar from './Sidebar';import Settings from './Settings';
import {Composer,Logo,Message} from './Chat';
import {Chat,Img,Msg,Status,stream,uid,useLocal} from './lib';

const STARTERS=['Explain a hard idea simply','Review and improve my code','Plan my week around three priorities','Draft a clear, friendly email'];

export default function App(){
  const [chats,setChats]=useLocal<Chat[]>('nexa.chats',[]);
  const [activeId,setActiveId]=useLocal<string|null>('nexa.active',null);
  const [theme,setTheme]=useLocal<'dark'|'light'|'system'>('nexa.theme','dark');
  const [saved,setModel]=useLocal<string>('nexa.model','');
  const [status,setStatus]=useState<Status|null>(null);
  const [open,setOpen]=useState(()=>innerWidth>=768);
  const [settings,setSettings]=useState(false);
  const [busy,setBusy]=useState(false);
  const abort=useRef<AbortController|null>(null);const scroller=useRef<HTMLDivElement>(null);const search=useRef<HTMLInputElement>(null);
  const active=chats.find(c=>c.id===activeId)??null;
  const model=status?.models.includes(saved)?saved:status?.defaultModel??'';

  const refresh=useCallback(()=>{fetch('/api/status').then(r=>r.json()).then(setStatus).catch(()=>setStatus(null))},[]);
  useEffect(()=>{refresh()},[refresh]);
  useEffect(()=>{const mq=matchMedia('(prefers-color-scheme: dark)');const f=()=>document.documentElement.classList.toggle('dark',theme==='dark'||(theme==='system'&&mq.matches));f();mq.addEventListener('change',f);return()=>mq.removeEventListener('change',f)},[theme]);
  useEffect(()=>{const e=scroller.current;if(e)e.scrollTop=e.scrollHeight},[active?.messages,activeId]);
  useEffect(()=>{
    const k=(e:KeyboardEvent)=>{const m=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
      if(m&&e.shiftKey&&key==='o'){e.preventDefault();setActiveId(null)}
      else if(m&&key==='k'){e.preventDefault();setOpen(true);setTimeout(()=>search.current?.focus(),60)}
      else if(m&&key==='b'){e.preventDefault();setOpen(o=>!o)}
      else if(e.key==='Escape'){abort.current?.abort();setSettings(false)}};
    addEventListener('keydown',k);return()=>removeEventListener('keydown',k);
  },[setActiveId]);

  const patch=(id:string,fn:(c:Chat)=>Chat)=>setChats(cs=>cs.map(c=>c.id===id?{...fn(c),updated:Date.now()}:c));
  const run=async(id:string,history:Msg[])=>{
    const aid=uid(),ac=new AbortController();abort.current=ac;setBusy(true);
    patch(id,c=>({...c,messages:[...history,{id:aid,role:'assistant',text:''}]}));
    const upd=(fn:(m:Msg)=>Msg)=>patch(id,c=>({...c,messages:c.messages.map(m=>m.id===aid?fn(m):m)}));
    try{for await(const t of stream(model,history,ac.signal))upd(m=>({...m,text:m.text+t}))}
    catch(e:any){if(e.name!=='AbortError')upd(m=>({...m,error:true,text:e.message||'Something went wrong.'}))}
    finally{setBusy(false)}
  };
  const send=(text:string,images:Img[]=[],keep?:Msg[],chat:Chat|null=active)=>{
    if(busy)return;
    const id=chat?.id??uid();
    if(!chat)setChats(cs=>[{id,title:'New chat',pinned:false,updated:Date.now(),messages:[]},...cs]);
    setActiveId(id);
    patch(id,c=>({...c,title:c.title==='New chat'?(text.replace(/<file[\s\S]*?<\/file>/g,'').trim().slice(0,40)||'New chat'):c.title}));
    run(id,[...(keep??chat?.messages??[]),{id:uid(),role:'user',text,images}]);
  };
  const resend=(i:number,text:string)=>active&&send(text,active.messages[i].images??[],active.messages.slice(0,i));
  const exportChat=()=>{if(!active)return;
    const md=`# ${active.title}\n\n`+active.messages.map(m=>`**${m.role==='user'?'You':'NEXA'}**\n\n${m.text}`).join('\n\n---\n\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));a.download=active.title.replace(/[^\w-]+/g,'_')+'.md';a.click()};
  const msgs=active?.messages??[];

  return (<div className="flex h-dvh overflow-hidden">
    <Sidebar chats={chats} activeId={activeId} open={open} searchRef={search} onClose={()=>setOpen(false)} onNew={()=>setActiveId(null)} onSelect={setActiveId}
      onUpdate={(id,p)=>patch(id,c=>({...c,...p}))} onDelete={id=>{setChats(cs=>cs.filter(c=>c.id!==id));if(id===activeId)setActiveId(null)}} onSettings={()=>setSettings(true)}/>
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-3 py-2">
        <button onClick={()=>setOpen(o=>!o)} aria-label="Toggle sidebar" className="rounded-lg px-2 py-1 hover:bg-fg/10">☰</button>
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium">{active?.title??'New chat'}</h1>
        <span className="hidden rounded-full border border-line px-2 py-0.5 text-xs text-mut sm:block">{model||'no model'}</span>
        <button onClick={exportChat} disabled={!active} className="rounded-lg px-2 py-1 text-sm hover:bg-fg/10 disabled:opacity-30">Export</button>
        <button onClick={()=>active&&!busy&&confirm('Clear all messages in this chat?')&&patch(active.id,c=>({...c,messages:[]}))} disabled={!msgs.length||busy} className="rounded-lg px-2 py-1 text-sm hover:bg-fg/10 disabled:opacity-30">Clear</button>
      </header>
      {status&&!status.ok&&<button onClick={()=>setSettings(true)} className="bg-amber-500/15 px-3 py-2 text-left text-sm text-amber-400">{status.error} Open settings.</button>}
      <div ref={scroller} className="flex-1 overflow-y-auto">
        {msgs.length?<div className="mx-auto flex max-w-3xl flex-col gap-7 px-4 py-6">{msgs.map((m,i)=>
          <Message key={m.id} m={m} streaming={busy&&i===msgs.length-1} canRegen={!busy&&m.role==='assistant'&&i===msgs.length-1&&i>0}
            onEdit={t=>resend(i,t)} onRegen={()=>resend(i-1,msgs[i-1].text)}/>)}</div>
        :<div className="mx-auto flex h-full max-w-xl flex-col justify-center gap-6 px-6">
          <Logo s={44}/><h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">What are we working on?</h2>
          <div className="flex flex-col divide-y divide-line border-y border-line">{STARTERS.map(s=><button key={s} onClick={()=>send(s)} className="py-3 text-left text-mut hover:text-fg">{s}</button>)}</div></div>}
      </div>
      <Composer busy={busy} onSend={(t,i)=>send(t,i)} onStop={()=>abort.current?.abort()}/>
    </main>
    {settings&&<Settings status={status} model={model} theme={theme} onModel={setModel} onTheme={setTheme} onRefresh={refresh} onClearAll={()=>{setChats([]);setActiveId(null)}} onClose={()=>setSettings(false)}/>}
  </div>);
}
