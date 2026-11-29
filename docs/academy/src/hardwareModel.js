// Teaching counterpart of firmware/tx/tx.ino L116-120 and rx.ino L761-771.
export function pinLevelForLight(lightOn,activeLow){return activeLow?!lightOn:!!lightOn;}
export function opticalState({symbol=1,activeLow=false,idle=false,idleOn=true,loss=0.15,ambient=0.15,threshold=0.5,majority=true,symbolUs=66}={}){
 if(![0,1].includes(symbol)||![loss,ambient,threshold].every(n=>Number.isFinite(n)&&n>=0&&n<=1)||!Number.isFinite(symbolUs)||symbolUs<=0)throw new RangeError('Invalid teaching input');
 const lightOn=idle?idleOn:symbol===1;
 const pinHigh=pinLevelForLight(lightOn,activeLow);
 // Synthetic normalized samples, not a circuit or calibrated optical model.
 const offsets=[-.04,.015,.045];
 const samples=offsets.map(offset=>Math.max(0,Math.min(1,ambient+(lightOn?.75*(1-loss):0)+offset)));
 const bits=samples.map(sample=>Number(sample>threshold));
 const useMajority=majority&&symbolUs>=30;
 const decision=useMajority?Number(bits.reduce((a,b)=>a+b,0)>=2):bits[1];
 return {lightOn,pinHigh,samples,bits,useMajority,decision,expected:Number(lightOn)};
}
