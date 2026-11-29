export const APPEARANCE_KEY='openvlc-appearance';
export const normalizeAppearance=value=>['light','dark','system'].includes(value)?value:'system';
export function readAppearance(storage){try{return normalizeAppearance((storage??globalThis.localStorage).getItem(APPEARANCE_KEY));}catch{return 'system';}}
export function saveAppearance(value,storage){try{(storage??globalThis.localStorage).setItem(APPEARANCE_KEY,normalizeAppearance(value));return true;}catch{return false;}}
export function resolveAppearance(value,systemDark){return normalizeAppearance(value)==='system'?(systemDark?'dark':'light'):normalizeAppearance(value);}
export function applyAppearance(value){
 const resolved=resolveAppearance(value,window.matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.dataset.appearance=resolved;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',resolved==='dark'?'#111821':'#f6f7f9');
 return resolved;
}
