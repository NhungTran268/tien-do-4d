// Mô hình 3D biện pháp thi công, phát theo tiến độ.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { layout } from './layout.js';
import { t as tr } from './i18n.js';

let P, T, K, pours = [], view = 'all', lastDay = 0, lastCut = 99;
let R, cam, ctl, box, shift = 0, forced = null;
const S = new THREE.Scene();
S.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.8 * Math.PI));
const sun = new THREE.DirectionalLight(0xffffff, 0.8 * Math.PI);
sun.position.set(-60, 120, 80);
S.add(sun);

export function init(container) {
  box = container;
  R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.prepend(R.domElement);
  cam = new THREE.PerspectiveCamera(40, 1, 0.3, 4000);
  ctl = new OrbitControls(cam, R.domElement);
  ctl.enableDamping = true;
  new ResizeObserver(resize).observe(box);
  resize();
}
export function resize() {
  const w = forced ? forced[0] : box.clientWidth, h = forced ? forced[1] : box.clientHeight;
  if (!w || !h) return;
  if (forced) R.setPixelRatio(1); else R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.setSize(w, h, false);
  cam.aspect = w / h;
  if (shift) cam.setViewOffset(w, h, -w * shift, 0, w, h);
  else cam.clearViewOffset();
  cam.updateProjectionMatrix();
}
export function render(dt) {
  if (pump && pump.visible) for (const d of spin) d.rotation.y += dt * 2;
  ctl.update();
  R.render(S, cam);
}
// Dời khung hình sang phải (trang giới thiệu) và bật tự xoay
export function setShowcase({ frameShift = 0, autoRotate = false, zoom = true } = {}) {
  shift = frameShift;
  ctl.autoRotate = autoRotate;
  ctl.autoRotateSpeed = 0.6;
  ctl.enableZoom = zoom;
  resize();
}
// Bản vẽ nền (nét DXF, ảnh mặt bằng) trải trên mặt đất của mô hình 3D/4D
let under = null, underData = { lines: null, image: null };
export function setUnderlay(part) {
  underData = { ...underData, ...part };
  if (under) { S.remove(under); under.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); under = null; }
  const { lines, image } = underData;
  if (!lines && !image) return;
  under = new THREE.Group();
  const y = 0.08;
  if (lines && lines.length) {
    const pos = new Float32Array(lines.length * 6);
    lines.forEach(([a, b, c, d], i) => pos.set([a, y, b, c, y, d], i * 6));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    under.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1d4fa3, transparent: true, opacity: 0.85 })));
  }
  if (image && dims.W) {
    const tex = new THREE.TextureLoader().load(image.url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(dims.W, dims.D), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: image.op ?? 0.8, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y - 0.02;
    under.add(m);
  }
  S.add(under);
}
// Cho quay video: cỡ khung cố định, tự xoay
export const canvas = () => R.domElement;
export function dolly(f) { cam.position.sub(ctl.target).multiplyScalar(f).add(ctl.target); ctl.update(); }
export function forceSize(wh) { forced = wh; resize(); }
export function setAutoRotate(on, speed = 1.2) { ctl.autoRotate = on; ctl.autoRotateSpeed = speed; }
export function snapshot() { return R.domElement.toDataURL('image/png'); }
const M=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
function cvTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);return t}
const latDraw=(x,w,h)=>{x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(3,3,w-6,h-6);x.lineWidth=4;x.beginPath();x.moveTo(0,h);x.lineTo(w,0);x.stroke()};
const latMat=(c,rx,ry)=>M(c,{map:cvTex(64,64,latDraw,rx,ry),transparent:true,alphaTest:.4,side:THREE.DoubleSide});
const gCache={};
const glassMat=L=>{const k=Math.max(1,Math.round(L/1.5));return gCache[k]||(gCache[k]=M(0xffffff,{map:cvTex(64,64,(x,w,h)=>{x.fillStyle='#2f6fb8';x.fillRect(0,0,w,h);x.fillStyle='#86b6e6';x.fillRect(4,8,w-8,h*.45);x.fillStyle='#d9dde2';x.fillRect(0,0,4,h);x.fillRect(0,0,w,6)},k,1),transparent:true,opacity:.9}))};
const screenTex=cvTex(64,64,(x,w,h)=>{x.fillStyle='#1d5fd0';x.fillRect(0,0,w,h);x.fillStyle='#3f86ea';x.fillRect(3,3,w-6,h-6);x.fillStyle='#174ea8';x.fillRect(0,h/2-2,w,4)},1,1);
const mat={col:M(0x8d939b),core:M(0x7d838c),slab:M(0xc4c8ce),beam:M(0xa9aeb5),fnd:M(0x666b73),pile:M(0x474c54),dw:M(0x3d434c),
 net:M(0x2e9b4a,{transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}),act:M(0xf29a1f),crit:M(0xe4002b),
 red:M(0xc8102e),yel:M(0xf2c200),dark:M(0x30343a),white:M(0xf3f4f6),fence:M(0xe9ecf0),blue:M(0x1d4fa3),prop:M(0x1f6fd1),
 ply:M(0x8a5a2b),tube:M(0x9aa3ad),plank:M(0xd8b56a),soil:M(0x7a6248),soilT:M(0x7a6248,{transparent:true,opacity:.55}),
 ground:M(0xe4e6ea),road:M(0x3c4046),conc:M(0xb9bcc0),roof:M(0x5b3424),org:M(0xf07b1d),
 wallA:M(0xece4d6),scr:M(0xffffff,{map:screenTex,transparent:true,opacity:.92,side:THREE.DoubleSide})};
let G=null,objs=[],spin=[],pump=null,dims={};
export const getPours=()=>pours;
const srgb=t=>{t.colorSpace=THREE.SRGBColorSpace;return t};
export function bgColor(){S.background=new THREE.Color(getComputedStyle(document.body).backgroundColor)}
function label(txt,h,circle){
 txt=tr(txt);
 const fs=44,c=document.createElement('canvas'),x=c.getContext('2d');x.font=`700 ${fs}px Archivo,sans-serif`;
 const w=circle?fs+28:Math.ceil(x.measureText(txt).width)+36;c.width=w;c.height=fs+28;x.font=`700 ${fs}px Archivo,sans-serif`;
 x.fillStyle='#fff';x.strokeStyle='#111';x.lineWidth=4;
 if(circle){x.beginPath();x.arc(w/2,c.height/2,c.height/2-3,0,7);x.fill();x.stroke()}else{x.fillRect(2,2,w-4,c.height-4);x.strokeRect(2,2,w-4,c.height-4)}
 x.fillStyle='#111';x.textBaseline='middle';x.textAlign='center';x.fillText(txt,w/2,c.height/2+2);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:srgb(new THREE.CanvasTexture(c))}));s.scale.set(h*w/c.height,h,1);return s;
}
function banner(txt,w,h){
 txt=tr(txt);
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const x=c.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#c8102e';x.lineWidth=14;x.strokeRect(7,7,c.width-14,c.height-14);
 x.fillStyle='#c8102e';x.textAlign='center';x.textBaseline='middle';let fs=c.height*.42;x.font=`800 ${fs}px Archivo,sans-serif`;
 while(x.measureText(txt).width>c.width*.86&&fs>10){fs-=4;x.font=`800 ${fs}px Archivo,sans-serif`}
 x.fillText(txt,c.width/2,c.height*.44);x.fillStyle='#555';x.font=`500 ${fs*.32}px Archivo,sans-serif`;x.fillText('Công trình nhà dân dụng nhiều tầng',c.width/2,c.height*.78);
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:srgb(new THREE.CanvasTexture(c)),side:THREE.DoubleSide}));
}
export function build(_P,_T,_K){
 P=_P;T=_T;K=_K;
 if(G){S.remove(G);G.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.isSprite||(o.material&&o.material.isMeshBasicMaterial)){o.material.map&&o.material.map.dispose();o.material.dispose()}})}
 G=new THREE.Group();S.add(G);objs=[];spin=[];fxDim=null;if(secMats){for(const [m,sd] of secMats)m.side=sd;secMats=null}
 const L=layout(P),{gx,gz,on,runs,core,equip}=L,nx=L.nx,ny=L.ny;
 const archW=(P.arch&&P.arch.walls)||[];
 const B=P.base,W=L.W,D=L.D,H=P.floors*P.fh,depth=B?B*P.bh+1:1.5;
 const PW=W+5,PD=D+5,SW=W+48,SD=D+44,o=1.5,LF=P.floors-1;
 const cx=i=>(gx[i]+gx[i+1])/2,cz=j=>(gz[j]+gz[j+1])/2;
 dims={W,D,H,depth};
 const add=(obj,x,y,z,ud)=>{obj.position.set(x,y,z);G.add(obj);if(ud){obj.userData=Object.assign({kind:'obj',f:0,fl:-99,base:obj.material},ud);objs.push(obj)}return obj};
 const bx=(w,h,d,m,x,y,z,ud)=>add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),x,y,z,ud);
 const inst=(geo,m,pts,ud)=>{if(!pts.length)return;const im=new THREE.InstancedMesh(geo,m,pts.length),d=new THREE.Object3D();pts.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.updateMatrix();im.setMatrixAt(i,d.matrix)});return add(im,0,0,0,ud)};
 const t=i=>T[i];
 const edge=(g,off,y,h,th,m,ud,ext)=>{const e=ext==null?off:ext,Ln=g.b-g.a+2*e,mid=(g.a+g.b)/2;return g.o=='h'?bx(Ln,h,th,m,mid,y,g.c+g.n*off,ud):bx(th,h,Ln,m,g.c+g.n*off,y,mid,ud)};
 const front=L.longest('h',1);
 /* tie: thanh giằng từ thiết bị tới biên công trình gần nhất */
 const tie=(x,z,y,ud)=>{if(L.inside(x,z))return;const p=L.nearestEdge(x,z);if(!p||p.d<.5||p.d>15)return;const m=bx(.25,.25,p.d,mat.dark,(x+p.x)/2,y,(z+p.z)/2,ud);m.lookAt(p.x,y,p.z)};
 /* đất, đường, hố đào */
 const gt=.4;
 bx(SW,gt,(SD-PD)/2,mat.ground,0,-gt/2,-(PD/2+(SD-PD)/4));bx(SW,gt,(SD-PD)/2,mat.ground,0,-gt/2,PD/2+(SD-PD)/4);
 bx((SW-PW)/2,gt,PD,mat.ground,-(PW/2+(SW-PW)/4),-gt/2,0);bx((SW-PW)/2,gt,PD,mat.ground,PW/2+(SW-PW)/4,-gt/2,0);
 bx(SW+30,.2,10,mat.road,0,-.3,SD/2+5.5);for(let x=-SW/2;x<SW/2+15;x+=6)bx(3,.21,.25,mat.white,x,-.28,SD/2+5.5);
 bx(PW,depth,.3,mat.soil,0,-depth/2,-PD/2);bx(PW,depth,.3,mat.soil,0,-depth/2,PD/2);bx(.3,depth,PD,mat.soil,-PW/2,-depth/2,0);bx(.3,depth,PD,mat.soil,PW/2,-depth/2,0);
 bx(PW,.4,PD,mat.soil,0,-depth-.2,0);
 const dig=bx(PW-.4,depth,PD-.4,mat.soilT,0,-depth,0,{kind:'dig',t:K.dig});dig.geometry.translate(0,depth/2,0);
 /* hàng rào, cổng, đèn, lán trại, xưởng thép, bãi tập kết */
 [[0,-SD/2,SW,.15],[-SW/2,0,.15,SD],[SW/2,0,.15,SD],[-SW/4-5,SD/2,SW/2-10,.15],[SW/4+5,SD/2,SW/2-10,.15]].forEach(([x,z,w,d])=>{bx(w,2.2,d,mat.fence,x,1.1,z);bx(w+.02,.45,d+.02,mat.blue,x,.45,z);bx(w+.03,.2,d+.03,mat.yel,x,.1,z)});
 bx(.6,5,.6,mat.dark,-5,2.5,SD/2);bx(.6,5,.6,mat.dark,5,2.5,SD/2);bx(10.6,1.2,.4,mat.white,0,5,SD/2);
 add(label('CÔNG TRƯỜNG THI CÔNG',1.1),0,5,SD/2+.4);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{bx(.25,9,.25,mat.dark,a*(SW/2-1.5),4.5,b*(SD/2-1.5));bx(1.4,.35,.7,mat.dark,a*(SW/2-2),9,b*(SD/2-2))});
 for(let i=0;i<3;i++){bx(6,2.6,2.5,mat.white,SW/2-5,1.3+(i>1?2.6:0),-SD/2+4+(i%2)*2.8);bx(6.2,.15,2.7,mat.blue,SW/2-5,2.68+(i>1?2.6:0),-SD/2+4+(i%2)*2.8)}
 const shx=-SW/2+9,shz=SD/2-9;[[-3.5,-2.2],[3.5,-2.2],[-3.5,2.2],[3.5,2.2]].forEach(([a,b])=>bx(.2,3.2,.2,mat.dark,shx+a,1.6,shz+b));bx(8,.2,5,mat.yel,shx,3.3,shz);
 for(let i=0;i<8;i++)bx(7,.12,.12,mat.red,shx,.2+(i%2)*.14,shz-1.8+i*.5);
 bx(7,.06,5,mat.dark,-SW/2+9,.03,-SD/2+7);for(let i=0;i<4;i++)bx(2.4,.5,1.2,mat.ply,-SW/2+7.5+(i%2)*2.8,.3+Math.floor(i/2)*.5,-SD/2+7);
 bx(1,.8,.6,mat.red,SW/2-3,.4,SD/2-3);
 /* trục định vị */
 for(let i=0;i<=nx;i++)add(label(String(i+1),1.4,1),gx[i],.9,-PD/2-3);
 for(let j=0;j<=ny;j++)add(label(String.fromCharCode(65+j),1.4,1),-PW/2-3,.9,gz[j]);
 /* tường vây, cọc, móng, hầm */
 if(B){const pn=[];for(let x=-PW/2+.6;x<PW/2-.6;x+=3)pn.push([x,-PD/2+.6,1],[x,PD/2-.6,1]);for(let z=-PD/2+.6;z<PD/2-.6;z+=3)pn.push([-PW/2+.6,z,0],[PW/2-.6,z,0]);
  const dd=depth+6;pn.forEach((p,i)=>p[2]?bx(2.95,dd,.8,mat.dw,p[0]+1.5,-dd/2+.3,p[1],{t:K.dw,f:i/pn.length}):bx(.8,dd,2.95,mat.dw,p[0],-dd/2+.3,p[1]+1.5,{t:K.dw,f:i/pn.length}))}
 const cG=new THREE.BoxGeometry(.55,P.fh-.25,.55);cG.translate(0,(P.fh-.25)/2,0);
 const bG=new THREE.BoxGeometry(.55,P.bh-.25,.55);bG.translate(0,(P.bh-.25)/2,0);
 const n=(nx+1)*(ny+1);let k=0;
 for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
  const x=gx[i],z=gz[j],act=L.ptOn(i,j);
  if(act||B){[[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]].forEach(([a,b],q)=>bx(.4,14,.4,mat.pile,x+a,-depth-7,z+b,{t:K.pile,f:(k*4+q)/(n*4)}));
   bx(2.4,1,2.4,mat.fnd,x,-depth+.5,z,{t:K.fnd,f:k/n*.6});
   for(let b=1;b<=B;b++)add(new THREE.Mesh(bG,mat.col),x,-b*P.bh,z,{t:K.bas[b],grow:1,fl:-b})}
  if(act)for(let f=0;f<P.floors;f++)add(new THREE.Mesh(cG,mat.col),x,f*P.fh,z,{t:K.col[f],grow:1,fl:f});
  k++;
 }
 if(B)bx(W+2,.6,D+2,mat.fnd,0,-depth+.7,0,{t:K.fnd,f:.6});
 else{bx(PW-.4,depth,PD-.4,mat.soil,0,-depth/2,0,{kind:'show',s:t(K.fill).es});bx(W+2,.2,D+2,mat.conc,0,.1,0,{t:K.fill,f:.5})}
 /* lõi thang */
 const ci=core.ci,cj=core.cj,ccx=core.x,ccz=core.z,cw=core.w;
 const coreWalls=[[0,-cw/2,cw,.3],[0,cw/2,cw,.3],[-cw/2,0,.3,cw],[cw/2,0,.3,cw],[0,0,.25,cw]];
 for(let f=0;f<P.floors;f++)coreWalls.forEach(([a,b,w,d])=>{const g=new THREE.BoxGeometry(w,P.fh,d);g.translate(0,P.fh/2,0);add(new THREE.Mesh(g,mat.core),ccx+a,f*P.fh,ccz+b,{t:K.col[f],grow:1,fl:f})});
 /* dầm, sàn, cốp pha, cây chống */
 const beamsAt=(y,ud)=>{for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++)if(on(i,j-1)||on(i,j))bx(L.sx[i],.5,.3,mat.beam,cx(i),y,gz[j],ud);
  for(let i=0;i<=nx;i++)for(let j=0;j<ny;j++)if(on(i-1,j)||on(i,j))bx(.3,.5,L.sy[j],mat.beam,gx[i],y,cz(j),ud)};
 const slabAt=(y,m,th,ud,skipCore)=>{for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(!on(i,j)||(skipCore&&i==ci&&j==cj))continue;
  const l=on(i-1,j)?0:.4,r=on(i+1,j)?0:.4,b=on(i,j-1)?0:.4,f=on(i,j+1)?0:.4,w=L.sx[i]+l+r,d=L.sy[j]+b+f;bx(w,th,d,m,gx[i]-l+w/2,y,gz[j]-b+d/2,ud)}};
 const props=(yb,h,s0,e,fl,full)=>{const pts=[];for(let x=-W/2+.75;x<W/2;x+=1.5)for(let z=-D/2+.75;z<D/2;z+=1.5){const c=L.cellAt(x,z);if(full||c&&on(c[0],c[1])&&!(c[0]==ci&&c[1]==cj))pts.push([x,yb+h/2,z])}
  inst(new THREE.CylinderGeometry(.045,.045,h,5),mat.prop,pts,{kind:'span',s:s0,e,fl})};
 pours=[];
 const tf=t(K.fnd);pours.push({s:tf.es+tf.dur*.6,e:tf.ef,y:-depth+1});
 for(let b=1;b<=B;b++){const tb=t(K.bas[b]),top=-(b-1)*P.bh;
  for(let i=0;i<=nx;i++)bx(.3,.5,D,mat.beam,gx[i],top-.5,0,{t:K.bas[b],f:.35,fl:-b,deck:1});
  bx(W+.8,.25,D+.8,mat.slab,0,top-.125,0,{t:K.bas[b],f:.6,fl:-b,deck:1});
  props(-b*P.bh,P.bh-.85,tb.es+tb.dur*.3,tb.ef+P.cyc,-b,1);pours.push({s:tb.es+tb.dur*.6,e:tb.ef,y:top})}
 for(let f=0;f<P.floors;f++){
  const ts=t(K.slab[f]),tc=t(K.col[f]),te=t(K.env[f]),top=(f+1)*P.fh,y0=f*P.fh;
  beamsAt(top-.5,{t:K.slab[f],f:.3,fl:f,deck:1});slabAt(top-.125,mat.slab,.25,{t:K.slab[f],f:.6,fl:f,deck:1},1);
  const nxt=K.slab[f+2]!=null?t(K.slab[f+2]).es:ts.ef+P.cyc*2;
  props(y0,P.fh-.85,ts.es,nxt,f);slabAt(top-.82,mat.ply,.06,{kind:'span',s:ts.es,e:nxt,fl:f,deck:1},1);
  pours.push({s:ts.es+ts.dur*.6,e:ts.ef,y:top});
  const gy=y0+P.fh/2-.15,gh=P.fh-.45;
  if(archW.length){const d=new THREE.Object3D(),wh=P.fh-.25,im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,wh,.1).translate(0,wh/2,0),mat.wallA,archW.length);archW.forEach(([a,b,c,e],i)=>{d.position.set((a+c)/2,0,(b+e)/2);d.rotation.set(0,-Math.atan2(e-b,c-a),0);d.scale.set(Math.hypot(c-a,e-b),1,1);d.updateMatrix();im.setMatrixAt(i,d.matrix)});add(im,0,y0,0,{t:K.env[f],fl:f,grow:1})}
  else runs.forEach(g=>edge(g,.45,gy,gh,.08,glassMat(g.b-g.a),{t:K.env[f],fl:f}));
  if(f<(L.small?P.floors:3)){
   const ss=tc.es,se=te.ef+2,pts=[];
   runs.forEach(g=>{for(const off of[o,o+1.1])for(let u=g.a-off;u<=g.b+off+.01;u+=1.8)pts.push(g.o=='h'?[u,y0+P.fh/2,g.c+g.n*off]:[g.c+g.n*off,y0+P.fh/2,u])});
   inst(new THREE.CylinderGeometry(.04,.04,P.fh,5),mat.tube,pts,{kind:'span',s:ss,e:se,fl:f});
   runs.forEach(g=>{edge(g,o+.55,y0+.05,.06,1.1,mat.plank,{kind:'span',s:ss,e:se,fl:f});edge(g,o+1.15,y0+.2,.3,.05,mat.yel,{kind:'span',s:ss,e:se,fl:f});edge(g,o+1.2,y0+P.fh/2,P.fh,.04,mat.net,{kind:'span',s:ss,e:se,fl:f})});
  }else{
   runs.forEach(g=>{edge(g,.3,top+1.1,.07,.07,mat.yel,{kind:'span',s:ts.ef,e:te.es+1,fl:f},.3);edge(g,.3,top+.55,1.1,.03,mat.net,{kind:'span',s:ts.ef,e:te.es+1,fl:f},.3)});
  }
  if(f%3==1&&front&&!L.small){const px=front.a+(front.b-front.a)*.3,pz=front.c+2.4,ud={kind:'span',s:ts.ef,e:te.ef,fl:f};
   bx(3.2,.2,4.5,mat.plank,px,top+.1,pz,ud);bx(.1,1.2,4.5,mat.yel,px-1.6,top+.7,pz,ud);bx(.1,1.2,4.5,mat.yel,px+1.6,top+.7,pz,ud);bx(3.2,1.2,.1,mat.yel,px,top+.7,pz+2.25,ud)}
 }
 /* mái, tum kỹ thuật */
 const rs=t(K.slab[LF]).ef,rud={kind:'show',s:rs,fl:LF};
 runs.forEach(g=>edge(g,.1,H+.55,1.1,.25,mat.conc,rud,.1));slabAt(H+.04,mat.roof,.08,rud,0);
 bx(cw+.6,3,cw+.6,mat.conc,ccx,H+1.5,ccz,rud);
 const mep=[];for(let i=0;i<nx&&mep.length<3;i++)for(let j=0;j<ny&&mep.length<3;j++)if(on(i,j)&&!(i==ci&&j==cj)&&(i+j)%2==0)mep.push([cx(i),cz(j)]);
 mep.forEach(([x,z],q)=>{bx(2.6,1.6,1.8,mat.tube,x-1,H+.8,z,rud);if(q==0)add(new THREE.Mesh(new THREE.CylinderGeometry(1,1,2,12),mat.white),x+1.6,H+1,z,rud)});
 /* lưới leo bao che */
 const cs=new THREE.Group(),ch=3*P.fh+1.5,bk=L.longest('h',-1),rt=L.longest('v',1);
 runs.forEach(g=>{const Ln=g.b-g.a+2*1.2,mid=(g.a+g.b)/2,m=new THREE.Mesh(new THREE.BoxGeometry(g.o=='h'?Ln:.08,ch,g.o=='h'?.08:Ln),mat.scr);
  m.position.set(g.o=='h'?mid:g.c+g.n*1.2,ch/2,g.o=='h'?g.c+g.n*1.2:mid);cs.add(m);
  if((g==front||g==rt||g==bk)&&g.b-g.a>=6){const bw=Math.min(14,(g.b-g.a)*.8),bn=banner('TỔNG THẦU XÂY DỰNG',bw,bw*.32);
   bn.position.set(g.o=='h'?mid:g.c+g.n*1.3,ch*.62,g.o=='h'?g.c+g.n*1.3:mid);bn.rotation.y=g.o=='h'?(g.n>0?0:Math.PI):(g.n>0?Math.PI/2:-Math.PI/2);cs.add(bn)}
  for(let q=0;q<3;q++){const p=new THREE.Mesh(new THREE.BoxGeometry(g.o=='h'?Ln:1,.08,g.o=='h'?1:Ln),mat.plank);p.position.set(g.o=='h'?mid:g.c+g.n*.7,q*P.fh+.1,g.o=='h'?g.c+g.n*.7:mid);cs.add(p)}});
 if(!L.small)add(cs,0,0,0,{kind:'climb',s:t(K.col[Math.min(3,LF)]).es,e:rs+3});
 /* cẩu tháp */
 const tdc=t(K.dc);
 const crane=(x,z,jl,name,ph,red)=>{
  const cr=new THREE.Group(),mast=new THREE.Mesh(new THREE.BoxGeometry(1.8,1,1.8).translate(0,.5,0),latMat(red?0xc8102e:0xf2c200,1,1));cr.add(mast);
  const top=new THREE.Group();cr.add(top);
  const jib=new THREE.Mesh(new THREE.BoxGeometry(jl,1.3,1.3),latMat(0xc8102e,jl/1.6,1));jib.position.set(jl/2,0,0);top.add(jib);
  const cj2=new THREE.Mesh(new THREE.BoxGeometry(11,1.1,1.3),latMat(0xc8102e,7,1));cj2.position.set(-5.5,0,0);top.add(cj2);
  const cwt=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.2,2),mat.dark);cwt.position.set(-9.5,-1,0);top.add(cwt);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.6,1.8),mat.dark);cab.position.set(1.4,-1.4,1.5);top.add(cab);
  const tag=label(name,1.4);tag.position.set(0,2.2,0);top.add(tag);
  const trol=new THREE.Group();trol.position.x=jl*.5;top.add(trol);
  const rope=new THREE.Mesh(new THREE.BoxGeometry(.05,1,.05).translate(0,-.5,0),mat.dark);trol.add(rope);
  const hk=new THREE.Mesh(new THREE.BoxGeometry(.6,.8,.4),mat.yel);trol.add(hk);
  const pts=[];for(let a=0;a<=64;a++)pts.push(new THREE.Vector3(Math.cos(a/64*6.283)*jl,.15,Math.sin(a/64*6.283)*jl));
  cr.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xe4002b})));
  add(cr,x,0,z,{kind:'crane',t:K.crane,e:tdc.ef,mast,top,rope,hk,trol,jl,ph});
  if(!L.inside(x,z))bx(5,1.4,5,mat.fnd,x,-.6,z,{t:K.crane});
  for(let f=3;f<P.floors;f+=4)tie(x,z,(f+1)*P.fh-1,{kind:'show',s:t(K.slab[f]).ef,e:tdc.es,fl:f});
 };
 if(!L.small){crane(equip.tc1.x,equip.tc1.z,equip.tc1.r,'TC-01',0,1);
 crane(equip.tc2.x,equip.tc2.z,equip.tc2.r,'TC-02',1.3,0);}
 const lx=equip.tc2.x,lz=equip.tc2.z;
 for(let f=0;f<P.floors;f++)add(label(`T${f+2>P.floors?'Mái':f+2} +${((f+1)*P.fh).toFixed(1)}m`,1.3),lx+2.6,(f+1)*P.fh,lz+1.5,{kind:'show',s:t(K.slab[f]).ef,fl:f});
 /* vận thăng: lồng quay về phía công trình */
 const hx=equip.hoist.x,hz=equip.hoist.z,hg=new THREE.Group();
 const hm=new THREE.Mesh(new THREE.BoxGeometry(.9,1,.9).translate(0,.5,0),latMat(0x30343a,1,1));
 const hc=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.5,1.8),mat.red);hc.position.x=1.4;hg.add(hm,hc);
 const ne=L.nearestEdge(hx,hz);if(ne&&ne.d>.1)hg.rotation.y=-Math.atan2(ne.z-hz,ne.x-hx);
 add(hg,hx,0,hz,{kind:'hoist',t:K.hoist,e:t(K.fin).es});
 for(let f=2;f<P.floors;f+=3)tie(hx,hz,(f+1)*P.fh-.8,{kind:'show',s:Math.max(t(K.hoist).es,t(K.slab[f]).ef),e:t(K.fin).es,fl:f});
 /* sàn treo khi lắp kính */
 const gp=[];if(front)gp.push([front.a+(front.b-front.a)*.25,front.c+.9]);if(bk)gp.push([bk.a+(bk.b-bk.a)*.6,bk.c-.9]);
 if(!L.small)gp.forEach(([x,z],q)=>{const g=new THREE.Group();const pl=new THREE.Mesh(new THREE.BoxGeometry(5,1,.8),mat.org);pl.position.y=.5;g.add(pl);
  const rp=new THREE.Mesh(new THREE.BoxGeometry(.04,1,.04).translate(0,.5,0),mat.dark);rp.position.y=1;g.add(rp);add(g,x,0,z,{kind:'gond',rp,q})});
 /* xe bơm, xe bồn */
 let tcell=null;for(let i=0;i<nx&&!tcell;i++)for(let j=ny-1;j>=0;j--)if(on(i,j)&&!(i==ci&&j==cj)){tcell=[i,j];break}
 pump=new THREE.Group();G.add(pump);const px=tcell?cx(tcell[0]):0,pz=SD/2+5.5;
 const pb=new THREE.Mesh(new THREE.BoxGeometry(2.5,1.6,10),mat.white);pb.position.set(0,1.4,0);pump.add(pb);
 const pcab=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.4,2.2),mat.red);pcab.position.set(0,1.8,5.6);pump.add(pcab);
 const seg=()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,1).translate(0,0,.5),mat.red);G.add(m);return m};
 pump.userData={b1:seg(),b2:seg(),hose:new THREE.Mesh(new THREE.BoxGeometry(.18,1,.18).translate(0,-.5,0),mat.dark),x:px,z:pz,tx:px,tz:tcell?cz(tcell[1]):0};G.add(pump.userData.hose);
 pump.position.set(px,0,pz);
 const mx=new THREE.Group();mx.position.set(9,0,0);pump.add(mx);
 const mc=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.2,2),mat.white);mc.position.set(0,1.6,4);mx.add(mc);
 const chs=new THREE.Mesh(new THREE.BoxGeometry(2.4,.6,8),mat.dark);chs.position.set(0,.8,0);mx.add(chs);
 const drum=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.4,5,12),mat.org);drum.rotation.x=Math.PI/2-.2;drum.position.set(0,2.4,-1);mx.add(drum);spin.push(drum);
 /* mốc khu vực */
 [['1',0,SD/2-3],['2',shx+5,shz],['3',-SW/2+13,-SD/2+7],['4',equip.tc2.x+3.5,equip.tc2.z+3.5],['5',hx-2.5,hz+3]].forEach(([nn,x,z])=>add(label(nn,1.6,1),x,1.1,z));
 fxBox=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1,1,1)),new THREE.LineBasicMaterial({color:0xe4002b,depthTest:false,transparent:true}));fxBox.renderOrder=9;fxBox.visible=false;G.add(fxBox);
 fx.sel=Math.max(-P.base,Math.min(P.floors-1,fx.sel));fxSection();fxPlace();
 setView(view);
 return pours;
}
export function update(day,cut){
 lastDay=day;lastCut=cut;
 const built=K.slab.filter(i=>day>=T[i].es).length,vis=Math.min(built,cut+1);
 for(const ob of objs){
  const u=ob.userData,k=T[u.t];
  if(u.fl>cut||!fxShow(u)){ob.visible=false;continue}
  if(u.y0===undefined)u.y0=ob.position.y;
  if(u.kind!=='climb'&&u.kind!=='gond')ob.position.y=u.y0+fxLift(u.fl);
  if(u.kind=='span'){ob.visible=day>=u.s&&day<u.e;continue}
  if(u.kind=='show'){ob.visible=day>=u.s&&(u.e==null||day<u.e);continue}
  if(u.kind=='dig'){const p=(day-k.es)/k.dur;ob.visible=p<1;ob.scale.y=Math.max(.001,Math.min(1,1-p));continue}
  if(u.kind=='climb'){ob.visible=day>=u.s&&day<u.e&&built>=4&&cut>=98;ob.position.y=Math.max(0,built-3)*P.fh;continue}
  if(u.kind=='crane'){ob.visible=day>=k.es&&day<u.e;const h=Math.max(14,(vis+4)*P.fh);u.mast.scale.y=h;u.mast.material.map.repeat.y=h/1.8;u.top.position.y=h;
   const ph=(day*1.7+u.ph)%2,r=ph<1?ph:2-ph;u.trol.position.x=u.jl*(.25+.6*r);u.top.rotation.y=Math.sin(day*.9+u.ph*2)*1.4+u.ph;const hl=Math.max(2,h*(.35+.5*r));u.rope.scale.y=hl;u.hk.position.y=-hl;continue}
  if(u.kind=='hoist'){ob.visible=day>=k.es&&day<u.e;const h=Math.max(6,vis*P.fh+4);ob.children[0].scale.y=h;ob.children[0].material.map.repeat.y=h/1.6;const ph=(day*.8)%2;ob.children[1].position.y=1.3+(ph<1?ph:2-ph)*(h-3.5);continue}
  if(u.kind=='gond'){const e=K.env.map(i=>T[i]).find(x=>day>=x.es&&day<x.ef);ob.visible=!!e&&cut>=98;if(e){const f=K.env.indexOf(e.id),y=f*P.fh+(1-(day-e.es)/e.dur)*P.fh*.8+(u.q?P.fh*.4:0);ob.position.y=y;u.rp.scale.y=Math.max(.1,dims.H+1-y-1)}continue}
  const st=k.es+u.f*k.dur;ob.visible=day>=st;if(!ob.visible)continue;
  const act=day<k.ef;ob.material=act?(k.crit?mat.crit:mat.act):u.base;
  if(u.grow)ob.scale.y=act?Math.max(.05,Math.min(1,(day-k.es)/k.dur)):1;
 }
 const pr=pours.find(p=>day>=p.s&&day<p.e),u=pump.userData;
 const on=!!pr&&(pr.y<=P.fh*(cut+1))&&fx.mode!=='only'&&fx.mode!=='plan'&&fx.mode!=='split'&&fx.mode!=='section';pump.visible=u.b1.visible=u.b2.visible=u.hose.visible=on;
 if(on){const base=new THREE.Vector3(u.x,3,u.z-2),tgt=new THREE.Vector3(u.tx,pr.y+2.5,u.tz),el=new THREE.Vector3(u.x,Math.max(pr.y+9,10),dims.D/2+7);
  u.b1.position.copy(base);u.b1.lookAt(el);u.b1.scale.z=base.distanceTo(el);u.b2.position.copy(el);u.b2.lookAt(tgt);u.b2.scale.z=el.distanceTo(tgt);u.hose.position.copy(tgt);u.hose.scale.y=2.3}
}
export function setView(v){
 view=v;const day=lastDay,cut=lastCut;
 const {W,D,H,depth}=dims,r=Math.max(W,D,H)*1.35+25,lvl=Math.min(K.slab.filter(i=>day>=T[i].es).length,cut+1)*P.fh;
 const V={all:[[-r*.5,r*.78,r*.85],[0,H*.38,0]],front:[[0,H*.45,r*1.15],[0,H*.45,0]],top:[[0,r*1.5,.01],[0,0,0]],pit:[[W*.45+6,Math.max(10,depth*2.2),D*.55+10],[0,-depth*.7,0]],close:[[-W*.6-8,lvl+9,D*.7+12],[0,lvl,0]]}[v];
 cam.position.set(...V[0]);ctl.target.set(...V[1]);ctl.update();
}

/* ===== Xem từng tầng (Floor Explorer): chỉ đổi cách hiển thị, không đổi dữ liệu công trình ===== */
// fl: -b là tầng hầm b, 0..n-1 là tầng 1..n. deck: dầm, sàn, cốp pha ở trần của tầng đó.
const fx = { mode: 'off', sel: 0, hidden: new Set(), axis: 'z', pos: 0.5 };
let fxBox = null;
const CRANES = new Set(['crane', 'hoist', 'climb', 'gond']);
function fxShow(u) {
  if (fx.mode === 'off') return true;
  if (fx.hidden.has(u.fl)) return false;
  if (fx.mode === 'only') return u.deck ? u.fl === fx.sel - 1 : u.fl === fx.sel;
  if (fx.mode === 'split') return !CRANES.has(u.kind) && u.fl !== -99;
  if (fx.mode === 'section') return !CRANES.has(u.kind);
  if (fx.mode === 'plan') {
    if (CRANES.has(u.kind)) return false;
    if (u.fl === -99) return true;
    return u.fl < fx.sel || (u.fl === fx.sel && !u.deck);
  }
  return true;
}
// Tách tầng: mỗi tầng được nâng thêm một khoảng hở để nhìn rõ từng tầng
function fxLift(fl) {
  if (fx.mode !== 'split' || fl === -99 || fl == null || !P) return 0;
  return (fl + P.base) * Math.max(P.fh, 3) * 0.9;
}
// Đường kích thước tổng của tầng đang chọn (rộng × sâu), đặt sát mép sàn
let fxDim = null;
function fxDims(z) {
  if (fxDim) { G.remove(fxDim); fxDim.traverse((o) => { o.geometry && o.geometry.dispose(); o.material && o.material.map && o.material.map.dispose(); }); fxDim = null; }
  if (fx.mode === 'section') { fxLevels(); return; }
  if (!z || fx.mode === 'off' || fx.mode === 'all' || fx.hidden.has(fx.sel)) return;
  const { W, D } = dims, y = z.y0 + fxLift(fx.sel) + 0.05, o = 2.2, t = 0.6;
  const pts = [
    [-W / 2, y, D / 2 + o, W / 2, y, D / 2 + o], [-W / 2, y, D / 2 + o - t, -W / 2, y, D / 2 + o + t], [W / 2, y, D / 2 + o - t, W / 2, y, D / 2 + o + t],
    [W / 2 + o, y, -D / 2, W / 2 + o, y, D / 2], [W / 2 + o - t, y, -D / 2, W / 2 + o + t, y, -D / 2], [W / 2 + o - t, y, D / 2, W / 2 + o + t, y, D / 2],
  ];
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3));
  fxDim = new THREE.Group();
  const ln = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe4002b, depthTest: false }));
  ln.renderOrder = 10; fxDim.add(ln);
  const m = (v) => (Math.round(v * 100) / 100).toLocaleString('vi-VN') + ' m';
  const a = label(m(W), 1.4), b = label(m(D), 1.4);
  a.position.set(0, y + 0.9, D / 2 + o); b.position.set(W / 2 + o, y + 0.9, 0);
  for (const s of [a, b]) { s.material.depthTest = false; s.renderOrder = 11; fxDim.add(s); }
  G.add(fxDim);
}
// Mặt cắt: vạch cao độ từng tầng ngay trên mặt cắt, tầng đang chọn tô đỏ
function fxLevels() {
  const { W, D } = dims, ax = fx.axis === 'x', c = (fx.pos - 0.5) * (ax ? W : D) - 0.05, span = ax ? D : W;
  const k = ax ? -1 : 1, P2 = (u, y) => (ax ? [c, y, k * u] : [k * u, y, c]); // nhãn luôn ở bên phải màn hình
  fxDim = new THREE.Group();
  const all = floors(), top = all.length ? all[all.length - 1].y1 : 0, lv = all.map((z) => ({ y: z.y0, name: z.name, fl: z.fl })).concat([{ y: top, name: 'Mái', fl: 999 }]);
  const pts = [], red = [];
  for (const z of lv) (z.fl === fx.sel ? red : pts).push(...P2(-span / 2 - 1, z.y), ...P2(span / 2 + 3.5, z.y));
  for (const [arr, col] of [[pts, 0x333333], [red, 0xe4002b]]) {
    if (!arr.length) continue;
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, depthTest: false }));
    l.renderOrder = 10; fxDim.add(l);
  }
  const m = (v) => (v > 0 ? '+' : '') + (Math.round(v * 100) / 100).toLocaleString('vi-VN') + ' m';
  for (const z of lv) {
    const sp = label(`${z.name} ${m(z.y)}`, 1.5);
    const w = sp.scale.x;
    sp.position.set(...P2(span / 2 + 4 + w / 2, z.y + 0.7));
    sp.material.depthTest = false; sp.renderOrder = 11; fxDim.add(sp);
  }
  G.add(fxDim);
}
// Mặt cắt: một mặt phẳng cắt đứng toàn bộ công trình. axis 'z' = cắt ngang nhà (nhìn từ mặt tiền),
// 'x' = cắt dọc nhà (nhìn từ bên phải). pos 0..1 là vị trí cắt dọc theo chiều sâu / chiều rộng.
const secPlane = new THREE.Plane();
let secMats = null;
function fxSection() {
  const on = fx.mode === 'section' && !!G;
  if (!on) {
    R.clippingPlanes = [];
    if (secMats) { for (const [m, side] of secMats) { m.side = side; m.needsUpdate = true; } secMats = null; }
    return;
  }
  const { W, D } = dims;
  if (fx.axis === 'x') secPlane.set(new THREE.Vector3(-1, 0, 0), (fx.pos - 0.5) * W);
  else secPlane.set(new THREE.Vector3(0, 0, -1), (fx.pos - 0.5) * D);
  R.clippingPlanes = [secPlane];
  // Thấy được mặt trong của cấu kiện bị cắt
  if (!secMats) {
    secMats = new Map();
    G.traverse((o) => { if (o.isMesh && o.material && !o.material.isSpriteMaterial && !secMats.has(o.material)) secMats.set(o.material, o.material.side); });
    for (const m of secMats.keys()) { m.side = THREE.DoubleSide; m.needsUpdate = true; }
  }
}
// Danh sách tầng: [{ fl, name, y0, y1 }] từ hầm sâu nhất tới tầng trên cùng
export function floors() {
  if (!P) return [];
  const out = [];
  for (let b = P.base; b >= 1; b--) out.push({ fl: -b, name: `Hầm ${b}`, y0: -b * P.bh, y1: -(b - 1) * P.bh });
  for (let f = 0; f < P.floors; f++) out.push({ fl: f, name: `Tầng ${f + 1}`, y0: f * P.fh, y1: (f + 1) * P.fh });
  return out;
}
function fxPlace() {
  if (!fxBox) return;
  const z = floors().find((x) => x.fl === fx.sel);
  fxBox.visible = fx.mode !== 'off' && !!z && !fx.hidden.has(fx.sel);
  fxDims(z);
  if (!z) return;
  fxBox.scale.set(dims.W + 1.2, z.y1 - z.y0, dims.D + 1.2);
  fxBox.position.set(0, (z.y0 + z.y1) / 2 + fxLift(fx.sel), 0);
}
// Đặt trạng thái xem tầng; { mode, sel, hidden:Set, focus }
export function setExplorer(o = {}) {
  if (o.mode) fx.mode = o.mode;
  if (o.sel != null && P) fx.sel = Math.max(-P.base, Math.min(P.floors - 1, o.sel));
  if (o.hidden) fx.hidden = new Set(o.hidden);
  if (o.padLeft != null) fx.padLeft = o.padLeft;
  if (o.axis) fx.axis = o.axis;
  if (o.pos != null) fx.pos = Math.max(0.02, Math.min(0.98, o.pos));
  fxSection();
  fxPlace();
  if (P) update(lastDay, lastCut);
  if (o.focus) focusFloor();
  return { mode: fx.mode, sel: fx.sel, hidden: [...fx.hidden], axis: fx.axis, pos: fx.pos };
}
// Camera tới tầng đang chọn: giữ hướng nhìn, đặt tâm vào giữa tầng; chế độ mặt bằng thì nhìn thẳng xuống
// padLeft: số điểm ảnh bị bảng điều khiển che bên trái, dịch công trình sang phải cho khỏi bị che
export function focusFloor(padLeft = fx.padLeft || 0) {
  const z0 = floors().find((x) => x.fl === fx.sel);
  if (!z0) return;
  const lift = fxLift(fx.sel), z = { ...z0, y0: z0.y0 + lift, y1: z0.y1 + lift };
  const R0 = Math.max(dims.W, dims.D);
  const vw = R.domElement.clientWidth || 800;
  const pad = vw > 700 ? padLeft : 0;
  const shiftAt = (dist) => (pad / 2 / vw) * 2 * dist * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
  if (fx.mode === 'section') {
    // Đủ rộng để thấy hết bề ngang mặt cắt và cột nhãn cao độ bên phải, chừa phần bị bảng che
    const span = (fx.axis === 'x' ? dims.D : dims.W) + 16, t = Math.tan((cam.fov * Math.PI) / 360);
    const use = vw > 700 ? Math.max(0.4, 1 - pad / vw) : 1;
    const dist = Math.max(span / (2 * t * cam.aspect * use), ((z.y1 - z.y0) * 7) / (2 * t)) * 1.05;
    const dir = fx.axis === 'x' ? new THREE.Vector3(1, 0.12, 0) : new THREE.Vector3(0, 0.12, 1);
    dir.normalize();
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const tgt = new THREE.Vector3(0, (z.y0 + z.y1) / 2, 0).addScaledVector(right, 6 - shiftAt(dist));
    ctl.target.copy(tgt);
    cam.position.copy(tgt).add(dir.multiplyScalar(dist));
  } else if (fx.mode === 'plan') {
    const h = R0 * 2 + 12, sx = shiftAt(h);
    cam.position.set(-sx, z.y0 + h, 0.01);
    ctl.target.set(-sx, z.y0, 0);
  } else {
    const dir = cam.position.clone().sub(ctl.target);
    if (dir.length() < 1e-3) dir.set(-0.5, 0.6, 0.8);
    dir.normalize();
    if (dir.y < 0.25) { dir.y = 0.25; dir.normalize(); }
    const dist = (R0 * 1.9 + 18) * (fx.mode === 'split' ? 1.35 : 1);
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const tgt = new THREE.Vector3(0, (z.y0 + z.y1) / 2, 0).addScaledVector(right, -shiftAt(dist));
    ctl.target.copy(tgt);
    cam.position.copy(tgt).add(dir.multiplyScalar(dist));
  }
  ctl.update();
}
