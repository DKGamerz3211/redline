import * as THREE from "three";
import { Vehicle } from "./Vehicle";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1200);
  private readonly vehicle = new Vehicle();

  async initialize(): Promise<void> {
    this.scene.background = new THREE.Color("#9eabb8");
    this.scene.fog = new THREE.Fog("#9eabb8", 85, 320);

    this.camera.position.set(8.5, 5.2, 10.5);
    this.camera.lookAt(0, 0.7, 0);

    const hemisphere = new THREE.HemisphereLight("#dceaff", "#39404a", 2.1);
    this.scene.add(hemisphere);

    const sun = new THREE.DirectionalLight("#fff1dc", 3.2);
    sun.position.set(-35, 55, 25);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.MeshStandardMaterial({ color: "#343b42", roughness: 0.96, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(200, 80, "#82909c", "#59636d");
    grid.position.y = 0.015;
    this.scene.add(grid);

    this.vehicle.root.position.y = 0.02;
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
