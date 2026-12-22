import * as THREE from "three";
import type { InputController } from "./Controls";

type Wheel = { pivot: THREE.Group; front: boolean; x: number; z: number };

export class Vehicle {
  readonly root=new THREE.Group();
  private readonly wheels:Wheel[]=[];
  private speed=0;
  private steering=0;
  private lateralVelocity=0;
  private verticalVelocity=0;
  private readonly brakeLights:THREE.MeshStandardMaterial;
  private readonly hoodHinge=new THREE.Group();
  private readonly trunkHinge=new THREE.Group();
  private readonly doorHinges:THREE.Group[]=[];
  private readonly headlights:THREE.Mesh[]=[];
  private hoodAngle=0; private trunkAngle=0; private doorsAngle=0;
  private crashShake=0; private suspensionPitch=0; private suspensionRoll=0;
  private readonly body:THREE.Group;

  constructor(){
    this.root.name="REDLINE sports utility prototype";
    this.root.scale.setScalar(1.35);
    const paint=new THREE.MeshPhysicalMaterial({color:"#bd102b",metalness:.68,roughness:.22,clearcoat:1,clearcoatRoughness:.12});
    const dark=new THREE.MeshStandardMaterial({color:"#171b20",metalness:.62,roughness:.32});
    const glass=new THREE.MeshPhysicalMaterial({color:"#142431",metalness:.2,roughness:.1,transparent:true,opacity:.88,clearcoat:1});
    const rubber=new THREE.MeshStandardMaterial({color:"#090b0e",roughness:.96});
    const alloy=new THREE.MeshStandardMaterial({color:"#b9c5cf",metalness:.94,roughness:.2});
    const head=new THREE.MeshStandardMaterial({color:"#eaf7ff",emissive:"#c7e7ff",emissiveIntensity:2});
    this.brakeLights=new THREE.MeshStandardMaterial({color:"#8e0718",emissive:"#ff102d",emissiveIntensity:1.4});
    this.body=new THREE.Group();this.root.add(this.body);
    const box=(name:string,size:[number,number,number],pos:[number,number,number],mat:THREE.Material,parent:THREE.Group=this.body)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.name=name;m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    };
    box("lower chassis",[1.95,.38,4.35],[0,.55,0],dark);
    box("body shell",[1.94,.48,4.15],[0,.77,0],paint);
    // Visible mechanical bay and rear cargo compartment beneath the hinged panels.
    box("engine bay surround",[1.72,.12,1.02],[0,.91,-1.43],dark);
    box("engine block",[.82,.34,.78],[0,1.08,-1.48],new THREE.MeshStandardMaterial({color:"#4c5359",metalness:.72,roughness:.38}));
    box("engine intake cover",[.56,.12,.42],[0,1.28,-1.48],alloy);
    for(const x of [-.56,.56]){
      box("engine strut tower",[.18,.28,.2],[x,1.08,-1.68],alloy);
      box("engine bay hose",[.12,.1,.62],[x*.55,1.12,-1.22],new THREE.MeshStandardMaterial({color:"#101418",roughness:.8}));
    }
    box("radiator",[1.35,.24,.12],[0,.77,-2.02],alloy);
    box("trunk floor",[1.55,.12,.62],[0,.91,1.58],dark);
    box("spare wheel",[.62,.12,.62],[0,1.02,1.58],rubber);
    box("spare wheel rim",[.3,.14,.3],[0,1.1,1.58],alloy);
    // Cabin furniture: dashboard, seats, console, steering wheel and controls.
    const interior=new THREE.MeshStandardMaterial({color:"#20252a",roughness:.78});
    const seatMat=new THREE.MeshStandardMaterial({color:"#343b42",roughness:.82});
    box("dashboard",[1.48,.25,.34],[0,1.25,-.78],interior);
    box("center console",[.42,.28,1.05],[0,.98,.1],interior);
    box("instrument cluster",[.7,.2,.12],[0,1.43,-.83],dark);
    for(const x of [-.48,.48]){
      box("front seat cushion",[.62,.18,.62],[x,1.02,-.05],seatMat);
      box("front seat back",[.62,.72,.18],[x,1.38,.27],seatMat);
      box("rear seat cushion",[.62,.17,.52],[x,1.02,1.12],seatMat);
      box("rear seat back",[.62,.52,.16],[x,1.31,1.38],seatMat);
    }
    const steering=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,8,24),dark);
    steering.position.set(-.48,1.4,-.55);steering.rotation.y=.22;this.body.add(steering);
    box("steering column",[.09,.09,.35],[-.48,1.29,-.42],alloy);
    box("gear selector",[.12,.25,.12],[.2,1.18,.05],alloy);
    this.hoodHinge.position.set(0,1.0,-2.02);this.body.add(this.hoodHinge);
    box("hinged hood",[1.88,.16,1.12],[0,0,.54],paint,this.hoodHinge);
    box("hood underside insulation",[1.58,.035,.82],[0,-.095,.54],dark,this.hoodHinge);
    for(const x of [-.58,.58])box("hood underside reinforcement",[.08,.045,.88],[x,-.12,.54],alloy,this.hoodHinge);
    this.trunkHinge.position.set(0,.98,2.02);this.body.add(this.trunkHinge);
    box("hinged trunk lid",[1.82,.16,.78],[0,0,-.26],paint,this.trunkHinge);
    box("trunk underside liner",[1.5,.035,.58],[0,-.095,-.26],dark,this.trunkHinge);
    for(const x of [-.6,.6])box("trunk hinge arm",[.06,.06,.36],[x,-.12,-.42],alloy,this.trunkHinge);
    box("front bumper",[2,.22,.2],[0,.43,-2.2],dark);
    box("rear bumper",[2,.22,.2],[0,.43,2.2],dark);
    box("roof",[1.56,.16,1.62],[0,1.7,.08],paint);
    box("glass cabin",[1.59,.78,1.9],[0,1.3,.05],glass);
    for(const x of [-.79,.79]){
      box("A pillar",[.09,.78,.12],[x,1.31,-.74],dark);
      box("C pillar",[.1,.74,.13],[x,1.29,.84],dark);
      box("side skirt",[.12,.18,2.8],[x*1.18,.43,.05],dark);
      box("side mirror",[.2,.13,.24],[x*1.22,1.22,-.75],paint);
      const hinge=new THREE.Group();hinge.position.set(x,1.12,-.72);this.body.add(hinge);
      box("door outer panel",[.09,.65,1.45],[x*.045,-.13,.72],paint,hinge);
      box("door inner trim",[.055,.48,1.3],[-x*.02,-.12,.72],interior,hinge);
      box("door window",[.045,.37,1.25],[x*.045,.38,.72],glass,hinge);
      box("door handle",[.055,.055,.22],[x*.08,.12,1.22],alloy,hinge);
      box("door armrest",[.08,.08,.62],[-x*.02,-.02,.78],dark,hinge);
      this.doorHinges.push(hinge);
    }
    box("front splitter",[2.08,.07,.36],[0,.29,-2.2],dark);
    box("rear diffuser",[1.72,.13,.36],[0,.3,2.16],dark);
    box("rear spoiler",[1.76,.08,.28],[0,1.45,1.92],dark);
    for(const x of [-.64,.64]){
      box("spoiler mount",[.08,.28,.08],[x,1.3,1.88],alloy);
      this.headlights.push(box("LED headlight",[.5,.12,.09],[x,.85,-2.2],head));
      box("rear LED lamp",[.52,.13,.09],[x,.84,2.2],this.brakeLights);
      box("hood vent",[.3,.025,.42],[x*.72,1.03,-1.48],dark);
      box("front wheel arch trim",[.82,.09,.22],[x,.89,-1.38],dark);
      box("rear wheel arch trim",[.82,.09,.22],[x,.89,1.38],dark);
    }
    for(const x of [-.99,.99])for(const z of [-1.4,1.4]){
      const pivot=new THREE.Group();pivot.position.set(x,.43,z);pivot.name=z<0?"front steering knuckle":"rear wheel mount";this.root.add(pivot);
      const tire=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.3,36),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;pivot.add(tire);
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.315,28),alloy);rim.rotation.z=Math.PI/2;pivot.add(rim);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.33,20),dark);hub.rotation.z=Math.PI/2;pivot.add(hub);
      for(let i=0;i<10;i++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.035,.38,.045),alloy);spoke.rotation.x=Math.PI*2*i/10;pivot.add(spoke);}
      this.wheels.push({pivot,front:z<0,x,z});
    }
    const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color:"#10151b",transparent:true,opacity:.3,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.025,0);shadow.scale.set(1.75,2.7,1);this.root.add(shadow);
    this.root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
  }

  get currentSpeed():number{return Math.abs(this.speed)*3.6;}

  update(dt:number,input:InputController,groundHeight:(x:number,z:number)=>number,collide:(position:THREE.Vector3,radius:number)=>boolean):void{
    this.hoodAngle=THREE.MathUtils.damp(this.hoodAngle,input.functions.hood?-.92:0,5,dt);
    this.trunkAngle=THREE.MathUtils.damp(this.trunkAngle,input.functions.trunk?.85:0,5,dt);
    this.doorsAngle=THREE.MathUtils.damp(this.doorsAngle,input.functions.doors?1.02:0,5,dt);
    this.hoodHinge.rotation.x=this.hoodAngle;this.trunkHinge.rotation.x=this.trunkAngle;
    this.doorHinges.forEach((d,i)=>d.rotation.y=(i===0?-1:1)*this.doorsAngle);
    this.headlights.forEach(h=>{h.visible=input.functions.lights;});

    const throttle=input.functions.engine&&input.isDown("w","arrowup");
    const reverse=input.functions.engine&&input.isDown("s");
    const brake=input.isDown("arrowdown"),handbrake=input.isDown(" ");
    const steer=(input.isDown("a","arrowleft")?1:0)-(input.isDown("d","arrowright")?1:0);
    if(throttle)this.speed+=10.8*dt;
    if(reverse)this.speed-=6.2*dt;
    if(brake)this.speed=THREE.MathUtils.damp(this.speed,0,9,dt);
    if(handbrake)this.speed=THREE.MathUtils.damp(this.speed,0,2.4,dt);
    if(!throttle&&!reverse&&!brake&&!handbrake)this.speed=THREE.MathUtils.damp(this.speed,0,.24,dt);
    this.speed=THREE.MathUtils.clamp(this.speed,-13,62);

    const speedRatio=THREE.MathUtils.clamp(Math.abs(this.speed)/62,0,1);
    const maxAngle=THREE.MathUtils.lerp(.48,.045,speedRatio);
    this.steering=THREE.MathUtils.damp(this.steering,steer*maxAngle,3.2,dt);
    const wheelbase=3.05;
    const yawRate=(this.speed/wheelbase)*Math.tan(this.steering);
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(this.root.quaternion);
    const right=new THREE.Vector3(1,0,0).applyQuaternion(this.root.quaternion);
    const grip=handbrake?.35:5.8;
    this.lateralVelocity=THREE.MathUtils.damp(this.lateralVelocity,steer*this.speed*.018,grip,dt);
    const next=this.root.position.clone().addScaledVector(forward,this.speed*dt).addScaledVector(right,this.lateralVelocity*dt);
    const frontY=(groundHeight(next.x+right.x*.99+forward.x*1.4,next.z+right.z*.99+forward.z*1.4)+groundHeight(next.x-right.x*.99+forward.x*1.4,next.z-right.z*.99+forward.z*1.4))*.5;
    const rearY=(groundHeight(next.x+right.x*.99-forward.x*1.4,next.z+right.z*.99-forward.z*1.4)+groundHeight(next.x-right.x*.99-forward.x*1.4,next.z-right.z*.99-forward.z*1.4))*.5;
    const leftY=(groundHeight(next.x-right.x*.99,next.z-right.z*.99)+groundHeight(next.x-right.x*.99-forward.x*1.4,next.z-right.z*.99-forward.z*1.4))*.5;
    const rightY=(groundHeight(next.x+right.x*.99,next.z+right.z*.99)+groundHeight(next.x+right.x*.99-forward.x*1.4,next.z+right.z*.99-forward.z*1.4))*.5;
    const targetHeight=(frontY+rearY)*.5;
    this.verticalVelocity+=((targetHeight-this.root.position.y)*24-this.verticalVelocity*8)*dt;
    this.root.position.y+=this.verticalVelocity*dt;
    this.suspensionPitch=THREE.MathUtils.damp(this.suspensionPitch,Math.atan2(rearY-frontY,2.8),5,dt);
    this.suspensionRoll=THREE.MathUtils.damp(this.suspensionRoll,Math.atan2(leftY-rightY,2),5,dt);
    this.body.rotation.x=this.suspensionPitch;
    this.body.rotation.z=this.suspensionRoll+this.crashShake;
    this.crashShake=THREE.MathUtils.damp(this.crashShake,0,7,dt);

    const impact=collide(next,1.65);
    // Collision resolution modifies next to the nearest safe point; always apply it.
    this.root.position.x=next.x;this.root.position.z=next.z;
    if(impact){
      const impactSpeed=Math.abs(this.speed);
      this.speed=0;
      this.lateralVelocity=0;
      this.crashShake=THREE.MathUtils.clamp(impactSpeed*.012,0,.32);
      this.verticalVelocity=Math.min(this.verticalVelocity,0);
      window.dispatchEvent(new CustomEvent("redline-crash",{detail:{speed:impactSpeed*3.6}}));
    }else{
      this.root.rotation.y+=yawRate*dt;
    }
    const spin=this.speed*dt/.567;
    for(const wheel of this.wheels){
      wheel.pivot.rotation.x-=spin;
      wheel.pivot.rotation.y=wheel.front?this.steering:0;
    }
    this.brakeLights.emissiveIntensity=brake||handbrake?3.2:1.4;
  }
}