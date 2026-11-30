import React,{useState} from 'react';
import {ArrowRight,ChevronDown,CheckCircle2,AlertCircle} from 'lucide-react';
import {EXAMPLE_FREQUENCIES,settingsCommands,simulateApply} from './settingsApplyModel.js';
import './settings-apply.css';
const defaults={frequency:15000,dmaCapable:false,dmaRequested:false,activeLow:true,majority:true,autoReference:false};
export default function SettingsApplyLab({role}){
 const [config,setConfig]=useState(defaults),[failure,setFailure]=useState(''),[result,setResult]=useState(null);
 const commands=settingsCommands({role,...config});
 const change=(key,value)=>{setConfig(prev=>({...prev,[key]:value}));setFailure('');setResult(null);};
 const toggle=(key,label)=><label className="settings-lab-check"><input type="checkbox" checked={config[key]} onChange={e=>change(key,e.target.checked)}/>{label}</label>;
 const reset=()=>{setConfig(defaults);setFailure('');setResult(null);};
 const rows=result?.rows??commands.map(command=>({command,status:'planned'}));
 return <details className="settings-apply-lab">
  <summary><span><span className="eyebrow">INTERACTIVE ENGINEERING EXPERIMENT · e79b4d19</span><strong>Follow the {role.toUpperCase()} Apply command sequence</strong><small>Change a setting, inject a serial write failure, and examine the result.</small></span><ChevronDown size={20} aria-hidden="true"/></summary>
  <div className="settings-apply-body">
   <p>This model follows the newer desktop application's connected, idle physical path. Fixed values are illustrative; nothing is written to real hardware. A successful host write does not prove a firmware acknowledgement or physical effect.</p>
   <div className="settings-apply-grid"><div className="settings-apply-controls">
    <label>Example symbol frequency<select value={config.frequency} onChange={e=>change('frequency',Number(e.target.value))}>{EXAMPLE_FREQUENCIES.map(hz=><option key={hz} value={hz}>{hz.toLocaleString('en-US')} Hz</option>)}</select></label>
    {role==='tx'?<>
     {toggle('dmaCapable','Connected firmware supports DMA')}
     {toggle('dmaRequested','Persisted DMA preference enabled')}
     {toggle('activeLow','Active-low driver')}
     <p className="settings-lab-note">{config.dmaCapable?'DMA-capable firmware receives DMA_MODE, PREAMBLE and CARRIER.':'Non-DMA firmware does not receive DMA-only commands, even when the preference is enabled.'}</p>
    </>:<>
     {toggle('majority','Majority sampling enabled')}
     {toggle('autoReference','Automatic Vref mode')}
     <p className="settings-lab-note">VREF_SET is last among configuration writes; automatic mode adds VREF_CAL after it.</p>
    </>}
    <label>Simulated serial write failure<select value={failure} onChange={e=>{setFailure(e.target.value);setResult(null);}}><option value="">No failure</option>{commands.map(command=><option key={command} value={command}>{command}</option>)}</select></label>
    <div className="settings-apply-actions"><button type="button" className="reading-primary" onClick={()=>setResult(simulateApply(commands,failure))}>Run modeled Apply</button><button type="button" className="reading-secondary" onClick={reset}>Reset experiment</button></div>
    <div className="settings-apply-result" role="status">{result?<><strong>{result.success?<CheckCircle2 size={18} aria-hidden="true"/>:<AlertCircle size={18} aria-hidden="true"/>}{result.success?'All modeled writes sent':'Apply stopped at '+result.failed}</strong><span>{result.sent} of {commands.length} writes sent. {result.success?'No hardware acknowledgement is modeled.':'Later writes are skipped; earlier writes are not rolled back.'}</span></>:<span>Ready · {commands.length} planned writes</span>}</div>
   </div>
   <div className="settings-apply-trace"><h3>Ordered host writes</h3><ol>{rows.map((row,index)=><li key={row.command} data-state={row.status}><span className="settings-apply-index">{String(index+1).padStart(2,'0')}</span><code>{row.command}</code><span className="settings-apply-state">{row.status}</span></li>)}</ol></div></div>
   <div className="settings-apply-links"><a href={role==='tx'?'#code/current-tx-controller-gate':'#code/current-rx-settings-order'}>Trace the actual command sequence <ArrowRight size={15} aria-hidden="true"/></a>{role==='tx'&&<a href="#code/current-tx-state-apply">Trace the app-state guard <ArrowRight size={15} aria-hidden="true"/></a>}<a href="#hardware">Explore the optical hardware model <ArrowRight size={15} aria-hidden="true"/></a></div>
  </div>
 </details>;
}
