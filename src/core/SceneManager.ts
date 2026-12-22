import * as THREE from "three";

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);

  async initialize(): Promise<void> {
    this.scene.background = new THREE.Color("#9eabb8");
    this.scene.fog = new THREE.Fog("#9eabb8", 70, 260);

    this.camera.position.set(13, 11, 18);
    this.camera.lookAt(0, 0, 0);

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
    this.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.MeshStandardMaterial({ color: "#343b42", roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(200, 80, "#82909c", "#59636d");
    grid.position.y = 0.015;
    this.scene.add(grid);

    // Temporary scale reference; the real vehicle arrives in a later milestone.
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.8, 4),
      new THREE.MeshStandardMaterial({ color: "#d71932", roughness: 0.42, metalness: 0.25 })
    );
    marker.position.set(0, 0.4, 0);
    marker.castShadow = true;
    this.scene.add(marker);
  }

  update(_deltaSeconds: number): void {
    // World and vehicle systems will update here in later milestones.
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