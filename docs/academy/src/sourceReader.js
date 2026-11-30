const HOST='https://raw.githubusercontent.com/luckyprinter/OpenVLC-Public';
export const isTextSource=path=>/\.(?:py|ino|md|txt|patch|spec|json|yaml|yml|toml|js|jsx|css|html|sh|c|cpp|h)$/i.test(path);
export function sourceUrl(ref,path){
 if(!/^[a-f0-9]{40}$/.test(ref)||typeof path!=='string'||path.split('/').some(part=>!part||part==='.'||part==='..'))throw Error('Invalid immutable source path');
 return HOST+'/'+ref+'/'+path.split('/').map(encodeURIComponent).join('/');
}
export async function verifySourceBytes(bytes,file,subtle=globalThis.crypto?.subtle){
 if(bytes.length!==file.bytes)throw Error('Source size does not match inventory');
 if(!subtle)throw Error('Cryptographic source verification unavailable');
 const header=new TextEncoder().encode('blob '+bytes.length+'\0');
 const framed=new Uint8Array(header.length+bytes.length);
 framed.set(header);framed.set(bytes,header.length);
 const digest=new Uint8Array(await subtle.digest('SHA-1',framed));
 const hash=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==file.blob)throw Error('Source hash does not match inventory');
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
export async function readVerifiedSource(file,ref,signal){
 const response=await fetch(sourceUrl(ref,file.path),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Source request failed (HTTP '+response.status+')');
 return verifySourceBytes(new Uint8Array(await response.arrayBuffer()),file);
}
export function findSourceLines(text,query){
 const q=query.trim().toLowerCase();
 return q?text.split(/\r?\n/).flatMap((line,index)=>line.toLowerCase().includes(q)?[index+1]:[]):[];
}
