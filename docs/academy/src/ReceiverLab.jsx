import React,{useState} from 'react';
import {ArrowRight,Radio,ShieldCheck,Layers} from 'lucide-react';
import {sampleParts,batchReference,newBatch,acceptPart,newSerialState,feedSerial} from './receiverModel.js';
import {crc16} from './transferModel.js';
import './workshop.css';
import './receiver-lab.css';
const decoder=new TextDecoder(),encoder=new TextEncoder();
const hex=number=>number.toString(16).toUpperCase().padStart(4,'0');
const showBytes=bytes=>decoder.decode(bytes).replace(/\n/g,'⏎');
const buttons=[['Partial read','RX_'],['Finish message','OK\n'],['Two messages','ACK\nREADY\n'],['Oversized fragment','XXXXXXXXXXXXXXXX'],['Recover at newline','ignored\nACK\n']];
function CodeLink({id,children}){return <a className="workshop-source" href={'#code/'+id}>{children} <ArrowRight size={15} aria-hidden="true"/></a>}
export default function ReceiverLab(){
 const [batch,setBatch]=useState(newBatch),[serial,setSerial]=useState(newSerialState);
 function send(part,mode='valid'){
  let next=part;
  if(mode!=='valid'){const bytes=part.bytes.slice();bytes[0]^=1;next={...part,bytes,partCrc:mode==='conflict'?crc16(bytes):part.partCrc};}
  setBatch(state=>acceptPart(state,next));
 }
 return <section className="workshop-page receiver-lab"><header><p className="eyebrow">ENGINEERING LAB · NEWER DESKTOP SOURCE</p><h1>Inside the receiver.</h1><p>Receive file parts in any order, then explore how serial reads become complete messages. These are browser models of the audited desktop source, not live hardware or disk-backed storage.</p></header>
 <div className="receiver-hero"><div><Layers size={24} aria-hidden="true"/><strong>Part metadata</strong><span>Verify and stage</span></div><ArrowRight aria-hidden="true"/><div><ShieldCheck size={24} aria-hidden="true"/><strong>Ordered assembly</strong><span>Verify whole-file CRC</span></div><ArrowRight aria-hidden="true"/><div><Radio size={24} aria-hidden="true"/><strong>Receiver state</strong><span>Expose a complete result</span></div></div>
 <div className="receiver-grid"><article className="workshop-console"><p className="eyebrow">01 · MULTI-PART ASSEMBLY</p><h2>Arrival order is not file order.</h2><p>Send three tiny sample parts in any order. Repeat a part or inject a conflict to test the receiver.</p>
 <div className="receiver-slots">{sampleParts.map(part=><div key={part.index} className={batch.parts.has(part.index)?'is-stored':''}><small>PART {part.index}</small><strong>{showBytes(part.bytes)}</strong><span>{batch.parts.has(part.index)?'Stored':'Waiting'}</span><button className="reading-secondary" disabled={!!batch.result} onClick={()=>send(part)}>Receive part {part.index}</button></div>)}</div>
 <div className="receiver-controls"><button className="reading-secondary" disabled={!!batch.result||!batch.parts.has(1)} onClick={()=>send(sampleParts[0],'conflict')}>Conflicting part 1</button><button className="reading-secondary" disabled={!!batch.result} onClick={()=>send(sampleParts[1],'crc')}>Bad CRC on part 2</button><button className="reading-secondary" onClick={()=>setBatch(newBatch())}>Reset assembly</button></div>
 <div className="receiver-result" role="status"><strong>{batch.parts.size} / 3 parts stored</strong><span>{batch.status}</span>{batch.result&&<><code>{showBytes(batch.result)}</code><span>CRC {hex(crc16(batch.result))} · {batch.result.every((n,i)=>n===batchReference[i])&&batch.result.length===batchReference.length?'Exact reference match':'Reference mismatch'}</span></>}</div>
 <p>The actual Python implementation stages bounded parts on disk and coordinates multiple groups, timeouts and storage errors. This simplified lab isolates the single-group validation and assembly rules.</p><CodeLink id="current-batch-duplicate">Trace duplicate handling</CodeLink><CodeLink id="current-batch-complete">Trace completion condition</CodeLink><CodeLink id="current-batch-blocks">Read ordered blocks from disk</CodeLink></article>
 <article className="workshop-console"><p className="eyebrow">02 · SERIAL MESSAGE BUFFER</p><h2>A USB read is not a message.</h2><p>Feed read fragments to the buffer. A newline releases a complete message. The teaching limit is 12 bytes, versus the real 256 KiB default.</p>
 <div className="receiver-read-buttons">{buttons.map(([label,value])=><button key={label} className="reading-secondary" onClick={()=>setSerial(state=>feedSerial(state,encoder.encode(value)))}><span>{label}</span><code>{showBytes(encoder.encode(value))}</code></button>)}</div>
 <dl className="workshop-metrics"><div><dt>Pending bytes</dt><dd>{serial.pending.length} / 12</dd></div><div><dt>Overflows</dt><dd>{serial.overflow}</dd></div></dl>
 <div className="receiver-byte-track" aria-hidden="true">{Array.from({length:12},(_,index)=><span key={index} className={index<serial.pending.length?'filled':''}>{index<serial.pending.length?serial.pending[index].toString(16).toUpperCase().padStart(2,'0'):'·'}</span>)}</div>
 <div className="receiver-result" role="status"><strong>{serial.discarding?'Discarding until newline':'Ready to assemble lines'}</strong><span>Pending: <code>{showBytes(serial.pending)||'(empty)'}</code></span></div>
 <div className="receiver-terminal"><h3>Emitted complete lines</h3>{serial.lines.length?<ol>{serial.lines.map((line,i)=><li key={i}><code>{line}</code></li>)}</ol>:<p>No complete messages yet.</p>}</div>
 <button className="reading-secondary" onClick={()=>setSerial(newSerialState())}>Reset serial buffer</button><CodeLink id="current-serial-buffer">Trace line assembly</CodeLink><CodeLink id="current-serial-discard">Trace overflow recovery</CodeLink></article></div>
 <div className="workshop-console receiver-next"><h2>Where does the recovered file go?</h2><p>The application validates bytes before exposing results and protects persisted records with a lock and staged replacement. Continue from assembly into receiver storage and inspect the actual source.</p><CodeLink id="current-receiver-lock">Receiver state lock</CodeLink><CodeLink id="current-storage-replace">Staged JSON replacement</CodeLink><a className="reading-secondary" href="#workshop">Return to TX/RX workshop</a></div>
 </section>
}
