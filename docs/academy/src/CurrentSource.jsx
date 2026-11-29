import React,{useEffect,useState,useRef} from 'react';
import {ArrowUpRight,Search} from 'lucide-react';
import revision from './data/current-reference.json';
import {readVerifiedSource,isTextSource,findSourceLines} from './sourceReader.js';
import './workshop.css';
const base='https://github.com/luckyprinter/OpenVLC-Public/blob/';
const cache=new Map();
export default function CurrentSource({path}){
 const file=revision.files.find(row=>row.path===path);
 const ref=file?.status==='removed'?revision.oldRef:revision.currentRef;
 const [attempt,setAttempt]=useState(0),[state,setState]=useState({status:'loading'}),[query,setQuery]=useState(''),[selected,setSelected]=useState(0),[offset,setOffset]=useState(0);
 const lineRef=useRef(null);
 useEffect(()=>{
  if(!file||!isTextSource(file.path)){setState({status:'unsupported'});return;}
  const key=ref+':'+file.blob;
  if(cache.has(key)){setState({status:'ready',text:cache.get(key)});return;}
  setState({status:'loading'});
  const abort=new AbortController();
  const timeout=setTimeout(()=>{abort.abort();setState({status:'error'});},12000);
  readVerifiedSource(file,ref,abort.signal).then(text=>{
   if(!abort.signal.aborted){if(cache.size>=12)cache.delete(cache.keys().next().value);cache.set(key,text);setState({status:'ready',text});}
  }).catch(()=>{if(!abort.signal.aborted)setState({status:'error'});}).finally(()=>clearTimeout(timeout));
  return()=>{clearTimeout(timeout);abort.abort();};
 },[file,ref,attempt]);
 if(!file)return <section className="workshop-page"><h1>Source file not found</h1><p>This path is not in the verified source inventory.</p><a href="#search/current">Return to the revision explorer</a></section>;
 const lines=state.status==='ready'?state.text.split(/\r?\n/):[];
 const matches=state.status==='ready'?findSourceLines(state.text,query):[];
 const visible=lines.slice(offset,offset+200);
 const go=index=>{setSelected(index);setOffset(Math.floor((matches[index]-1)/200)*200);requestAnimationFrame(()=>lineRef.current?.focus());};
 return <section className="workshop-page current-source-page">
 <a className="workshop-source" href="#search/current">Back to revision explorer</a>
 <p className="eyebrow">IMMUTABLE SOURCE · {file.status.toUpperCase()}</p><h1>{file.path.split('/').at(-1)}</h1><p className="source-path">{file.path}</p>
 <p>Reference <code>{ref.slice(0,8)}</code> · {file.bytes.toLocaleString()} bytes. This is source text, not a claim that every line has been annotated or validated on hardware.</p>
 <a className="workshop-source" href={base+ref+'/'+file.path.split('/').map(encodeURIComponent).join('/')} target="_blank" rel="noreferrer">Open exact revision on GitHub <ArrowUpRight size={15} aria-hidden="true"/></a>
 <div className="workshop-console">
 {state.status==='loading'&&<p role="status">Loading and verifying source bytes…</p>}
 {state.status==='error'&&<><p role="alert">The source could not be verified or loaded. The immutable GitHub link remains available.</p><button className="reading-secondary" onClick={()=>setAttempt(n=>n+1)}>Retry source request</button></>}
 {state.status==='unsupported'&&<p>This item is a binary or unsupported asset. Inspect its metadata and original file on GitHub.</p>}
 {state.status==='ready'&&<><p role="status">Source byte count and Git blob hash verified.</p><label>Find text in this file<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setSelected(0);}} placeholder="Find a function or variable"/></label>
 {query.trim()&&<div className="source-find"><p role="status">{matches.length} matching lines</p><button className="reading-secondary" disabled={!matches.length} onClick={()=>go(selected)}>Go to match</button><button className="reading-secondary" disabled={selected>=matches.length-1} onClick={()=>go(selected+1)}>Next match</button><button className="reading-secondary" disabled={selected<=0} onClick={()=>go(selected-1)}>Previous match</button></div>}
 <div className="source-paging"><button className="reading-secondary" disabled={offset===0} onClick={()=>setOffset(n=>Math.max(0,n-200))}>Previous lines</button><span>Lines {offset+1}–{Math.min(offset+200,lines.length)} of {lines.length}</span><button className="reading-secondary" disabled={offset+200>=lines.length} onClick={()=>setOffset(n=>n+200)}>Next lines</button></div>
 <pre className="current-source-lines" tabIndex={0} aria-label="Verified source lines">{visible.map((line,index)=>{const number=offset+index+1,active=query.trim()&&matches[selected]===number;return <span key={number} ref={active?lineRef:null} tabIndex={active?-1:undefined} className={active?'source-line-active':''}><span aria-hidden="true">{String(number).padStart(4,' ')} </span>{line||' '}{'\n'}</span>})}</pre></>}
 </div></section>
}
