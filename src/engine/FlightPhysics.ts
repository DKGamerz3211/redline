import * as THREE from "three";

export type FlightInput = { pitch:number; roll:number; yaw:number; throttle:number; brake:boolean; invertY:boolean };
export class FlightPhysics {
  readonly position = new THREE.Vector3(0,210,260);
  readonly velocity = new THREE.Vector3(0,0,-125);
  readonly rotation = new THREE.Quaternion();
  readonly angularVelocity = new THREE.Vector3();
  readonly acceleration = new THREE.Vector3();
  speed = 125; throttle = .62; gLoad = 1; aoa = 0; stall = false;
  private forward = new THREE.Vector3(); private up = new THREE.Vector3();
  private localVelocity = new THREE.Vector3(); private force = new THREE.Vector3();
  private liftDirection = new THREE.Vector3(); private inverse = new THREE.Quaternion(); private velocityDirection = new THREE.Vector3(); private desired = new THREE.Vector3(); private damping = new THREE.Vector3(1.9,2.6,2.4); private omega = new THREE.Quaternion(); private euler = new THREE.Euler(); private gravity = new THREE.Vector3(0,-14500*9.81,0);
  private readonly mass = 14500; private readonly wingArea = 38;
  step(dt:number,input:FlightInput) {
    this.throttle = THREE.MathUtils.clamp(this.throttle + input.throttle*dt*.32,0,1);
    this.forward.set(0,0,-1).applyQuaternion(this.rotation);
    this.up.set(0,1,0).applyQuaternion(this.rotation);
    this.inverse.copy(this.rotation).invert();
    this.localVelocity.copy(this.velocity).applyQuaternion(this.inverse);
    this.speed = this.velocity.length();
    const airspeed = Math.max(1,this.speed);
    this.aoa = Math.atan2(this.localVelocity.y,Math.max(1,-this.localVelocity.z));
    const beta = Math.atan2(this.localVelocity.x,Math.max(1,-this.localVelocity.z));
    const q = .5*1.225*airspeed*airspeed;
    const authority = THREE.MathUtils.clamp(airspeed/115,.08,1.25);
    this.stall = airspeed < 67;
    const stallFactor = THREE.MathUtils.clamp((airspeed-25)/42,.08,1);
    const desired = new THREE.Vector3(
      input.pitch*(input.invertY?-1:1)*.72*authority,
      input.yaw*.34*authority-beta*.8,
      -input.roll*.98*authority
    );
    const damping = new THREE.Vector3(1.9,2.6,2.4);
    this.angularVelocity.x = THREE.MathUtils.damp(this.angularVelocity.x,this.desired.x,this.damping.x,dt);
    this.angularVelocity.y = THREE.MathUtils.damp(this.angularVelocity.y,this.desired.y,this.damping.y,dt);
    this.angularVelocity.z = THREE.MathUtils.damp(this.angularVelocity.z,this.desired.z,this.damping.z,dt);
    const omega = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.angularVelocity.x*dt,this.angularVelocity.y*dt,this.angularVelocity.z*dt,"XYZ"));
    this.rotation.multiply(omega).normalize();
    this.forward.set(0,0,-1).applyQuaternion(this.rotation);
    this.up.set(0,1,0).applyQuaternion(this.rotation);
    const cl = THREE.MathUtils.clamp(.48 + this.aoa*4.2,-.38,1.62)*stallFactor;
    const lift = q*this.wingArea*cl;
    this.velocityDirection.copy(this.velocity).normalize();\n    this.liftDirection.copy(this.up).addScaledVector(this.velocityDirection,-this.up.dot(this.velocityDirection)).normalize();
    const induced = cl*cl*.035;
    const drag = q*this.wingArea*(.024+induced+(input.brake?.12:0));
    this.force.copy(this.forward).multiplyScalar(this.throttle*98000)
      .addScaledVector(this.liftDirection,lift)
      .addScaledVector(this.velocity,-drag/airspeed)
      .add(this.gravity);
    this.acceleration.copy(this.force).multiplyScalar(1/this.mass);
    this.velocity.addScaledVector(this.acceleration,dt);
    if(this.velocity.length()>410)this.velocity.setLength(410);
    this.position.addScaledVector(this.velocity,dt);
    this.gLoad = THREE.MathUtils.clamp(lift/(this.mass*9.81),-2,9);
  }
  reset() {
    this.position.set(0,210,260); this.velocity.set(0,0,-125);
    this.rotation.identity(); this.angularVelocity.set(0,0,0);
    this.throttle=.62; this.speed=125; this.gLoad=1; this.aoa=0; this.stall=false;
  }
}

export class FixedStepLoop {
  private accumulator=0; readonly stepSize=1/60;
  advance(delta:number,step:(dt:number)=>void) {
    this.accumulator += Math.min(Math.max(delta,0),.05);
    let count=0;
    while(this.accumulator>=this.stepSize && count<3) { step(this.stepSize); this.accumulator-=this.stepSize; count++; }
    if(count===3 && this.accumulator>this.stepSize)this.accumulator=0;
    return this.accumulator/this.stepSize;
  }
}
