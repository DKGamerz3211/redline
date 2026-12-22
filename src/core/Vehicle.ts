import * as THREE from "three";
import type { InputController } from "./Controls";

type Wheel = { pivot: THREE.Group; front: boolean; x: number; z: number };

export class Vehicle {
  readonly root = new THREE.Group();
  private readonly wheels: Wheel[] = [];
  private speed = 0;
  private steering = 0;
  private lateralVelocity = 0;
  private verticalVelocity = 0;
  private readonly brakeLights: THREE.MeshStandardMaterial;
  private readonly hoodHinge = new THREE.Group();
  private readonly trunkHinge = new THREE.Group();
  private readonly doorHinges: THREE.Group[] = [];
  private readonly headlights: THREE.Mesh[] = [];
  private hoodAngle = 0;
  private trunkAngle = 0;
  private doorsAngle = 0;
  private crashShake = 0;
  private readonly body = new THREE.Group();
  private readonly chassis = new THREE.Group();
  private readonly suspensionTravel = [0, 0, 0, 0];
  private readonly suspensionVelocity = [0, 0, 0, 0];
  private readonly suspensionVisuals: { spring: THREE.Mesh; damper: THREE.Mesh; group: THREE.Group }[] = [];
  private chassisHeave = 0;
  private chassisHeaveVelocity = 0;
  private previousSpeed = 0;
  private engineRpm = 900;
  private gear = 1;
  private shiftCooldown = 0;

  constructor() {
    this.root.name = "REDLINE GT-RS coupe";
    this.root.scale.setScalar(1.35);

    const paint = new THREE.MeshStandardMaterial({ color: "#a80d24", metalness: .48, roughness: .34 });
    const dark = new THREE.MeshStandardMaterial({ color: "#10151b", metalness: .35, roughness: .55 });
    const glass = new THREE.MeshStandardMaterial({ color: "#142b3b", metalness: .18, roughness: .2 });
    const rubber = new THREE.MeshStandardMaterial({ color: "#090b0e", roughness: .96 });
    const alloy = new THREE.MeshStandardMaterial({ color: "#89949c", metalness: .82, roughness: .28 });
    const lamp = new THREE.MeshStandardMaterial({ color: "#e8f3ff", emissive: "#b9dfff", emissiveIntensity: 1.8 });
    const tail = new THREE.MeshStandardMaterial({ color: "#a20b1b", emissive: "#ff1028", emissiveIntensity: 1.5 });
    this.brakeLights = tail;

    this.body.name = "simple sprung body";
    this.chassis.name = "spring-mounted chassis";
    this.chassis.position.y = 1.04;
    this.body.position.y = -1.13;
    this.chassis.add(this.body);
    this.root.add(this.chassis);

    const box = (name: string, size: [number, number, number], pos: [number, number, number],
      mat: THREE.Material, parent: THREE.Group = this.body) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
      mesh.name = name; mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
      parent.add(mesh); return mesh;
    };

    // Clean, simple coupe silhouette while the driving physics are developed.
    box("lower body shell", [1.92, .52, 4.15], [0, .77, 0], paint);
    box("front hood", [1.82, .12, 1.35], [0, 1.08, -1.35], paint);
    box("rear deck", [1.82, .12, .82], [0, 1.08, 1.62], paint);
    box("cabin", [1.58, .76, 1.92], [0, 1.43, .12], dark);
    box("windshield", [1.42, .58, .055], [0, 1.48, -.88], glass).rotation.x = -.22;
    box("rear glass", [1.4, .52, .055], [0, 1.48, 1.12], glass).rotation.x = .24;
    box("roof", [1.48, .12, .94], [0, 1.84, .12], paint);
    for (const x of [-.79, .79]) {
      box("side window", [.045, .48, 1.35], [x, 1.49, .12], glass);
      box("side sill", [.12, .18, 2.8], [x * 1.16, .53, 0], dark);
      box("front headlight", [.42, .12, .06], [x * .72, .91, -2.1], lamp);
      box("rear tail light", [.42, .12, .06], [x * .72, .92, 2.1], tail);
    }
    box("front bumper", [2.02, .22, .22], [0, .52, -2.12], dark);
    box("rear bumper", [2.02, .22, .22], [0, .52, 2.12], dark);
    box("front grille", [.9, .2, .035], [0, .7, -2.14], dark);

    for (const x of [-1.02, 1.02]) for (const z of [-1.42, 1.42]) {
      const pivot = new THREE.Group();
      pivot.name = z < 0 ? "front steering wheel" : "rear wheel";
      pivot.position.set(x, .48, z);
      this.root.add(pivot);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .32, 32), rubber);
      tire.rotation.z = Math.PI / 2; tire.castShadow = true; pivot.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .34, 24), alloy);
      rim.rotation.z = Math.PI / 2; pivot.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .35, 16), dark);
      hub.rotation.z = Math.PI / 2; pivot.add(hub);
      this.wheels.push({ pivot, front: z < 0, x, z });

      // Exposed double-wishbone-inspired hardware: a helical coil-over,
      // damper body, and paired control links at each corner.
      const rig = new THREE.Group();
      rig.name = (z < 0 ? "front" : "rear") + (x < 0 ? " left" : " right") + " suspension assembly";
      const coilPoints: THREE.Vector3[] = [];
      for (let i = 0; i <= 84; i++) {
        const t = i / 84, angle = t * Math.PI * 2 * 7;
        coilPoints.push(new THREE.Vector3(Math.cos(angle) * .105, (t - .5) * .76, Math.sin(angle) * .105));
      }
      const coilCurve = new THREE.CatmullRomCurve3(coilPoints);
      const spring = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 168, .026, 7, false),
        new THREE.MeshStandardMaterial({ color: "#c3cbd1", metalness: .88, roughness: .24 }));
      spring.name = "steel coil spring"; spring.castShadow = true; rig.add(spring);
      const damper = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .78, 12),
        new THREE.MeshStandardMaterial({ color: "#4d5963", metalness: .82, roughness: .3 }));
      damper.name = "hydraulic shock absorber"; damper.castShadow = true; rig.add(damper);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(.027, .027, .36, 10),
        new THREE.MeshStandardMaterial({ color: "#e0e4e7", metalness: .94, roughness: .2 }));
      piston.position.y = .28; rig.add(piston);
      const armMat = new THREE.MeshStandardMaterial({ color: "#65717b", metalness: .78, roughness: .34 });
      const addLink = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
        const delta = b.clone().sub(a);
        const link = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 10), armMat);
        link.position.copy(a).add(b).multiplyScalar(.5);
        link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
        link.castShadow = true; rig.add(link);
      };
      addLink(new THREE.Vector3(x * .56, .25, z - .18), new THREE.Vector3(x * .98, .34, z), .055);
      addLink(new THREE.Vector3(x * .56, .25, z + .18), new THREE.Vector3(x * .98, .34, z), .055);
      const hub = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 10),
        new THREE.MeshStandardMaterial({ color: "#9aa5ad", metalness: .86, roughness: .26 }));
      hub.position.set(x * .98, .34, z); rig.add(hub);
      rig.position.set(x * .74, .72, z);
      this.root.add(rig);
      this.suspensionVisuals.push({ spring, damper, group: rig });
    }
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32),
      new THREE.MeshBasicMaterial({ color: "#080d12", transparent: true, opacity: .22, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = .015; shadow.scale.set(1.65, 2.45, 1);
    this.root.add(shadow);

    this.root.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }

  get currentSpeed(): number { return Math.abs(this.speed) * 3.6; }
  get currentRpm(): number { return this.engineRpm; }
  get currentGear(): number { return this.gear; }
  get currentRpm(): number { return this.engineRpm; }
  get currentGear(): number { return this.gear; }

  update(dt: number, input: InputController, groundHeight: (x: number, z: number) => number, collide: (position: THREE.Vector3, yaw: number, halfWidth: number, halfLength: number) => boolean): void {
    this.hoodAngle = THREE.MathUtils.damp(this.hoodAngle, input.functions.hood ? -.92 : 0, 5, dt);
    this.trunkAngle = THREE.MathUtils.damp(this.trunkAngle, input.functions.trunk ? .85 : 0, 5, dt);
    this.doorsAngle = THREE.MathUtils.damp(this.doorsAngle, input.functions.doors ? 1.02 : 0, 5, dt);
    this.hoodHinge.rotation.x = this.hoodAngle;
    this.trunkHinge.rotation.x = this.trunkAngle;
    this.doorHinges.forEach((door, index) => door.rotation.y = (index === 0 ? -1 : 1) * this.doorsAngle);
    this.headlights.forEach(light => { light.visible = input.functions.lights; });

    const throttle = input.functions.engine && input.actionDown("throttle");
    const reverse = input.functions.engine && input.actionDown("reverse");
    const brake = input.actionDown("brake");
    const handbrake = input.actionDown("handbrake");
    const steer = (input.actionDown("steerLeft") ? 1 : 0) - (input.actionDown("steerRight") ? 1 : 0);
    // Simple automatic powertrain: six forward ratios, idle RPM, a torque
    // curve, and a short shift delay rather than a constant arcade acceleration.
    const absoluteSpeed = Math.abs(this.speed);
    const gearCeilings = [0, 12, 21, 31, 42, 53, 62];
    this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
    if (this.shiftCooldown === 0 && this.gear < 6 && absoluteSpeed > gearCeilings[this.gear] * .94) {
      this.gear++; this.shiftCooldown = .28;
    } else if (this.shiftCooldown === 0 && this.gear > 1 && absoluteSpeed < gearCeilings[this.gear - 1] * .68) {
      this.gear--; this.shiftCooldown = .22;
    }
    const rpmFraction = THREE.MathUtils.clamp(absoluteSpeed / gearCeilings[this.gear], 0, 1);
    const targetRpm = throttle ? 1050 + rpmFraction * 5950 : 850 + rpmFraction * 1750;
    this.engineRpm = THREE.MathUtils.damp(this.engineRpm, targetRpm, throttle ? 4.5 : 7, dt);
    const torqueCurve = .72 + .28 * Math.sin(THREE.MathUtils.clamp(this.engineRpm / 7000, 0, 1) * Math.PI);
    if (throttle && !brake) this.speed += 12.2 * torqueCurve * (1 - absoluteSpeed / 68) * dt;
    if (reverse) this.speed -= 6.2 * dt;
    if (brake) this.speed = THREE.MathUtils.damp(this.speed, 0, 9, dt);
    if (handbrake) this.speed = THREE.MathUtils.damp(this.speed, 0, 2.4, dt);
    if (!throttle && !reverse && !brake && !handbrake) this.speed = THREE.MathUtils.damp(this.speed, 0, .24, dt);
    this.speed = THREE.MathUtils.clamp(this.speed, -13, 62);

    const speedRatio = THREE.MathUtils.clamp(Math.abs(this.speed) / 62, 0, 1);
    // Keep useful steering authority at speed while reducing full-lock angle progressively.
    const maxAngle = THREE.MathUtils.lerp(.56, .19, speedRatio);
    this.steering = THREE.MathUtils.damp(this.steering, steer * maxAngle, 8.5, dt);
    const wheelbase = 3.05;
    // Bicycle-model yaw rate, limited by a realistic tire lateral-acceleration envelope.
    // The old 9.2 m/s² cap made high-speed cornering unnecessarily reluctant.
    const requestedYawRate = (this.speed / wheelbase) * Math.tan(this.steering);
    const lateralGripLimit = handbrake ? 7.5 : 12.5;
    const maxYawRate = this.speed === 0 ? 0 : lateralGripLimit / Math.max(Math.abs(this.speed), 1.5);
    const yawRate = THREE.MathUtils.clamp(requestedYawRate, -maxYawRate, maxYawRate);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.root.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.quaternion);
    // Normal tires strongly resist sideways motion. Only the handbrake releases
    // rear grip and allows a controlled, intentional drift.
    const lateralTarget = handbrake ? steer * this.speed * .28 : 0;
    const lateralGrip = handbrake ? 2.1 : 15.5;
    this.lateralVelocity = THREE.MathUtils.damp(this.lateralVelocity, lateralTarget, lateralGrip, dt);
    const start = this.root.position.clone();
    const destination = start.clone().addScaledVector(forward, this.speed * dt).addScaledVector(right, this.lateralVelocity * dt);
    // Sweep the full vehicle footprint along its travel path to avoid tunnelling at speed.
    const halfWidth = 1.9, halfLength = 3.4;
    const travel = destination.distanceTo(start);
    const steps = Math.max(1, Math.ceil(travel / .45));
    const next = start.clone();
    let impact = false;
    for (let step = 1; step <= steps; step++) {
      next.lerpVectors(start, destination, step / steps);
      if (collide(next, this.root.rotation.y, halfWidth, halfLength)) { impact = true; break; }
    }
    this.root.position.x = next.x;
    this.root.position.z = next.z;

    // Sample each tire's actual ground point. Ignore invalid terrain samples rather
    // than allowing one bad height to poison the vehicle transform.
    const wheelSamples = this.wheels.map((wheel, index) => {
      const local = new THREE.Vector3(wheel.x * 1.35, 0, wheel.z * 1.35)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.root.rotation.y);
      const rawHeight = groundHeight(next.x + local.x, next.z + local.z);
      const height = Number.isFinite(rawHeight) ? rawHeight : this.root.position.y - .5;
      return { wheel, index, local, height };
    });

    // Four real corner springs: each spring has its own compression velocity,
    // so a single wheel hitting a bump does not instantly move every wheel.
    const physicsDt = THREE.MathUtils.clamp(dt, 1 / 240, 1 / 20);
    const springK = 31, damperC = 6.4, restOffset = .48;
    const vehicleScale = this.root.scale.y, tireRadius = .43 * vehicleScale;
    const compressions = [0, 0, 0, 0];
    const springForces = [0, 0, 0, 0];
    wheelSamples.forEach((sample, index) => {
      const wheelCenterY = sample.height + tireRadius;
      const localWheelY = THREE.MathUtils.clamp(
        (wheelCenterY - this.root.position.y) / vehicleScale, .12, .82
      );
      const compression = localWheelY - restOffset;
      const cornerVelocity = (compression - this.suspensionTravel[index]) / physicsDt;
      const inContactRange = wheelCenterY - this.root.position.y >= .12 * vehicleScale;
      const springForce = inContactRange
        ? Math.max(0, compression * springK - cornerVelocity * damperC)
        : 0;
      compressions[index] = compression;
      springForces[index] = springForce;
      this.suspensionTravel[index] = compression;
      this.suspensionVelocity[index] = cornerVelocity;
      sample.wheel.pivot.position.y = localWheelY;
      const visual = this.suspensionVisuals[index];
      if (visual) {
        const strutLength = THREE.MathUtils.clamp((1.04 - localWheelY) / .76, .72, 1.28);
        visual.group.position.y = (1.04 + localWheelY) * .5;
        visual.spring.scale.y = strutLength;
        visual.damper.scale.y = strutLength;
      }
    });

    // Anti-roll bars resist abrupt left/right and front/rear chassis twist,
    // while still allowing each corner to travel independently.
    const antiRoll = (a: number, b: number, stiffness: number) => {
      const force = (compressions[a] - compressions[b]) * stiffness;
      springForces[a] -= force;
      springForces[b] += force;
    };
    antiRoll(0, 2, 5.5);
    antiRoll(1, 3, 5.5);
    antiRoll(0, 1, 2.2);
    antiRoll(2, 3, 2.2);

    const suspensionForce = springForces.reduce((sum, force) => sum + Math.max(0, force), 0);
    const verticalAcceleration = suspensionForce / 1.45 - 9.81;
    this.verticalVelocity += verticalAcceleration * physicsDt;
    this.verticalVelocity = THREE.MathUtils.clamp(this.verticalVelocity, -24, 15);
    this.root.position.y += this.verticalVelocity * physicsDt;

    // Keep a conservative floor under the entire wheel footprint. This catches
    // sharp terrain discontinuities without flattening the chassis orientation.
    const lowestSafeRootY = Math.max(...wheelSamples.map(sample => sample.height)) - .29;
    if (this.root.position.y < lowestSafeRootY) {
      this.root.position.y = lowestSafeRootY;
      if (this.verticalVelocity < 0) this.verticalVelocity = 0;
    }

    // Fit a 3D plane through the four tire contact points. This directly
    // drives the sprung chassis orientation in pitch and roll.
    const point = (sample: typeof wheelSamples[number]) => new THREE.Vector3(
      sample.wheel.x * 1.35,
      (sample.height - this.root.position.y) / vehicleScale,
      sample.wheel.z * 1.35
    );
    const fl = point(wheelSamples.find(s => s.wheel.front && s.wheel.x < 0)!);
    const fr = point(wheelSamples.find(s => s.wheel.front && s.wheel.x > 0)!);
    const rl = point(wheelSamples.find(s => !s.wheel.front && s.wheel.x < 0)!);
    const rr = point(wheelSamples.find(s => !s.wheel.front && s.wheel.x > 0)!);
    const rightAxis = fr.clone().add(rr).sub(fl).sub(rl).normalize();
    const backAxis = rl.clone().add(rr).sub(fl).sub(fr).normalize();
    // Build a right-handed orthonormal basis: +X right, +Y up, +Z rear.
    // The previous cross-product order produced a reflected (negative-determinant)
    // matrix, which Three.js cannot represent as a valid chassis rotation.
    const upAxis = new THREE.Vector3().crossVectors(backAxis, rightAxis).normalize();
    if (upAxis.y < 0) upAxis.negate();
    backAxis.crossVectors(rightAxis, upAxis).normalize();
    const targetRotation = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(rightAxis, upAxis, backAxis)
    );
    const acceleration = (this.speed - this.previousSpeed) / Math.max(dt, .001);
    this.previousSpeed = this.speed;
    targetRotation.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(
      THREE.MathUtils.clamp(-acceleration * .003, -.05, .05),
      0,
      THREE.MathUtils.clamp(-this.steering * this.speed * .001, -.04, .04)
    )));
    this.chassis.quaternion.slerp(targetRotation, 1 - Math.exp(-20 * dt));

    // Spring bounce is applied to the same sprung chassis group.
    const meanWheelTravel = wheelSamples.reduce((sum, s) => sum + s.wheel.pivot.position.y - restOffset, 0) / wheelSamples.length;
    const bounceTarget = THREE.MathUtils.clamp(meanWheelTravel * .55, -.16, .16);
    const bounceAcceleration = (bounceTarget - this.chassisHeave) * 28 - this.chassisHeaveVelocity * 8;
    this.chassisHeaveVelocity += bounceAcceleration * dt;
    this.chassisHeave += this.chassisHeaveVelocity * dt;
    this.chassis.position.y = 1.04 + meanWheelTravel * .55 + this.chassisHeave;

    this.crashShake = THREE.MathUtils.damp(this.crashShake, 0, 7, dt);
    if (impact) {
      const impactSpeed = Math.abs(this.speed);
      this.speed = 0;
      this.lateralVelocity = 0;
      this.crashShake = THREE.MathUtils.clamp(impactSpeed * .012, 0, .32);
      this.verticalVelocity = Math.max(this.verticalVelocity, 0) + Math.min(impactSpeed * .035, 2.8);
      window.dispatchEvent(new CustomEvent("redline-crash", { detail: { speed: impactSpeed * 3.6 } }));
    } else {
      this.root.rotation.y += yawRate * dt;
    }

    const spin = this.speed * dt / .567;
    for (const wheel of this.wheels) {
      wheel.pivot.rotation.x -= spin;
      wheel.pivot.rotation.y = wheel.front ? this.steering : 0;
    }
    this.brakeLights.emissiveIntensity = brake || handbrake ? 3.2 : 1.5;
  }
}
