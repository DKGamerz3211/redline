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
  private suspensionPitch = 0;
  private suspensionRoll = 0;
  private readonly body = new THREE.Group();
  private readonly chassis = new THREE.Group();
  private readonly suspensionTravel = [0, 0, 0, 0];
  private readonly suspensionVelocity = [0, 0, 0, 0];
  private chassisHeave = 0;
  private chassisHeaveVelocity = 0;
  private previousSpeed = 0;

  constructor() {
    this.root.name = "REDLINE GT-RS coupe";
    this.root.scale.setScalar(1.35);

    const paint = new THREE.MeshPhysicalMaterial({ color: "#b90e2d", metalness: .72, roughness: .2, clearcoat: 1, clearcoatRoughness: .1 });
    const carbon = new THREE.MeshStandardMaterial({ color: "#11161b", metalness: .55, roughness: .34 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#172b3a", metalness: .22, roughness: .12, transparent: true, opacity: .86, clearcoat: 1 });
    const rubber = new THREE.MeshStandardMaterial({ color: "#080a0d", roughness: .94 });
    const alloy = new THREE.MeshStandardMaterial({ color: "#aebbc5", metalness: .92, roughness: .2 });
    const interior = new THREE.MeshStandardMaterial({ color: "#171d23", roughness: .78 });
    const leather = new THREE.MeshStandardMaterial({ color: "#343b42", roughness: .82 });
    const bright = new THREE.MeshStandardMaterial({ color: "#f4f8ff", emissive: "#d8efff", emissiveIntensity: 2.1 });
    const redLamp = new THREE.MeshStandardMaterial({ color: "#a5081c", emissive: "#ff102e", emissiveIntensity: 1.5 });
    this.brakeLights = redLamp;

    this.body.name = "suspended vehicle body";
    // Rotate the sprung chassis around its center of mass, not around the road plane.
    // This prevents the body from swinging through the ground when it pitches or rolls.
    this.chassis.name = "suspension-mounted chassis";
    this.chassis.position.y = .88;
    this.body.position.y = -.88;
    this.chassis.add(this.body);
    this.root.add(this.chassis);

    const box = (
      name: string,
      size: [number, number, number],
      pos: [number, number, number],
      mat: THREE.Material,
      parent: THREE.Group = this.body,
      bevel = false
    ) => {
      const geometry = bevel
        ? new THREE.BoxGeometry(...size, 2, 0.08, 0.08)
        : new THREE.BoxGeometry(...size);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.name = name;
      mesh.position.set(...pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // Sculpted body shell: tapered nose, wider shoulders, pinched cabin and haunches.
    // This replaces the old rectangular slab that made the vehicle look like a toy brick.
    const bodyProfile = new THREE.Shape();
    bodyProfile.moveTo(-.78, .43);
    bodyProfile.lineTo(.78, .43);
    bodyProfile.lineTo(.94, .55);
    bodyProfile.lineTo(1.0, .78);
    bodyProfile.lineTo(.91, .99);
    bodyProfile.lineTo(.72, 1.08);
    bodyProfile.lineTo(-.72, 1.08);
    bodyProfile.lineTo(-.91, .99);
    bodyProfile.lineTo(-1.0, .78);
    bodyProfile.lineTo(-.94, .55);
    bodyProfile.close();
    const shellGeometry = new THREE.ExtrudeGeometry(bodyProfile, {
      depth: 4.35, bevelEnabled: true, bevelSegments: 3,
      steps: 1, bevelSize: .075, bevelThickness: .065, curveSegments: 8
    });
    shellGeometry.translate(0, 0, -2.175);
    shellGeometry.computeVertexNormals();
    const shell = new THREE.Mesh(shellGeometry, paint);
    shell.name = "continuous rounded coupe body shell";
    shell.castShadow = true; shell.receiveShadow = true; this.body.add(shell);
    box("rigid floor pan", [1.78, .16, 4.18], [0, .47, 0], carbon);
    box("central transmission tunnel", [.38, .22, 2.1], [0, .64, .15], carbon);
    box("front lower valance", [2.02, .2, .24], [0, .48, -2.27], carbon);
    box("rear diffuser", [1.72, .18, .34], [0, .43, 2.18], carbon);
    box("front splitter", [2.12, .07, .4], [0, .34, -2.28], carbon);
    box("rear bumper insert", [1.72, .22, .18], [0, .56, 2.24], carbon);

    // Long bonnet and rear deck sit on real hinges; the underside is visible when opened.
    this.hoodHinge.position.set(0, 1.02, -2.08);
    this.hoodHinge.name = "front-hinged bonnet";
    this.body.add(this.hoodHinge);
    box("bonnet outer skin", [1.88, .12, 1.48], [0, 0, .72], paint, this.hoodHinge, true);
    box("bonnet inner liner", [1.58, .035, 1.15], [0, -.085, .72], carbon, this.hoodHinge);
    for (const x of [-.62, .62]) {
      box("bonnet reinforcement rib", [.07, .045, 1.05], [x, -.11, .72], alloy, this.hoodHinge);
      box("bonnet vent", [.24, .035, .42], [x * .72, .075, .68], carbon, this.hoodHinge);
    }

    this.trunkHinge.position.set(0, .99, 2.12);
    this.trunkHinge.name = "rear-hinged deck lid";
    this.body.add(this.trunkHinge);
    box("rear deck outer skin", [1.82, .12, .86], [0, 0, -.4], paint, this.trunkHinge, true);
    box("rear deck underside liner", [1.5, .035, .62], [0, -.085, -.4], carbon, this.trunkHinge);
    for (const x of [-.58, .58]) box("deck hinge reinforcement", [.07, .05, .35], [x, -.11, -.5], alloy, this.trunkHinge);

    // Detailed engine bay and cargo well are fixed to the chassis, not the lids.
    box("engine bay recess", [1.72, .1, 1.22], [0, .94, -1.38], carbon);
    box("transverse engine block", [.88, .4, .82], [0, 1.08, -1.38], new THREE.MeshStandardMaterial({ color: "#505b64", metalness: .76, roughness: .34 }));
    box("engine intake plenum", [.58, .14, .46], [0, 1.34, -1.4], alloy);
    box("intake lettering plate", [.34, .025, .2], [0, 1.425, -1.4], carbon);
    for (const x of [-.62, .62]) {
      box("strut tower", [.22, .28, .22], [x, 1.1, -1.68], alloy);
      box("engine hose", [.1, .1, .68], [x * .58, 1.14, -1.2], carbon);
      box("engine bay brace", [.07, .07, 1.25], [x * .7, 1.28, -1.38], alloy);
    }
    box("front radiator", [1.36, .25, .12], [0, .76, -2.02], alloy);
    box("radiator fan housing", [.68, .12, .12], [0, .77, -1.91], carbon);
    box("cargo well", [1.5, .1, .68], [0, .91, 1.57], carbon);
    const spare = new THREE.Mesh(new THREE.TorusGeometry(.28, .1, 10, 28), rubber);
    spare.name = "spare tire";
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.06, 1.57);
    this.body.add(spare);
    box("spare wheel center", [.22, .1, .22], [0, 1.07, 1.57], alloy);

    // Low roof and greenhouse with angled front/rear glass.
    box("roof panel", [1.48, .14, 1.55], [0, 1.91, .08], paint, this.body, true);
    box("windshield", [1.49, .72, .09], [0, 1.49, -.82], glass).rotation.x = -.22;
    box("rear window", [1.42, .58, .09], [0, 1.48, 1.0], glass).rotation.x = .28;
    box("left side glass", [.055, .56, 1.55], [-.78, 1.53, .08], glass);
    box("right side glass", [.055, .56, 1.55], [.78, 1.53, .08], glass);
    for (const x of [-.8, .8]) {
      box("front A pillar", [.1, .78, .13], [x, 1.52, -.82], carbon).rotation.x = -.22;
      box("rear C pillar", [.12, .72, .15], [x, 1.5, .91], carbon).rotation.x = .28;
      box("rocker panel", [.14, .2, 2.85], [x * 1.18, .51, .02], carbon);
      box("side mirror stem", [.08, .18, .18], [x * 1.16, 1.43, -.78], carbon);
      box("side mirror housing", [.23, .14, .3], [x * 1.25, 1.5, -.8], paint, this.body, true);
    }

    // Four outward-opening doors with inner cards, handles and glass.
    for (const x of [-.99, .99]) {
      const hinge = new THREE.Group();
      hinge.name = x < 0 ? "left door hinge" : "right door hinge";
      hinge.position.set(x, 1.12, -.7);
      this.body.add(hinge);
      box("door outer skin", [.1, .62, 1.42], [0, -.12, .72], paint, hinge, true);
      box("door inner card", [.055, .46, 1.25], [-x * .055, -.12, .72], interior, hinge);
      box("door window glass", [.045, .38, 1.23], [0, .37, .72], glass, hinge);
      box("door window frame", [.07, .07, 1.35], [0, .59, .72], carbon, hinge);
      box("door handle", [.055, .055, .2], [x * .08, .13, 1.22], alloy, hinge);
      box("door armrest", [.08, .08, .62], [-x * .04, -.02, .8], carbon, hinge);
      this.doorHinges.push(hinge);
    }

    // Cockpit: seats, dashboard, steering wheel, instruments and center stack.
    box("dashboard beam", [1.48, .22, .3], [0, 1.3, -.72], interior);
    box("instrument binnacle", [.72, .22, .2], [-.38, 1.48, -.76], carbon);
    box("center infotainment screen", [.42, .25, .055], [.22, 1.45, -.79], new THREE.MeshStandardMaterial({ color: "#101b23", emissive: "#17384a", emissiveIntensity: .5, metalness: .2 }));
    box("center console", [.48, .28, 1.12], [0, .99, .08], interior);
    box("gear selector", [.12, .23, .13], [.18, 1.23, -.04], alloy);
    box("front footwell", [1.25, .12, .72], [0, .73, -.15], carbon);
    for (const x of [-.47, .47]) {
      box("front seat cushion", [.62, .2, .65], [x, 1.0, -.02], leather, this.body, true);
      box("front seat back", [.62, .78, .2], [x, 1.39, .29], leather, this.body, true);
      box("seat headrest", [.42, .25, .2], [x, 1.88, .3], leather, this.body, true);
      box("rear seat cushion", [.58, .16, .48], [x, 1.0, 1.15], leather);
      box("rear seat back", [.58, .48, .16], [x, 1.28, 1.4], leather);
    }
    const steering = new THREE.Mesh(new THREE.TorusGeometry(.24, .035, 10, 28), carbon);
    steering.name = "steering wheel";
    steering.position.set(-.47, 1.47, -.48);
    steering.rotation.y = .22;
    this.body.add(steering);
    box("steering column", [.09, .09, .34], [-.47, 1.34, -.37], alloy);

    // Lighting, grille, vents, exhausts and aero details.
    box("front grille", [1.05, .24, .06], [0, .68, -2.25], carbon);
    for (let i = 0; i < 7; i++) box("grille horizontal slat", [.96, .018, .025], [0, .59 + i * .03, -2.29], alloy);
    for (const x of [-.7, .7]) {
      this.headlights.push(box("LED headlamp housing", [.48, .16, .12], [x, .94, -2.22], carbon));
      box("LED light strip", [.36, .045, .035], [x, .97, -2.29], bright);
      box("rear tail lamp housing", [.52, .14, .08], [x, .98, 2.22], carbon);
      box("rear LED signature", [.44, .06, .04], [x, .99, 2.27], redLamp);
      box("front fender vent", [.3, .035, .26], [x * 1.02, 1.0, -1.5], carbon);
      box("rear fender vent", [.25, .035, .22], [x * 1.02, 1.0, 1.48], carbon);
      // Wheel arches are left open and clean; no flat black slabs across the tire openings.
    }
    for (const x of [-.62, .62]) {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(.085, .1, .2, 16), alloy);
      exhaust.name = "dual exhaust tip";
      exhaust.rotation.x = Math.PI / 2;
      exhaust.position.set(x, .43, 2.29);
      this.body.add(exhaust);
    }
    box("rear aero wing", [1.7, .09, .28], [0, 1.55, 1.98], carbon);
    for (const x of [-.62, .62]) box("rear wing support", [.07, .28, .09], [x, 1.39, 1.94], alloy);

    // Proper wheel assemblies: steering knuckles at the front, fixed hubs at rear.
    for (const x of [-1.02, 1.02]) {
      for (const z of [-1.43, 1.43]) {
        const pivot = new THREE.Group();
        pivot.name = z < 0 ? "front steering knuckle" : "rear wheel hub";
        pivot.position.set(x, .48, z);
        this.root.add(pivot);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .32, 48), rubber);
        tire.name = "performance tire";
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        pivot.add(tire);
        const sidewall = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .326, 40), carbon);
        sidewall.rotation.z = Math.PI / 2;
        pivot.add(sidewall);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(.275, .275, .34, 36), alloy);
        rim.name = "alloy wheel";
        rim.rotation.z = Math.PI / 2;
        pivot.add(rim);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .35, 24), carbon);
        hub.rotation.z = Math.PI / 2;
        pivot.add(hub);
        for (let spoke = 0; spoke < 10; spoke++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(.035, .37, .045), alloy);
          bar.rotation.x = Math.PI * 2 * spoke / 10;
          pivot.add(bar);
        }
        const brakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .025, 32), alloy);
        brakeDisc.rotation.z = Math.PI / 2;
        brakeDisc.position.x = x > 0 ? -.08 : .08;
        pivot.add(brakeDisc);
        const caliper = new THREE.Mesh(new THREE.BoxGeometry(.1, .22, .13), new THREE.MeshStandardMaterial({ color: "#c52b37", metalness: .35, roughness: .4 }));
        caliper.position.set(x > 0 ? -.17 : .17, .06, .08);
        pivot.add(caliper);
        this.wheels.push({ pivot, front: z < 0, x, z });
      }
    }

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#080d12", transparent: true, opacity: .28, depthWrite: false }));
    shadow.name = "vehicle contact shadow";
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, .025, 0);
    shadow.scale.set(1.8, 2.8, 1);
    this.root.add(shadow);

    this.root.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }

  get currentSpeed(): number { return Math.abs(this.speed) * 3.6; }

  update(dt: number, input: InputController, groundHeight: (x: number, z: number) => number, collide: (position: THREE.Vector3, yaw: number, halfWidth: number, halfLength: number) => boolean): void {
    this.hoodAngle = THREE.MathUtils.damp(this.hoodAngle, input.functions.hood ? -.92 : 0, 5, dt);
    this.trunkAngle = THREE.MathUtils.damp(this.trunkAngle, input.functions.trunk ? .85 : 0, 5, dt);
    this.doorsAngle = THREE.MathUtils.damp(this.doorsAngle, input.functions.doors ? 1.02 : 0, 5, dt);
    this.hoodHinge.rotation.x = this.hoodAngle;
    this.trunkHinge.rotation.x = this.trunkAngle;
    this.doorHinges.forEach((door, index) => door.rotation.y = (index === 0 ? -1 : 1) * this.doorsAngle);
    this.headlights.forEach(light => { light.visible = input.functions.lights; });

    const throttle = input.functions.engine && input.isDown("w", "arrowup");
    const reverse = input.functions.engine && input.isDown("s");
    const brake = input.isDown("arrowdown");
    const handbrake = input.isDown(" ");
    const steer = (input.isDown("a", "arrowleft") ? 1 : 0) - (input.isDown("d", "arrowright") ? 1 : 0);
    if (throttle) this.speed += 10.8 * dt;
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

    // Four independent tire contact samples keep the chassis supported across its whole wheelbase.
    const wheelSamples = this.wheels.map(wheel => {
      const local = new THREE.Vector3(wheel.x * 1.35, 0, wheel.z * 1.35).applyAxisAngle(new THREE.Vector3(0,1,0), this.root.rotation.y);
      return { wheel, height: groundHeight(next.x + local.x, next.z + local.z) };
    });
    const front = wheelSamples.filter(sample => sample.wheel.front);
    const rear = wheelSamples.filter(sample => !sample.wheel.front);
    const left = wheelSamples.filter(sample => sample.wheel.x < 0);
    const rightSide = wheelSamples.filter(sample => sample.wheel.x > 0);
    const average = (samples: typeof wheelSamples) => samples.reduce((sum, sample) => sum + sample.height, 0) / samples.length;
    const frontY = average(front), rearY = average(rear);
    const leftY = average(left), rightY = average(rightSide);
    const supportHeight = average(wheelSamples);
    // Four independent damped springs. Each wheel moves relative to the average
    // support plane, while the sprung chassis reacts to bumps and load transfer.
    const springK = 58, damperC = 13.5, restOffset = .48;
    wheelSamples.forEach((sample, index) => {
      const localGroundOffset = (sample.height - supportHeight) / 1.35;
      const targetTravel = THREE.MathUtils.clamp(localGroundOffset, -.3, .3);
      const acceleration = (targetTravel - this.suspensionTravel[index]) * springK -
        this.suspensionVelocity[index] * damperC;
      this.suspensionVelocity[index] += acceleration * dt;
      this.suspensionTravel[index] += this.suspensionVelocity[index] * dt;
      this.suspensionTravel[index] = THREE.MathUtils.clamp(this.suspensionTravel[index], -.32, .32);
      sample.wheel.pivot.position.y = restOffset + this.suspensionTravel[index];
    });

    const longitudinalAcceleration = (this.speed - this.previousSpeed) / Math.max(dt, .001);
    this.previousSpeed = this.speed;
    const bumpInput = THREE.MathUtils.clamp((supportHeight - this.root.position.y - .0675) * 1.8, -.8, .8);
    const loadTransfer = THREE.MathUtils.clamp(-longitudinalAcceleration * .006, -.16, .16);
    const heaveTarget = THREE.MathUtils.clamp(bumpInput - Math.abs(longitudinalAcceleration) * .0008, -.16, .12);
    const heaveAcceleration = (heaveTarget - this.chassisHeave) * 34 - this.chassisHeaveVelocity * 9.5;
    this.chassisHeaveVelocity += heaveAcceleration * dt;
    this.chassisHeave += this.chassisHeaveVelocity * dt;
    this.chassisHeave = THREE.MathUtils.clamp(this.chassisHeave, -.2, .14);

    // Wheel contact defines the unsprung reference height. Chassis movement is
    // separate, so the body visibly compresses/rebounds instead of floating rigidly.
    this.root.position.y = supportHeight - .0675;
    const targetPitch = Math.atan2(rearY - frontY, 3.86) + loadTransfer;
    const targetRoll = Math.atan2(leftY - rightY, 2.75) -
      THREE.MathUtils.clamp(this.steering * this.speed * .0015, -.08, .08);
    this.suspensionPitch = THREE.MathUtils.damp(this.suspensionPitch, targetPitch, 7.5, dt);
    this.suspensionRoll = THREE.MathUtils.damp(this.suspensionRoll, targetRoll, 7.5, dt);
    this.chassis.position.y = .88 + this.chassisHeave;
    this.chassis.rotation.x = this.suspensionPitch;
    this.chassis.rotation.z = this.suspensionRoll + this.crashShake;
    this.crashShake = THREE.MathUtils.damp(this.crashShake, 0, 7, dt);
    if (impact) {
      const impactSpeed = Math.abs(this.speed);
      this.speed = 0;
      this.lateralVelocity = 0;
      this.crashShake = THREE.MathUtils.clamp(impactSpeed * .012, 0, .32);
      this.verticalVelocity = Math.min(this.verticalVelocity, 0);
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
