import React,{useEffect,useState} from 'react';
import {APPEARANCE_KEY,readAppearance,saveAppearance,applyAppearance} from './appearance.js';
export function useAppearance(){
 const [mode,setMode]=useState(readAppearance),[saved,setSaved]=useState(true);
 useEffect(()=>{applyAppearance(mode);const media=window.matchMedia('(prefers-color-scheme: dark)');const change=()=>applyAppearance(mode);media.addEventListener('change',change);return()=>media.removeEventListener('change',change);},[mode]);
 useEffect(()=>{const sync=event=>{if(event.key===APPEARANCE_KEY||event.key===null)setMode(readAppearance());};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[]);
 const choose=value=>{setMode(value);setSaved(saveAppearance(value));};
 return {mode,choose,saved};
}
export function AppearanceControl({appearance}){return <div className="appearance-control"><label>Appearance<select value={appearance.mode} onChange={e=>appearance.choose(e.target.value)}><option value="graphite">Graphite / Cyan (default)</option><option value="mint">Original / Mint</option><option value="light">Classic light</option><option value="dark">Classic dark</option><option value="system">System (classic)</option></select></label>{!appearance.saved&&<small role="status">Preference applies now but could not be saved.</small>}</div>}
