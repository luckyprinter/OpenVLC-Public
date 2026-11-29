import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {resolve} from 'node:path';
const html=readFileSync('dist/index.html','utf8');
const entries=[...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match=>match[1]);
if(!entries.some(path=>path.endsWith('.js'))) throw new Error('No initial JavaScript found');
let js=0,css=0;
for(const entry of new Set(entries)){
 const bytes=gzipSync(readFileSync(resolve('dist',entry.replace(/^\//,'')))).length;
 if(entry.endsWith('.js')) js+=bytes; else css+=bytes;
}
console.log(JSON.stringify({initialGzipJS:js,initialGzipCSS:css,limits:{js:180*1024,css:40*1024}},null,2));
if(js>180*1024||css>40*1024) process.exitCode=1;
