import {CHUNK_SIZES,MAX_STREAM_BYTES,buildTransfer,deliverFrame,reassemble} from './transferModel.js';
export function planParts(fileSize,chunkSize,maxBytes=MAX_STREAM_BYTES,maxChunks=512){
 if(!Number.isSafeInteger(fileSize)||fileSize<0||![chunkSize,maxBytes,maxChunks].every(n=>Number.isSafeInteger(n)&&n>0))throw new RangeError('Invalid transfer limits');
 const partSize=Math.min(maxBytes,chunkSize*maxChunks);
 return {partSize,partCount:Math.max(1,Math.ceil(fileSize/partSize))};
}
export function compareBits(expected,received){
 const overlap=Math.min(expected.length,received.length);
 let overlapErrors=0;
 for(let i=0;i<overlap;i++){
  let xor=expected[i]^received[i];
  while(xor){overlapErrors+=xor&1;xor>>>=1;}
 }
 const overlapBits=overlap*8,strictBits=Math.max(expected.length,received.length)*8;
 const strictErrors=overlapErrors+Math.abs(expected.length-received.length)*8;
 return {overlapErrors,strictErrors,overlapBits,strictBits,overlapBer:overlapBits?overlapErrors/overlapBits:null,strictBer:strictBits?strictErrors/strictBits:null};
}
export const sampleFile={name:'workshop.txt',bytes:new TextEncoder().encode('OpenVLC Academy: follow the same file through every layer.\n'.repeat(15))};
export function startRound(file,chunkSize,scenario,previous){
 if(!CHUNK_SIZES.includes(chunkSize))throw new RangeError('Unsupported chunk size');
 const transfer=previous?.transfer||buildTransfer(file,chunkSize);
 let state={round:previous?previous.state.round+1:1,received:previous?.state.received||new Map(),cursor:0,outcomes:{}};
 for(const frame of transfer.frames)state=deliverFrame(state,transfer,scenario);
 return {transfer,state,result:reassemble(transfer,state.received)};
}
export function detector(samples,threshold){const bits=samples.map(value=>Number(value>threshold));return {bits,decision:Number(bits.reduce((a,b)=>a+b,0)>=Math.ceil(bits.length/2))};}
