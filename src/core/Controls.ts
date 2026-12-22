export type CameraMode = "CHASE" | "HOOD" | "COCKPIT" | "CINEMATIC" | "ORBIT";
export type VehicleFunctions = { hood:boolean; trunk:boolean; lights:boolean; doors:boolean; engine:boolean };

export class InputController {
  private readonly pressed=new Set<string>();
  private dragActive=false; private lastX=0; private lastY=0;
  orbitDeltaX=0; orbitDeltaY=0; zoomDelta=0;\n  private lastInteraction=performance.now();\n  get idleSeconds():number{return (performance.now()-this.lastInteraction)/1000;}
  cameraMode:CameraMode="CHASE";
  readonly functions:VehicleFunctions={hood:false,trunk:false,lights:false,doors:false,engine:true};
  private readonly modes:CameraMode[]=["CHASE","HOOD","COCKPIT","CINEMATIC","ORBIT"];
  constructor(){
    window.addEventListener("keydown",this.onKeyDown,{passive:false});
    window.addEventListener("keyup",this.onKeyUp);
    window.addEventListener("blur",this.clear);
    window.addEventListener("pointerdown",this.onPointerDown);
    window.addEventListener("pointerup",this.onPointerUp);
    window.addEventListener("pointercancel",this.onPointerUp);
    window.addEventListener("pointermove",this.onPointerMove);
    window.addEventListener("wheel",this.onWheel,{passive:true});
    window.addEventListener("contextmenu",this.onContextMenu);
  }
  isDown(...keys:string[]):boolean{return keys.some(k=>this.pressed.has(k));}
  consumePointerDeltas():{x:number;y:number;zoom:number}{const v={x:this.orbitDeltaX,y:this.orbitDeltaY,zoom:this.zoomDelta};this.orbitDeltaX=0;this.orbitDeltaY=0;this.zoomDelta=0;return v;}
  dispose():void{
    window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);
    window.removeEventListener("blur",this.clear);window.removeEventListener("pointerdown",this.onPointerDown);
    window.removeEventListener("pointerup",this.onPointerUp);window.removeEventListener("pointercancel",this.onPointerUp);
    window.removeEventListener("pointermove",this.onPointerMove);window.removeEventListener("wheel",this.onWheel);
    window.removeEventListener("contextmenu",this.onContextMenu);
  }
  private cycleCamera():void{
    const next=(this.modes.indexOf(this.cameraMode)+1)%this.modes.length;
    this.cameraMode=this.modes[next];
    window.dispatchEvent(new CustomEvent("redline-camera-mode",{detail:this.cameraMode}));
  }
  private toggleFunction(key:string):void{
    const map:Record<string,keyof VehicleFunctions>={"1":"hood","2":"trunk","3":"lights","4":"doors","5":"engine"};
    const fn=map[key];if(!fn)return;
    this.functions[fn]=!this.functions[fn];
    window.dispatchEvent(new CustomEvent("redline-car-function",{detail:{name:fn,active:this.functions[fn]}}));
  }
  private readonly onKeyDown=(e:KeyboardEvent):void=>{
    const key=e.key.toLowerCase();
    if(["w","a","s","d"," ","arrowup","arrowdown","arrowleft","arrowright","c","1","2","3","4","5"].includes(key))e.preventDefault();
    this.lastInteraction=performance.now();\n    this.pressed.add(key);
    if(e.repeat)return;
    if(key==="c")this.cycleCamera();
    else if(key>="1"&&key<="5")this.toggleFunction(key);
  };
  private readonly onKeyUp=(e:KeyboardEvent):void=>{this.pressed.delete(e.key.toLowerCase());};
  private readonly clear=():void=>{this.pressed.clear();this.dragActive=false;};
  private readonly onPointerDown=(e:PointerEvent):void=>{
    const canvas=document.getElementById("game-canvas");
    if(e.button!==2 && !(e.button===0 && e.target===canvas))return;
    this.dragActive=true;this.lastInteraction=performance.now();this.lastX=e.clientX;this.lastY=e.clientY;
    if(e.button===2)e.preventDefault();
  };
  private readonly onPointerUp=():void=>{this.dragActive=false;};
  private readonly onPointerMove=(e:PointerEvent):void=>{
    if(!this.dragActive)return;
    this.lastInteraction=performance.now();\n    this.orbitDeltaX+=e.clientX-this.lastX;this.orbitDeltaY+=e.clientY-this.lastY;
    this.lastX=e.clientX;this.lastY=e.clientY;
  };
  private readonly onWheel=(e:WheelEvent):void=>{this.lastInteraction=performance.now();this.zoomDelta+=e.deltaY;};
  private readonly onContextMenu=(e:MouseEvent):void=>{if(this.dragActive)e.preventDefault();};
}