import * as THREE from "three";

const WORLD_SIZE = 8000;
const TERRAIN_SEGMENTS = 256;

const ORIGIN_HEIGHT =
  27 +
  Math.exp(-((900 ** 2) / 2_800_000 + (2700 ** 2) / 1_900_000)) * 260 +
  Math.exp(-((2100 ** 2) / 3_000_000 + (1900 ** 2) / 2_000_000)) * -18 +
  28;

function terrainHeight(x: number, z: number): number {
  const hills =
    Math.sin(x * 0.00115) * 34 +
    Math.cos(z * 0.00135) * 27 +
    Math.sin((x + z) * 0.00072) * 22;
  const highlands = Math.exp(-(((x + 900) ** 2) / 2_800_000 + ((z + 2700) ** 2) / 1_900_000)) * 260;
  const basin = Math.exp(-(((x - 2100) ** 2) / 3_000_000 + ((z - 1900) ** 2) / 2_000_000)) * -18;
  const coastalShelf = THREE.MathUtils.smoothstep(x, -3900, -2100) * 28;
  return hills + highlands + basin + coastalShelf - ORIGIN_HEIGHT;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export class MapWorld {
  readonly root = new THREE.Group();
  private readonly random = seededRandom(731942);

  constructor() {
    this.root.name = "Aurelia open world · 8 km × 8 km";
    this.buildTerrain();
    this.buildOcean();
    this.buildRoadNetwork();
    this.buildCity();
    this.buildIndustrialBasin();
    this.buildHighlands();
    this.buildVegetation();
    this.buildLandmarks();
  }

  private buildTerrain(): void {
    const geometry = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const low = new THREE.Color("#4e6250");
    const high = new THREE.Color("#777d6b");
    const rock = new THREE.Color("#77756d");

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const y = terrainHeight(x, z);
      positions.setY(i, y);

      const altitude = THREE.MathUtils.clamp((y + 20) / 280, 0, 1);
      const color = low.clone().lerp(high, altitude);
      if (y > 145) color.lerp(rock, THREE.MathUtils.clamp((y - 145) / 150, 0, 0.65));
      colors.push(color.r, color.g, color.b);
    }

    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const terrain = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })
    );
    terrain.receiveShadow = true;
    terrain.name = "Aurelia terrain · 64 km²";
    this.root.add(terrain);
  }

  private buildOcean(): void {
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(3400, 9000),
      new THREE.MeshStandardMaterial({ color: "#24536b", roughness: 0.28, metalness: 0.18 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(-4300, 5, 0);
    ocean.name = "Aurelia western ocean";
    this.root.add(ocean);

    const coast = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 8000),
      new THREE.MeshStandardMaterial({ color: "#b5a17c", roughness: 1 })
    );
    coast.rotation.x = -Math.PI / 2;
    coast.position.set(-2550, 0.4, 0);
    this.root.add(coast);
  }

  private addRoad(points: THREE.Vector3[], width: number, material: THREE.Material, name: string): void {
    const curve = new THREE.CatmullRomCurve3(points);
    const segments = Math.max(100, points.length * 70);
    const vertices: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const center = curve.getPointAt(t);
      center.y = terrainHeight(center.x, center.z) + 0.08;
      const tangent = curve.getTangentAt(t).setY(0).normalize();
      const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
      vertices.push(
        center.x - side.x * width / 2, center.y, center.z - side.z * width / 2,
        center.x + side.x * width / 2, center.y, center.z + side.z * width / 2
      );
      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const road = new THREE.Mesh(geometry, material);
    road.name = name;
    road.receiveShadow = true;
    road.position.y += 0.04;
    this.root.add(road);
  }

  private buildRoadNetwork(): void {
    const asphalt = new THREE.MeshStandardMaterial({ color: "#292e33", roughness: 0.88 });
    const highway = new THREE.MeshStandardMaterial({ color: "#24292e", roughness: 0.82 });
    const main = [
      new THREE.Vector3(-3600, 0, -1700),
      new THREE.Vector3(-2600, 0, -1200),
      new THREE.Vector3(-1500, 0, -900),
      new THREE.Vector3(-300, 0, -300),
      new THREE.Vector3(900, 0, 200),
      new THREE.Vector3(2100, 0, 900),
      new THREE.Vector3(3500, 0, 1600)
    ];
    this.addRoad(main, 22, highway, "Coastal Highway · main route");
    this.addRoad([
      new THREE.Vector3(-1500, 0, -3600),
      new THREE.Vector3(-900, 0, -2400),
      new THREE.Vector3(0, 0, -1400),
      new THREE.Vector3(900, 0, -500),
      new THREE.Vector3(1600, 0, 800),
      new THREE.Vector3(2100, 0, 2300),
      new THREE.Vector3(2700, 0, 3600)
    ], 14, asphalt, "Highlands descent");
    this.addRoad([
      new THREE.Vector3(-3000, 0, 1800),
      new THREE.Vector3(-1800, 0, 1400),
      new THREE.Vector3(-500, 0, 1100),
      new THREE.Vector3(700, 0, 1200),
      new THREE.Vector3(1900, 0, 1900),
      new THREE.Vector3(3200, 0, 2700)
    ], 16, asphalt, "Southern industrial route");

    // Aurelia City street grid.
    for (let x = 500; x <= 2200; x += 260) {
      this.addRoad([
        new THREE.Vector3(x, 0, -500),
        new THREE.Vector3(x + 35, 0, 400),
        new THREE.Vector3(x - 20, 0, 1400)
      ], 12, asphalt, "Aurelia City avenue");
    }
    for (let z = -400; z <= 1300; z += 260) {
      this.addRoad([
        new THREE.Vector3(350, 0, z),
        new THREE.Vector3(1250, 0, z + 20),
        new THREE.Vector3(2350, 0, z - 25)
      ], 12, asphalt, "Aurelia City street");
    }
  }

  private addBuilding(x: number, z: number, width: number, depth: number, height: number, color: string): void {
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.12 })
    );
    building.position.set(x, terrainHeight(x, z) + height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    building.name = "Aurelia City building";
    this.root.add(building);
  }

  private buildCity(): void {
    const palette = ["#747d85", "#8b8c86", "#5d6873", "#a19b8d", "#68757b"];
    const random = seededRandom(2481);
    for (let x = 520; x <= 2250; x += 125) {
      for (let z = -450; z <= 1320; z += 125) {
        if (random() < 0.18) continue;
        const px = x + (random() - 0.5) * 34;
        const pz = z + (random() - 0.5) * 34;
        const height = 12 + random() * 70;
        this.addBuilding(px, pz, 55 + random() * 35, 55 + random() * 35, height, palette[Math.floor(random() * palette.length)]);
      }
    }
  }

  private buildIndustrialBasin(): void {
    const concrete = new THREE.MeshStandardMaterial({ color: "#777d80", roughness: 0.9 });
    const metal = new THREE.MeshStandardMaterial({ color: "#9aa1a5", metalness: 0.72, roughness: 0.38 });
    for (let i = 0; i < 12; i++) {
      const x = 1900 + (i % 4) * 210;
      const z = 1850 + Math.floor(i / 4) * 230;
      const warehouse = new THREE.Mesh(new THREE.BoxGeometry(150, 24, 105), concrete);
      warehouse.position.set(x, terrainHeight(x, z) + 12, z);
      warehouse.castShadow = true;
      this.root.add(warehouse);
    }
    for (let i = 0; i < 7; i++) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 42, 24), metal);
      const x = 1750 + i * 125;
      const z = 2650 + (i % 2) * 100;
      tank.position.set(x, terrainHeight(x, z) + 21, z);
      tank.castShadow = true;
      this.root.add(tank);
    }
  }

  private buildHighlands(): void {
    const rockMaterial = new THREE.MeshStandardMaterial({ color: "#77766f", roughness: 1 });
    const random = seededRandom(99021);
    for (let i = 0; i < 24; i++) {
      const x = -2100 + random() * 2500;
      const z = -3500 + random() * 1250;
      const radius = 120 + random() * 260;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(radius, radius * (1.1 + random()), 7), rockMaterial);
      hill.position.set(x, terrainHeight(x, z) + radius * 0.35, z);
      hill.rotation.y = random() * Math.PI;
      hill.castShadow = true;
      hill.receiveShadow = true;
      hill.name = "Highlands rock formation";
      this.root.add(hill);
    }
  }

  private buildVegetation(): void {
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#514338", roughness: 1 });
    const crownMaterial = new THREE.MeshStandardMaterial({ color: "#304d39", roughness: 1 });
    const trunkGeometry = new THREE.CylinderGeometry(0.7, 1.1, 8, 6);
    const crownGeometry = new THREE.ConeGeometry(5.5, 18, 7);
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, 420);
    const crowns = new THREE.InstancedMesh(crownGeometry, crownMaterial, 420);
    const transform = new THREE.Object3D();
    const random = this.random;
    let count = 0;

    for (let i = 0; i < 420; i++) {
      const x = -3700 + random() * 7200;
      const z = -3900 + random() * 7600;
      // Keep the dense city blocks, industrial yards, and road shoulders readable.
      if ((x > 350 && x < 2400 && z > -550 && z < 1450) ||
          (x > 1650 && x < 2800 && z > 1700 && z < 2900)) continue;
      if (x < -2850) continue;

      const y = terrainHeight(x, z);
      const rotation = random() * Math.PI * 2;
      const scale = 0.7 + random() * 1.15;

      transform.position.set(x, y + 4 * scale, z);
      transform.rotation.set(0, rotation, 0);
      transform.scale.setScalar(scale);
      transform.updateMatrix();
      trunks.setMatrixAt(count, transform.matrix);

      transform.position.set(x, y + 16 * scale, z);
      transform.updateMatrix();
      crowns.setMatrixAt(count, transform.matrix);
      count++;
    }

    trunks.count = count;
    crowns.count = count;
    trunks.castShadow = true;
    crowns.castShadow = true;
    trunks.name = "Aurelia tree trunks · instanced";
    crowns.name = "Aurelia tree crowns · instanced";
    this.root.add(trunks, crowns);
  }

  private buildLandmarks(): void {
    const towerMaterial = new THREE.MeshStandardMaterial({ color: "#aab4bd", metalness: 0.65, roughness: 0.3 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(8, 15, 180, 12), towerMaterial);
    tower.position.set(1050, terrainHeight(1050, 0) + 90, 0);
    tower.castShadow = true;
    tower.name = "Aurelia observation tower";
    this.root.add(tower);
  }
}
