import {Status} from './lib';
type P={status:Status|null;model:string;theme:string;onModel(m:string):void;onTheme(t:any):void;onRefresh():void;onClearAll():void;onClose():void};
export default function Settings(p:P){
  const s=p.status;const dot=s?.ok?'bg-emerald-400':s?.configured?'bg-amber-400':'bg-red-400';
  const row='flex items-center justify-between gap-4 py-3 border-b border-line';
  return (<div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4" onClick={p.onClose}>
    <div role="dialog" aria-label="Settings" onClick={e=>e.stopPropagation()} className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-panel p-5">
      <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Settings</h2><button onClick={p.onClose} aria-label="Close">✕</button></div>
      <div className={row}><span>Model</span><select value={p.model} onChange={e=>p.onModel(e.target.value)} className="rounded-lg border border-line bg-bg px-2 py-1">{s?.models.map(m=><option key={m}>{m}</option>)}</select></div>
      <div className={row}><span>Theme</span><select value={p.theme} onChange={e=>p.onTheme(e.target.value)} className="rounded-lg border border-line bg-bg px-2 py-1"><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></select></div>
      <div className={row}><span className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${dot}`}/>{s?(s.ok?'API connected':s.error):'Server unreachable'}</span><button onClick={p.onRefresh} className="text-sm text-violet-400">Recheck</button></div>
      <div className={row}><span>Chat history</span><button onClick={()=>confirm('Delete all chats on this device?')&&p.onClearAll()} className="text-sm text-red-400">Clear all</button></div>
      <p className="pt-3 text-sm text-mut"><b className="text-fg">NEXA AI</b> · Chats are stored in this browser only. Your API key lives on the server and is never sent to the browser. Shortcuts: Ctrl/Cmd+Shift+O new chat, Ctrl/Cmd+K search, Ctrl/Cmd+B sidebar, Esc stop.</p>
    </div></div>);
}
