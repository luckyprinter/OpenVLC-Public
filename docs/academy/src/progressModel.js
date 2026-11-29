import {paths,topicNotes} from './learningCatalog.js';
const prefix='openvlc-progress-';
export function normalizeProgress(value,count){
 return Array.isArray(value)?[...new Set(value.filter(i=>Number.isInteger(i)&&i>=0&&i<count))].sort((a,b)=>a-b):[];
}
export function readProgress(id,count,storage){
 try{return normalizeProgress(JSON.parse((storage??globalThis.localStorage).getItem(prefix+id)??'[]'),count);}catch{return [];}
}
export function writeProgress(id,count,value,storage){
 try{(storage??globalThis.localStorage).setItem(prefix+id,JSON.stringify(normalizeProgress(value,count)));return true;}catch{return false;}
}
export function learningSummary(storage){
 const rows=paths.map(path=>{const count=topicNotes[path.id].length,done=readProgress(path.id,count,storage),next=Array.from({length:count},(_,i)=>i).find(i=>!done.includes(i));return {...path,count,done,next};});
 const total=rows.reduce((sum,row)=>sum+row.count,0),completed=rows.reduce((sum,row)=>sum+row.done.length,0);
 return {rows,total,completed,resume:rows.find(row=>row.next!==undefined)??null};
}
export function clearProgress(storage){
 try{const target=storage??globalThis.localStorage;for(const path of paths)target.removeItem(prefix+path.id);return true;}catch{return false;}
}
export function validLessonIndex(value,count){
 return typeof value==='string'&&/^\d+$/.test(value)&&Number(value)<count?Number(value):undefined;
}
