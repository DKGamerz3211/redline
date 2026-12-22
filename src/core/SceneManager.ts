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
  private cameraYaw=Math.PI*.25;
  private cameraPitch=.24;
  private cameraDistance=11;
  private readonly cameraTarget=new THREE.Vector3();
  private readonly desiredCameraPosition=new THREE.Vector3();

  async initialize():Promise<void>{
    this.scene.background=new THREE.Color("#9eabb8");
    this.scene.fog=new THREE.Fog("#9eabb8",1800,6800);
    this.scene.add(new THREE.HemisphereLight("#dceaff","#39404a",2.1));
    const sun=new THREE.DirectionalLight("#fff1dc",3.2);
    sun.position.set(-350,550,250);
    // Renderer uses static contact shadows, so no dynamic shadow-map cost.
    sun.castShadow=false;
    this.scene.add(sun);
    this.scene.add(this.map.root);
    this.vehicle.root.position.set(0,this.map.heightAt(0,0),0);
    this.scene.add(this.vehicle.root);
    this.updateCamera(1);
  }

  update(dt:number):void{
    this.vehicle.update(dt,this.input,(x,z)=>this.map.heightAt(x,z),(position,radius)=>this.map.resolveCollision(position,radius));
    this.updateCamera(dt);
    window.dispatchEvent(new CustomEvent("redline-telemetry",{detail:{speed:this.vehicle.currentSpeed,camera:this.input.cameraMode}}));
  }

  private updateCamera(dt:number):void{
    const pointer=this.input.consumePointerDeltas();
    this.cameraYaw-=pointer.x*.004;
    this.cameraPitch=THREE.MathUtils.clamp(this.cameraPitch+pointer.y*.003,-.15,1.15);
    this.cameraDistance=THREE.MathUtils.clamp(this.cameraDistance+pointer.zoom*.012,4,38);
    const p=this.vehicle.root.position;
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(this.vehicle.root.quaternion);
    if(this.input.cameraMode==="HOOD"){
      this.camera.position.copy(p).add(new THREE.Vector3(0,1.55,0)).addScaledVector(forward,-.65);
      this.cameraTarget.copy(p).addScaledVector(forward,18).add(new THREE.Vector3(0,1.2,0));
    }else if(this.input.cameraMode==="COCKPIT"){
      this.camera.position.copy(p).add(new THREE.Vector3(0,1.38,0)).addScaledVector(forward,.15);
      this.cameraTarget.copy(p).addScaledVector(forward,22).add(new THREE.Vector3(0,1.25,0));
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