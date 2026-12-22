import * as THREE from "three";
import { MapWorld } from "./MapWorld";
import { Vehicle } from "./Vehicle";
import { InputController } from "./Controls";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(65, 1, 0.1, 9000);
  private readonly vehicle = new Vehicle();
  private readonly map = new MapWorld();
  private readonly input = new InputController();
  private cameraYaw = Math.PI * 0.25;
  private cameraPitch = 0.24;
  private cameraDistance = 11;
  private readonly cameraTarget = new THREE.Vector3();
  private readonly desiredCameraPosition = new THREE.Vector3();

  async initialize(): Promise<void> {
    this.scene.background = new THREE.Color("#9eabb8");
    this.scene.fog = new THREE.Fog("#9eabb8", 1800, 6800);

    const hemisphere = new THREE.HemisphereLight("#dceaff", "#39404a", 2.1);
    this.scene.add(hemisphere);

    const sun = new THREE.DirectionalLight("#fff1dc", 3.2);
    sun.position.set(-350, 550, 250);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -180;
    sun.shadow.camera.right = 180;
    sun.shadow.camera.top = 180;
    sun.shadow.camera.bottom = -180;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);

    this.scene.add(this.map.root);
    this.vehicle.root.position.set(0, 0.02, 0);
    this.scene.add(this.vehicle.root);
    this.updateCamera(1);
  }

  update(deltaSeconds: number): void {
    this.vehicle.update(deltaSeconds, this.input);
    this.updateCamera(deltaSeconds);
    window.dispatchEvent(new CustomEvent("redline-telemetry", {
      detail: { speed: this.vehicle.currentSpeed, camera: this.input.cameraMode }
    }));
  }

  private updateCamera(deltaSeconds: number): void {
    const pointer = this.input.consumePointerDeltas();
    this.cameraYaw -= pointer.x * 0.004;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + pointer.y * 0.003, -0.15, 1.15);
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + pointer.zoom * 0.012, 4, 38);

    const vehiclePosition = this.vehicle.root.position;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.vehicle.root.quaternion);
    const up = new THREE.Vector3(0, 1, 0);

    if (this.input.cameraMode === "HOOD") {
      this.camera.position.copy(vehiclePosition).add(new THREE.Vector3(0, 1.55, 0)).addScaledVector(forward, -0.65);
      this.cameraTarget.copy(vehiclePosition).addScaledVector(forward, 18).add(new THREE.Vector3(0, 1.2, 0));
    } else if (this.input.cameraMode === "COCKPIT") {
      this.camera.position.copy(vehiclePosition).add(new THREE.Vector3(0, 1.38, 0)).addScaledVector(forward, 0.15);
      this.cameraTarget.copy(vehiclePosition).addScaledVector(forward, 22).add(new THREE.Vector3(0, 1.25, 0));
    } else {
      const cinematic = this.input.cameraMode === "CINEMATIC";
      const distance = cinematic ? this.cameraDistance * 1.65 : this.cameraDistance;
      const yaw = cinematic ? this.cameraYaw + Math.sin(performance.now() * 0.00018) * 0.32 : this.cameraYaw;
      const offset = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(this.cameraPitch) * distance,
        (Math.sin(this.cameraPitch) * distance) + 2.2,
        Math.cos(yaw) * Math.cos(this.cameraPitch) * distance
      );
      this.desiredCameraPosition.copy(vehiclePosition).add(offset);
      this.camera.position.lerp(this.desiredCameraPosition, 1 - Math.exp(-5 * deltaSeconds));
      this.cameraTarget.copy(vehiclePosition).add(new THREE.Vector3(0, 0.8, 0));
    }

    this.camera.up.copy(up);
    this.camera.lookAt(this.cameraTarget);
  }

  resize(aspectRatio: number): void {
    this.camera.aspect = aspectRatio;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.input.dispose();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
  }
}
