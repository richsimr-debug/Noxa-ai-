import {RefObject,useState} from 'react';
import {Chat} from './lib';
import {Logo} from './Chat';
type P={chats:Chat[];activeId:string|null;open:boolean;searchRef:RefObject<HTMLInputElement>;onClose():void;onNew():void;onSelect(id:string):void;onUpdate(id:string,p:Partial<Chat>):void;onDelete(id:string):void;onSettings():void};
export default function Sidebar(p:P){
  const [q,setQ]=useState('');const [ren,setRen]=useState<string|null>(null);
  const list=p.chats.filter(c=>(c.title+' '+c.messages.map(m=>m.text).join(' ')).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.updated-a.updated);
  const item=(c:Chat)=>(
    <div key={c.id} onClick={()=>{p.onSelect(c.id);if(innerWidth<768)p.onClose()}} className={`group flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm ${c.id===p.activeId?'bg-fg/10':'hover:bg-fg/5'}`}>
      {ren===c.id
        ?<input autoFocus defaultValue={c.title} onClick={e=>e.stopPropagation()} onBlur={e=>{p.onUpdate(c.id,{title:e.target.value.trim()||c.title});setRen(null)}} onKeyDown={e=>e.key==='Enter'&&(e.target as HTMLInputElement).blur()} className="min-w-0 flex-1 bg-transparent outline-none"/>
        :<span className="min-w-0 flex-1 truncate">{c.title}</span>}
      <span className="flex gap-2 text-mut md:hidden md:group-hover:flex" onClick={e=>e.stopPropagation()}>
        <button aria-label="Pin" title={c.pinned?'Unpin':'Pin'} onClick={()=>p.onUpdate(c.id,{pinned:!c.pinned})}>{c.pinned?'★':'☆'}</button>
        <button aria-label="Rename" title="Rename" onClick={()=>setRen(c.id)}>✎</button>
        <button aria-label="Delete" title="Delete" onClick={()=>confirm('Delete this chat?')&&p.onDelete(c.id)}>✕</button>
      </span>
    </div>);
  const pinned=list.filter(c=>c.pinned),recent=list.filter(c=>!c.pinned);
  return (<>
    {p.open&&<div className="fixed inset-0 z-20 bg-black/50 md:hidden" onClick={p.onClose}/>}
    <aside className={`fixed inset-y-0 left-0 z-30 overflow-hidden border-r border-line bg-panel transition-all md:static ${p.open?'w-72 translate-x-0':'w-72 -translate-x-full md:w-0 md:translate-x-0 md:border-0'}`}>
      <div className="flex h-full w-72 flex-col gap-3 p-3">
        <div className="flex items-center gap-2 px-2 pt-1 font-display text-lg font-semibold tracking-tight"><Logo s={22}/>NEXA</div>
        <button onClick={()=>{p.onNew();if(innerWidth<768)p.onClose()}} className="rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 px-3 py-2.5 text-sm font-medium text-white hover:opacity-90">New chat</button>
        <input ref={p.searchRef} value={q} onChange={e=>setQ(e.target.value)} placeholder="Search chats" className="rounded-xl border border-line bg-bg px-3 py-2 text-sm outline-none"/>
        <div className="-mx-1 flex-1 space-y-4 overflow-y-auto px-1">
          {pinned.length>0&&<section><h3 className="mb-1 px-3 text-xs text-mut">Pinned</h3>{pinned.map(item)}</section>}
          <section><h3 className="mb-1 px-3 text-xs text-mut">Recent</h3>{recent.map(item)}{!list.length&&<p className="px-3 text-sm text-mut">{q?'No chats match.':'Your chats will appear here.'}</p>}</section>
        </div>
        <button onClick={p.onSettings} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 text-left text-sm hover:bg-fg/5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-xs font-semibold text-white">You</span>
          <span><span className="block">Profile &amp; settings</span><span className="block text-xs text-mut">Model, theme, data</span></span>
        </button>
      </div>
    </aside></>);
}
