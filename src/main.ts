import * as THREE from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/addons/postprocessing/UnrealBloomPass.js";
import "./styles.css";
import {FlightPhysics,FixedStepLoop,type FlightInput} from "./engine/FlightPhysics";
import {createTerrain,createOcean,terrainHeight} from "./world/TerrainGenerator";
import {createAirfield} from "./world/Airfield";
import {FighterJet} from "./entities/FighterJet";
import {AudioEngine} from "./systems/AudioEngine";
import {HUD} from "./ui/HUD";
import {MenuSystem} from "./ui/MenuSystem";

const canvas=document.querySelector<HTMLCanvasElement>("#game-canvas");
if(!canvas)throw new Error("Missing game canvas.");
const gameCanvas=canvas as HTMLCanvasElement;
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,stencil:false,powerPreference:"high-performance",precision:"mediump"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const composer=new EffectComposer(renderer);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2("#9bb7c7",.00019);
const camera=new THREE.PerspectiveCamera(68,1,.8,11000);
const sky=new THREE.Mesh(new THREE.SphereGeometry(9000,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"varying vec3 vP;void main(){float h=normalize(vP).y;vec3 low=vec3(.72,.82,.88);vec3 high=vec3(.12,.31,.49);vec3 col=mix(low,high,smoothstep(-.12,.82,h));gl_FragColor=vec4(col,1.0);}"}));scene.add(sky);
scene.add(new THREE.HemisphereLight("#c9e2ff","#655b48",1.35));
const sun=new THREE.DirectionalLight("#fff0d9",3.1);sun.position.set(-900,1400,400);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-1200;sun.shadow.camera.right=1200;sun.shadow.camera.top=1200;sun.shadow.camera.bottom=-1200;sun.shadow.bias=-.00015;scene.add(sun);
const sunDirection=new THREE.Vector3().copy(sun.position).normalize();
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(78,20,14),new THREE.MeshBasicMaterial({color:"#fff1ce"}));scene.add(sunDisc);
const envScene=new THREE.Scene();envScene.background=new THREE.Color("#8ba9c0");const pmrem=new THREE.PMREMGenerator(renderer);const envTarget=pmrem.fromScene(envScene,.04);scene.environment=envTarget.texture;pmrem.dispose();
composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth,window.innerHeight),.14,.22,.94));
const ocean=createOcean();scene.add(ocean);const terrain=createTerrain();scene.add(terrain);scene.add(createAirfield());
const jet=new FighterJet();scene.add(jet.root);
const physics=new FlightPhysics(),loop=new FixedStepLoop(),hud=new HUD(),audio=new AudioEngine();physics.position.set(0,terrainHeight(0,-850)+3,-850);physics.velocity.set(0,0,0);
type CameraMode="CHASE"|"COCKPIT"|"TAIL"|"ORBIT";let cameraMode:CameraMode="CHASE";
const checkpoints:THREE.Vector3[]=[];const checkpointActive:boolean[]=[];const ringMaterial=new THREE.MeshBasicMaterial({color:"#ffc66b"});
const ringGeometry=new THREE.TorusGeometry(32,2.2,8,32);const checkpointBatch=new THREE.InstancedMesh(ringGeometry,ringMaterial,8);const checkpointDummy=new THREE.Object3D();
for(let i=0;i<8;i++){const x=Math.sin(i*1.35)*470,z=-520-i*350;const point=new THREE.Vector3(x,terrainHeight(x,z)+165+i%3*40,z);checkpoints.push(point);checkpointActive.push(true);checkpointDummy.position.copy(point);checkpointDummy.updateMatrix();checkpointBatch.setMatrixAt(i,checkpointDummy.matrix);}
checkpointBatch.instanceMatrix.needsUpdate=true;checkpointBatch.computeBoundingSphere();checkpointBatch.frustumCulled=true;scene.add(checkpointBatch);
const cloudGeo=new THREE.SphereGeometry(1,6,5),cloudMat=new THREE.MeshBasicMaterial({color:"#f3f7f8"});
const cloudBatch=new THREE.InstancedMesh(cloudGeo,cloudMat,72),dummy=new THREE.Object3D();
for(let i=0;i<24;i++)for(let j=0;j<3;j++){const x=(Math.random()-.5)*7200,y=350+Math.random()*1150,z=-4800+Math.random()*8000,size=38+Math.random()*36;dummy.position.set(x+(j-1)*size*.9,y+Math.random()*15,z);dummy.scale.set(size,size*.48,size*1.4);dummy.updateMatrix();cloudBatch.setMatrixAt(i*3+j,dummy.matrix);}cloudBatch.computeBoundingSphere();cloudBatch.frustumCulled=true;scene.add(cloudBatch);
const input:FlightInput={pitch:0,roll:0,yaw:0,throttle:0,brake:false,invertY:false};
const keys=new Set<string>();let started=false,paused=false,passed=0,elapsed=0,orbitYaw=0,orbitPitch=.22,drag=false,lastX=0,lastY=0;
const menuRoot=document.getElementById("start-screen"),flightHud=document.getElementById("flight-hud"),pauseButton=document.getElementById("pause-game");
const setCamera=(m:CameraMode)=>{cameraMode=m;hud.set("camera-mode",m);document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.classList.toggle("selected",b.dataset.view===m));};
document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>setCamera(b.dataset.view as CameraMode)));

function reset(){physics.reset();previousPosition.copy(physics.position);previousRotation.copy(physics.rotation);jet.root.position.copy(physics.position);jet.airframe.quaternion.copy(physics.rotation);passed=0;elapsed=0;checkpointActive.fill(true);for(let i=0;i<checkpoints.length;i++){checkpointDummy.position.copy(checkpoints[i]);checkpointDummy.scale.setScalar(1);checkpointDummy.updateMatrix();checkpointBatch.setMatrixAt(i,checkpointDummy.matrix);}checkpointBatch.instanceMatrix.needsUpdate=true;hud.set("mission-progress","00 / 08");started=true;paused=false;document.getElementById("crash-screen")?.classList.add("hidden");if(pauseButton)pauseButton.textContent="PAUSE";}
document.addEventListener("redline-reset",()=>reset());
function onKey(e:KeyboardEvent,down:boolean){const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();if(down)keys.add(k);else keys.delete(k);if(!down)return;
 if(k==="c")setCamera(cameraMode==="CHASE"?"COCKPIT":cameraMode==="COCKPIT"?"TAIL":cameraMode==="TAIL"?"ORBIT":"CHASE");
 if(k==="r")reset();if(e.key==="Escape"||k==="p"){if(started){if(paused){menuSystem?.togglePause(false);paused=false;if(pauseButton)pauseButton.textContent="PAUSE";}else{paused=true;menuSystem?.togglePause(true);if(pauseButton)pauseButton.textContent="RESUME";}}}
 if(e.key==="F1")setCamera("COCKPIT");if(e.key==="F2")setCamera("TAIL");if(e.key==="F3")setCamera("CHASE");if(e.key==="F4")setCamera("ORBIT");
}
window.addEventListener("keydown",e=>onKey(e,true));window.addEventListener("keyup",e=>onKey(e,false));window.addEventListener("blur",()=>keys.clear());
gameCanvas.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
gameCanvas.addEventListener("pointerup",()=>drag=false);gameCanvas.addEventListener("pointercancel",()=>drag=false);
gameCanvas.addEventListener("pointermove",e=>{if(!drag||cameraMode!=="ORBIT")return;orbitYaw-=(e.clientX-lastX)*.004;orbitPitch=THREE.MathUtils.clamp(orbitPitch+(e.clientY-lastY)*.003,-.4,1.05);lastX=e.clientX;lastY=e.clientY;});
gameCanvas.addEventListener("wheel",e=>{orbitPitch=THREE.MathUtils.clamp(orbitPitch+e.deltaY*.0004,-.4,1.05);},{passive:true});
document.querySelectorAll<HTMLButtonElement>("[data-touch-key]").forEach(button=>{const key=button.dataset.touchKey;if(!key)return;button.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(key);button.setPointerCapture(e.pointerId);});const release=()=>keys.delete(key);button.addEventListener("pointerup",release);button.addEventListener("pointercancel",release);button.addEventListener("lostpointercapture",release);});
const camDesired=new THREE.Vector3(),forward=new THREE.Vector3(),lookTarget=new THREE.Vector3(),cameraOffset=new THREE.Vector3();
const previousPosition=new THREE.Vector3(),previousRotation=new THREE.Quaternion(),renderPosition=new THREE.Vector3(),renderRotation=new THREE.Quaternion(),aircraftEuler=new THREE.Euler();previousPosition.copy(physics.position);previousRotation.copy(physics.rotation);renderPosition.copy(physics.position);renderRotation.copy(physics.rotation);
function physicsStep(dt:number){if(!started||paused)return;
 input.pitch=((keys.has("w")||keys.has("arrowup")?1:0)-(keys.has("s")||keys.has("arrowdown")?1:0))*sensitivity;
 input.roll=((keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0))*sensitivity;
 input.yaw=((keys.has("e")?1:0)-(keys.has("q")?1:0))*sensitivity;
 input.throttle=(keys.has("shift")?1:0)-(keys.has("control")?1:0);input.brake=keys.has("b")||keys.has(" ");
 previousPosition.copy(physics.position);previousRotation.copy(physics.rotation);physics.step(dt,input);elapsed+=dt;
 const ground=terrainHeight(physics.position.x,physics.position.z);
 if(physics.position.y<Math.max(ground,0)+3){physics.position.y=Math.max(ground,0)+3;physics.velocity.y=Math.max(0,physics.velocity.y*.12);physics.angularVelocity.multiplyScalar(.55);if(physics.speed>85){started=false;document.getElementById("crash-screen")?.classList.remove("hidden");}}
};

let sensitivity=1,missionMode="TRAINING",defaultCamera:CameraMode="CHASE";
const menuSystem=menuRoot?new MenuSystem(menuRoot,{
 launch:(mission,spawn)=>{missionMode=mission;reset();if(spawn==="RUNWAY"){physics.position.set(0,terrainHeight(0,-850)+3,-850);physics.velocity.set(0,0,0);physics.rotation.identity();physics.angularVelocity.set(0,0,0);previousPosition.copy(physics.position);previousRotation.identity();}setCamera(defaultCamera);started=true;paused=false;flightHud?.classList.remove("hidden");audio.start();const s=menuSystem?.getSettings();audio.setVolume(s?.muted?0:(s?.volume??70)/100);audio.setEngineVolume((s?.engineVolume??65)/100);gameCanvas.focus();},
 resume:()=>{paused=false;if(pauseButton)pauseButton.textContent="PAUSE";},
 restart:()=>{reset();flightHud?.classList.remove("hidden");},
 home:()=>{started=false;paused=false;flightHud?.classList.add("hidden");reset();physics.position.set(0,terrainHeight(0,-850)+3,-850);physics.velocity.set(0,0,0);previousPosition.copy(physics.position);previousRotation.identity();started=false;},
 camera:(mode)=>setCamera(mode),
 livery:(mode)=>jet.setLivery(mode as "TACTICAL"|"ARCTIC"|"NIGHT"|"REDLINE"),
 changed:(s)=>{sensitivity=s.sensitivity;input.invertY=s.invertPitch;defaultCamera=s.defaultCamera;audio.setVolume(s.muted?0:s.volume/100);audio.setEngineVolume(s.engineVolume/100);renderer.setPixelRatio(s.quality==="low"?.85:s.quality==="high"?Math.min(window.devicePixelRatio,1.5):Math.min(window.devicePixelRatio,1.25));if(scene.fog instanceof THREE.FogExp2)scene.fog.density=s.quality==="low"?.00028:s.quality==="high"?.00014:.00019;resize();hud.setUnits(s.units==="metric"?"metric":"imperial");hud.set("speed-unit",s.units==="metric"?"KM/H":"KNOTS");hud.set("altitude-unit",s.units==="metric"?"METERS":"FEET");}
}):null;
pauseButton?.addEventListener("click",()=>{paused=true;if(pauseButton)pauseButton.textContent="RESUME";menuSystem?.togglePause(true);});
const clock=new THREE.Clock();let frameCount=0;
function render(){
 requestAnimationFrame(render);const dt=Math.min(clock.getDelta(),.05);if(!started||paused){frameCount++;if(frameCount%2===0)return;}else frameCount=0;
 const alpha=loop.advance(dt,physicsStep);
 renderPosition.lerpVectors(previousPosition,physics.position,alpha);renderRotation.copy(previousRotation).slerp(physics.rotation,alpha);jet.root.position.copy(renderPosition);jet.airframe.quaternion.copy(renderRotation);jet.update({pitch:input.pitch,roll:input.roll,yaw:input.yaw,throttle:physics.throttle,brake:input.brake,g:physics.gLoad,speed:physics.speed});
 const p=renderPosition;forward.set(0,0,-1).applyQuaternion(renderRotation);
 if(cameraMode==="COCKPIT"){cameraOffset.set(0,1.12,-2.45).applyQuaternion(renderRotation);camDesired.copy(p).add(cameraOffset);lookTarget.copy(camDesired).addScaledVector(forward,150);}
 else if(cameraMode==="TAIL"){cameraOffset.set(0,3.8,17).applyQuaternion(renderRotation);camDesired.copy(p).add(cameraOffset);lookTarget.copy(p).addScaledVector(forward,18);}
 else if(cameraMode==="ORBIT"){camDesired.set(Math.sin(orbitYaw)*Math.cos(orbitPitch)*85,Math.sin(orbitPitch)*85+8,Math.cos(orbitYaw)*Math.cos(orbitPitch)*85).add(p);lookTarget.copy(p);}
 else{cameraOffset.set(2.5,9,34).applyQuaternion(renderRotation);camDesired.copy(p).add(cameraOffset);lookTarget.copy(p).addScaledVector(forward,14);}
 if(!started&&cameraMode!=="COCKPIT"){const t=clock.elapsedTime;camDesired.set(Math.sin(t*.055)*155,245+Math.sin(t*.09)*13,Math.cos(t*.055)*155+190);lookTarget.copy(p);lookTarget.y+=12;lookTarget.z-=25;}
 camera.position.copy(camDesired);if(started&&cameraMode!=="ORBIT")camera.quaternion.copy(renderRotation);else camera.lookAt(lookTarget);const nextFov=THREE.MathUtils.damp(camera.fov,68+physics.throttle*8,3,dt);if(Math.abs(nextFov-camera.fov)>.03){camera.fov=nextFov;camera.updateProjectionMatrix();}
 (ocean.material as THREE.ShaderMaterial).uniforms.uTime.value=clock.elapsedTime;sky.position.copy(camera.position);sunDisc.position.copy(camera.position).addScaledVector(sunDirection,7800);
 if(started&&!paused&&missionMode!=="FREE"){for(let i=0;i<checkpoints.length;i++){if(checkpointActive[i]&&p.distanceTo(checkpoints[i])<48){checkpointActive[i]=false;checkpointDummy.position.copy(checkpoints[i]);checkpointDummy.scale.setScalar(0);checkpointDummy.updateMatrix();checkpointBatch.setMatrixAt(i,checkpointDummy.matrix);checkpointBatch.instanceMatrix.needsUpdate=true;passed++;audio.checkpoint();}}
 let targetIndex=-1;for(let i=0;i<checkpoints.length;i++){if(checkpointActive[i]){targetIndex=i;break;}}const target=targetIndex>=0?checkpoints[targetIndex]:undefined;const distance=target?p.distanceTo(target):0;const heading=Math.atan2(-physics.velocity.x,-physics.velocity.z)*180/Math.PI;aircraftEuler.setFromQuaternion(physics.rotation,"XYZ");const ladder=document.getElementById("attitude-ladder");if(ladder)ladder.style.transform="rotate("+(-aircraftEuler.z*180/Math.PI)+"deg) translateY("+(aircraftEuler.x*115)+"px)";const arrow=document.getElementById("target-arrow");if(arrow&&target){const bearing=Math.atan2(target.x-p.x,-(target.z-p.z))*180/Math.PI;arrow.style.transform="rotate("+(bearing-heading)+"deg)";}
 hud.update({speed:physics.speed,altitude:p.y,heading,throttle:physics.throttle,g:physics.gLoad,time:elapsed,passed,distance,camera:cameraMode,stall:physics.stall});audio.update(physics.throttle,physics.speed);}
 composer.render();
}
function resize(){const w=gameCanvas.clientWidth,h=Math.max(1,gameCanvas.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);}
new ResizeObserver(resize).observe(gameCanvas);resize();setCamera("CHASE");jet.root.position.copy(physics.position);render();
