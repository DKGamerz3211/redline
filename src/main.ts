import * as THREE from "three";
import "./styles.css";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
if (!canvas) throw new Error("Missing game canvas.");
const gameCanvas = canvas as HTMLCanvasElement;

type Mode = "CHASE" | "COCKPIT" | "ORBIT" | "NOSE";
const scene = new THREE.Scene();
scene.background = new THREE.Color("#82a9c5");
scene.fog = new THREE.FogExp2("#a8c1d1", 0.00072);
const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 12000);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.HemisphereLight("#d8edff", "#435365", 2.0));
const sun = new THREE.DirectionalLight("#fff0d5", 3.1);
sun.position.set(-500, 900, 250);
scene.add(sun);

const ocean = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshStandardMaterial({ color: "#246b83", roughness: .42, metalness: .15 }));
ocean.rotation.x = -Math.PI / 2; ocean.position.y = -28; scene.add(ocean);
const island = new THREE.Group(); scene.add(island);
const land = new THREE.Mesh(new THREE.CylinderGeometry(1900, 2300, 100, 96, 1), new THREE.MeshStandardMaterial({ color: "#506e52", roughness: 1 }));
land.position.set(0, -70, -800); island.add(land);
const mountainMat = new THREE.MeshStandardMaterial({ color: "#647b79", roughness: 1 });
for (let i=0;i<34;i++) {
  const a=i/34*Math.PI*2, r=450+Math.random()*950, h=120+Math.random()*420;
  const m=new THREE.Mesh(new THREE.ConeGeometry(80+Math.random()*150,h,6),mountainMat);
  m.position.set(Math.cos(a)*r, -20+h*.42, -800+Math.sin(a)*r); m.rotation.y=Math.random()*Math.PI; island.add(m);
}
const runway = new THREE.Mesh(new THREE.BoxGeometry(100, 2, 1250), new THREE.MeshStandardMaterial({ color: "#343a40", roughness: .95 }));
runway.position.set(0,-25,-850); island.add(runway);
const stripeMat=new THREE.MeshBasicMaterial({color:"#e9edf0"});
for(let z=-1420;z<-300;z+=100){const s=new THREE.Mesh(new THREE.BoxGeometry(5,1,48),stripeMat);s.position.set(0,-23,z);island.add(s);}
for(let i=0;i<100;i++){
 const a=Math.random()*Math.PI*2,r=300+Math.random()*1450;
 const g=new THREE.Group(); const trunk=new THREE.Mesh(new THREE.CylinderGeometry(2,4,20,5),new THREE.MeshStandardMaterial({color:"#564735"}));trunk.position.y=10;g.add(trunk);
 const crown=new THREE.Mesh(new THREE.ConeGeometry(13+Math.random()*10,55,6),new THREE.MeshStandardMaterial({color:"#2d594b"}));crown.position.y=42;g.add(crown);
 g.position.set(Math.cos(a)*r,-20,-800+Math.sin(a)*r); island.add(g);
}
const clouds:THREE.Group[]=[];
for(let i=0;i<38;i++){
 const cloud=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:"#f2f6f7",roughness:1});
 for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(35+Math.random()*28,10,8),mat);puff.position.set((j-2)*42,Math.random()*20,Math.random()*30);puff.scale.y=.55;cloud.add(puff);}
 cloud.position.set((Math.random()-.5)*6500,220+Math.random()*650,-4500+Math.random()*7500);scene.add(cloud);clouds.push(cloud);
}

function mat(color:string,metalness=0,roughness=.5){return new THREE.MeshStandardMaterial({color,metalness,roughness});}
const jet=new THREE.Group();scene.add(jet);
const airframe=new THREE.Group();jet.add(airframe);
const bodyMat=mat("#65717b",.72,.32), darkMat=mat("#202b35",.45,.38), glassMat=new THREE.MeshPhysicalMaterial({color:"#163e58",metalness:.45,roughness:.12,transparent:true,opacity:.78,clearcoat:1});
function mesh(geo:THREE.BufferGeometry,material:THREE.Material,parent:THREE.Object3D=airframe){const m=new THREE.Mesh(geo,material);parent.add(m);return m;}
const fuselage=mesh(new THREE.CylinderGeometry(.8,1.25,13,16,1),bodyMat);fuselage.rotation.x=Math.PI/2;fuselage.position.z=-.1;
const nose=mesh(new THREE.ConeGeometry(.82,4.2,16),bodyMat);nose.rotation.x=-Math.PI/2;nose.position.z=-8.25;
const canopy=mesh(new THREE.SphereGeometry(1,20,14,0,Math.PI*2,0,Math.PI/2),glassMat);canopy.scale.set(.9,1.0,2.45);canopy.rotation.x=Math.PI/2;canopy.position.set(0,1.15,-2.1);
function wing(side:number){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(side*1.3,1.5);sh.lineTo(side*7.4,5.5);sh.lineTo(side*8.2,3.8);sh.lineTo(side*3.2,-2.5);sh.lineTo(0,-3.4);sh.closePath();const w=mesh(new THREE.ShapeGeometry(sh),bodyMat);w.rotation.x=-Math.PI/2;w.position.y=-.15;const edge=mesh(new THREE.BoxGeometry(7.7,.16,.24),darkMat);edge.position.set(side*4.4,-.12,1.7);edge.rotation.y=side*-.58;}
wing(-1);wing(1);
for(const side of [-1,1]){
 const engine=mesh(new THREE.CylinderGeometry(.48,.62,5.2,16),darkMat);engine.rotation.x=Math.PI/2;engine.position.set(side*.95,-.25,5.2);
 const nozzle=mesh(new THREE.CylinderGeometry(.42,.5,.7,16),mat("#aab3ba",.8,.24));nozzle.rotation.x=Math.PI/2;nozzle.position.set(side*.95,-.25,8.0);
 const fin=mesh(new THREE.BoxGeometry(.16,2.5,3.1),bodyMat);fin.position.set(side*.85,1.35,5.2);fin.rotation.z=side*-.12;
 const tip=mesh(new THREE.BoxGeometry(.18,.8,1.5),darkMat);tip.position.set(side*7.6,-.1,-.1);
 const light=mesh(new THREE.SphereGeometry(.12,8,8),mat(side<0?"#e34b4b":"#55b9ff",.1,.2));light.position.set(side*7.5,.12,-.1);
}
const tail=mesh(new THREE.BoxGeometry(2.9,.2,2.8),bodyMat);tail.position.set(0,.15,5.2);
const vertical=mesh(new THREE.BoxGeometry(.18,2.8,2.8),bodyMat);vertical.position.set(0,1.5,5.4);vertical.rotation.x=-.12;
const elevator=mesh(new THREE.BoxGeometry(2.5,.14,1.1),darkMat);elevator.position.set(0,2.2,5.7);
const pilot=mesh(new THREE.SphereGeometry(.32,12,10),mat("#252b32"));pilot.position.set(0,1.1,-1.9);
const canopyFrame=mesh(new THREE.BoxGeometry(.07,.07,4.1),mat("#aab8c1",.75,.25));canopyFrame.position.set(0,1.75,-2.2);
const exhaustGlow:THREE.Mesh[]=[];
for(const side of [-1,1]){const glow=mesh(new THREE.ConeGeometry(.38,3.2,12),new THREE.MeshBasicMaterial({color:"#ff9b42",transparent:true,opacity:.0}));glow.rotation.x=Math.PI/2;glow.position.set(side*.95,-.25,10.1);exhaustGlow.push(glow);}

const rings:THREE.Group[]=[];
for(let i=0;i<8;i++){
 const group=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(34,2.2,10,48),new THREE.MeshBasicMaterial({color:"#ffcf65"}));group.add(ring);
 const glow=new THREE.PointLight("#ffb84d",2,100);group.add(glow);
 group.position.set(Math.sin(i*1.35)*430,130+i%3*75,-500-i*390);scene.add(group);rings.push(group);
}
const keys=new Set<string>();let throttle=0, speed=0, altitude=180, mode:Mode="CHASE", orbitYaw=0, orbitPitch=.18, mouseDown=false,lastX=0,lastY=0, missionStarted=false,passed=0,elapsed=0;
const velocity=new THREE.Vector3(0,0,-100);const clock=new THREE.Clock();
let pitchRate=0,rollRate=0,yawRate=0;
const $=(id:string)=>document.getElementById(id);
const menu=$("start-screen"),hud=$("flight-hud"),brief=$("briefing"),start=$("start-mission"),pause=$("pause-game"),missionText=$("mission-progress");
function setMode(next:Mode){mode=next;const v=$("camera-mode");if(v)v.textContent=mode;document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("selected",b.getAttribute("data-view")===mode));}
document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.view as Mode)));
start?.addEventListener("click",()=>{missionStarted=true;menu?.classList.add("hidden");hud?.classList.remove("hidden");brief?.classList.add("hidden");canvas.focus();});
$("open-briefing")?.addEventListener("click",()=>brief?.classList.toggle("hidden"));
$("close-briefing")?.addEventListener("click",()=>brief?.classList.add("hidden"));
pause?.addEventListener("click",()=>{missionStarted=!missionStarted;pause.textContent=missionStarted?"PAUSE":"RESUME";});
window.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==="c")setMode(mode==="CHASE"?"COCKPIT":mode==="COCKPIT"?"NOSE":mode==="NOSE"?"ORBIT":"CHASE");if(e.key==="F1"){e.preventDefault();setMode("COCKPIT");}if(e.key==="F2"){e.preventDefault();setMode("NOSE");}if(e.key==="F3"){e.preventDefault();setMode("CHASE");}if(e.key==="F4"){e.preventDefault();setMode("ORBIT");}if(e.key==="Escape"&&missionStarted){missionStarted=false;if(pause)pause.textContent="RESUME";}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener("pointerdown",e=>{mouseDown=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener("pointerup",()=>mouseDown=false);
canvas.addEventListener("pointermove",e=>{if(!mouseDown)return;orbitYaw-=(e.clientX-lastX)*.004;orbitPitch=THREE.MathUtils.clamp(orbitPitch+(e.clientY-lastY)*.003,-.3,1.05);lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener("wheel",e=>{orbitPitch=THREE.MathUtils.clamp(orbitPitch+e.deltaY*.0004,-.3,1.05);},{passive:true});
function update(dt:number){
 if(missionStarted){
  elapsed+=dt;
  const pitch=(keys.has("arrowup")?1:0)-(keys.has("arrowdown")?1:0);
  const roll=(keys.has("arrowright")||keys.has("d")?1:0)-(keys.has("arrowleft")||keys.has("a")?1:0);
  const yaw=(keys.has("e")?1:0)-(keys.has("q")?1:0);
  const throttleInput=(keys.has("w")?1:0)-(keys.has("s")?1:0);
  throttle=THREE.MathUtils.clamp(throttle+throttleInput*dt*.42,0,1);
  const brake=keys.has(" ")||keys.has("b");
  pitchRate=THREE.MathUtils.damp(pitchRate,pitch*.72,2.5,dt);
  rollRate=THREE.MathUtils.damp(rollRate,-roll*1.05,2.7,dt);
  yawRate=THREE.MathUtils.damp(yawRate,yaw*.38,2,dt);
  airframe.rotation.x+=pitchRate*dt;airframe.rotation.z+=rollRate*dt;airframe.rotation.y+=yawRate*dt;
  airframe.rotation.x=THREE.MathUtils.clamp(airframe.rotation.x,-.85,.85);
  airframe.rotation.z=THREE.MathUtils.clamp(airframe.rotation.z,-1.25,1.25);
  const forward=new THREE.Vector3(0,0,-1).applyQuaternion(airframe.quaternion);
  const targetSpeed=throttle*390;
  speed=THREE.MathUtils.damp(speed,targetSpeed,brake?3.8:0.32,dt);
  speed=Math.max(0,speed-(brake?120:8)*dt);
  velocity.copy(forward).multiplyScalar(speed);
  jet.position.addScaledVector(velocity,dt*.28);
  jet.position.y+=forward.y*speed*dt*.28;
  jet.position.y=Math.max(12,jet.position.y);
  altitude=jet.position.y+28;
  exhaustGlow.forEach(g=>{(g.material as THREE.MeshBasicMaterial).opacity=.12+throttle*.75;g.scale.setScalar(.65+throttle*.8);});
  rings.forEach((r)=>{if(r.visible&&jet.position.distanceTo(r.position)<55){r.visible=false;passed++;if(missionText)missionText.textContent=String(passed).padStart(2,"0")+" / 08";}});
 }
 clouds.forEach((c,i)=>{c.position.x+=Math.sin(elapsed*.02+i)*dt*2;});
}
function updateCamera(dt:number){
 const p=jet.position,forward=new THREE.Vector3(0,0,-1).applyQuaternion(airframe.quaternion);
 let target:THREE.Vector3;
 if(mode==="COCKPIT"){camera.position.copy(p).add(new THREE.Vector3(0,1.1,0)).addScaledVector(forward,-1.2);target=p.clone().addScaledVector(forward,90).add(new THREE.Vector3(0,1,0));}
 else if(mode==="NOSE"){camera.position.copy(p).addScaledVector(forward,9).add(new THREE.Vector3(0,.3,0));target=p.clone().addScaledVector(forward,100);}
 else{const dist=mode==="ORBIT"?75:48;const yaw=mode==="ORBIT"?orbitYaw:0;const pitch=mode==="ORBIT"?orbitPitch:.18;const offset=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist+10,Math.cos(yaw)*Math.cos(pitch)*dist).applyQuaternion(airframe.quaternion);const desired=p.clone().add(offset);camera.position.lerp(desired,1-Math.exp(-4.5*dt));target=p.clone().addScaledVector(forward,5);}
 camera.lookAt(target);
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);updateCamera(dt);
 const spd=Math.round(speed*.92);const put=(id:string,value:string)=>{const e=$(id);if(e)e.textContent=value;};
 put("speed",String(spd).padStart(3,"0"));put("altitude",String(Math.round(altitude)).padStart(5,"0"));put("heading",String(Math.round((airframe.rotation.y*180/Math.PI+360)%360)).padStart(3,"0"));put("throttle",String(Math.round(throttle*100)).padStart(2,"0")+"%");
 put("mission-time",new Date(elapsed*1000).toISOString().slice(14,19));put("camera-mode",mode);
 const bar=$("throttle-fill") as HTMLElement|null;if(bar)bar.style.width=(throttle*100)+"%";
 renderer.render(scene,camera);
}
function resize(){camera.aspect=gameCanvas.clientWidth/Math.max(1,gameCanvas.clientHeight);camera.updateProjectionMatrix();renderer.setSize(gameCanvas.clientWidth,gameCanvas.clientHeight,false);}
new ResizeObserver(resize).observe(gameCanvas);resize();jet.position.set(0,190,250);airframe.rotation.y=0;setMode("CHASE");animate();
