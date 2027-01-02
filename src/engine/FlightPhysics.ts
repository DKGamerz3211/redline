import * as THREE from "three";

export type FlightInput={pitch:number;roll:number;yaw:number;throttle:number;brake:boolean;invertY:boolean};

export class FlightPhysics {
 readonly position=new THREE.Vector3(0,210,260);
 readonly velocity=new THREE.Vector3(0,0,-140);
 readonly rotation=new THREE.Quaternion();
 readonly angularVelocity=new THREE.Vector3();
 readonly acceleration=new THREE.Vector3();
 speed=140;throttle=.29;gLoad=1;aoa=0;beta=0;stall=false;
 readonly mass=14500;readonly wingArea=38;readonly span=11.5;
 private readonly inertia=new THREE.Vector3(610000,690000,82000);
 private readonly localVelocity=new THREE.Vector3();
 private readonly worldForce=new THREE.Vector3();
 private readonly forward=new THREE.Vector3();
 private readonly bodyUp=new THREE.Vector3();
 private readonly liftAxis=new THREE.Vector3();
 private readonly inverse=new THREE.Quaternion();
 private readonly deltaQ=new THREE.Quaternion();
 private readonly omegaAxis=new THREE.Vector3();
 private readonly gravity=new THREE.Vector3(0,-9.81,0);
 private readonly velocityDirection=new THREE.Vector3();
 private readonly gravityRelative=new THREE.Vector3();
 private readonly rho=1.225;
 private targetThrottle=.29;
 private readonly trimSpeed=140;
 private readonly trimCL=(this.mass*9.81)/(.5*this.rho*this.trimSpeed*this.trimSpeed*this.wingArea);

 step(dt:number,input:FlightInput){
  const h=Math.min(dt,.05)/3;
  for(let i=0;i<3;i++)this.integrate(h,input);
  this.speed=this.velocity.length();
  this.gravityRelative.copy(this.acceleration).sub(this.gravity);this.gLoad=this.gravityRelative.length()/9.81;
 }
 private integrate(dt:number,input:FlightInput){
  this.targetThrottle=THREE.MathUtils.clamp(this.targetThrottle+input.throttle*dt*.32,0,1);
  this.throttle=THREE.MathUtils.damp(this.throttle,this.targetThrottle,this.targetThrottle>this.throttle ? .72 : 1.05,dt);
  this.forward.set(0,0,-1).applyQuaternion(this.rotation);
  this.bodyUp.set(0,1,0).applyQuaternion(this.rotation);
  this.inverse.copy(this.rotation).invert();
  this.localVelocity.copy(this.velocity).applyQuaternion(this.inverse);
  const forwardSpeed=Math.max(0,this.localVelocity.z*-1);
  const sideSpeed=this.localVelocity.x;
  const verticalBodySpeed=this.localVelocity.y;
  const airspeed=Math.max(1,this.localVelocity.length());
  // Positive AoA means the nose is above the relative airflow.
  this.aoa=Math.atan2(-verticalBodySpeed,Math.max(1,forwardSpeed));
  this.beta=Math.atan2(sideSpeed,Math.max(1,forwardSpeed));
  const q=.5*this.rho*airspeed*airspeed;
  const absAoA=Math.abs(this.aoa);
  const stallBlend=THREE.MathUtils.smoothstep(absAoA,THREE.MathUtils.degToRad(15),THREE.MathUtils.degToRad(27));
  const lowSpeed=THREE.MathUtils.smoothstep(airspeed,42,92);
  const clLinear=THREE.MathUtils.clamp(this.trimCL+4.2*this.aoa,-1.05,1.5);
  const cl=THREE.MathUtils.lerp(clLinear,Math.sign(clLinear||1)*.42,stallBlend);
  const aspectRatio=this.span*this.span/this.wingArea;
  const cd0=.026,induced=cl*cl/(Math.PI*aspectRatio*.82);
  const drag=q*this.wingArea*(cd0+induced+(input.brake?.16:0)+stallBlend*.13);
  this.velocityDirection.copy(this.velocity).normalize();
  this.liftAxis.copy(this.bodyUp).addScaledVector(this.velocityDirection,-this.bodyUp.dot(this.velocityDirection));
  if(this.liftAxis.lengthSq()<1e-8)this.liftAxis.set(0,1,0);else this.liftAxis.normalize();
  const lift=q*this.wingArea*cl;
  const altitude=Math.max(0,this.position.y);
  const groundEffect=1+.10*(1-THREE.MathUtils.smoothstep(altitude,5,45));
  // Two-engine class thrust, with spool lag and speed-dependent ram drag.
  const thrust=76000*this.throttle*THREE.MathUtils.clamp(1-airspeed/720,.48,1);
  this.worldForce.copy(this.forward).multiplyScalar(thrust)
   .addScaledVector(this.liftAxis,lift*groundEffect)
   .addScaledVector(this.velocity,-drag/airspeed)
   .addScaledVector(this.gravity,this.mass);
  this.acceleration.copy(this.worldForce).multiplyScalar(1/this.mass);
  this.velocity.addScaledVector(this.acceleration,dt);
  this.position.addScaledVector(this.velocity,dt);

  // Body axes: X=pitch, Y=yaw, Z=roll. Rate damping removes residual motion on release.
  const pitchRate=this.angularVelocity.x,yawRate=this.angularVelocity.y,rollRate=this.angularVelocity.z;
  const control=lowSpeed*(1-stallBlend*.68);
  const pitchMoment=input.pitch*(input.invertY?-1:1)*235000*control
    -pitchRate*185000-this.aoa*145000;
  const yawMoment=input.yaw*82000*control-yawRate*115000-this.beta*155000;
  const rollMoment=input.roll*155000*control-rollRate*125000;
  const pdot=(pitchMoment+(this.inertia.y-this.inertia.z)*yawRate*rollRate)/this.inertia.x;
  const qdot=(yawMoment+(this.inertia.z-this.inertia.x)*rollRate*pitchRate)/this.inertia.y;
  const rdot=(rollMoment+(this.inertia.x-this.inertia.y)*pitchRate*yawRate)/this.inertia.z;
  this.angularVelocity.x+=pdot*dt;
  this.angularVelocity.y+=qdot*dt;
  this.angularVelocity.z+=rdot*dt;
  this.angularVelocity.multiplyScalar(Math.exp(-1.25*dt));
  this.omegaAxis.copy(this.angularVelocity);
  const angle=this.omegaAxis.length()*dt;
  if(angle>1e-8){this.deltaQ.setFromAxisAngle(this.omegaAxis.normalize(),angle);this.rotation.multiply(this.deltaQ).normalize();}
  this.stall=stallBlend>.35||airspeed<48;
 }
 reset(){
  this.position.set(0,210,260);this.velocity.set(0,0,-this.trimSpeed);this.rotation.identity();
  this.angularVelocity.set(0,0,0);this.acceleration.set(0,0,0);
  this.throttle=.29;this.targetThrottle=.29;this.speed=this.trimSpeed;
  this.gLoad=1;this.aoa=0;this.beta=0;this.stall=false;
 }
}

export class FixedStepLoop {
 private accumulator=0;readonly stepSize=1/120;
 advance(delta:number,step:(dt:number)=>void){
  this.accumulator+=THREE.MathUtils.clamp(delta,0,.05);
  let count=0;while(this.accumulator>=this.stepSize&&count<12){step(this.stepSize);this.accumulator-=this.stepSize;count++;}
  if(count===12)this.accumulator=0;
  return this.accumulator/this.stepSize;
 }
}
