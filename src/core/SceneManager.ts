import * as THREE from "three";
import { MapWorld } from "./MapWorld";
import { Vehicle } from "./Vehicle";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(55, 1, 0.1, 9000);
  private readonly vehicle = new Vehicle();
  private readonly map = new MapWorld();

  async initialize(): Promise<void> {
    this.scene.background = new THREE.Color("#9eabb8");
    this.scene.fog = new THREE.Fog("#9eabb8", 1800, 6800);

    // Spawn camera and vehicle just above the normalized terrain origin.
    this.camera.position.set(8.5, 5.8, 10.5);
    this.camera.lookAt(0, 0.45, 0);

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
  }

  update(deltaSeconds: number): void {
    this.vehicle.update(deltaSeconds);
  }

  resize(aspectRatio: number): void {
    this.camera.aspect = aspectRatio;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      }
    });
  }
}
