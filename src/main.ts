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
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: true, powerPreference: "high-performance", precision: "mediump" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.0));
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
const mountainBatch = new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,5),mountainMat,22);
const dummy = new THREE.Object3D();
for(let i=0;i<22;i++){
 const angle=i/22*Math.PI*2,radius=450+Math.random()*950,height=120+Math.random()*420,width=80+Math.random()*150;
 dummy.position.set(Math.cos(angle)*radius,-20+height*.42,-800+Math.sin(angle)*radius);
 dummy.scale.set(width,height,width);dummy.rotation.set(0,Math.random()*Math.PI,0);dummy.updateMatrix();mountainBatch.setMatrixAt(i,dummy.matrix);
}
mountainBatch.instanceMatrix.needsUpdate=true;island.add(mountainBatch);
const runway = new THREE.Mesh(new THREE.BoxGeometry(100, 2, 1250), new THREE.MeshStandardMaterial({ color: "#343a40", roughness: .95 }));
runway.position.set(0,-25,-850); island.add(runway);
const stripeMat=new THREE.MeshBasicMaterial({color:"#e9edf0"});
const stripeBatch=new THREE.InstancedMesh(new THREE.BoxGeometry(5,1,48),stripeMat,12);
for(let i=0;i<12;i++){dummy.position.set(0,-23,-1420+i*100);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();stripeBatch.setMatrixAt(i,dummy.matrix);}
stripeBatch.instanceMatrix.needsUpdate=true;island.add(stripeBatch);
const treeTrunkMat=new THREE.MeshStandardMaterial({color:"#564735"});
const treeCrownMat=new THREE.MeshStandardMaterial({color:"#2d594b"});
const trunkBatch=new THREE.InstancedMesh(new THREE.CylinderGeometry(2,4,20,5),treeTrunkMat,55);
const crownBatch=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,5),treeCrownMat,55);
for(let i=0;i<55;i++){
 const angle=Math.random()*Math.PI*2,radius=300+Math.random()*1450,x=Math.cos(angle)*radius,z=-800+Math.sin(angle)*radius;
 dummy.position.set(x,-10,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunkBatch.setMatrixAt(i,dummy.matrix);
 const size=13+Math.random()*10;dummy.position.set(x,22,z);dummy.scale.set(size,55,size);dummy.updateMatrix();crownBatch.setMatrixAt(i,dummy.matrix);
}
trunkBatch.instanceMatrix.needsUpdate=true;crownBatch.instanceMatrix.needsUpdate=true;island.add(trunkBatch,crownBatch);
const clouds:THREE.Group[]=[];
const cloudMaterial=new THREE.MeshStandardMaterial({color:"#f2f6f7",roughness:1});
const cloudBatch=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,5),cloudMaterial,60);
for(let i=0;i<20;i++){
 const cloud=new THREE.Group();
 cloud.position.set((Math.random()-.5)*6500,220+Math.random()*650,-4500+Math.random()*7500);
 scene.add(cloud);clouds.push(cloud);
 for(let j=0;j<3;j++){
  dummy.position.set(cloud.position.x+(j-1)*42,cloud.position.y+Math.random()*20,cloud.position.z+Math.random()*30);
  const size=35+Math.random()*28;dummy.scale.set(size,size*.55,size);dummy.rotation.set(0,0,0);dummy.updateMatrix();cloudBatch.setMatrixAt(i*3+j,dummy.matrix);
 }
}
cloudBatch.instanceMatrix.needsUpdate=true;scene.add(cloudBatch);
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
 
 group.position.set(Math.sin(i*1.35)*430,130+i%3*75,-500-i*390);scene.add(group);rings.push(group);
}
const keys=new Set<string>();
let throttle=0.62, speed=0, altitude=180, mode:Mode="CHASE", orbitYaw=0, orbitPitch=.18, mouseDown=false,lastX=0,lastY=0, missionStarted=false,passed=0,elapsed=0;
const velocity=new THREE.Vector3(0,0,-115);
const acceleration=new THREE.Vector3();
const clock=new THREE.Clock();
let pitchRate=0,rollRate=0,yawRate=0;
let angleOfAttack=0, sideslip=0, gLoad=1, stallWarning=false;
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

/* Simplified aerodynamic model: forces are calculated in world space, while
   pitch/roll/yaw rates are aircraft-local. It includes lift, drag, gravity,
   thrust, stall behaviour, control authority and coordinated banked turns. */
function update(dt:number){
 if(!missionStarted)return;
 elapsed+=dt;
 const pitchInput=(keys.has("arrowup")?1:0)-(keys.has("arrowdown")?1:0);
 const rollInput=(keys.has("arrowright")||keys.has("d")?1:0)-(keys.has("arrowleft")||keys.has("a")?1:0);
 const rudderInput=(keys.has("e")?1:0)-(keys.has("q")?1:0);
 const throttleInput=(keys.has("w")?1:0)-(keys.has("s")?1:0);
 const brake=keys.has(" ")||keys.has("b");
 throttle=THREE.MathUtils.clamp(throttle+throttleInput*dt*.24,0,1);
 const forward=new THREE.Vector3(0,0,-1).applyQuaternion(airframe.quaternion);
 const right=new THREE.Vector3(1,0,0).applyQuaternion(airframe.quaternion);
 const up=new THREE.Vector3(0,1,0).applyQuaternion(airframe.quaternion);
 speed=velocity.length();
 const safeSpeed=Math.max(speed,1);
 const localVelocity=velocity.clone().applyQuaternion(airframe.quaternion.clone().invert());
 angleOfAttack=Math.atan2(localVelocity.y,-localVelocity.z);
 sideslip=Math.atan2(localVelocity.x,Math.max(1,-localVelocity.z));
 const dynamicPressure=.5*1.225*safeSpeed*safeSpeed;
 const controlAuthority=THREE.MathUtils.clamp(safeSpeed/115,.12,1.35);
 const stallSpeed=72;
 stallWarning=safeSpeed<stallSpeed;
 const stallFactor=THREE.MathUtils.clamp((safeSpeed-28)/(stallSpeed-28),.08,1);
 const pitchTarget=pitchInput*0.62*controlAuthority;
 const rollTarget=-rollInput*.95*controlAuthority;
 const yawTarget=rudderInput*.34*controlAuthority - sideslip*.7;
 pitchRate=THREE.MathUtils.damp(pitchRate,pitchTarget,2.4,dt);
 rollRate=THREE.MathUtils.damp(rollRate,rollTarget,2.8,dt);
 yawRate=THREE.MathUtils.damp(yawRate,yawTarget,2.2,dt);
 airframe.rotateX(pitchRate*dt);
 airframe.rotateZ(rollRate*dt);
 airframe.rotateY(yawRate*dt);
 const newForward=new THREE.Vector3(0,0,-1).applyQuaternion(airframe.quaternion);
 const newUp=new THREE.Vector3(0,1,0).applyQuaternion(airframe.quaternion);
 const thrust=throttle*92000;
 const liftCoefficient=THREE.MathUtils.clamp(.28+angleOfAttack*4.4,-.35,1.55)*stallFactor;
 const liftMagnitude=dynamicPressure*23*liftCoefficient;
 const liftDirection=newUp.clone().addScaledVector(velocity.clone().normalize(),-newUp.dot(velocity.clone().normalize())).normalize();
 const lift=liftDirection.multiplyScalar(liftMagnitude);
 const dragCoefficient=.022+Math.pow(liftCoefficient,2)*.035+(brake?.11:0);
 const drag=velocity.clone().normalize().multiplyScalar(-dynamicPressure*23*dragCoefficient);
 const thrustForce=newForward.multiplyScalar(thrust);
 const gravity=new THREE.Vector3(0,-9.81*14500,0);
 acceleration.copy(thrustForce).add(lift).add(drag).add(gravity).divideScalar(14500);
 velocity.addScaledVector(acceleration,dt);
 if(velocity.length()>390)velocity.setLength(390);
 if(velocity.length()<0.1)velocity.set(0,0,0);
 jet.position.addScaledVector(velocity,dt);
 if(jet.position.y<8){jet.position.y=8;if(velocity.y<0)velocity.y=0;pitchRate=Math.max(0,pitchRate);}
 speed=velocity.length();
 altitude=jet.position.y+28;
 gLoad=THREE.MathUtils.clamp(liftMagnitude/(14500*9.81),0,9);
 exhaustGlow.forEach(g=>{(g.material as THREE.MeshBasicMaterial).opacity=.08+throttle*.78;g.scale.setScalar(.45+throttle*1.2);});
 rings.forEach(r=>{if(r.visible&&jet.position.distanceTo(r.position)<55){r.visible=false;passed++;if(missionText)missionText.textContent=String(passed).padStart(2,"0")+" / 08";}});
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
 const spd=Math.round(speed*1.94);const put=(id:string,value:string)=>{const e=$(id);if(e)e.textContent=value;};
 put("speed",String(spd).padStart(3,"0"));put("altitude",String(Math.round(altitude)).padStart(5,"0"));put("heading",String(Math.round((Math.atan2(-velocity.x,-velocity.z)*180/Math.PI+360)%360)).padStart(3,"0"));put("throttle",String(Math.round(throttle*100)).padStart(2,"0")+"%");
 put("mission-time",new Date(elapsed*1000).toISOString().slice(14,19));put("camera-mode",mode);
 const bar=$("throttle-fill") as HTMLElement|null;if(bar)bar.style.width=(throttle*100)+"%";
 renderer.render(scene,camera);
}
function resize(){camera.aspect=gameCanvas.clientWidth/Math.max(1,gameCanvas.clientHeight);camera.updateProjectionMatrix();renderer.setSize(gameCanvas.clientWidth,gameCanvas.clientHeight,false);}
new ResizeObserver(resize).observe(gameCanvas);resize();jet.position.set(0,190,250);airframe.rotation.set(0,0,0);setMode("CHASE");animate();
