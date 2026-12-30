// Renders the falling baht coin and note (public/assets/ui/v28/bg). Bundle with three, open in a browser, call shot(rx, ry, rz) or noteShot(rx, ry, rz).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const N=280;
const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
r.setSize(N,N);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;document.body.append(r.domElement);
const scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;
const k=new THREE.DirectionalLight('#fff2cf',2.6);k.position.set(-3,4,6);scene.add(k);
const cam=new THREE.PerspectiveCamera(24,1,.1,50);cam.position.z=5.35;
const gold=new THREE.MeshStandardMaterial({color:'#ffc53d',metalness:1,roughness:.24});
const deep=new THREE.MeshStandardMaterial({color:'#d99a1f',metalness:1,roughness:.38});
const coin=new THREE.Group();scene.add(coin);
const pts=[[0,-.075],[.8,-.075],[.83,-.12],[.96,-.12],[1,-.085],[1,.085],[.96,.12],[.83,.12],[.8,.075],[0,.075]].map(p=>new THREE.Vector2(...p));
const body=new THREE.Mesh(new THREE.LatheGeometry(pts,128),gold);body.rotation.x=Math.PI/2;body.geometry=body.geometry.toNonIndexed();body.geometry.computeVertexNormals();
const g2=new THREE.LatheGeometry(pts,128);body.geometry=g2;coin.add(body);
const reed=new THREE.BoxGeometry(.03,.02,.15);for(let i=0;i<90;i++){const a=i/90*Math.PI*2;const m=new THREE.Mesh(reed,deep);m.position.set(Math.cos(a)*1.0,Math.sin(a)*1.0,0);m.rotation.z=a;coin.add(m);}
const fc=document.createElement('canvas');fc.width=fc.height=256;const fx=fc.getContext('2d');const gr=fx.createRadialGradient(110,95,10,128,128,128);gr.addColorStop(0,'#f0a81e');gr.addColorStop(.7,'#d98a10');gr.addColorStop(1,'#8a4d04');fx.fillStyle=gr;fx.fillRect(0,0,256,256);
const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;const face=new THREE.MeshStandardMaterial({map:ft,metalness:.75,roughness:.42});
for(const q of[1,-1]){const d=new THREE.Mesh(new THREE.CircleGeometry(.8,96),face);d.position.z=.079*q;if(q<0)d.rotation.y=Math.PI;coin.add(d);}
// baht sign: a B with one bar through it
const bx=(x,y,w,h)=>{const s=new THREE.Shape();s.moveTo(x,y);s.lineTo(x+w,y);s.lineTo(x+w,y+h);s.lineTo(x,y+h);return s};
const B=new THREE.Shape();B.moveTo(-.34,-.44);B.lineTo(.06,-.44);B.bezierCurveTo(.46,-.44,.46,.02,.16,.04);B.bezierCurveTo(.4,.08,.38,.44,.03,.44);B.lineTo(-.34,.44);
const h1=new THREE.Path();h1.moveTo(-.18,-.3);h1.lineTo(.03,-.3);h1.bezierCurveTo(.24,-.3,.24,-.05,.03,-.05);h1.lineTo(-.18,-.05);
const h2=new THREE.Path();h2.moveTo(-.18,.09);h2.lineTo(.0,.09);h2.bezierCurveTo(.19,.09,.19,.3,.0,.3);h2.lineTo(-.18,.3);B.holes.push(h1,h2);
const ex={depth:.07,bevelEnabled:true,bevelThickness:.018,bevelSize:.014,bevelSegments:3,curveSegments:24};
for(const side of [0,1]){const g=new THREE.Group();for(const s of [B,bx(-.045,-.6,.09,1.2)]){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,ex),gold);m.position.z=.07;g.add(m);}g.scale.setScalar(.95);if(side)g.rotation.y=Math.PI;coin.add(g);}
window.shot=(rx,ry,rz)=>{coin.rotation.set(rx,ry,rz);r.render(scene,cam);return r.domElement.toDataURL('image/png')};

const nc=document.createElement('canvas');nc.width=1024;nc.height=480;const n=nc.getContext('2d');
n.fillStyle='#1f8f55';n.fillRect(0,0,1024,480);n.fillStyle='#8fe0a8';n.beginPath();n.roundRect(38,38,948,404,60);n.fill();n.strokeStyle='#2f9e62';n.lineWidth=10;n.beginPath();n.roundRect(66,66,892,348,44);n.stroke();
n.fillStyle='#1f8f55';n.beginPath();n.arc(512,240,124,0,7);n.fill();for(const x of[190,834]){n.beginPath();n.arc(x,240,40,0,7);n.fill();}
n.save();n.translate(512,240);n.scale(190,-190);n.fillStyle='#c8f5d5';n.beginPath();const P=(s)=>{const a=s.getPoints(24);a.forEach((p,i)=>i?n.lineTo(p.x,p.y):n.moveTo(p.x,p.y));n.closePath()};P(B);P(h1);P(h2);n.fill('evenodd');n.fillRect(-.045,-.58,.09,1.16);n.restore();
const nt=new THREE.CanvasTexture(nc);nt.colorSpace=THREE.SRGBColorSpace;nt.anisotropy=8;
const ng=new THREE.PlaneGeometry(2,.94,60,20);const pp=ng.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i);pp.setZ(i,Math.sin(x*2.6)*.2)}ng.computeVertexNormals();
const note=new THREE.Mesh(ng,new THREE.MeshStandardMaterial({map:nt,color:'#8f9a92',side:THREE.DoubleSide,roughness:.55,metalness:.1}));note.visible=false;scene.add(note);
window.noteShot=(rx,ry,rz)=>{coin.visible=false;note.visible=true;note.rotation.set(rx,ry,rz);r.render(scene,cam);const u=r.domElement.toDataURL('image/png');coin.visible=true;note.visible=false;return u};
window.ready=true;
