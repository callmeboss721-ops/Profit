import { useEffect, useRef } from 'react';

const ISLANDS = [
  { id: 'transactions', name: 'CYBER CITY', sub: 'FINANCE DISTRICT', x: '8%', y: '34%', tone: 'cyan', buildings: 5 },
  { id: 'goals', name: 'PARADISE', sub: 'GROWTH ISLAND', x: '57%', y: '12%', tone: 'mint', buildings: 3 },
  { id: 'wallets', name: 'EMPIRE ISLAND', sub: 'CAPITAL CORE', x: '51%', y: '57%', tone: 'gold', buildings: 4 },
  { id: 'ai', name: 'TECH ISLAND', sub: 'AI RESEARCH', x: '7%', y: '66%', tone: 'violet', buildings: 4 },
];
const VERT = 'attribute vec2 p; varying vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
const FRAG = 'precision highp float; varying vec2 uv; uniform float t; uniform vec2 res; void main(){ vec2 q=uv; float wave=0.; for(int i=0;i<5;i++){ float fi=float(i); wave+=sin(q.x*(8.+fi*3.)+t*(.45+fi*.08)+sin(q.y*9.+t*.3))*.006/(1.+fi*.35); } float depth=smoothstep(0.,1.,uv.y); float shimmer=sin((uv.x+uv.y)*75.+t*1.8)*.025; float glow=exp(-abs(uv.y-.5-wave)*18.)*.12; vec3 deep=vec3(.012,.035,.09); vec3 blue=vec3(.015,.19,.31); vec3 col=mix(deep,blue,depth*.75+glow+shimmer); float grid=step(.992,fract((uv.x+wave)*36.))*.035+step(.994,fract((uv.y+wave)*22.))*.025; col+=vec3(.02,.35,.5)*(grid+glow); gl_FragColor=vec4(col,1.); }';

function Ocean({ canvasRef }) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const shader = (type, source) => {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return undefined;
    const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
    gl.useProgram(program);
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const timeLoc = gl.getUniformLocation(program, 't');
    let frame = 0, start = performance.now();
    const draw = (now) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth*dpr)), h = Math.max(1, Math.floor(canvas.clientHeight*dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width=w; canvas.height=h; gl.viewport(0,0,w,h); }
      gl.uniform1f(timeLoc, (now-start)/1000); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); frame=requestAnimationFrame(draw);
    };
    frame=requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); gl.deleteProgram(program); gl.deleteBuffer(buffer); gl.deleteShader(vs); gl.deleteShader(fs); };
  }, [canvasRef]);
  return null;
}

export default function LivingWorld3D({ go }) {
  const canvasRef = useRef(null), stageRef = useRef(null);
  useEffect(() => {
    const el=stageRef.current; if(!el) return undefined;
    const move=(e)=>{ const r=el.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5; el.style.setProperty('--tilt-x',(-y*5).toFixed(2)+'deg'); el.style.setProperty('--tilt-y',(x*7).toFixed(2)+'deg'); };
    const reset=()=>{el.style.setProperty('--tilt-x','0deg');el.style.setProperty('--tilt-y','0deg');};
    el.addEventListener('pointermove',move);el.addEventListener('pointerleave',reset);
    return ()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);};
  }, []);
  return (
    <section className="ce-world" aria-label="OS EMPIRE living 3D world">
      <div className="ce-world-head"><span><i /> LIVE WORLD</span><small>FOUR ISLANDS · ONE EMPIRE</small></div>
      <div className="ce-world-stage" ref={stageRef}>
        <canvas ref={canvasRef} className="ce-world-ocean" aria-hidden="true" /><Ocean canvasRef={canvasRef} />
        <div className="ce-world-horizon" /><div className="ce-world-moon" />
        <div className="ce-world-cloud ce-world-cloud-a" /><div className="ce-world-cloud ce-world-cloud-b" />
        <div className="ce-world-scene">
          {ISLANDS.map((island,index)=>(
            <button key={island.id} type="button" className={'ce-world-island tone-'+island.tone} style={{'--x':island.x,'--y':island.y,'--delay':(index*-1.7)+'s'}} onClick={()=>go?.(island.id)} aria-label={'Open '+island.name}>
              <span className="ce-island-land"><i className="ce-island-ring" /><i className="ce-island-core" /></span>
              <span className="ce-island-buildings">{Array.from({length:island.buildings},(_,i)=><i key={i} style={{'--b':i}} />)}</span>
              <span className="ce-island-beacon" /><span className="ce-island-label"><b>{island.name}</b><small>{island.sub}</small></span>
            </button>
          ))}
          <i className="ce-world-drone ce-world-drone-a" /><i className="ce-world-drone ce-world-drone-b" />
          <i className="ce-world-ship" /><i className="ce-world-wake" />
          <span className="ce-world-star ce-world-star-a" /><span className="ce-world-star ce-world-star-b" /><span className="ce-world-star ce-world-star-c" />
        </div>
      </div>
      <div className="ce-world-foot"><span><i className="ce-world-pulse" /> OCEAN SYSTEM ONLINE</span><span>MOVE TO EXPLORE · TAP AN ISLAND</span></div>
    </section>
  );
}
