const KEY='openvlc-practice-results-v1';
export function validateAttempt(value){
 if(!value||value.schema!==1||!Array.isArray(value.results)||value.results.length!==15||!Number.isFinite(Date.parse(value.completedAt)))return null;
 const ids=new Set();
 for(const row of value.results){if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id)||typeof row.correct!=='boolean')return null;ids.add(row.id);}
 return {schema:1,completedAt:value.completedAt,teachingRef:'411f183a8592d8285118f613bb4909c5bbd9d3cc',results:value.results.map(({id,correct})=>({id,correct})),score:value.results.filter(row=>row.correct).length,total:15};
}
export function createAttempt(questions,answers,completedAt=new Date().toISOString()){
 if(questions.some((q,i)=>typeof answers[i]!=='boolean'))return null;
 return validateAttempt({schema:1,completedAt,results:questions.map((q,i)=>({id:q.id,correct:answers[i]}))});
}
export function readAttempt(storage){try{return validateAttempt(JSON.parse((storage??globalThis.localStorage).getItem(KEY)||'null'));}catch{return null;}}
export function saveAttempt(attempt,storage){try{const valid=validateAttempt(attempt);if(!valid)return false;(storage??globalThis.localStorage).setItem(KEY,JSON.stringify(valid));return true;}catch{return false;}}
export function clearAttempt(storage){try{(storage??globalThis.localStorage).removeItem(KEY);return true;}catch{return false;}}
export function downloadAttempt(attempt){const valid=validateAttempt(attempt);if(!valid)return;const url=URL.createObjectURL(new Blob([JSON.stringify(valid,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='openvlc-practice-result.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
