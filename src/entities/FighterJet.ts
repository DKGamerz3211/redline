import * as THREE from "three";
export class FighterJet {
 readonly root=new THREE.Group();readonly airframe=new THREE.Group();
 readonly leftAileron=new THREE.Group();readonly rightAileron=new THREE.Group();
 readonly leftElevator=new THREE.Group();readonly rightElevator=new THREE.Group();readonly rudderL=new THREE.Group();readonly rudderR=new THREE.Group();
 readonly airbrake=new THREE.Group();readonly flames:THREE.Mesh[]=[];readonly contrails:THREE.Mesh[]=[];
 constructor(){
  this.root.add(this.airframe);
  const hull=new THREE.MeshStandardMaterial({color:"#596874",metalness:.68,roughness:.3}),edge=new THREE.MeshStandardMaterial({color:"#1d2931",metalness:.45,roughness:.4}),glass=new THREE.MeshPhysicalMaterial({color:"#153d54",metalness:.25,roughness:.1,transparent:true,opacity:.76,clearcoat:1});
  const add=(g:THREE.BufferGeometry,m:THREE.Material,p:THREE.Object3D=this.airframe)=>{const o=new THREE.Mesh(g,m);p.add(o);return o;};
  const body=add(new THREE.CylinderGeometry(1.12,1.35,15,20,1),hull);body.rotation.x=Math.PI/2;
  const nose=add(new THREE.ConeGeometry(1.12,5,20),hull);nose.rotation.x=-Math.PI/2;nose.position.z=-9.8;
  const canopy=add(new THREE.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI/2),glass);canopy.scale.set(1.05,1.05,2.7);canopy.rotation.x=Math.PI/2;canopy.position.set(0,1.35,-3);
  for(const side of [-1,1]){
   const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(side*2.1,1.5);shape.lineTo(side*8.5,5.2);shape.lineTo(side*8,2.8);shape.lineTo(side*3.4,-2.7);shape.lineTo(0,-3.5);
   const wing=add(new THREE.ShapeGeometry(shape),hull);wing.rotation.x=-Math.PI/2;wing.position.y=-.18;
   const intake=add(new THREE.BoxGeometry(1.15,1.05,2),edge);intake.position.set(side*.92,-.12,1.5);intake.rotation.y=side*.13;
   const engine=add(new THREE.CylinderGeometry(.5,.68,5.7,16),edge);engine.rotation.x=Math.PI/2;engine.position.set(side*.88,-.25,5.3);
   const nozzle=add(new THREE.CylinderGeometry(.46,.56,.75,16),hull);nozzle.rotation.x=Math.PI/2;nozzle.position.set(side*.88,-.25,8.35);
   const flame=add(new THREE.ConeGeometry(.42,3.8,12),new THREE.MeshBasicMaterial({color:"#ff9b42",transparent:true,opacity:.1}));flame.rotation.x=Math.PI/2;flame.position.set(side*.88,-.25,10.4);this.flames.push(flame);
   const fin=add(new THREE.BoxGeometry(.2,3,3.3),hull);fin.position.set(side*.82,1.35,5.2);fin.rotation.z=side*-.16;
   const a=side<0?this.leftAileron:this.rightAileron;a.position.set(side*5.1,-.16,2);this.airframe.add(a);add(new THREE.BoxGeometry(3,.13,1.2),edge,a);
   const e=side<0?this.leftElevator:this.rightElevator;e.position.set(side*1.2,.12,6);this.airframe.add(e);add(new THREE.BoxGeometry(2.5,.14,1.2),hull,e);
   const trail=add(new THREE.CylinderGeometry(.08,.08,1,5),new THREE.MeshBasicMaterial({color:"#d7efff",transparent:true,opacity:0,depthWrite:false}),this.root);trail.rotation.x=Math.PI/2;trail.position.set(side*8.1,0,1);this.contrails.push(trail);
   const rudder=side<0?this.rudderL:this.rudderR;rudder.position.set(side*.84,2.1,5.4);this.airframe.add(rudder);add(new THREE.BoxGeometry(.14,1.5,1.6),edge,rudder);
  }
  this.airbrake.position.set(0,1.1,3);this.airframe.add(this.airbrake);add(new THREE.BoxGeometry(1.7,.13,1.5),edge,this.airbrake);
  const tail=add(new THREE.BoxGeometry(3.8,.18,2.3),hull);tail.position.set(0,.1,5.8);
 }
 update(input:{pitch:number;roll:number;yaw:number;throttle:number;brake:boolean;g:number;speed:number}){
  this.leftAileron.rotation.z=input.roll*.24;this.rightAileron.rotation.z=-input.roll*.24;
  this.leftElevator.rotation.x=input.pitch*.18;this.rightElevator.rotation.x=input.pitch*.18;
  this.rudderL.rotation.y=input.yaw*.2;this.rudderR.rotation.y=input.yaw*.2;this.airbrake.rotation.x=input.brake?-.75:0;
  for(const f of this.flames){f.scale.y=.35+input.throttle*1.4+Math.sin(performance.now()*.03)*.05;(f.material as THREE.MeshBasicMaterial).opacity=.08+input.throttle*.72;}
  const visible=input.speed>175&&Math.abs(input.g)>2.2;
  for(const t of this.contrails){(t.material as THREE.MeshBasicMaterial).opacity=visible ? .35 : 0;t.scale.y=visible?Math.min(18,input.speed*.045):.01;}
 }
}