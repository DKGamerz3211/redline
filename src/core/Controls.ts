export type CameraMode = "CHASE" | "HOOD" | "COCKPIT" | "CINEMATIC" | "ORBIT";

export class InputController {
  private readonly pressed=new Set<string>();
  private dragActive=false; private lastX=0; private lastY=0;
  orbitDeltaX=0; orbitDeltaY=0; zoomDelta=0;
  cameraMode:CameraMode="CHASE";
  constructor(){
    window.addEventListener("keydown",this.onKeyDown,{passive:false});
    window.addEventListener("keyup",this.onKeyUp);
    window.addEventListener("blur",this.clear);
    window.addEventListener("pointerdown",this.onPointerDown);
    window.addEventListener("pointerup",this.onPointerUp);
    window.addEventListener("pointercancel",this.onPointerUp);
    window.addEventListener("pointermove",this.onPointerMove);
    window.addEventListener("wheel",this.onWheel,{passive:true});
  }
  isDown(...keys:string[]):boolean{return keys.some(k=>this.pressed.has(k));}
  consumePointerDeltas():{x:number;y:number;zoom:number}{const v={x:this.orbitDeltaX,y:this.orbitDeltaY,zoom:this.zoomDelta};this.orbitDeltaX=0;this.orbitDeltaY=0;this.zoomDelta=0;return v;}
  dispose():void{
    window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);
    window.removeEventListener("blur",this.clear);window.removeEventListener("pointerdown",this.onPointerDown);
    window.removeEventListener("pointerup",this.onPointerUp);window.removeEventListener("pointercancel",this.onPointerUp);
    window.removeEventListener("pointermove",this.onPointerMove);window.removeEventListener("wheel",this.onWheel);
  }
  private readonly onKeyDown=(e:KeyboardEvent):void=>{
    const key=e.key.toLowerCase();
    if(["w","a","s","d"," ","arrowup","arrowdown","arrowleft","arrowright"].includes(key))e.preventDefault();
    this.pressed.add(key);
    if(!e.repeat&&key>="1"&&key<="5"){
      const modes:CameraMode[]=["CHASE","HOOD","COCKPIT","CINEMATIC","ORBIT"];
      this.cameraMode=modes[Number(key)-1];
      window.dispatchEvent(new CustomEvent("redline-camera-mode",{detail:this.cameraMode}));
    }
  };
  private readonly onKeyUp=(e:KeyboardEvent):void=>{this.pressed.delete(e.key.toLowerCase());};
  private readonly clear=():void=>{this.pressed.clear();this.dragActive=false;};
  private readonly onPointerDown=(e:PointerEvent):void=>{if(e.button!==0)return;this.dragActive=true;this.lastX=e.clientX;this.lastY=e.clientY;};
  private readonly onPointerUp=():void=>{this.dragActive=false;};
  private readonly onPointerMove=(e:PointerEvent):void=>{if(!this.dragActive)return;this.orbitDeltaX+=e.clientX-this.lastX;this.orbitDeltaY+=e.clientY-this.lastY;this.lastX=e.clientX;this.lastY=e.clientY;};
  private readonly onWheel=(e:WheelEvent):void=>{this.zoomDelta+=e.deltaY;};
}