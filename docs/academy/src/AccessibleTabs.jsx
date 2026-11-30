import React, {useRef} from 'react';

// Automatic activation: panels are local and do not wait on a network request.
export function AccessibleTabs({id,className,label,options,selected,onSelect}) {
 const refs=useRef([]);
 function handleKey(event,index) {
  const last=options.length-1;
  const next={ArrowRight:(index+1)%options.length,ArrowLeft:(index+last)%options.length,Home:0,End:last}[event.key];
  if(next===undefined) return;
  event.preventDefault();
  onSelect(options[next].id);
  refs.current[next]?.focus();
 }
 return <div className={className} role="tablist" aria-label={label}>
  {options.map((option,index)=><button type="button" key={option.id}
   ref={node=>{refs.current[index]=node}} role="tab" id={id+'-tab-'+option.id}
   aria-controls={id+'-panel'} aria-selected={selected===option.id}
   tabIndex={selected===option.id?0:-1} className={selected===option.id?'active':''}
   onClick={()=>onSelect(option.id)} onKeyDown={event=>handleKey(event,index)}>{option.label}</button>)}
 </div>;
}
