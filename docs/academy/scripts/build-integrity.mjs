import {createHash} from 'node:crypto';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const manifestName='academy-integrity.json';
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function inventory(root,relative=''){
 const result=[];
 for(const entry of await readdir(join(root,relative),{withFileTypes:true})){
  const path=relative?relative+'/'+entry.name:entry.name;
  if(path===manifestName)continue;
  if(entry.isDirectory())result.push(...await inventory(root,path));
  else if(entry.isFile()){const bytes=await readFile(join(root,path));result.push({path,bytes:bytes.length,sha256:sha256(bytes)});}
  else throw Error('Unsupported build entry: '+path);
 }
 return result.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
export async function writeIntegrity(root){
 const files=await inventory(root);
 const release=JSON.parse(await readFile(join(root,'academy-release.json'),'utf8'));
 const data={schema:1,commit:release.commit,algorithm:'SHA-256',files};
 await writeFile(join(root,manifestName),JSON.stringify(data,null,2)+'\n');
 return data;
}
export async function verifyIntegrity(root){
 const actual=await inventory(root),manifest=JSON.parse(await readFile(join(root,manifestName),'utf8'));
 const release=JSON.parse(await readFile(join(root,'academy-release.json'),'utf8'));
 if(manifest.schema!==1||manifest.algorithm!=='SHA-256'||manifest.commit!==release.commit||JSON.stringify(actual)!==JSON.stringify(manifest.files))throw Error('Build integrity mismatch');
 return manifest;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const mode=process.argv[2],root=process.argv[3]||'dist';
 const data=mode==='write'?await writeIntegrity(root):mode==='verify'?await verifyIntegrity(root):(()=>{throw Error('Use write or verify')})();
 console.log('Build integrity '+mode+': '+data.files.length+' files, '+data.commit);
}
