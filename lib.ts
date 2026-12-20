import {useEffect,useState} from 'react';
export type Img={mime:string;data:string};
export type Msg={id:string;role:'user'|'assistant';text:string;images?:Img[];error?:boolean};
export type Chat={id:string;title:string;pinned:boolean;updated:number;messages:Msg[]};
export type Status={configured:boolean;ok:boolean;error?:string;models:string[];defaultModel:string};
export const uid=()=>crypto.randomUUID();
export function useLocal<T>(k:string,init:T){
  const [v,s]=useState<T>(()=>{try{const r=localStorage.getItem(k);return r===null?init:JSON.parse(r)}catch{return init}});
  useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}},[k,v]);
  return [v,s] as const;
}
export async function* stream(model:string,messages:Msg[],signal:AbortSignal){
  const body=JSON.stringify({model,messages:messages.filter(m=>!m.error&&(m.text||m.images?.length))});
  const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal,body});
  if(!res.ok||!res.body)throw new Error((await res.json().catch(()=>({}))).error??`Request failed (${res.status})`);
  const rd=res.body.getReader(),dec=new TextDecoder();let buf='';
  for(;;){
    const {done,value}=await rd.read();if(done)break;
    buf+=dec.decode(value,{stream:true});
    const parts=buf.split('\n\n');buf=parts.pop()!;
    for(const p of parts){if(!p.startsWith('data: '))continue;const j=JSON.parse(p.slice(6));if(j.error)throw new Error(j.error);if(j.t)yield j.t as string}
  }
}
