import * as THREE from "three";
export class FighterJet {
 readonly root=new THREE.Group();readonly airframe=new THREE.Group();
 private readonly hullMaterial=new THREE.MeshStandardMaterial({color:"#596874",metalness:.48,roughness:.42});
 readonly leftAileron=new THREE.Group();readonly rightAileron=new THREE.Group();
 readonly leftElevator=new THREE.Group();readonly rightElevator=new THREE.Group();readonly rudderL=new THREE.Group();readonly rudderR=new THREE.Group();
 readonly airbrake=new THREE.Group();readonly cockpit=new THREE.Group();readonly flames:THREE.Mesh[]=[];readonly contrails:THREE.Mesh[]=[];
 private readonly navLights:THREE.PointLight[]=[];
 private readonly strobe:THREE.PointLight;
 private readonly exhaustLight:THREE.PointLight;
 private readonly clock=new THREE.Clock();
 constructor(){
  this.root.add(this.airframe);this.airframe.add(this.cockpit);
  const hull=this.hullMaterial;
  const edge=new THREE.MeshStandardMaterial({color:"#17242d",metalness:.72,roughness:.32});
  const glass=new THREE.MeshPhysicalMaterial({color:"#183e56",metalness:.2,roughness:.08,transparent:true,opacity:.82,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.5});
  const add=(g:THREE.BufferGeometry,m:THREE.Material,p:THREE.Object3D=this.airframe)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
  const body=add(new THREE.CylinderGeometry(1.12,1.35,15,24,1),hull);body.rotation.x=Math.PI/2;
  const nose=add(new THREE.ConeGeometry(1.12,5,24),hull);nose.rotation.x=-Math.PI/2;nose.position.z=-9.8;
  const canopy=add(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI/2),glass);canopy.scale.set(1.05,1.05,2.7);canopy.rotation.x=Math.PI/2;canopy.position.set(0,1.35,-3);
  for(const side of [-1,1]){
   const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(side*2.1,1.5);shape.lineTo(side*8.5,5.2);shape.lineTo(side*8,2.8);shape.lineTo(side*3.4,-2.7);shape.lineTo(0,-3.5);
   const wing=add(new THREE.ShapeGeometry(shape),hull);wing.rotation.x=-Math.PI/2;wing.position.y=-.18;
   const intake=add(new THREE.BoxGeometry(1.15,1.05,2),edge);intake.position.set(side*.92,-.12,1.5);intake.rotation.y=side*.13;
   const engine=add(new THREE.CylinderGeometry(.5,.68,5.7,20),edge);engine.rotation.x=Math.PI/2;engine.position.set(side*.88,-.25,5.3);
   const nozzle=add(new THREE.CylinderGeometry(.46,.56,.75,20),hull);nozzle.rotation.x=Math.PI/2;nozzle.position.set(side*.88,-.25,8.35);
   const flame=add(new THREE.ConeGeometry(.42,3.8,16),new THREE.MeshBasicMaterial({color:"#ff8b38",transparent:true,opacity:.1,depthWrite:false}));flame.rotation.x=Math.PI/2;flame.position.set(side*.88,-.25,10.4);this.flames.push(flame);
   const fin=add(new THREE.BoxGeometry(.2,3,3.3),hull);fin.position.set(side*.82,1.35,5.2);fin.rotation.z=side*-.16;
   const a=side<0?this.leftAileron:this.rightAileron;a.position.set(side*5.1,-.16,2);this.airframe.add(a);add(new THREE.BoxGeometry(3,.13,1.2),edge,a);
   const e=side<0?this.leftElevator:this.rightElevator;e.position.set(side*1.2,.12,6);this.airframe.add(e);add(new THREE.BoxGeometry(2.5,.14,1.2),hull,e);
   const trail=add(new THREE.CylinderGeometry(.08,.08,1,6),new THREE.MeshBasicMaterial({color:"#d7efff",transparent:true,opacity:0,depthWrite:false}),this.root);trail.rotation.x=Math.PI/2;trail.position.set(side*8.1,0,1);this.contrails.push(trail);
   const rudder=side<0?this.rudderL:this.rudderR;rudder.position.set(side*.84,2.1,5.4);this.airframe.add(rudder);add(new THREE.BoxGeometry(.14,1.5,1.6),edge,rudder);
   const lamp=new THREE.PointLight(side<0?0xff3348:0x35ff8a,0,32,2);lamp.position.set(side*8.5,.1,-1);this.airframe.add(lamp);this.navLights.push(lamp);
  }

  const cockpitDark=new THREE.MeshStandardMaterial({color:"#101b25",metalness:.38,roughness:.72});
  const panelMat=new THREE.MeshStandardMaterial({color:"#263640",metalness:.42,roughness:.55});
  const screenMat=new THREE.MeshBasicMaterial({color:"#38d8c1"});
  const glassGlow=new THREE.MeshBasicMaterial({color:"#63e9d1",transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false});
  const interior=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
   const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;this.cockpit.add(mesh);return mesh;
  };
  interior(new THREE.BoxGeometry(1.75,.18,5.2),cockpitDark,0,-.82,-2.15);
  interior(new THREE.BoxGeometry(.16,1.15,4.6),cockpitDark,-.91,-.2,-2.25);
  interior(new THREE.BoxGeometry(.16,1.15,4.6),cockpitDark,.91,-.2,-2.25);
  interior(new THREE.BoxGeometry(2.05,.2,1.15),panelMat,0,.08,-4.25,-.12);
  interior(new THREE.BoxGeometry(1.92,.12,.35),cockpitDark,0,.24,-3.72,-.18);
  for(const side of [-1,1]){
   const screen=interior(new THREE.BoxGeometry(.57,.38,.035),screenMat,side*.57,.23,-4.19,-.16);
   screen.material=screenMat;
   interior(new THREE.BoxGeometry(.64,.44,.045),cockpitDark,side*.57,.23,-4.19,-.16);
   interior(new THREE.BoxGeometry(.52,.32,.012),glassGlow,side*.57,.23,-4.16,-.16);
   for(let i=0;i<4;i++)interior(new THREE.CylinderGeometry(.035,.035,.025,8),screenMat,side*.57+(i-1.5)*.13,-.05,-4.05);
  }
  interior(new THREE.CylinderGeometry(.1,.13,.72,10),cockpitDark,.05,-.42,-2.85);
  interior(new THREE.SphereGeometry(.18,10,8),edge,.05,-.08,-2.85);
  interior(new THREE.BoxGeometry(.22,.8,.22),cockpitDark,-.62,-.34,-2.15,-.18);
  interior(new THREE.BoxGeometry(.22,.8,.22),cockpitDark,.62,-.34,-2.15,-.18);
  interior(new THREE.BoxGeometry(.85,.2,1.2),cockpitDark,0,-.08,.15);
  interior(new THREE.BoxGeometry(.78,1.2,.18),cockpitDark,0,.58,.55);
  interior(new THREE.BoxGeometry(.56,.28,.22),panelMat,0,1.18,.48);
  interior(new THREE.BoxGeometry(.18,.48,.32),cockpitDark,.72,-.48,-2.7);

  this.airbrake.position.set(0,1.1,3);this.airframe.add(this.airbrake);add(new THREE.BoxGeometry(1.7,.13,1.5),edge,this.airbrake);
  const tail=add(new THREE.BoxGeometry(3.8,.18,2.3),hull);tail.position.set(0,.1,5.8);
  this.strobe=new THREE.PointLight(0xffffff,0,45,2);this.strobe.position.set(0,.3,8.4);this.airframe.add(this.strobe);
  this.exhaustLight=new THREE.PointLight(0xff762d,0,55,2);this.exhaustLight.position.set(0,-.2,10);this.airframe.add(this.exhaustLight);
 }
 setLivery(mode:"TACTICAL"|"ARCTIC"|"NIGHT"|"REDLINE"){const palette={TACTICAL:"#596874",ARCTIC:"#dfe9ee",NIGHT:"#202831",REDLINE:"#a8323b"};this.hullMaterial.color.set(palette[mode]);this.hullMaterial.roughness=mode==="NIGHT"?.58:.42;}
 update(input:{pitch:number;roll:number;yaw:number;throttle:number;brake:boolean;g:number;speed:number}){
  this.leftAileron.rotation.z=input.roll*.24;this.rightAileron.rotation.z=-input.roll*.24;
  this.leftElevator.rotation.x=input.pitch*.18;this.rightElevator.rotation.x=input.pitch*.18;
  this.rudderL.rotation.y=input.yaw*.2;this.rudderR.rotation.y=input.yaw*.2;this.airbrake.rotation.x=input.brake?-.75:0;
  const t=this.clock.elapsedTime,afterburner=THREE.MathUtils.smoothstep(input.throttle,.72,1);
  for(const f of this.flames){f.scale.y=.25+input.throttle*.95+afterburner*.85+Math.sin(t*19)*.035;(f.material as THREE.MeshBasicMaterial).opacity=.06+input.throttle*.22+afterburner*.55;}
  this.exhaustLight.intensity=afterburner*(2.5+Math.sin(t*24)*.35);
  const vapor=input.speed>155&&Math.abs(input.g)>2.1;
  for(const trail of this.contrails){(trail.material as THREE.MeshBasicMaterial).opacity=vapor?.32:0;trail.scale.y=vapor?Math.min(22,input.speed*.055):.01;}
  const blink=Math.sin(t*5)>0.35?1:0;this.navLights.forEach(light=>light.intensity=blink*1.8);this.strobe.intensity=Math.sin(t*10)>0.8?3.2:0;
 }
}
