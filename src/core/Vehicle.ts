import * as THREE from "three";
import type { InputController } from "./Controls";

export class Vehicle {
  readonly root = new THREE.Group();
  private readonly wheels: THREE.Group[] = [];
  private speed = 0;
  private steering = 0;
  private brakeLights?: THREE.MeshStandardMaterial;

  constructor() {
    this.root.name = "REDLINE prototype vehicle";

    const paint = new THREE.MeshPhysicalMaterial({
      color: "#c8102e",
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.12
    });
    const darkPaint = new THREE.MeshStandardMaterial({ color: "#171b20", metalness: 0.65, roughness: 0.34 });
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#182936",
      metalness: 0.25,
      roughness: 0.12,
      transparent: true,
      opacity: 0.9,
      clearcoat: 1
    });
    const rubber = new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.94 });
    const alloy = new THREE.MeshStandardMaterial({ color: "#aeb8c2", metalness: 0.92, roughness: 0.22 });
    const light = new THREE.MeshStandardMaterial({ color: "#e8f4ff", emissive: "#b9dfff", emissiveIntensity: 1.8 });
    const tailLight = new THREE.MeshStandardMaterial({ color: "#8e0718", emissive: "#ff102d", emissiveIntensity: 1.4 });
    this.brakeLights = tailLight;

    this.addBox("lower chassis", [1.92, 0.42, 4.25], [0, 0.58, 0], paint);
    this.addBox("hood", [1.88, 0.22, 1.12], [0, 0.86, -1.48], paint);
    this.addBox("front bumper", [1.96, 0.22, 0.18], [0, 0.43, -2.13], darkPaint);
    this.addBox("rear bumper", [1.96, 0.22, 0.18], [0, 0.43, 2.13], darkPaint);
    this.addBox("roof", [1.52, 0.16, 1.62], [0, 1.68, 0.08], paint);
    this.addBox("cabin", [1.55, 0.78, 1.88], [0, 1.28, 0.05], glass);

    // Pillars and window framing give the cabin readable structure.
    for (const x of [-0.78, 0.78]) {
      this.addBox("A pillar", [0.09, 0.76, 0.12], [x, 1.29, -0.73], darkPaint, 0.22);
      this.addBox("C pillar", [0.1, 0.72, 0.13], [x, 1.27, 0.83], darkPaint, -0.2);
      this.addBox("side skirt", [0.1, 0.18, 2.8], [x * 1.18, 0.43, 0.05], darkPaint);
      this.addBox("side mirror", [0.2, 0.13, 0.24], [x * 1.22, 1.2, -0.72], paint);
    }

    this.addBox("front splitter", [2.02, 0.06, 0.32], [0, 0.29, -2.15], darkPaint);
    this.addBox("rear diffuser", [1.65, 0.12, 0.34], [0, 0.3, 2.1], darkPaint);
    this.addBox("rear spoiler", [1.72, 0.08, 0.28], [0, 1.42, 1.92], darkPaint);
    for (const x of [-0.62, 0.62]) {
      this.addBox("spoiler support", [0.08, 0.28, 0.08], [x, 1.28, 1.88], alloy);
      this.addBox("headlight", [0.48, 0.1, 0.08], [x, 0.82, -2.13], light);
      this.addBox("tail light", [0.52, 0.12, 0.08], [x, 0.82, 2.13], tailLight);
      this.addBox("hood vent", [0.28, 0.025, 0.42], [x * 0.72, 0.985, -1.48], darkPaint);
    }

    for (const x of [-0.98, 0.98]) {
      for (const z of [-1.38, 1.38]) {
        const wheel = new THREE.Group();
        wheel.position.set(x, 0.43, z);
        wheel.name = "wheel";
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.28, 32), rubber);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wheel.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.295, 24), alloy);
        rim.rotation.z = Math.PI / 2;
        rim.castShadow = true;
        wheel.add(rim);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.31, 16), darkPaint);
        hub.rotation.z = Math.PI / 2;
        wheel.add(hub);

        for (let i = 0; i < 10; i++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.045), alloy);
          spoke.position.y = 0;
          spoke.rotation.x = (Math.PI * 2 * i) / 10;
          spoke.position.z = 0;
          wheel.add(spoke);
        }

        this.root.add(wheel);
        this.wheels.push(wheel);
      }
    }

    this.root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }

  private addBox(
    name: string,
    size: [number, number, number],
    position: [number, number, number],
    material: THREE.Material,
    rotationX = 0
  ): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...position);
    mesh.rotation.x = rotationX;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  get currentSpeed(): number {
    return Math.abs(this.speed) * 3.6;
  }

  update(deltaSeconds: number, input: InputController): void {
    const throttle = input.isDown("w", "arrowup") ? 1 : 0;
    const reverse = input.isDown("s", "arrowdown") ? 1 : 0;
    const braking = input.isDown(" ", "arrowdown") && this.speed > 0;
    const handbrake = input.isDown(" ");
    const steerInput = (input.isDown("a", "arrowleft") ? 1 : 0) -
      (input.isDown("d", "arrowright") ? 1 : 0);

    const acceleration = 13.5;
    const serviceBrake = 26;
    if (throttle) this.speed += acceleration * deltaSeconds;
    if (reverse) this.speed -= acceleration * 0.72 * deltaSeconds;
    if (braking) this.speed = Math.max(0, this.speed - serviceBrake * deltaSeconds);
    if (handbrake && !braking) this.speed *= Math.max(0, 1 - 5.5 * deltaSeconds);
    if (!throttle && !reverse && !braking && !handbrake) {
      this.speed *= Math.max(0, 1 - 0.48 * deltaSeconds);
    }
    this.speed = THREE.MathUtils.clamp(this.speed, -12, 62);

    const steerTarget = steerInput * 0.48;
    this.steering = THREE.MathUtils.damp(this.steering, steerTarget, 8, deltaSeconds);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 5, 0, 1);
    this.root.rotation.y += this.steering * speedFactor * Math.sign(this.speed || 1) * deltaSeconds * 1.65;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.root.quaternion);
    this.root.position.addScaledVector(forward, this.speed * deltaSeconds);

    const wheelSpin = (this.speed * deltaSeconds) / 0.41;
    for (let i = 0; i < this.wheels.length; i++) {
      const wheel = this.wheels[i];
      wheel.rotation.x -= wheelSpin;
      if (i < 2) wheel.rotation.y = this.steering;
    }

    if (this.brakeLights) {
      this.brakeLights.emissiveIntensity = braking || handbrake ? 3.2 : 1.4;
    }
  }
}
