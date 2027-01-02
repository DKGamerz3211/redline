import * as THREE from "three";

export type FlightInput={pitch:number;roll:number;yaw:number;throttle:number;brake:boolean;invertY:boolean};

export class FlightPhysics {
 readonly position=new THREE.Vector3(0,210,260);
 readonly velocity=new THREE.Vector3(0,0,-125);
 readonly rotation=new THREE.Quaternion();
 readonly angularVelocity=new THREE.Vector3();
 readonly acceleration=new THREE.Vector3();
 speed=125;throttle=.62;gLoad=1;aoa=0;beta=0;stall=false;
 readonly mass=14500;readonly wingArea=38;readonly span=11.5;readonly meanChord=3.4;
 private readonly inertia=new THREE.Vector3(82000,610000,690000);
 private readonly force=new THREE.Vector3(),localVelocity=new THREE.Vector3(),worldForce=new THREE.Vector3();
 private readonly forward=new THREE.Vector3(),up=new THREE.Vector3(),right=new THREE.Vector3(),liftAxis=new THREE.Vector3();
 private readonly inverse=new THREE.Quaternion(),deltaQ=new THREE.Quaternion(),omegaAxis=new THREE.Vector3();
 private readonly gravity=new THREE.Vector3(0,-9.81,0);
 private readonly airVelocity=new THREE.Vector3();private readonly velocityDirection=new THREE.Vector3();
 private readonly rho=1.225;private targetThrottle=.62;private spoolRate=0;
 step(dt:number,input:FlightInput){
  const h=dt/2;
  for(let i=0;i<2;i++)this.integrate(h,input);
  this.speed=this.velocity.length();
  this.gLoad=Math.sqrt(this.acceleration.x*this.acceleration.x+(this.acceleration.y+9.81)*(this.acceleration.y+9.81)+this.acceleration.z*this.acceleration.z)/9.81;
 }
 private integrate(dt:number,input:FlightInput){
  this.targetThrottle=THREE.MathUtils.clamp(this.targetThrottle+input.throttle*dt*.45,0,1);
  this.throttle=THREE.MathUtils.damp(this.throttle,this.targetThrottle,this.targetThrottle>this.throttle?1.15:1.65,dt);
  this.forward.set(0,0,-1).applyQuaternion(this.rotation);
  this.up.set(0,1,0).applyQuaternion(this.rotation);
  this.right.set(1,0,0).applyQuaternion(this.rotation);
  this.inverse.copy(this.rotation).invert();
  this.localVelocity.copy(this.velocity).applyQuaternion(this.inverse);
  const vx=-this.localVelocity.z,vy=this.localVelocity.y,vz=this.localVelocity.x;
  const airspeed=Math.max(0.1,this.localVelocity.length());
  this.aoa=Math.atan2(vy,Math.max(1,vx));
  this.beta=Math.atan2(vz,Math.max(1,vx));
  const q=.5*this.rho*airspeed*airspeed;
  const absAoA=Math.abs(this.aoa);
  const stallBlend=THREE.MathUtils.smoothstep(absAoA,THREE.MathUtils.degToRad(13),THREE.MathUtils.degToRad(27));
  const lowSpeed=THREE.MathUtils.smoothstep(airspeed,38,92);
  const clLinear=THREE.MathUtils.clamp(.22+4.6*this.aoa,-1.15,1.45);
  const cl=THREE.MathUtils.lerp(clLinear,Math.sign(this.aoa||1)*.38,stallBlend);
  const cd0=.022,aspectRatio=this.span*this.span/this.wingArea,induced=cl*cl/(Math.PI*aspectRatio*.82);
  const drag=q*this.wingArea*(cd0+induced+(input.brake?.13:0)+stallBlend*.11);
  this.velocityDirection.copy(this.velocity).normalize();\n  this.liftAxis.copy(this.up).addScaledVector(this.velocityDirection,-this.up.dot(this.velocityDirection));
  if(this.liftAxis.lengthSq()<1e-8)this.liftAxis.copy(this.up);else this.liftAxis.normalize();
  const lift=q*this.wingArea*cl;
  const groundEffect=1+(.18* (1-THREE.MathUtils.smoothstep(Math.max(0,this.position.y),8,45)));
  const thrust=118000*this.throttle*(.78+.22*THREE.MathUtils.clamp(airspeed/250,0,1));
  this.worldForce.copy(this.forward).multiplyScalar(thrust).addScaledVector(this.liftAxis,lift*groundEffect).addScaledVector(this.velocity,-drag/airspeed).addScaledVector(this.gravity,this.mass);
  this.acceleration.copy(this.worldForce).multiplyScalar(1/this.mass);
  this.velocity.addScaledVector(this.acceleration,dt);
  this.position.addScaledVector(this.velocity,dt);

  const control=lowSpeed*(1-stallBlend*.72);
  const p=this.angularVelocity.x,r=this.angularVelocity.z,y=this.angularVelocity.y;
  const rollMoment=input.roll*155000*control - p*115000 - Math.sign(p)*p*p*18000;
  const pitchMoment=input.pitch*(input.invertY?-1:1)*195000*control - this.aoa*410000 - r*125000;
  const yawMoment=input.yaw*78000*control-this.beta*190000-y*85000;
  const pdot=(rollMoment+(this.inertia.y-this.inertia.z)*y*r)/this.inertia.x;
  const qdot=(pitchMoment+(this.inertia.z-this.inertia.x)*r*p)/this.inertia.y;
  const rdot=(yawMoment+(this.inertia.x-this.inertia.y)*p*y)/this.inertia.z;
  this.angularVelocity.x+=pdot*dt;this.angularVelocity.y+=qdot*dt;this.angularVelocity.z+=rdot*dt;
  this.angularVelocity.multiplyScalar(Math.exp(-.22*dt));
  this.omegaAxis.set(this.angularVelocity.x,this.angularVelocity.y,this.angularVelocity.z);
  const angle=this.omegaAxis.length()*dt;
  if(angle>1e-8){this.deltaQ.setFromAxisAngle(this.omegaAxis.normalize(),angle);this.rotation.multiply(this.deltaQ).normalize();}
  this.stall=stallBlend>.35||airspeed<48;
 }
 reset(){this.position.set(0,210,260);this.velocity.set(0,0,-125);this.rotation.identity();this.angularVelocity.set(0,0,0);this.acceleration.set(0,0,0);this.throttle=.62;this.targetThrottle=.62;this.speed=125;this.gLoad=1;this.aoa=0;this.beta=0;this.stall=false;}
}

export class FixedStepLoop {
 private accumulator=0;readonly stepSize=1/60;
 advance(delta:number,step:(dt:number)=>void){this.accumulator+=THREE.MathUtils.clamp(delta,0,.05);let count=0;while(this.accumulator>=this.stepSize&&count<8){step(this.stepSize);this.accumulator-=this.stepSize;count++;}return this.accumulator/this.stepSize;}
}