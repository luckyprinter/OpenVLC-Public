import { useState } from 'react';
import { FileText } from 'lucide-react';
import { SAMPLE } from './learningSample.js';
import { buildTransfer, deliverFrame, opticalSymbols, reassemble, scopePath } from './transferModel.js';
import './foundations.css';

const stages = ['Byte to light', 'Light to a bit', 'Frames to a file'];
const transfer = buildTransfer(SAMPLE, 256);
const originalByte = SAMPLE.bytes[0];
const levels = [0.38, 0.63, 0.69];

function runRound({ round, received = new Map(), condition }) {
  let state = { round, cursor: 0, received, outcomes: {}, altered: null };
  for (const _frame of transfer.frames) state = deliverFrame(state, transfer, condition);
  return state.received;
}

const incomplete = runRound({ round: 1, condition: 'corrupt' });
const recovered = runRound({ round: 2, received: incomplete, condition: 'corrupt' });

export function OpticalIntro() {
  const [on, setOn] = useState(true);
  const [history, setHistory] = useState([0,1,0,1]);
  const [pulse, setPulse] = useState(0);
  function send(bit){setOn(Boolean(bit));setHistory(previous=>[...previous.slice(-7),bit]);setPulse(previous=>previous+1);}
  return <div className="optical-intro">
    <div className="optical-intro-label"><span>LIVE INTERACTION · TEACHING MODEL</span><strong>A single optical symbol</strong></div>
    <div className={'optical-rig'+(on?' is-lit':'')} data-symbol={on?'1':'0'}>
      <svg viewBox="0 0 560 238" role="img" aria-label={on?'Conceptual hardware: TX drives the LED on, and the receiver detects light.':'Conceptual hardware: TX drives the LED off, and the receiver detects no modeled light.'}>
        <defs><pattern id="rig-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#9aa8b4" strokeOpacity=".15"/></pattern><linearGradient id="rig-board" x1="0" x2="1"><stop stopColor="#294c48"/><stop offset="1" stopColor="#173b3a"/></linearGradient><linearGradient id="rig-beam"><stop stopColor="#e6a244" stopOpacity=".6"/><stop offset="1" stopColor="#e6a244" stopOpacity=".06"/></linearGradient></defs>
        <rect x="1" y="1" width="558" height="236" rx="15" fill="var(--recess)" stroke="var(--line)"/><rect x="2" y="2" width="556" height="234" rx="14" fill="url(#rig-grid)"/>
        <g transform="translate(22 43)"><rect width="118" height="142" rx="10" fill="url(#rig-board)" stroke="#142e2c" strokeWidth="2"/><rect x="29" y="22" width="59" height="49" rx="4" fill="#c6ced1"/><path d="M36 32h43M36 40h43M36 48h43" stroke="#829095" strokeWidth="2"/><rect x="37" y="83" width="44" height="29" rx="4" fill="#16282a"/><rect x="43" y="128" width="32" height="18" rx="3" fill="#aab6bb"/>{Array.from({length:9},(_,i)=><g key={i}><rect x="7" y={10+i*14} width="8" height="6" rx="1" fill="#c7aa6e"/><rect x="103" y={10+i*14} width="8" height="6" rx="1" fill="#c7aa6e"/></g>)}<circle cx="92" cy="118" r="4" fill={on?'#f2bb54':'#aab6bb'}/></g>
        <path d="M140 114h43v-8h30" fill="none" stroke="var(--amber)" strokeWidth="3"/><circle cx="140" cy="114" r="4" fill="var(--amber)"/>
        <g transform="translate(204 48)"><path d="M21 28c0-21 19-33 38-33s38 12 38 33v24c0 14-12 24-23 31v14H44V83C33 76 21 66 21 52Z" className="rig-bulb" stroke="var(--line-strong)" strokeWidth="2"/><path d="M44 97h30v19H44zM45 102h28M45 108h28" fill="#8895a1" stroke="#586573" strokeWidth="2"/><path d="M51 79V54l8-9 8 9v25" fill="none" stroke="var(--amber)" strokeWidth="2"/></g>
        <path className="rig-beam" d="M304 61L436 96V139L304 121Z" fill="url(#rig-beam)"/><path className="rig-ray" d="M309 90L432 112M309 111L432 126" fill="none" stroke="#b66a13" strokeWidth="2" strokeDasharray="6 7"/>
        {on&&pulse>0&&<circle className="rig-photon" key={pulse} cx="309" cy="105" r="5" fill="#b66a13"/>}
        <g transform="translate(431 47)"><rect width="107" height="133" rx="10" fill="url(#rig-board)" stroke="#142e2c" strokeWidth="2"/><rect x="13" y="48" width="22" height="26" rx="3" fill="#16282a" stroke="#c7aa6e" strokeWidth="2"/><circle cx="24" cy="61" r="6" className="rig-detector" fill={on?'#f2bb54':'#5b6d70'}/><path d="M36 61h12v-22h11M36 61h12v29h11" stroke="#c7aa6e" strokeWidth="2" fill="none"/><rect x="59" y="26" width="34" height="27" rx="3" fill="#c6ced1"/><rect x="59" y="77" width="34" height="27" rx="3" fill="#16282a"/>{Array.from({length:7},(_,i)=><rect key={i} x="96" y={12+i*17} width="7" height="6" rx="1" fill="#c7aa6e"/>)}</g>
        <text x="81" y="209" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="600">ESP32 TX</text><text x="263" y="209" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="600">LED driver</text><text x="484" y="209" textAnchor="middle" fill="var(--ink)" fontSize="14" fontWeight="600">RX front end</text>
      </svg>
      <div className="rig-status"><span>Logical symbol <b>{on?'1':'0'}</b></span><span>Optical state <b>{on?'ON':'OFF'}</b></span><span>Modeled bit <b>{on?'1':'0'}</b></span></div>
    </div>
    <div className="optical-actions">
      <div><button aria-pressed={!on} onClick={()=>send(0)}>Send 0</button><button aria-pressed={on} onClick={()=>send(1)}>Send 1</button></div>
      <output>{on ? 'LED on · symbol 1' : 'LED off · symbol 0'}</output>
    </div>
    <div className="optical-history"><div><b>Recent logical symbols</b><code>{history.join(' ')}</code></div><svg viewBox="0 0 640 112" role="img" aria-label={'Modeled waveform: '+history.join(' ')}><path d="M0 24H640 M0 88H640" stroke="currentColor" strokeOpacity=".15" strokeDasharray="4 6" fill="none"/><path d={scopePath(history.join(''))} stroke="currentColor" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke"/></svg><p>Conceptual OOK trace · not measured telemetry</p></div>
  </div>;
}

function Encoder({ onOpenCode }) {
  const [nibble, setNibble] = useState(originalByte & 15);
  const high = originalByte >> 4;
  const byte = (high << 4) | nibble;
  const encoded = opticalSymbols(Uint8Array.of(byte), 'frame', 0);
  return <>
    <h2>How can an LED carry a byte?</h2>
    <p>The transmitter packs bytes into a frame. It splits each frame byte into two four-bit groups called nibbles, then looks up a five-symbol code for each group. The LED turns on for a 1 and off for a 0.</p>
    <div className="foundation-instrument">
      <label>Change the low nibble <select value={nibble} onChange={e=>setNibble(Number(e.target.value))}>
        {Array.from({length:16}, (_, value)=><option key={value} value={value}>{value.toString(2).padStart(4,'0')}</option>)}
      </select></label>
      <dl className="foundation-values" aria-live="polite">
        <div><dt>Input byte</dt><dd>{high.toString(2).padStart(4, '0')} {nibble.toString(2).padStart(4, '0')}</dd></div>
        <div><dt>4B5B output</dt><dd>{encoded.slice(0,5)} {encoded.slice(5)}</dd></div>
      </dl>
      <svg viewBox="0 0 640 112" role="img" aria-label={'Logical LED waveform: '+encoded}>
        <path className="foundation-trace" vectorEffect="non-scaling-stroke" d={scopePath(encoded)}/>
      </svg>
      <p className="foundation-caption">Modeled OOK waveform · upper level means LED on</p>
    </div>
    <p>The starting value is the first byte of <code>{SAMPLE.name}</code>, the letter O. Changing its low nibble changes the last five symbols in this example.</p>
    <button className="foundation-link" onClick={()=>onOpenCode('tx-encode')}>See the firmware’s 4B5B lookup</button>
  </>;
}

function Detector() {
  const [threshold, setThreshold] = useState(0.5);
  const samples = levels.map(value=>Number(value > threshold));
  const result = Number(samples.reduce((sum, bit)=>sum+bit, 0) >= 2);
  return <>
    <h2>How does the receiver decide on a bit?</h2>
    <p>The photodiode converts incoming light to current. An amplifier converts the current to a voltage. The comparator compares it with a reference, and the ESP32 can take three digital samples and use the majority value.</p>
    <div className="foundation-instrument">
      <label>Reference threshold <span aria-hidden="true">{threshold.toFixed(2)}</span>
        <input type="range" min="0.2" max="0.85" step="0.01" value={threshold} onChange={e=>setThreshold(Number(e.target.value))}/>
      </label>
      <svg viewBox="0 0 360 125" role="img" aria-label="Three modeled samples and an adjustable threshold">
        <path className="foundation-trace" d={levels.map((value,index)=>[index ? 'L' : 'M',60+index*120,110-value*100].join(' ')).join(' ')}/>
        <path className="foundation-threshold" d={'M0 '+(110-threshold*100)+'H360'}/>
        {levels.map((value,index)=><circle key={index} cx={60+index*120} cy={110-value*100} r="6" fill="currentColor"/>)}
      </svg>
      <dl className="foundation-values">
        <div><dt>Comparator samples</dt><dd>{samples.join(' · ')}</dd></div>
        <div><dt>Majority bit</dt><dd>{result}</dd></div>
      </dl>
    </div>
    <p>Try raising the threshold past 0.63. The result flips when at least two samples fall on the same side. These normalized values illustrate the decision and carry no voltage or hardware measurement.</p>
    <a className="foundation-link" href="#hardware">Explore the hardware and driver polarity</a>
  </>;
}

function Assembly() {
  const [pass, setPass] = useState(0);
  const received = [null, incomplete, recovered][pass];
  const verified = received && reassemble(transfer, received)?.crcMatches;
  return <>
    <h2>What if a chunk never makes it?</h2>
    <p>The receiver stores valid payloads by chunk index. When a corrupted frame fails its checksum, that slot stays empty. A later round sends all the chunks again, so the receiver can fill the missing slot.</p>
    <div className="foundation-instrument">
      <p><code>{SAMPLE.name}</code> · {transfer.total} chunks</p>
      <ol className="foundation-slots">
        {transfer.frames.slice(1).map(({index})=><li key={index} className={received?.has(index) ? 'accepted' : ''}>
          <b>Chunk {index+1}</b><span>{received?.has(index) ? 'Stored' : pass ? 'Rejected by CRC' : 'Waiting'}</span>
        </li>)}
      </ol>
      <p role="status">{verified ? 'Whole-file CRC passed.' : pass ? 'Incomplete file. Whole-file check is pending.' : 'Ready to send the sample.'}</p>
      <button className="reading-primary" onClick={()=>setPass((pass+1)%3)}>{['Send with one corrupt frame','Repeat the full round','Reset example'][pass]}</button>
    </div>
  </>;
}

export default function Foundations({ navigate, onOpenCode }) {
  const [stage,setStage] = useState(0);
  return <section className="foundation-lesson reading-surface">
    <header><p className="reading-kicker">Foundations</p><h1>Follow a file through light</h1>
      <p>Start with one byte from <code>{SAMPLE.name}</code>. See how the transmitter turns it into an optical signal and how the receiver builds the file back up.</p></header>
    <nav className="foundation-stages" aria-label="Foundation stages">
      {stages.map((label,index)=><button key={label} aria-current={index===stage?'step':undefined} onClick={()=>setStage(index)}>{label}</button>)}
    </nav>
    <article className="foundation-stage" key={stage}>
      {stage===0 && <Encoder onOpenCode={onOpenCode}/>}
      {stage===1 && <Detector/>}
      {stage===2 && <Assembly/>}
    </article>
    <div className="foundation-next">
      {stage>0 && <button className="reading-secondary" onClick={()=>setStage(stage-1)}>Previous stage</button>}
      {stage<2 ? <button className="reading-primary" onClick={()=>setStage(stage+1)}>Next stage</button> :
        <button className="reading-primary" onClick={()=>navigate('lab/guided')}><FileText size={17} aria-hidden="true"/> Try the guided transfer</button>}
    </div>
  </section>;
}
