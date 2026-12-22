export type CameraMode = "CHASE" | "HOOD" | "COCKPIT" | "CINEMATIC" | "ORBIT";
export type VehicleFunctions = { hood:boolean; trunk:boolean; lights:boolean; doors:boolean; engine:boolean };
export type DriveAction = "throttle" | "reverse" | "steerLeft" | "steerRight" | "brake" | "handbrake" | "camera";
type Bindings = Record<DriveAction,string>;
const DEFAULT_BINDINGS:Bindings={throttle:"w",reverse:"s",steerLeft:"a",steerRight:"d",brake:"arrowdown",handbrake:" ",camera:"c"};
export class InputController {
 private readonly pressed=new Set<string>(); private dragActive=false; private lastX=0; private lastY=0; private pendingBind:DriveAction|null=null; private sensitivity=1; private bindings:Bindings={...DEFAULT_BINDINGS};
 orbitDeltaX=0; orbitDeltaY=0; zoomDelta=0; private lastInteraction=performance.now();
 get idleSeconds():number{return (performance.now()-this.lastInteraction)/1000;} get mouseSensitivity():number{return this.sensitivity;} get controlBindings():Readonly<Bindings>{return this.bindings;}
 cameraMode:CameraMode="CHASE"; readonly functions:VehicleFunctions={hood:false,trunk:false,lights:false,doors:false,engine:true};
 private readonly modes:CameraMode[]=["CHASE","HOOD","COCKPIT","CINEMATIC","ORBIT"];
 constructor(){
  try{const saved=JSON.parse(localStorage.getItem("redline-controls")||"{}") as {bindings?:Partial<Bindings>;sensitivity?:number};this.bindings={...DEFAULT_BINDINGS,...saved.bindings};if(typeof saved.sensitivity==="number")this.sensitivity=clamp(saved.sensitivity,.35,2.5);}catch{}
  window.addEventListener("keydown",this.onKeyDown,{passive:false});window.addEventListener("keyup",this.onKeyUp);window.addEventListener("blur",this.clear);
  window.addEventListener("pointerdown",this.onPointerDown);window.addEventListener("pointerup",this.onPointerUp);window.addEventListener("pointercancel",this.onPointerUp);
  window.addEventListener("pointermove",this.onPointerMove);window.addEventListener("wheel",this.onWheel,{passive:true});window.addEventListener("contextmenu",this.onContextMenu);
  window.addEventListener("redline-rebind",this.onRebindRequest as EventListener);window.addEventListener("redline-sensitivity",this.onSensitivity as EventListener);
  window.addEventListener("redline-set-camera",this.onSetCamera as EventListener);window.addEventListener("redline-reset-controls",this.onResetControls);
 }
 isDown(...keys:string[]):boolean{return keys.some(k=>this.pressed.has(k));} actionDown(action:DriveAction):boolean{return this.isDown(this.bindings[action]);}
 consumePointerDeltas():{x:number;y:number;zoom:number}{const v={x:this.orbitDeltaX,y:this.orbitDeltaY,zoom:this.zoomDelta};this.orbitDeltaX=0;this.orbitDeltaY=0;this.zoomDelta=0;return v;}
 dispose():void{
  window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);window.removeEventListener("blur",this.clear);
  window.removeEventListener("pointerdown",this.onPointerDown);window.removeEventListener("pointerup",this.onPointerUp);window.removeEventListener("pointercancel",this.onPointerUp);
  window.removeEventListener("pointermove",this.onPointerMove);window.removeEventListener("wheel",this.onWheel);window.removeEventListener("contextmenu",this.onContextMenu);
  window.removeEventListener("redline-rebind",this.onRebindRequest as EventListener);window.removeEventListener("redline-sensitivity",this.onSensitivity as EventListener);
  window.removeEventListener("redline-set-camera",this.onSetCamera as EventListener);window.removeEventListener("redline-reset-controls",this.onResetControls);
 }
 private saveSettings():void{localStorage.setItem("redline-controls",JSON.stringify({bindings:this.bindings,sensitivity:this.sensitivity}));}
 private readonly onRebindRequest=(event:CustomEvent<DriveAction>):void=>{this.pendingBind=event.detail;window.dispatchEvent(new CustomEvent("redline-rebind-state",{detail:event.detail}));};
 private readonly onSensitivity=(event:CustomEvent<number>):void=>{this.sensitivity=clamp(event.detail,.35,2.5);this.saveSettings();};
 private readonly onSetCamera=(event:CustomEvent<CameraMode>):void=>{if(this.modes.includes(event.detail)){this.cameraMode=event.detail;window.dispatchEvent(new CustomEvent("redline-camera-mode",{detail:this.cameraMode}));}};
 private readonly onResetControls=():void=>{this.bindings={...DEFAULT_BINDINGS};this.sensitivity=1;this.saveSettings();window.dispatchEvent(new CustomEvent("redline-controls-updated",{detail:{...this.bindings}}));window.dispatchEvent(new CustomEvent("redline-sensitivity-updated",{detail:1}));};
 private cycleCamera():void{const next=(this.modes.indexOf(this.cameraMode)+1)%this.modes.length;this.cameraMode=this.modes[next];window.dispatchEvent(new CustomEvent("redline-camera-mode",{detail:this.cameraMode}));}
 private toggleFunction(key:string):void{const map:Record<string,keyof VehicleFunctions>={"1":"hood","2":"trunk","3":"lights","4":"doors","5":"engine"};const fn=map[key];if(!fn)return;this.functions[fn]=!this.functions[fn];window.dispatchEvent(new CustomEvent("redline-car-function",{detail:{name:fn,active:this.functions[fn]}}));}
 private readonly onKeyDown=(e:KeyboardEvent):void=>{
  const key=e.key.toLowerCase();
  if(this.pendingBind){if(key==="escape"){this.pendingBind=null;window.dispatchEvent(new CustomEvent("redline-rebind-state",{detail:null}));return;}
   const action=this.pendingBind;this.bindings[action]=key;this.pendingBind=null;this.pressed.clear();this.saveSettings();
   window.dispatchEvent(new CustomEvent("redline-controls-updated",{detail:{...this.bindings}}));window.dispatchEvent(new CustomEvent("redline-rebind-state",{detail:null}));e.preventDefault();return;}
  if(Object.values(this.bindings).includes(key)||["arrowup","arrowdown","arrowleft","arrowright","c","1","2","3","4","5"].includes(key))e.preventDefault();
  this.lastInteraction=performance.now();this.pressed.add(key);if(e.repeat)return;
  if(key===this.bindings.camera)this.cycleCamera();else if(key>="1"&&key<="5")this.toggleFunction(key);
 };
 private readonly onKeyUp=(e:KeyboardEvent):void=>{this.pressed.delete(e.key.toLowerCase());};
 private readonly clear=():void=>{this.pressed.clear();this.dragActive=false;};
 private readonly onPointerDown=(e:PointerEvent):void=>{const canvas=document.getElementById("game-canvas");if(e.button!==2&&!(e.button===0&&e.target===canvas))return;this.dragActive=true;this.lastInteraction=performance.now();this.lastX=e.clientX;this.lastY=e.clientY;if(e.button===2)e.preventDefault();};
 private readonly onPointerUp=():void=>{this.dragActive=false;};
 private readonly onPointerMove=(e:PointerEvent):void=>{if(!this.dragActive)return;this.lastInteraction=performance.now();this.orbitDeltaX+=(e.clientX-this.lastX)*this.sensitivity;this.orbitDeltaY+=(e.clientY-this.lastY)*this.sensitivity;this.lastX=e.clientX;this.lastY=e.clientY;};
 private readonly onWheel=(e:WheelEvent):void=>{if((e.target as HTMLElement|null)?.closest("#control-center"))return;this.lastInteraction=performance.now();this.zoomDelta+=e.deltaY;};
 private readonly onContextMenu=(e:MouseEvent):void=>{if(this.dragActive)e.preventDefault();};
}
function clamp(value:number,min:number,max:number):number{return Math.max(min,Math.min(max,value));}
