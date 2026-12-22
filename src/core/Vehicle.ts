import * as THREE from "three";
import type { InputController } from "./Controls";

type Wheel = { pivot: THREE.Group; front: boolean };

export class Vehicle {
  readonly root = new THREE.Group();
  private readonly wheels: Wheel[] = [];
  private speed = 0;
  private steering = 0;
  private readonly shadow: THREE.Mesh;
  private readonly brakeLights: THREE.MeshStandardMaterial;

  constructor() {
    this.root.name="REDLINE prototype vehicle";
    const paint=new THREE.MeshPhysicalMaterial({color:"#c8102e",metalness:.72,roughness:.24,clearcoat:1,clearcoatRoughness:.12});
    const dark=new THREE.MeshStandardMaterial({color:"#171b20",metalness:.65,roughness:.34});
    const glass=new THREE.MeshPhysicalMaterial({color:"#182936",metalness:.25,roughness:.12,transparent:true,opacity:.9,clearcoat:1});
    const rubber=new THREE.MeshStandardMaterial({color:"#101114",roughness:.94});
    const alloy=new THREE.MeshStandardMaterial({color:"#aeb8c2",metalness:.92,roughness:.22});
    const head=new THREE.MeshStandardMaterial({color:"#e8f4ff",emissive:"#b9dfff",emissiveIntensity:1.8});
    this.brakeLights=new THREE.MeshStandardMaterial({color:"#8e0718",emissive:"#ff102d",emissiveIntensity:1.4});
    this.addBox("chassis",[1.92,.42,4.25],[0,.58,0],paint);
    this.addBox("hood",[1.88,.22,1.12],[0,.86,-1.48],paint);
    this.addBox("front bumper",[1.96,.22,.18],[0,.43,-2.13],dark);
    this.addBox("rear bumper",[1.96,.22,.18],[0,.43,2.13],dark);
    this.addBox("roof",[1.52,.16,1.62],[0,1.68,.08],paint);
    this.addBox("cabin",[1.55,.78,1.88],[0,1.28,.05],glass);
    for(const x of [-.78,.78]){
      this.addBox("A pillar",[.09,.76,.12],[x,1.29,-.73],dark,.22);
      this.addBox("C pillar",[.1,.72,.13],[x,1.27,.83],dark,-.2);
      this.addBox("side skirt",[.1,.18,2.8],[x*1.18,.43,.05],dark);
      this.addBox("side mirror",[.2,.13,.24],[x*1.22,1.2,-.72],paint);
    }
    this.addBox("front splitter",[2.02,.06,.32],[0,.29,-2.15],dark);
    this.addBox("rear diffuser",[1.65,.12,.34],[0,.3,2.1],dark);
    this.addBox("rear spoiler",[1.72,.08,.28],[0,1.42,1.92],dark);
    for(const x of [-.62,.62]){
      this.addBox("spoiler support",[.08,.28,.08],[x,1.28,1.88],alloy);
      this.addBox("headlight",[.48,.1,.08],[x,.82,-2.13],head);
      const tail=this.addBox("tail light",[.52,.12,.08],[x,.82,2.13],this.brakeLights);tail.material=this.brakeLights;
      this.addBox("hood vent",[.28,.025,.42],[x*.72,.985,-1.48],dark);
    }
    for(const x of [-.98,.98]) for(const z of [-1.38,1.38]){
      const pivot=new THREE.Group();pivot.position.set(x,.43,z);pivot.name=z<0?"front steering knuckle":"rear wheel mount";this.root.add(pivot);
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(.41,.41,.28,32),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;pivot.add(tire);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.255,.255,.295,24),alloy);rim.rotation.z=Math.PI/2;pivot.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.31,16),dark);hub.rotation.z=Math.PI/2;pivot.add(hub);
      for(let i=0;i<10;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.035,.36,.045),alloy);spoke.rotation.x=Math.PI*2*i/10;pivot.add(spoke);}
      this.wheels.push({pivot,front:z<0});
    }
    const shadowMat=new THREE.MeshBasicMaterial({color:"#10151b",transparent:true,opacity:.32,depthWrite:false});
    this.shadow=new THREE.Mesh(new THREE.CircleGeometry(1,32),shadowMat);
    this.shadow.rotation.x=-Math.PI/2;this.shadow.position.set(0,.035,0);this.shadow.scale.set(1.7,2.65,1);this.root.add(this.shadow);
    this.root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  }

  private addBox(name:string,size:[number,number,number],position:[number,number,number],material:THREE.Material,rotationX=0):THREE.Mesh{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material);mesh.name=name;mesh.position.set(...position);mesh.rotation.x=rotationX;mesh.castShadow=true;mesh.receiveShadow=true;this.root.add(mesh);return mesh;
  }

  get currentSpeed():number{return Math.abs(this.speed)*3.6;}

  update(dt:number,input:InputController,groundHeight:(x:number,z:number)=>number,collide:(position:THREE.Vector3,radius:number)=>boolean):void{
    const throttle=input.isDown("w","arrowup")?1:0,reverse=input.isDown("s","arrowdown")?1:0;
    const brake=input.isDown(" ","arrowdown")&&this.speed>0,handbrake=input.isDown(" ");
    const steer=(input.isDown("a","arrowleft")?1:0)-(input.isDown("d","arrowright")?1:0);
    const accel=24,serviceBrake=42;
    if(throttle)this.speed+=accel*dt;
    if(reverse)this.speed-=accel*.72*dt;
    if(brake)this.speed=Math.max(0,this.speed-serviceBrake*dt);
    if(handbrake&&!brake)this.speed*=Math.max(0,1-3.2*dt);
    if(!throttle&&!reverse&&!brake&&!handbrake)this.speed*=Math.max(0,1-.16*dt);
    this.speed=THREE.MathUtils.clamp(this.speed,-18,78);
    const maxSteer=THREE.MathUtils.lerp(.56,.16,THREE.MathUtils.clamp(Math.abs(this.speed)/65,0,1));
    this.steering=THREE.MathUtils.damp(this.steering,steer*maxSteer,12,dt);
    const yawRate=(this.speed/3.1)*Math.tan(this.steering);
    this.root.rotation.y+=yawRate*dt;
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(this.root.quaternion);
    const next=this.root.position.clone().addScaledVector(forward,this.speed*dt);
    next.y=groundHeight(next.x,next.z);
    if(collide(next,1.22)){this.speed*=-.12;}else this.root.position.copy(next);
    this.root.position.y=groundHeight(this.root.position.x,this.root.position.z);
    const spin=this.speed*dt/.41;
    for(const wheel of this.wheels){
      wheel.pivot.rotation.x-=spin;
      wheel.pivot.rotation.y=wheel.front?this.steering:0;
    }
    this.brakeLights.emissiveIntensity=brake||handbrake?3.2:1.4;
  }
}
