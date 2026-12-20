import {useRef,useState} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import {Img,Msg} from './lib';

export const Logo=({s=28}:{s?:number})=>(<svg width={s} height={s} viewBox="0 0 32 32" aria-hidden><defs><linearGradient id="nx" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a78bfa"/><stop offset="1" stopColor="#3b82f6"/></linearGradient></defs><path d="M16 2c1 8 6 13 14 14-8 1-13 6-14 14-1-8-6-13-14-14 8-1 13-6 14-14z" fill="url(#nx)"/></svg>);

function Pre({node,...rest}:any){
  const ref=useRef<HTMLPreElement>(null);const [ok,setOk]=useState(false);
  return (<div className="relative my-3 overflow-hidden rounded-xl bg-[#0d1117]">
    <button onClick={()=>{navigator.clipboard.writeText(ref.current?.innerText??'');setOk(true);setTimeout(()=>setOk(false),1500)}} className="absolute right-2 top-2 rounded-md bg-white/10 px-2 py-1 text-xs text-white/80 hover:bg-white/20">{ok?'Copied':'Copy'}</button>
    <pre ref={ref} {...rest} className="m-0 overflow-x-auto bg-transparent p-4 text-[13px]"/></div>);
}

type MP={m:Msg;streaming:boolean;canRegen:boolean;onEdit(t:string):void;onRegen():void};
export function Message({m,streaming,canRegen,onEdit,onRegen}:MP){
  const [edit,setEdit]=useState(false);const [v,setV]=useState(m.text);const [cp,setCp]=useState(false);
  if(m.role==='user')return (
    <div className="group flex flex-col items-end gap-1">
      <div className="max-w-[88%] rounded-2xl rounded-br-md bg-fg/10 px-4 py-3">
        {m.images?.map((i,k)=><img key={k} src={`data:${i.mime};base64,${i.data}`} className="mb-2 max-h-48 rounded-lg" alt=""/>)}
        {edit?<div className="flex min-w-[240px] flex-col gap-2 md:min-w-[420px]"><textarea autoFocus value={v} onChange={e=>setV(e.target.value)} rows={4} className="w-full resize-none rounded-lg border border-line bg-bg p-2 text-sm outline-none"/>
          <div className="flex justify-end gap-2 text-sm"><button onClick={()=>{setEdit(false);setV(m.text)}} className="px-3 py-1 text-mut">Cancel</button><button onClick={()=>{setEdit(false);onEdit(v)}} className="rounded-lg bg-violet-500 px-3 py-1 text-white">Save and resend</button></div></div>
        :<p className="whitespace-pre-wrap break-words">{m.text}</p>}
      </div>
      {!edit&&<button onClick={()=>setEdit(true)} className="text-xs text-mut opacity-100 md:opacity-0 md:group-hover:opacity-100">Edit</button>}
    </div>);
  return (
    <div className="flex gap-3"><div className="mt-1 shrink-0"><Logo s={24}/></div>
      <div className="min-w-0 flex-1">
        {m.error?<p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400">{m.text}</p>
        :m.text?<div className="prose prose-sm max-w-none dark:prose-invert md:prose-base prose-pre:m-0 prose-pre:bg-transparent prose-pre:p-0"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={{pre:Pre}}>{m.text}</ReactMarkdown></div>
        :<span className="typing" aria-label="NEXA is thinking"><i/><i/><i/></span>}
        {!streaming&&m.text&&<div className="mt-2 flex gap-3 text-xs text-mut">
          <button onClick={()=>{navigator.clipboard.writeText(m.text);setCp(true);setTimeout(()=>setCp(false),1500)}} className="hover:text-fg">{cp?'Copied':'Copy'}</button>
          {canRegen&&<button onClick={onRegen} className="hover:text-fg">Regenerate</button>}</div>}
      </div></div>);
}

export function Composer({busy,onSend,onStop}:{busy:boolean;onSend(t:string,i:Img[]):void;onStop():void}){
  const [t,setT]=useState('');const [imgs,setImgs]=useState<Img[]>([]);const [files,setFiles]=useState<{name:string;text:string}[]>([]);
  const ta=useRef<HTMLTextAreaElement>(null);
  const submit=()=>{
    if(busy||!(t.trim()||imgs.length||files.length))return;
    onSend(files.map(f=>`<file name="${f.name}">\n${f.text}\n</file>\n\n`).join('')+t.trim(),imgs);
    setT('');setImgs([]);setFiles([]);if(ta.current)ta.current.style.height='auto';
  };
  const pick=async(l:FileList|null)=>{
    for(const f of Array.from(l??[])){
      if(/^image\/(png|jpeg|gif|webp)$/.test(f.type)&&f.size<5e6){
        const d=await new Promise<string>(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result as string);fr.readAsDataURL(f)});
        setImgs(a=>[...a,{mime:f.type,data:d.split(',')[1]}]);
      }else if(!f.type.startsWith('image/')&&f.size<5e5)setFiles(a=>[...a,{name:f.name,text:''}]),setFiles(a=>a.map(x=>x.name===f.name&&!x.text?{...x,text:'…'}:x)),f.text().then(tx=>setFiles(a=>a.map(x=>x.name===f.name?{...x,text:tx}:x)));
      else alert(`${f.name}: use text files under 500 KB or PNG/JPEG/GIF/WebP images under 5 MB.`);
    }
  };
  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-3">
      <div className="rounded-2xl border border-line bg-panel p-2 shadow-lg focus-within:border-violet-500/60">
        {(imgs.length>0||files.length>0)&&<div className="flex flex-wrap gap-2 p-1">
          {imgs.map((i,k)=><div key={k} className="relative"><img src={`data:${i.mime};base64,${i.data}`} className="h-14 rounded-lg" alt=""/><button aria-label="Remove" onClick={()=>setImgs(a=>a.filter((_,j)=>j!==k))} className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-black text-xs text-white">✕</button></div>)}
          {files.map((f,k)=><span key={k} className="flex items-center gap-2 rounded-lg bg-fg/10 px-2 py-1 text-xs">{f.name}<button aria-label="Remove" onClick={()=>setFiles(a=>a.filter((_,j)=>j!==k))}>✕</button></span>)}</div>}
        <textarea ref={ta} value={t} rows={1} placeholder="Message NEXA" onChange={e=>{setT(e.target.value);e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,220)+'px'}}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&innerWidth>=768){e.preventDefault();submit()}}} className="max-h-56 w-full resize-none bg-transparent px-2 py-2 outline-none"/>
        <div className="flex items-center justify-between px-1">
          <label className="cursor-pointer rounded-lg px-2 py-1 text-sm text-mut hover:bg-fg/10">Attach<input type="file" multiple hidden accept="image/png,image/jpeg,image/gif,image/webp,text/*,.md,.json,.csv,.ts,.tsx,.js,.py" onChange={e=>{pick(e.target.files);e.target.value=''}}/></label>
          {busy?<button onClick={onStop} className="rounded-xl bg-fg px-4 py-2 text-sm font-medium text-bg">Stop</button>
          :<button onClick={submit} disabled={!(t.trim()||imgs.length||files.length)} className="rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">Send</button>}
        </div></div>
      <p className="mt-2 text-center text-xs text-mut">Enter sends on desktop · Shift+Enter for a new line · Esc stops</p>
    </div>);
}
