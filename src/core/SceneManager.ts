import * as THREE from "three";
import { MapWorld } from "./MapWorld";
import { Vehicle } from "./Vehicle";
import { InputController } from "./Controls";

export class SceneManager {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(65,1,.1,9000);
  private readonly vehicle=new Vehicle();
  private readonly map=new MapWorld();
  private readonly input=new InputController();
  private cameraYaw=0;
  private cameraPitch=.16;
  private cameraDistance=13;
  private readonly cameraTarget=new THREE.Vector3();
  private readonly desiredCameraPosition=new THREE.Vector3();
  private readonly defaultYaw=0;
  private readonly defaultPitch=.16;
  private readonly defaultDistance=13;

  async initialize():Promise<void>{
    this.scene.background=new THREE.Color("#91a8bd");
    this.scene.fog=new THREE.FogExp2("#a9b9c4",0.000105);
    this.scene.add(new THREE.HemisphereLight("#dceaff","#465342",2.6));
    const sun=new THREE.DirectionalLight("#fff0d7",3.8);
    sun.position.set(-350,550,250);
    sun.castShadow=false;
    this.scene.add(sun);
    this.scene.add(this.map.root);
    // Match the wheel's resting center to the terrain at spawn.
    this.vehicle.root.position.set(0,this.map.heightAt(0,0)-.06,0);
    this.scene.add(this.vehicle.root);
    this.updateCamera(1);
  }

  update(dt:number):void{
    this.vehicle.update(dt,this.input,(x,z)=>this.map.heightAt(x,z),(position,yaw,halfWidth,halfLength)=>this.map.resolveCollision(position,yaw,halfWidth,halfLength));
    this.updateCamera(dt);
    window.dispatchEvent(new CustomEvent("redline-telemetry",{detail:{speed:this.vehicle.currentSpeed,camera:this.input.cameraMode,rpm:this.vehicle.currentRpm,gear:this.vehicle.currentGear,engine:this.input.functions.engine,lights:this.input.functions.lights,bindings:this.input.controlBindings,sensitivity:this.input.mouseSensitivity}}));
  }

  private updateCamera(dt:number):void{
    const pointer=this.input.consumePointerDeltas();
    this.cameraYaw-=pointer.x*.003;
    this.cameraPitch=THREE.MathUtils.clamp(this.cameraPitch+pointer.y*.002,-.12,.9);
    this.cameraDistance=THREE.MathUtils.clamp(this.cameraDistance+pointer.zoom*.012,4,38);
    if(this.input.idleSeconds>4 && (this.input.cameraMode==="CHASE"||this.input.cameraMode==="ORBIT")){
      this.cameraYaw=THREE.MathUtils.damp(this.cameraYaw,this.defaultYaw,1.35,dt);
      this.cameraPitch=THREE.MathUtils.damp(this.cameraPitch,this.defaultPitch,1.35,dt);
      this.cameraDistance=THREE.MathUtils.damp(this.cameraDistance,this.defaultDistance,1.35,dt);
    }
    const p=this.vehicle.root.position;
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(this.vehicle.root.quaternion);
    if(this.input.cameraMode==="HOOD"){
      this.camera.position.copy(p).add(new THREE.Vector3(0,2.25,0)).addScaledVector(forward,-1.15);
      this.cameraTarget.copy(p).addScaledVector(forward,28).add(new THREE.Vector3(0,1.5,0));
    }else if(this.input.cameraMode==="COCKPIT"){
      this.camera.position.copy(p).add(new THREE.Vector3(0,1.72,0)).addScaledVector(forward,.72);
      this.cameraTarget.copy(p).addScaledVector(forward,32).add(new THREE.Vector3(0,1.7,0));
    }else{
      const cinematic=this.input.cameraMode==="CINEMATIC";
      const freeOrbit=this.input.cameraMode==="ORBIT";
      const distance=(cinematic?this.cameraDistance*1.65:this.cameraDistance)*(freeOrbit?1.35:1);
      const yaw=cinematic?this.cameraYaw+Math.sin(performance.now()*.00018)*.32:this.cameraYaw;
      const offset=new THREE.Vector3(Math.sin(yaw)*Math.cos(this.cameraPitch)*distance,
        Math.sin(this.cameraPitch)*distance+2.2,Math.cos(yaw)*Math.cos(this.cameraPitch)*distance);
      this.desiredCameraPosition.copy(p).add(offset);
      this.camera.position.lerp(this.desiredCameraPosition,1-Math.exp(-7*dt));
      this.cameraTarget.copy(p).add(new THREE.Vector3(0,.8,0));
    }
    this.camera.lookAt(this.cameraTarget);
  }

  resize(aspect:number):void{this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
  dispose():void{
    this.input.dispose();
    this.scene.traverse(o=>{
      if(o instanceof THREE.Mesh){
        o.geometry.dispose();
        const materials=Array.isArray(o.material)?o.material:[o.material];
        materials.forEach(m=>m.dispose());
      }
    });
  }
}