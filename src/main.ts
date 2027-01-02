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
composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth,window.innerHeight),.42,.55,.82));
const ocean=createOcean();scene.add(ocean);const terrain=createTerrain();scene.add(terrain);scene.add(createAirfield());
const jet=new FighterJet();scene.add(jet.root);
const physics=new FlightPhysics(),loop=new FixedStepLoop(),hud=new HUD(),audio=new AudioEngine();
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
const menu=document.getElementById("start-screen"),flightHud=document.getElementById("flight-hud"),brief=document.getElementById("briefing"),pauseButton=document.getElementById("pause-game");
const setCamera=(m:CameraMode)=>{cameraMode=m;hud.set("camera-mode",m);document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.classList.toggle("selected",b.dataset.view===m));};
document.querySelectorAll<HTMLButtonElement>("[data-view]").forEach(b=>b.addEventListener("click",()=>setCamera(b.dataset.view as CameraMode)));
document.getElementById("open-briefing")?.addEventListener("click",()=>brief?.classList.toggle("hidden"));document.getElementById("close-briefing")?.addEventListener("click",()=>brief?.classList.add("hidden"));

pauseButton?.addEventListener("click",()=>{paused=!paused;if(pauseButton)pauseButton.textContent=paused?"RESUME":"PAUSE";});
document.getElementById("invert-y")?.addEventListener("change",e=>input.invertY=(e.currentTarget as HTMLInputElement).checked);
function reset(){physics.reset();previousPosition.copy(physics.position);previousRotation.copy(physics.rotation);jet.root.position.copy(physics.position);jet.airframe.quaternion.copy(physics.rotation);passed=0;checkpointActive.fill(true);for(let i=0;i<checkpoints.length;i++){checkpointDummy.position.copy(checkpoints[i]);checkpointDummy.scale.setScalar(1);checkpointDummy.updateMatrix();checkpointBatch.setMatrixAt(i,checkpointDummy.matrix);}checkpointBatch.instanceMatrix.needsUpdate=true;hud.set("mission-progress","00 / 08");started=true;paused=false;document.getElementById("crash-screen")?.classList.add("hidden");if(pauseButton)pauseButton.textContent="PAUSE";}
document.addEventListener("redline-reset",()=>reset());
function onKey(e:KeyboardEvent,down:boolean){const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();if(down)keys.add(k);else keys.delete(k);if(!down)return;
 if(k==="c")setCamera(cameraMode==="CHASE"?"COCKPIT":cameraMode==="COCKPIT"?"TAIL":cameraMode==="TAIL"?"ORBIT":"CHASE");
 if(k==="r")reset();if(e.key==="Escape"){paused=!paused;if(pauseButton)pauseButton.textContent=paused?"RESUME":"PAUSE";}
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
const panel=document.getElementById("menu-panel");
const panelContent:Record<string,string>={
sortie:'<div class="panel-heading"><small>READY ROOM / 01</small><h2>QUICK SORTIE</h2></div><p>SKYLINE CIRCUIT · AURELIA ISLAND<br/>8 navigation gates · Twin-engine multirole prototype</p><div class="page-summary"><span>MISSION <b>TRAINING</b></span><span>AIRCRAFT <b>REDLINE XR-9</b></span><span>WEATHER <b>SCATTERED CLOUDS</b></span></div><button id="start-mission" class="launch-button">LAUNCH SORTIE ↗</button>',
missions:'<button class="page-back" data-back>← BACK TO SORTIE</button><div class="panel-heading"><small>MISSION CONTROL / 02</small><h2>MISSION SELECT</h2></div><div class="mission-options"><button class="mission-option selected" data-mission="TRAINING"><b>TRAINING SORTIE</b><small>8 CHECKPOINTS</small></button><button class="mission-option" data-mission="FREE"><b>FREE FLIGHT</b><small>OPEN AIRSPACE · NO CHECKPOINTS</small></button><button class="mission-option" data-mission="TIME"><b>TIME TRIAL</b><small>8 CHECKPOINTS · BEST TIME</small></button></div><button id="start-mission" class="launch-button">LAUNCH MISSION ↗</button>',
aircraft:'<button class="page-back" data-back>← BACK TO SORTIE</button><div class="panel-heading"><small>HANGAR / 03</small><h2>REDLINE XR-9</h2></div><button class="page-back" data-cockpit-preview>TOGGLE COCKPIT PREVIEW</button><div class="aircraft-preview"><span>XR—09</span><b>TWIN ENGINE / MULTIROLE</b></div><div class="aircraft-stats"><span>POWERPLANT <b>2 × TURBOFAN</b></span><span>FLIGHT MODEL <b>6DOF AERO</b></span><span>CONFIGURATION <b>TRAINING LOADOUT</b></span></div><div class="aircraft-actions"><button class="mission-option selected" data-livery="TACTICAL">TACTICAL GREY</button><button class="mission-option" data-livery="DARK">DARK LIVERY</button></div><p class="interior-note">Cockpit instrumentation and pilot station fitted.</p>',
settings:'<button class="page-back" data-back>← BACK TO SORTIE</button><div class="panel-heading"><small>SYSTEM CONFIG / 04</small><h2>FLIGHT SETTINGS</h2></div><label class="setting-row">SENSITIVITY <b id="sens-value">100%</b><input id="sensitivity" type="range" min="35" max="160" value="100"></label><label class="setting-check"><input id="menu-invert" type="checkbox"> INVERT PITCH</label><label class="setting-row">AUDIO VOLUME <b id="volume-value">70%</b><input id="volume" type="range" min="0" max="100" value="70"></label><label class="setting-row">DEFAULT CAMERA<select id="default-camera"><option value="CHASE">F3 / CHASE</option><option value="COCKPIT">F1 / COCKPIT</option><option value="TAIL">F2 / TAIL</option><option value="ORBIT">F4 / ORBIT</option></select></label><label class="setting-row">GRAPHICS QUALITY<select id="quality"><option value="low">LOW / PERFORMANCE</option><option value="medium" selected>MEDIUM / BALANCED</option><option value="high">HIGH / VISUAL</option></select></label>'
};
function launch(){setCamera(defaultCamera);started=true;paused=false;menu?.classList.add("leaving");window.setTimeout(()=>menu?.classList.add("hidden"),560);flightHud?.classList.remove("hidden");brief?.classList.add("hidden");audio.start();gameCanvas.focus();}
document.addEventListener("click",e=>{const el=e.target as HTMLElement;if(el.closest("#start-mission"))launch();const livery=el.closest<HTMLElement>("[data-livery]");if(livery){const mode=(livery.dataset.livery==="DARK"?"DARK":"TACTICAL") as "DARK"|"TACTICAL";jet.setLivery(mode);document.querySelectorAll("[data-livery]").forEach(b=>b.classList.toggle("selected",b===livery));}const cockpitPreview=el.closest("[data-cockpit-preview]");if(cockpitPreview){jet.cockpit.visible=!jet.cockpit.visible;cockpitPreview.textContent=jet.cockpit.visible?"HIDE COCKPIT PREVIEW":"SHOW COCKPIT PREVIEW";}const back=el.closest("[data-back]");if(back){const home=document.querySelector<HTMLButtonElement>('[data-panel="sortie"]');document.querySelectorAll("[data-panel]").forEach(b=>b.classList.toggle("active",b===home));if(panel)panel.innerHTML=panelContent.sortie;}const nav=el.closest<HTMLButtonElement>("[data-panel]");if(nav){document.querySelectorAll("[data-panel]").forEach(b=>b.classList.toggle("active",b===nav));if(panel)panel.innerHTML=panelContent[nav.dataset.panel||"sortie"]; }const mission=el.closest<HTMLButtonElement>("[data-mission]");if(mission){missionMode=mission.dataset.mission||"TRAINING";document.querySelectorAll("[data-mission]").forEach(b=>b.classList.toggle("selected",b===mission));}});
document.addEventListener("input",e=>{const el=e.target as HTMLInputElement;if(el.id==="sensitivity"){sensitivity=Number(el.value)/100;const out=document.getElementById("sens-value");if(out)out.textContent=el.value+"%";}if(el.id==="volume"){const v=Number(el.value);audio.setVolume(v/100);const out=document.getElementById("volume-value");if(out)out.textContent=v+"%";}if(el.dataset.livery){document.querySelectorAll("[data-livery]").forEach(b=>b.classList.toggle("selected",b===el));}});
document.addEventListener("change",e=>{const el=e.target as HTMLInputElement;if(el.id==="menu-invert"||el.id==="invert-y"){input.invertY=el.checked;const other=document.getElementById(el.id==="menu-invert"?"invert-y":"menu-invert") as HTMLInputElement|null;if(other)other.checked=el.checked;}if(el.id==="default-camera"){defaultCamera=el.value as CameraMode;setCamera(defaultCamera);}if(el.id==="quality"){const q=el.value;renderer.setPixelRatio(q==="low"?.85:q==="high"?Math.min(window.devicePixelRatio,1.5):Math.min(window.devicePixelRatio,1.25));if(scene.fog instanceof THREE.FogExp2)scene.fog.density=q==="low"?.00028:q==="high"?.00014:.00019;resize();}});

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
 if(!started){const t=clock.elapsedTime;camDesired.set(Math.sin(t*.055)*155,245+Math.sin(t*.09)*13,Math.cos(t*.055)*155+190);lookTarget.copy(p);lookTarget.y+=12;lookTarget.z-=25;}
 camera.position.copy(camDesired);if(started&&cameraMode!=="ORBIT")camera.quaternion.copy(renderRotation);else camera.lookAt(lookTarget);const nextFov=THREE.MathUtils.damp(camera.fov,68+physics.throttle*8,3,dt);if(Math.abs(nextFov-camera.fov)>.03){camera.fov=nextFov;camera.updateProjectionMatrix();}
 (ocean.material as THREE.ShaderMaterial).uniforms.uTime.value=clock.elapsedTime;sky.position.copy(camera.position);sunDisc.position.copy(camera.position).addScaledVector(sunDirection,7800);
 if(started&&!paused&&missionMode!=="FREE"){for(let i=0;i<checkpoints.length;i++){if(checkpointActive[i]&&p.distanceTo(checkpoints[i])<48){checkpointActive[i]=false;checkpointDummy.position.copy(checkpoints[i]);checkpointDummy.scale.setScalar(0);checkpointDummy.updateMatrix();checkpointBatch.setMatrixAt(i,checkpointDummy.matrix);checkpointBatch.instanceMatrix.needsUpdate=true;passed++;audio.checkpoint();}}
 let targetIndex=-1;for(let i=0;i<checkpoints.length;i++){if(checkpointActive[i]){targetIndex=i;break;}}const target=targetIndex>=0?checkpoints[targetIndex]:undefined;const distance=target?p.distanceTo(target):0;const heading=Math.atan2(-physics.velocity.x,-physics.velocity.z)*180/Math.PI;aircraftEuler.setFromQuaternion(physics.rotation,"XYZ");const ladder=document.getElementById("attitude-ladder");if(ladder)ladder.style.transform="rotate("+(-aircraftEuler.z*180/Math.PI)+"deg) translateY("+(aircraftEuler.x*115)+"px)";const arrow=document.getElementById("target-arrow");if(arrow&&target){const bearing=Math.atan2(target.x-p.x,-(target.z-p.z))*180/Math.PI;arrow.style.transform="rotate("+(bearing-heading)+"deg)";}
 hud.update({speed:physics.speed,altitude:p.y,heading,throttle:physics.throttle,g:physics.gLoad,time:elapsed,passed,distance,camera:cameraMode,stall:physics.stall});audio.update(physics.throttle,physics.speed);}
 composer.render();
}
function resize(){const w=gameCanvas.clientWidth,h=Math.max(1,gameCanvas.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);}
new ResizeObserver(resize).observe(gameCanvas);resize();setCamera("CHASE");jet.root.position.copy(physics.position);render();
