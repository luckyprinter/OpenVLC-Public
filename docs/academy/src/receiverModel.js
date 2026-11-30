import {crc16} from './transferModel.js';
const equal=(a,b)=>a.length===b.length&&a.every((byte,i)=>byte===b[i]);
const encode=text=>new TextEncoder().encode(text);
const join=parts=>{const size=parts.reduce((sum,p)=>sum+p.length,0),out=new Uint8Array(size);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length;}return out;};
const samples=['OPEN','VLC','ACADEMY'].map(encode);
export const batchReference=join(samples);
export const sampleParts=samples.map((bytes,i)=>({index:i+1,count:samples.length,name:'lesson.txt',group:'demo',fullCrc:crc16(batchReference),chunks:1,bytes,partCrc:crc16(bytes)}));
export function newBatch(){return {parts:new Map(),metadata:null,result:null,status:'Waiting for first part'};}
export function acceptPart(state,part){
 if(state.result)return {...state,status:'Batch is already complete; reset to start another'};
 const reject=reason=>({...newBatch(),status:reason+' · incomplete group discarded'});
 if(!part||!(part.bytes instanceof Uint8Array)||!part.bytes.length||part.bytes.length>81920||!Number.isInteger(part.count)||part.count<2||part.count>1024||!Number.isInteger(part.index)||part.index<1||part.index>part.count||!Number.isInteger(part.chunks)||part.chunks<1||part.chunks>512||!Number.isInteger(part.fullCrc)||part.fullCrc<0||part.fullCrc>65535||!part.name||!part.group)return reject('Invalid part metadata');
 if(crc16(part.bytes)!==part.partCrc)return reject('Part CRC failed');
 const metadata={count:part.count,fullCrc:part.fullCrc,name:part.name,group:part.group};
 if(state.metadata&&Object.keys(metadata).some(key=>state.metadata[key]!==metadata[key]))return reject('Batch metadata changed');
 const existing=state.parts.get(part.index);
 if(existing)return existing.chunks===part.chunks&&equal(existing.bytes,part.bytes)?{...state,status:'Identical duplicate ignored'}:reject('Conflicting duplicate');
 const parts=new Map(state.parts);
 if([...parts.values()].reduce((sum,p)=>sum+p.bytes.length,0)+part.bytes.length>80*1024*1024)return reject('Batch exceeds byte budget');
 parts.set(part.index,{bytes:part.bytes.slice(),chunks:part.chunks});
 if(parts.size!==part.count)return {parts,metadata,result:null,status:'Part '+part.index+' stored; waiting for remaining parts'};
 const result=join(Array.from({length:part.count},(_,i)=>parts.get(i+1).bytes));
 if(crc16(result)!==part.fullCrc)return reject('Whole-file CRC failed');
 return {parts,metadata,result,status:'Whole-file CRC passed; reconstructed in part order'};
}
export function newSerialState(){return {pending:new Uint8Array(),discarding:false,overflow:0,lines:[]};}
export function feedSerial(state,input,max=12){
 if(!(input instanceof Uint8Array)||!Number.isInteger(max)||max<1)throw new RangeError('Invalid serial input');
 let pending=Array.from(state.pending),discarding=state.discarding,overflow=state.overflow;const lines=[];
 for(const byte of input){
  if(discarding){if(byte===10)discarding=false;continue;}
  if(byte===10){const text=new TextDecoder().decode(Uint8Array.from(pending)).trim();if(text)lines.push(text);pending=[];continue;}
  pending.push(byte);
  if(pending.length>max){pending=[];discarding=true;overflow++;}
 }
 return {pending:Uint8Array.from(pending),discarding,overflow,lines:[...state.lines,...lines].slice(-12)};
}
