export const APPEARANCE_KEY='openvlc-appearance';
export const DEFAULT_APPEARANCE='graphite';
export const normalizeAppearance=value=>['graphite','mint','light','dark','system'].includes(value)?value:DEFAULT_APPEARANCE;
export function readAppearance(storage){try{return normalizeAppearance((storage??globalThis.localStorage).getItem(APPEARANCE_KEY));}catch{return DEFAULT_APPEARANCE;}}
export function saveAppearance(value,storage){try{(storage??globalThis.localStorage).setItem(APPEARANCE_KEY,normalizeAppearance(value));return true;}catch{return false;}}
export function resolveAppearance(value,systemDark){const mode=normalizeAppearance(value);return mode==='system'?(systemDark?'dark':'light'):mode==='graphite'||mode==='mint'?'dark':mode;}
export function applyAppearance(value){
 const mode=normalizeAppearance(value);
 const resolved=resolveAppearance(mode,window.matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.dataset.appearance=resolved;
 document.documentElement.dataset.palette=mode==='graphite'||mode==='mint'?mode:'classic';
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',mode==='graphite'?'#0b1018':mode==='mint'?'#0b1118':resolved==='dark'?'#111821':'#f6f7f9');
 return resolved;
}
