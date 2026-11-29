import React,{useMemo,useState} from 'react';
import {ArrowUpRight,Search} from 'lucide-react';
import {stages,paths,appScreens,settingCatalog,dataTopics} from './learningCatalog.js';
import {codeLessons} from './lessonCatalog.js';
import repoIndex from './data/repo-index.json';
import revision from './data/current-reference.json';
import {findMatches} from './searchModel.js';
import './search.css';

const base='https://github.com/luckyprinter/OpenVLC-Public/blob/';
const route=(page,id)=>'#'+page+'/'+encodeURIComponent(id);
const rows=[
 ...paths.map(item=>({scope:'learn',title:item.title,description:item.desc,keywords:item.items.join(' '),href:route('path',item.id),label:'Learning path'})),
 ...paths.flatMap(item=>item.items.map((title,index)=>({scope:'learn',title,description:item.title,keywords:item.desc,href:'#path/'+item.id+'/'+index,label:'Individual lesson'}))),
 {scope:'learn',title:'My learning dashboard',description:'Resume unfinished lessons and manage device-local progress.',keywords:'progress completion curriculum study',href:'#progress',label:'Learning dashboard'},
 ...stages.map(item=>({scope:'learn',title:item.label,description:item.copy,keywords:item.title+' '+item.signal+' '+item.detail,href:route('journey',item.id),label:'Signal journey'})),
 ...Object.entries(appScreens).flatMap(([role,items])=>items.map(item=>({scope:'learn',title:role.toUpperCase()+' '+item.name,description:item.summary,keywords:item.body+' '+item.actions.join(' '),href:route('atlas',item.id),label:'Application atlas'}))),
 ...Object.entries(settingCatalog).flatMap(([role,items])=>items.map(item=>({scope:'learn',title:role.toUpperCase()+' '+item.name,description:item.effect,keywords:item.key+' '+item.caution,href:route('atlas',item.id),label:'Settings reference'}))),
 ...dataTopics.map(item=>({scope:'learn',title:item.name,description:item.body,keywords:item.details.join(' '),href:route('atlas',item.id),label:'Signal and data'})),
 {scope:'learn',title:'Hardware explorer',description:'Explore driver polarity, GPIO levels, the LED and receiver comparator with normalized interactive controls.',keywords:'ESP32 GPIO5 BPW34 OPA2604 LM393 active low sampling hardware',href:'#hardware',label:'Interactive hardware model'},
 {scope:'learn',title:'Operator workshop',description:'Select a file, configure TX, send, recover at RX, compare BER and explore multi-part planning.',keywords:'application simulation serial storage settings threshold',href:'#workshop',label:'Interactive exercise'},
 {scope:'learn',title:'Receiver engineering lab',description:'Assemble out-of-order multi-part files, reject conflicting duplicates and recover fragmented serial messages.',keywords:'receiver batch assembler line buffer CRC storage',href:'#receiver',label:'Interactive exercise'},
 {scope:'learn',title:'Transfer Lab',description:'Practice a file transfer, CRC failure, dropped frame and reconstruction.',keywords:'file upload simulation waveform',href:'#lab',label:'Interactive exercise'},
 {scope:'learn',title:'Foundations',description:'Learn encoding, optical detection and reconstruction step by step.',keywords:'beginner basics symbol threshold',href:'#foundations',label:'Beginner exercise'},
 ...codeLessons.map(item=>({scope:'code',title:item.name,description:item.summary,keywords:item.path+' '+item.lines.map(line=>line[0]).join(' '),href:route('code',item.id),label:'Annotated code'})),
 ...repoIndex.map(item=>({scope:'pinned',title:item.path.split('/').at(-1),description:item.path,keywords:item.summary+' '+item.symbols.map(s=>s.name).join(' ')+' '+item.headings.map(h=>h.title).join(' '),href:route('deepdive',item.path),label:'Pinned source'})),
 ...revision.files.map(item=>({scope:'current',sourcePath:item.path,status:item.status,title:item.path.split('/').at(-1),description:item.path,keywords:item.status,href:base+(item.status==='removed'?revision.oldRef:revision.currentRef)+'/'+item.path.split('/').map(encodeURIComponent).join('/'),label:item.status==='removed'?'Removed · historical file':item.status+' · audit baseline',external:true})),
];
const scopes=[['all','All results'],['learn','Learning'],['code','Code lessons'],['pinned','Pinned files'],['current','Current audit baseline']];
const counts=revision.files.reduce((acc,file)=>({...acc,[file.status]:(acc[file.status]||0)+1}),{});
export default function SearchPage({initialScope}){
 const [query,setQuery]=useState('');
 const [scope,setScope]=useState(()=>scopes.some(([id])=>id===initialScope)?initialScope:'all');
 const [status,setStatus]=useState('all');
 const [limit,setLimit]=useState(30);
 const result=useMemo(()=>findMatches(rows,query,scope,scope==='current'?status:'all'),[query,scope,status]);
 const updateScope=value=>{setScope(value);setStatus('all');setLimit(30);};
 return <section className="academy-search-page">
  <p className="eyebrow">EXPLORE · LEARN · VERIFY</p>
  <h1>Find your next answer.</h1>
  <p>Search the lessons, application controls, source functions and revision inventory. Open the relevant explanation without starting the course over.</p>
  <label className="academy-search-input"><Search size={20} aria-hidden="true"/><span className="search-sr-only">Search Academy content</span><input type="search" value={query} onChange={event=>{setQuery(event.target.value);setLimit(30)}} placeholder="Try CRC, receiver settings, or start_transmission"/></label>
  <div className="academy-search-filters" role="group" aria-label="Search category">
   {scopes.map(([id,label])=><button type="button" key={id} aria-pressed={scope===id} onClick={()=>updateScope(id)}>{label}</button>)}
  </div>
  {scope==='current'&&<div className="source-version-note">
   <h2>Source revision comparison</h2>
   <p>Compared application and firmware files at teaching snapshot <code>{revision.oldRef.slice(0,8)}</code> and audit baseline <code>{revision.currentRef.slice(0,8)}</code>. These files have not all been re-annotated; the existing lessons still use the verified teaching snapshot.</p>
   <div className="revision-counts">{['changed','added','unchanged','removed'].map(key=><span key={key}><b>{counts[key]||0}</b> {key}</span>)}</div>
   <label>Change status <select value={status} onChange={e=>{setStatus(e.target.value);setLimit(30)}}><option value="all">All statuses</option>{['changed','added','unchanged','removed'].map(key=><option key={key} value={key}>{key}</option>)}</select></label>
  </div>}
  <p role="status" className="search-result-count">{result.length} result{result.length===1?'':'s'}</p>
  {result.length===0&&<p>No matches. Try a shorter term, a file name, or another category.</p>}
  <ul className="academy-search-results">{result.slice(0,limit).map(row=><li key={row.scope+row.href}>
   <a href={row.href} {...(row.external?{target:'_blank',rel:'noreferrer'}:{})}>
    <span><small>{row.label}</small><strong>{row.title}</strong><span className="search-description">{row.description}</span></span>
    <ArrowUpRight size={18} aria-hidden="true"/>
   </a>
   {row.sourcePath&&<a className="search-source-reader" href={route('source',row.sourcePath)}>Inspect file inside Academy</a>}
  </li>)}</ul>
  {result.length>limit&&<button className="search-more" onClick={()=>setLimit(value=>value+30)}>Show more results</button>}
 </section>
}
