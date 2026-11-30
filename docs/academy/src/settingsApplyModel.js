// Teaching counterpart of e79b4d19: tx_app_state.py 270–294,
// serial/controllers.py 116–174 and rx/settings.py 510–558.
// Only a connected, idle physical TX/RX is modeled; no device is accessed.
export const EXAMPLE_FREQUENCIES=[10000,15000,20000];
export function settingsCommands({role,frequency=15000,dmaCapable=false,dmaRequested=false,activeLow=true,majority=true,autoReference=false}){
 if(!['tx','rx'].includes(role)||!EXAMPLE_FREQUENCIES.includes(frequency))throw new RangeError('Unsupported teaching selection');
 const bit=value=>value?1:0;
 if(role==='tx'){
  const commands=['MODE=4B5B','QUIET=1','FREQ='+frequency,'GAP=0','FGAP=1','ACTIVE_LOW='+bit(activeLow),'IDLE_ON=1'];
  if(dmaCapable)commands.push('DMA_MODE='+bit(dmaRequested),'PREAMBLE=64','CARRIER=30000');
  // The app state sends INTENSITY only after the controller returns success.
  commands.push('CONFIG?','INTENSITY=35');
  return commands;
 }
 const commands=['FREQ='+frequency,'PREAMBLE=64','PHASE=50','MAJ='+bit(majority),'REPORT=0','INVERT=0','VREF_MARGIN=365','VREF_PWM_FS=2625','VREF_SETTLE_MS=120','VREF_MODE='+(autoReference?'AUTO':'MANUAL'),'VREF_SET=1700'];
 if(autoReference)commands.push('VREF_CAL');
 return commands;
}
export function simulateApply(commands,failAt=''){
 if(!Array.isArray(commands)||!commands.length||new Set(commands).size!==commands.length||commands.some(command=>typeof command!=='string'||!command))throw new RangeError('Invalid command sequence');
 if(failAt&&!commands.includes(failAt))throw new RangeError('Unknown failure point');
 const failed=failAt?commands.indexOf(failAt):-1;
 const rows=commands.map((command,index)=>({command,status:failed<0||index<failed?'sent':index===failed?'failed':'skipped'}));
 return {rows,sent:rows.filter(row=>row.status==='sent').length,failed:failed<0?null:failAt,success:failed<0};
}
