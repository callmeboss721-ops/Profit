// Renders the vault door layers (public/assets/ui/v29). Bundle with three, open in a browser, call vault('frame' | 'gear' | 'bars').
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
r.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(r.domElement);
const pm=new THREE.PMREMGenerator(r);const env=pm.fromScene(new RoomEnvironment(),.03).texture;
const M=(c,ro=.28,me=1,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:ro,metalness:me,...o});
/* ---------- vault ---------- */
const V=(()=>{const s=new THREE.Scene();s.environment=env;const k=new THREE.DirectionalLight('#fff0c8',3);k.position.set(-3,5,5);s.add(k);const k2=new THREE.DirectionalLight('#5fd8ff',1.4);k2.position.set(5,-3,3);s.add(k2);
const cam=new THREE.OrthographicCamera(-2,2,2,-2,.1,50);cam.position.z=10;
const cc=document.createElement('canvas');cc.width=cc.height=1024;const cx=cc.getContext('2d');const cg=cx.createConicGradient(-.6,512,512);[[0,'#fff3cf'],[.07,'#d9992a'],[.17,'#7d4c0e'],[.27,'#f3bd4e'],[.33,'#fff0c4'],[.41,'#c98a22'],[.52,'#6f420b'],[.62,'#e9b043'],[.7,'#fff3cf'],[.79,'#b97b1b'],[.9,'#86530f'],[1,'#fff3cf']].forEach(q=>cg.addColorStop(...q));cx.fillStyle=cg;cx.fillRect(0,0,1024,1024);const ct=new THREE.CanvasTexture(cc);ct.colorSpace=THREE.SRGBColorSpace;ct.anisotropy=8;const pl=(g)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/4+.5;u[i*2+1]=p.getY(i)/4+.5}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
const gold=M('#ffc244',.24),brush=M('#ffffff',.42,.55,{map:ct,side:THREE.DoubleSide}),steel=M('#33455e',.34),dark=M('#131f33',.42);
const ring=(a,b,h,m,z=0,bev=.03)=>{const p=[[a,-h],[a,h-bev],[a+bev,h],[b-bev,h],[b,h-bev],[b,-h]].map(q=>new THREE.Vector2(...q));const g=new THREE.Mesh(pl(new THREE.LatheGeometry(p,200).rotateX(Math.PI/2)),m===gold?brush:Object.assign(m,{side:THREE.DoubleSide}));g.position.z=z;return g};
const G={frame:new THREE.Group(),gear:new THREE.Group(),bars:new THREE.Group()};
G.frame.add(ring(1.6,1.98,.1,steel),ring(1.58,1.64,.16,gold),ring(1.92,1.98,.16,gold));
for(let i=0;i<24;i++){const a=i/24*Math.PI*2;const b=new THREE.Mesh(new THREE.SphereGeometry(.06,24,16),gold);b.position.set(Math.cos(a)*1.78,Math.sin(a)*1.78,.1);b.scale.z=.7;G.frame.add(b);const c=ring(.075,.1,.05,dark,.1,.01);c.position.set(b.position.x,b.position.y,.1);G.frame.add(c);}
const sh=new THREE.Shape();const T=48;for(let i=0;i<T;i++){const a0=i/T*Math.PI*2,d=Math.PI*2/T;[[0,1.44],[.18,1.53],[.5,1.53],[.68,1.44]].forEach(([f,q],j)=>{const x=Math.cos(a0+d*f)*q,y=Math.sin(a0+d*f)*q;(i||j)?sh.lineTo(x,y):sh.moveTo(x,y)})}sh.closePath();const ho=new THREE.Path();ho.absarc(0,0,1.27,0,Math.PI*2,true);sh.holes.push(ho);
const ge=new THREE.Mesh(pl(new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelThickness:.02,bevelSize:.014,bevelSegments:3,curveSegments:90})),brush);G.gear.add(ge);G.gear.add(ring(1.31,1.38,.03,dark,.14,.01));
for(let i=0;i<12;i++){const a=i/12*Math.PI*2+.13;const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.36,32),M('#d8e2ee',.18));c.position.set(0,1.1,.12);g.add(c);const e=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.06,32),gold);e.position.set(0,1.21,.12);g.add(e);const f=e.clone();f.position.y=.99;g.add(f);g.rotation.z=a;G.bars.add(g);}
G.bars.add(ring(.93,1.0,.1,gold),ring(1.0,1.24,.04,dark,-.04));
Object.values(G).forEach(g=>s.add(g));
return n=>{r.setSize(1040,1040);r.toneMappingExposure=1.05;Object.entries(G).forEach(([k,g])=>g.visible=k===n);r.render(s,cam);return r.domElement.toDataURL('image/webp',.9)}})();
window.vault=V;
