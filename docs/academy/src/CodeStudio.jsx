import React, {useMemo,useState} from 'react';
import {AnimatePresence,motion} from 'framer-motion';
import {ArrowLeft,ArrowRight,ArrowUpRight,ChevronRight,FileCode2,Search,Sparkles} from 'lucide-react';
import {codeLessons} from './lessonCatalog.js';
const FW = '411f183a8592d8285118f613bb4909c5bbd9d3cc';
const APP = FW; // Application and firmware lessons both use the audited OpenVLC-Public main snapshot.
const REPO = 'https://github.com/luckyprinter/OpenVLC-Public';
const link = (path, ref = FW, lines = '') => { const firstRange = lines ? lines.split(',')[0].trim() : ''; return REPO + '/blob/' + ref + '/' + path + (firstRange ? '#L' + firstRange.replace('-', '-L') : ''); };
const formatLines = (lines = '') => lines.split(',').map(part=>'L'+part.trim().replace('-', '–L')).join(', ');

function highlightLine(source){
 const pattern=/(\/\/.*|#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|var|return|if|else|for|while|switch|case|break|continue|class|def|async|await|import|from|as|try|except|with|True|False|None|true|false|null|static|void|bool|int|uint8_t|uint16_t|uint32_t|size_t|auto|struct|enum|namespace|using|new|delete|this|self)\b|\b\d+(?:\.\d+)?\b)/g;
 return source.split(pattern).filter(Boolean).map((part,i)=>{
  let type='plain';
  if(/^(\/\/|#)/.test(part))type='comment';
  else if(/^("|')/.test(part))type='string';
  else if(/^\d/.test(part))type='number';
  else if(/^(const|let|var|return|if|else|for|while|switch|case|break|continue|class|def|async|await|import|from|as|try|except|with|True|False|None|true|false|null|static|void|bool|int|uint8_t|uint16_t|uint32_t|size_t|auto|struct|enum|namespace|using|new|delete|this|self)$/.test(part))type='keyword';
  else if(/^[A-Za-z_][A-Za-z0-9_]*(?=\()/.test(part))type='function';
  return <span className={'token-'+type} key={i}>{part}</span>;
 });
}

function CodeLesson({lesson}){
 const [line,setLine]=useState(0);
 const source=link(lesson.path,lesson.ref,lesson.range);
 return <article className="code-lesson">
  <div className="code-lesson-head"><div><span className="eyebrow">{lesson.level}</span><h3>{lesson.name}</h3><p>{lesson.summary}</p></div><a href={source} target="_blank" rel="noreferrer">SOURCE LINES <ArrowUpRight size={14}/></a></div>
  <div className="code-editor"><div className="editor-bar"><span><i/> {lesson.path.split('/').slice(-1)[0]}</span><span>{lesson.lang.toUpperCase()} · L{lesson.range.replace('-', '–')}</span></div><div className="editor-code">{lesson.lines.map(([code,explain],i)=>(
    <React.Fragment key={i}>
     <button className={'editor-line '+(line===i?'chosen':'')} aria-pressed={line===i} onClick={()=>setLine(i)}>
      <span className="line-no">{Number(lesson.range.split('-')[0])+i}</span><code>{highlightLine(code)}</code>
     </button>
     {line===i&&<p className="inline-line-note">{explain}</p>}
    </React.Fragment>
   ))}</div><div className="editor-explain"><span>LINE EXPLAINER · {line+1}/{lesson.lines.length}</span><p>{lesson.lines[line][1]}</p><div><button disabled={line===0} onClick={()=>setLine(v=>v-1)}><ArrowLeft size={13}/> PREVIOUS LINE</button><button disabled={line===lesson.lines.length-1} onClick={()=>setLine(v=>v+1)}>NEXT LINE <ArrowRight size={13}/></button></div></div></div>
  <div className="code-concept"><Sparkles size={17}/><div><b>THE BIG IDEA</b><p>{lesson.concept}</p></div></div>
 </article>
}

const sourceFiles = [
 {group:'FIRMWARE',name:'tx/tx.ino',path:'firmware/tx/tx.ino',ref:FW,role:'Transmitter firmware',desc:'Serial command handling, stream validation, frame construction, 4B5B encoding, symbol timing, and GPIO5 optical output.'},
 {group:'FIRMWARE',name:'rx/rx.ino',path:'firmware/rx/rx.ino',ref:FW,role:'Receiver firmware',desc:'Comparator sampling, symbol timing, preamble/sync acquisition, 4B5B decoding, frame parsing, CRC checks, chunk storage, and file output.'},
 {group:'FIRMWARE',name:'specs/protocol_spec.md',path:'firmware/specs/protocol_spec.md',ref:FW,role:'Shared protocol contract',desc:'Defines the frame fields, transfer identifiers, chunk structure, CRC coverage, and transmission sequence shared by both endpoints.'},
 {group:'TX APPLICATION',name:'tx_app_state.py',path:'application-source/gui_dev_v3/tx_app_state.py',ref:APP,role:'TX application state',desc:'Holds the transmitter console state, selected file information, and physical transfer configuration.'},
 {group:'TX APPLICATION',name:'tx/backends/physical.py',path:'application-source/gui_dev_v3/tx/backends/physical.py',ref:APP,role:'Physical TX backend',desc:'Connects the desktop transmitter workspace to real TX firmware over USB serial and publishes physical-backend snapshots.'},
 {group:'TX APPLICATION',name:'tx/shell.py',path:'application-source/gui_dev_v3/tx/shell.py',ref:APP,role:'TX workspace shell',desc:'Builds the transmitter window navigation and coordinates its pages and refresh cycle.'},
 {group:'TX APPLICATION',name:'tx/dashboard.py',path:'application-source/gui_dev_v3/tx/dashboard.py',ref:APP,role:'TX dashboard',desc:'Presents selected-file information, link settings, start controls, progress, and transmitter status.'},
 {group:'SHARED APPLICATION',name:'app.py',path:'application-source/gui_dev_v3/app.py',ref:APP,role:'Desktop application entry',desc:'Creates the Qt application and launches the transmitter or receiver console.'},
 {group:'SHARED APPLICATION',name:'serial/controllers.py',path:'application-source/gui_dev_v3/serial/controllers.py',ref:APP,role:'Serial transfer controller',desc:'Builds firmware commands, performs the STREAM handshake, preloads data blocks, and interprets serial acknowledgements.'},
 {group:'SHARED APPLICATION',name:'serial/session.py',path:'application-source/gui_dev_v3/serial/session.py',ref:APP,role:'Serial session foundation',desc:'Owns the serial connection lifecycle, reader thread, line handling, command writes, and response waiting.'},
 {group:'SHARED APPLICATION',name:'serial/detection.py',path:'application-source/gui_dev_v3/serial/detection.py',ref:APP,role:'Hardware discovery',desc:'Enumerates serial ports and identifies compatible TX or RX firmware before a physical connection is opened.'},
 {group:'SHARED APPLICATION',name:'models.py',path:'application-source/gui_dev_v3/models.py',ref:APP,role:'Shared data models',desc:'Defines typed records and snapshots exchanged between application state, backends, and UI pages.'},
 {group:'RX APPLICATION',name:'rx/backends/physical.py',path:'application-source/gui_dev_v3/rx/backends/physical.py',ref:APP,role:'Physical RX backend',desc:'Communicates with real RX firmware, reads status and signal telemetry, receives transfer output, and exposes receiver snapshots.'},
 {group:'RX APPLICATION',name:'rx/shell.py',path:'application-source/gui_dev_v3/rx/shell.py',ref:APP,role:'RX workspace shell',desc:'Builds the receiver workspace and routes navigation between receiver pages.'},
 {group:'RX APPLICATION',name:'rx/receive_page.py',path:'application-source/gui_dev_v3/rx/receive_page.py',ref:APP,role:'Receive workspace',desc:'Presents receiver transfer activity and the files emitted by the physical receiver backend.'},
 {group:'TX APPLICATION',name:'tx/file_manager_page.py',path:'application-source/gui_dev_v3/tx/file_manager_page.py',ref:APP,role:'TX file manager',desc:'Browses files, calculates file metadata and CRC, and adds selected files to the transmit queue. This is distinct from Dashboard direct Start.'},
 {group:'TX APPLICATION',name:'tx/settings.py',path:'application-source/gui_dev_v3/tx/settings.py',ref:APP,role:'TX settings',desc:'Builds the transmitter settings categories and connects setting controls to persistence and firmware application.'},
 {group:'RX APPLICATION',name:'rx/dashboard.py',path:'application-source/gui_dev_v3/rx/dashboard.py',ref:APP,role:'RX dashboard',desc:'Combines reception status, CRC metrics, signal monitoring, waveform, bit-decode information, received-file details, and activity log.'},
 {group:'RX APPLICATION',name:'rx/signal_page.py',path:'application-source/gui_dev_v3/rx/signal_page.py',ref:APP,role:'RX signal monitor',desc:'Presents PVo, Vref, margin, waveform, diagnostics, historical trends, transfer statistics, and signal-quality views.'},
 {group:'RX APPLICATION',name:'rx/inspect_page.py',path:'application-source/gui_dev_v3/rx/inspect_page.py',ref:APP,role:'RX transfer inspector',desc:'Displays transfer snapshots, reference-file status, chunk health, chunk details, and byte-level inspection.'},
 {group:'RX APPLICATION',name:'rx/ber_analyzer_page.py',path:'application-source/gui_dev_v3/rx/ber_analyzer_page.py',ref:APP,role:'RX BER analyzer',desc:'Compares reconstructed bytes against a loaded reference file and reports overlap BER, strict BER, bit errors, accuracy, and size difference.'},
 {group:'RX APPLICATION',name:'rx/settings.py',path:'application-source/gui_dev_v3/rx/settings.py',ref:APP,role:'RX settings',desc:'Builds receiver settings for connection, signal monitoring, Vref control, experiments, database, and display behavior.'},
 {group:'RX APPLICATION',name:'rx/export_page.py',path:'application-source/gui_dev_v3/rx/export_page.py',ref:APP,role:'RX history and export',desc:'Provides session/history inspection and export workflows for stored receiver records and captures.'},
 {group:'RX APPLICATION',name:'logic/ber_bridge.py',path:'application-source/gui_dev_v3/logic/ber_bridge.py',ref:APP,role:'BER integration',desc:'Connects transfer data to the application’s BER analysis path. Method 2 compares the reconstructed file with its original reference.'}
];
const sourceGroups=['FIRMWARE','TX APPLICATION','RX APPLICATION','SHARED APPLICATION'];
function SourceMap(){
 const [group,setGroup]=useState('FIRMWARE');
 const visible=sourceFiles.filter(f=>f.group===group);
 return <section className="source-map-section"><div className="source-map-heading"><div><span className="eyebrow">EXPLORE THE REPOSITORY</span><h3>Know where each responsibility lives.</h3><p>These are the core firmware and desktop-application files from the same audited OpenVLC-Public main snapshot. Open any file at its immutable commit.</p></div><a href={REPO} target="_blank" rel="noreferrer">FULL REPOSITORY <ArrowUpRight size={14}/></a></div>
  <div className="source-map-tabs">{sourceGroups.map(g=><button key={g} className={group===g?'active':''} aria-pressed={group===g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
  <div className="source-file-grid"><AnimatePresence mode="wait"><motion.div key={group} className="source-file-grid-inner" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} transition={{duration:.18}}>{visible.map(file=><a className="source-file-card" key={file.path} href={link(file.path,file.ref)} target="_blank" rel="noreferrer"><div><FileCode2 size={16}/><span>{file.group}</span><ArrowUpRight size={13}/></div><code>{file.name}</code><b>{file.role}</b><p>{file.desc}</p></a>)}</motion.div></AnimatePresence></div>
  <div className="call-sequence"><div className="eyebrow">HOW THE RESPONSIBILITIES CONNECT</div><div className="call-sequence-row"><span>TX desktop app</span><ChevronRight/><span>Physical TX backend</span><ChevronRight/><span>USB serial controller</span><ChevronRight/><span>TX firmware</span></div><div className="call-sequence-row optical"><span>Frame builder</span><ChevronRight/><span>4B5B encoder</span><ChevronRight/><span>GPIO symbol output</span><ChevronRight/><span>LED driver + light</span></div><div className="call-sequence-row receive"><span>Photodiode + comparator</span><ChevronRight/><span>RX firmware decoder</span><ChevronRight/><span>Physical RX backend</span><ChevronRight/><span>RX desktop app</span></div><p>This is the system responsibility flow. The detailed lessons will progressively document exact direct function-call edges, arguments, return values, and state changes.</p></div>
 </section>
}

export default function CodeStudio({initialLesson}){
 const normalize=id=>codeLessons.some(x=>x.id===id)?id:'tx-encode';
 const [active,setActive]=useState(()=>normalize(initialLesson));
 React.useEffect(()=>{setActive(normalize(initialLesson))},[initialLesson]); const [query,setQuery]=useState(''); const selected=codeLessons.find(x=>x.id===active)||codeLessons[0];
 const [browse,setBrowse]=useState(false);
 const reader=React.useRef(null);
 const groups=['APPLICATION','FIRMWARE · TX','FIRMWARE · RX'];
 function chooseLesson(id){
  setActive(id);
  setBrowse(false);
  if(window.matchMedia('(max-width: 720px)').matches){
   requestAnimationFrame(()=>reader.current?.focus());
  }
 }
 const filtered=useMemo(()=>codeLessons.filter(x=>(x.name+' '+x.path+' '+x.level).toLowerCase().includes(query.toLowerCase())),[query]);
 return <section className="code-studio" id="code"><div className="section-kicker">SOURCE CODE STUDIO <span>REAL FILES · PINNED LINES</span></div><div className="section-title-row"><div><p className="eyebrow">FROM SURFACE KNOWLEDGE TO CODE CONFIDENCE</p><h2>Understand the code.<br/><i>One line at a time.</i></h2></div><p className="section-intro">Select a source lesson, tap any line, and read what it does. Each example is pinned to a commit so the code and line numbers stay traceable.</p></div>
 <div className="studio-layout">
  <button className="reference-nav-control" aria-expanded={browse} aria-controls="studio-lessons" onClick={()=>setBrowse(!browse)}>
   {browse?'Close lesson list':'Choose a source lesson'}
  </button>
  <aside className="studio-sidebar" id="studio-lessons" data-open={browse}>
   <label className="studio-search"><Search size={15}/><input aria-label="Find a source lesson" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a function or file"/></label>
   {groups.map(group=>{
    const matches=filtered.filter(item=>item.level===group);
    return matches.length>0&&<div className="file-group" key={group}><span>{group}</span>
     {matches.map(item=><button key={item.id} className={active===item.id?'active':''} aria-pressed={active===item.id} onClick={()=>chooseLesson(item.id)}>
      <FileCode2 size={14}/><span>{item.name}</span><ChevronRight size={13}/>
     </button>)}
    </div>;
   })}
   {filtered.length===0&&<p role="status">No lessons match your search.</p>}
  </aside>
  <div className="studio-main" ref={reader} tabIndex={-1} aria-label={selected.name}>
   <CodeLesson key={selected.id} lesson={selected}/>
  </div>
 </div><div className="deep-dive-callout"><div><span>OPTIONAL ADVANCED REFERENCE</span><h3>Ready to explore every file?</h3><p>Open the full repository index with file paths, classes, functions, line references, and verified cross-file connections.</p></div><button onClick={()=>window.location.hash='deepdive'}>OPEN DEEP DIVE <ArrowUpRight size={14}/></button></div><SourceMap/>
 </section>
}
