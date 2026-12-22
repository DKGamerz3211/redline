import "./styles.css";
import { Game } from "./core/Game";
const canvas=document.querySelector<HTMLCanvasElement>("#game-canvas");
const status=document.querySelector<HTMLDivElement>("#status");
if(!canvas||!status)throw new Error("REDLINE could not find its required HTML elements.");
const el=(id:string)=>document.getElementById(id);
const speed=el("speed-value"),camera=el("camera-value"),rpm=el("rpm-value"),gear=el("gear-value"),rpmFill=el("rpm-fill");
const controlToggle=el("control-toggle"),controlCenter=el("control-center"),controlClose=el("control-close");
const sensitivity=el("sensitivity") as HTMLInputElement|null,sensitivityValue=el("sensitivity-value"),bindHint=el("bind-hint");
const keyNames:Record<string,string>={arrowup:"↑",arrowdown:"↓",arrowleft:"←",arrowright:"→"," ":"SPACE"};
const labels:Record<string,string>={throttle:"Throttle",reverse:"Reverse",steerLeft:"Steer left",steerRight:"Steer right",brake:"Brake",handbrake:"Handbrake",camera:"Cycle camera"};
let currentBindings:Record<string,string>={throttle:"w",reverse:"s",steerLeft:"a",steerRight:"d",brake:"arrowdown",handbrake:" ",camera:"c"};
function keyLabel(key:string):string{return keyNames[key]||key.toUpperCase();}
function renderBindings(bindings:Record<string,string>):void{
 currentBindings=bindings;
 document.querySelectorAll<HTMLButtonElement>("[data-bind]").forEach(button=>{const action=button.dataset.bind||"";button.textContent=keyLabel(bindings[action]||"");});
}
function showPanel(open:boolean):void{controlCenter?.classList.toggle("open",open);controlCenter?.setAttribute("aria-hidden",String(!open));controlToggle?.setAttribute("aria-expanded",String(open));controlToggle?.classList.toggle("active",open);}
controlToggle?.addEventListener("click",()=>showPanel(!controlCenter?.classList.contains("open")));
controlClose?.addEventListener("click",()=>showPanel(false));
document.querySelectorAll<HTMLButtonElement>("[data-bind]").forEach(button=>button.addEventListener("click",()=>{
 const action=button.dataset.bind;if(action){window.dispatchEvent(new CustomEvent("redline-rebind",{detail:action}));if(bindHint)bindHint.textContent="PRESS A KEY NOW · ESC TO CANCEL";}
}));
window.addEventListener("redline-rebind-state",(event)=>{
 const action=(event as CustomEvent<string|null>).detail;
 if(bindHint)bindHint.textContent=action?("PRESS A KEY FOR "+(labels[action]||action.toUpperCase())+" · ESC TO CANCEL"):"Select a key to reassign it. Press ESC to cancel.";
});
window.addEventListener("redline-controls-updated",(event)=>{
 renderBindings((event as CustomEvent<Record<string,string>>).detail);
});
sensitivity?.addEventListener("input",()=>{const value=Number(sensitivity.value);if(sensitivityValue)sensitivityValue.textContent=value.toFixed(2)+"×";window.dispatchEvent(new CustomEvent("redline-sensitivity",{detail:value}));});
window.addEventListener("redline-sensitivity-updated",(event)=>{const value=(event as CustomEvent<number>).detail;if(sensitivity)sensitivity.value=String(value);if(sensitivityValue)sensitivityValue.textContent=value.toFixed(2)+"×";});
document.querySelectorAll<HTMLButtonElement>("[data-camera]").forEach(button=>button.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("redline-set-camera",{detail:button.dataset.camera}))));
window.addEventListener("redline-camera-mode",(event)=>{const mode=(event as CustomEvent<string>).detail;if(camera)camera.textContent=mode;document.querySelectorAll("[data-camera]").forEach(button=>button.classList.toggle("selected",button.getAttribute("data-camera")===mode));});
el("reset-controls")?.addEventListener("click",()=>window.dispatchEvent(new Event("redline-reset-controls")));
window.addEventListener("redline-telemetry",(event)=>{
 const d=(event as CustomEvent<{speed:number;camera:string;rpm:number;gear:number;engine:boolean;lights:boolean;bindings:Record<string,string>;sensitivity:number}>).detail;
 if(speed)speed.textContent=Math.round(d.speed).toString().padStart(3,"0");
 if(camera)camera.textContent=d.camera;
 if(rpm)rpm.textContent=Math.round(d.rpm).toString().padStart(4,"0");
 if(gear)gear.textContent=String(d.gear);
 if(rpmFill)(rpmFill as HTMLElement).style.width=Math.min(100,d.rpm/8000*100)+"%";
 el("engine-indicator")?.classList.toggle("on",d.engine);el("light-indicator")?.classList.toggle("on",d.lights);
 if(d.bindings)renderBindings({...d.bindings});
 if(typeof d.sensitivity==="number"&&sensitivity&&document.activeElement!==sensitivity){sensitivity.value=String(d.sensitivity);if(sensitivityValue)sensitivityValue.textContent=d.sensitivity.toFixed(2)+"×";}
});
canvas.addEventListener("pointerdown",()=>canvas.focus({preventScroll:true}));
const game=new Game(canvas);
game.start().then(()=>{status.textContent="SYSTEMS ONLINE · AURELIA REGION";status.classList.add("status-ready");})
.catch((error:unknown)=>{console.error("REDLINE startup failed:",error);status.textContent="STARTUP ERROR · CHECK CONSOLE";status.classList.add("status-error");});
