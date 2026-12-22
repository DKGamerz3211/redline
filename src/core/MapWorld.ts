import * as THREE from "three";

const WORLD_SIZE = 8000;
const TERRAIN_SEGMENTS = 800;
const ORIGIN_HEIGHT =
  27 +
  Math.exp(-((900 ** 2) / 2_800_000 + (2700 ** 2) / 1_900_000)) * 260 +
  Math.exp(-((2100 ** 2) / 3_000_000 + (1900 ** 2) / 2_000_000)) * -18 +
  28;

function terrainHeight(x: number, z: number): number {
  const hills = Math.sin(x * 0.00115) * 34 + Math.cos(z * 0.00135) * 27 +
    Math.sin((x + z) * 0.00072) * 22 + Math.sin(x * 0.0037 + z * 0.0021) * 5 +
    Math.cos(z * 0.0044 - x * 0.0018) * 4;
  const highlands = Math.exp(-(((x + 900) ** 2) / 2_800_000 + ((z + 2700) ** 2) / 1_900_000)) * 260;
  const basin = Math.exp(-(((x - 2100) ** 2) / 3_000_000 + ((z - 1900) ** 2) / 2_000_000)) * -18;
  const coastalShelf = THREE.MathUtils.smoothstep(x, -3900, -2100) * 28;
  return hills + highlands + basin + coastalShelf - ORIGIN_HEIGHT;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
}

type Collider = { x: number; z: number; halfX: number; halfZ: number; minY: number; maxY: number };
type RoadSegment = { ax: number; az: number; bx: number; bz: number; ay: number; by: number; halfWidth: number };

export class MapWorld {
  readonly root = new THREE.Group();
  private readonly random = seededRandom(731942);
  private readonly colliders: Collider[] = [];
  private readonly roadSegments: RoadSegment[] = [];

  constructor() {
    this.root.name = "Aurelia open world · 8 km × 8 km";
    this.buildTerrain(); this.buildOcean(); this.buildRoadNetwork();
    this.buildCity(); this.buildSatelliteCities(); this.buildIndustrialBasin(); this.buildHighlands();
    this.buildVegetation(); this.buildLandmarks();
  }

  heightAt(x: number, z: number): number {
    let surface = terrainHeight(x, z);
    // The rendered asphalt sits 22 cm above the heightfield. Use that same surface for tire contact.
    for (const road of this.roadSegments) {
      const dx = road.bx - road.ax, dz = road.bz - road.az;
      const lengthSq = dx * dx + dz * dz;
      const t = lengthSq > 0 ? THREE.MathUtils.clamp(((x - road.ax) * dx + (z - road.az) * dz) / lengthSq, 0, 1) : 0;
      const px = road.ax + dx * t, pz = road.az + dz * t;
      if ((x - px) ** 2 + (z - pz) ** 2 <= road.halfWidth * road.halfWidth) {
        surface = Math.max(surface, THREE.MathUtils.lerp(road.ay, road.by, t));
      }
    }
    return surface;
  }

  resolveCollision(position: THREE.Vector3, yaw: number, halfWidth: number, halfLength: number): boolean {
    let hit = false;
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const forwardX = Math.sin(yaw), forwardZ = Math.cos(yaw);
    // Oriented-rectangle vs axis-aligned obstacle SAT. The footprint covers bumpers and all tires.
    for (let pass = 0; pass < 6; pass++) {
      let best: { axisX: number; axisZ: number; depth: number; sign: number } | undefined;
      let smallest = Infinity;
      for (const box of this.colliders) {
        if (position.y > box.maxY + 2.8 || position.y + 2.8 < box.minY) continue;
        const dx = position.x - box.x, dz = position.z - box.z;
        const axes: [number, number][] = [[1, 0], [0, 1], [rightX, rightZ], [forwardX, forwardZ]];
        let overlaps = true;
        let localBest: { axisX: number; axisZ: number; depth: number; sign: number } | undefined;
        let localSmallest = Infinity;
        for (const [ax, az] of axes) {
          const carRadius = halfWidth * Math.abs(ax * rightX + az * rightZ) +
            halfLength * Math.abs(ax * forwardX + az * forwardZ);
          const boxRadius = box.halfX * Math.abs(ax) + box.halfZ * Math.abs(az);
          const projection = dx * ax + dz * az;
          const penetration = carRadius + boxRadius - Math.abs(projection);
          if (penetration <= 0) { overlaps = false; break; }
          if (penetration < localSmallest) {
            localSmallest = penetration;
            localBest = { axisX: ax, axisZ: az, depth: penetration, sign: projection >= 0 ? 1 : -1 };
          }
        }
        if (overlaps && localBest && localSmallest < smallest) {
          smallest = localSmallest;
          best = localBest;
        }
      }
      if (!best) break;
      position.x += best.axisX * best.sign * (best.depth + .035);
      position.z += best.axisZ * best.sign * (best.depth + .035);
      hit = true;
    }
    return hit;
  }

  private addCollider(x: number, z: number, halfX: number, halfZ: number, height: number): void {
    this.colliders.push({ x, z, halfX, halfZ, minY: terrainHeight(x, z), maxY: terrainHeight(x, z) + height });
  }

  private buildTerrain(): void {
    const geometry = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const low = new THREE.Color("#4e6250"), high = new THREE.Color("#777d6b"), rock = new THREE.Color("#77756d");
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i), y = terrainHeight(x, z);
      positions.setY(i, y);
      const color = low.clone().lerp(high, THREE.MathUtils.clamp((y + 20) / 280, 0, 1));
      if (y > 145) color.lerp(rock, THREE.MathUtils.clamp((y - 145) / 150, 0, 0.65));
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const terrain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    terrain.receiveShadow = true; terrain.name = "Aurelia terrain · 64 km²"; this.root.add(terrain);
  }

  private buildOcean(): void {
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(3400, 9000),
      new THREE.MeshStandardMaterial({ color: "#24536b", roughness: 0.28, metalness: 0.18 }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.set(-4300, 5, 0); ocean.name = "Aurelia western ocean"; this.root.add(ocean);
    const coast = new THREE.Mesh(new THREE.PlaneGeometry(900, 8000),
      new THREE.MeshStandardMaterial({ color: "#b5a17c", roughness: 1 }));
    coast.rotation.x = -Math.PI / 2; coast.position.set(-2550, 0.4, 0); this.root.add(coast);
  }

  private addRoad(points: THREE.Vector3[], width: number, material: THREE.Material, name: string): void {
    const curve = new THREE.CatmullRomCurve3(points), segments = Math.max(100, points.length * 70);
    const vertices: number[] = [], indices: number[] = [], up = new THREE.Vector3(0, 1, 0);
    let previousCenter: THREE.Vector3 | undefined;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, center = curve.getPointAt(t);
      center.y = terrainHeight(center.x, center.z) + 0.22;
      if (previousCenter) this.roadSegments.push({ ax: previousCenter.x, az: previousCenter.z, bx: center.x, bz: center.z, ay: previousCenter.y, by: center.y, halfWidth: width / 2 });
      previousCenter = center.clone();
      const tangent = curve.getTangentAt(t).setY(0).normalize();
      const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
      vertices.push(center.x - side.x * width / 2, center.y, center.z - side.z * width / 2,
        center.x + side.x * width / 2, center.y, center.z + side.z * width / 2);
      if (i < segments) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const road = new THREE.Mesh(geometry, material); road.name = name; road.receiveShadow = true; this.root.add(road);
    const dashGeometry=new THREE.BoxGeometry(.18,.035,5.2);
    const dashMaterial=new THREE.MeshStandardMaterial({color:"#d9d7c9",roughness:.85,emissive:"#242321",emissiveIntensity:.08});
    const dashCount=Math.floor(segments/30);
    const dashes=new THREE.InstancedMesh(dashGeometry,dashMaterial,dashCount);
    const dummy=new THREE.Object3D();
    for(let i=0;i<dashCount;i++){
      const t=Math.min(.999,(i*30+12)/segments),p=curve.getPointAt(t),tangent=curve.getTangentAt(t).setY(0).normalize();
      p.y=terrainHeight(p.x,p.z)+.29;
      dummy.position.copy(p);dummy.rotation.set(0,Math.atan2(tangent.x,tangent.z),0);dummy.updateMatrix();dashes.setMatrixAt(i,dummy.matrix);
    }
    dashes.name=name+" lane dashes";this.root.add(dashes);
  }

  private buildRoadNetwork(): void {
    const asphalt = new THREE.MeshStandardMaterial({ color: "#292e33", roughness: 0.88 });
    const highway = new THREE.MeshStandardMaterial({ color: "#24292e", roughness: 0.82 });
    this.addRoad([[-3600,-1700],[-2600,-1200],[-1500,-900],[-300,-300],[900,200],[2100,900],[3500,1600]].map(([x,z]) => new THREE.Vector3(x,0,z)), 22, highway, "Coastal Highway");
    this.addRoad([[-1500,-3600],[-900,-2400],[0,-1400],[900,-500],[1600,800],[2100,2300],[2700,3600]].map(([x,z]) => new THREE.Vector3(x,0,z)), 14, asphalt, "Highlands descent");
    this.addRoad([[-3000,1800],[-1800,1400],[-500,1100],[700,1200],[1900,1900],[3200,2700]].map(([x,z]) => new THREE.Vector3(x,0,z)), 16, asphalt, "Southern industrial route");
    this.addRoad([[-1600,-900],[-2200,-1350],[-2750,-1950],[-3150,-2550]].map(([x,z])=>new THREE.Vector3(x,0,z)),14,highway,"Westport connector");
    this.addRoad([[1800,2100],[2300,2500],[2850,3050],[3450,3450]].map(([x,z])=>new THREE.Vector3(x,0,z)),14,highway,"East Ridge connector");
    for (let x = 500; x <= 2200; x += 260) this.addRoad([new THREE.Vector3(x,0,-500),new THREE.Vector3(x+35,0,400),new THREE.Vector3(x-20,0,1400)],12,asphalt,"Aurelia City avenue");
    for (let z = -400; z <= 1300; z += 260) this.addRoad([new THREE.Vector3(350,0,z),new THREE.Vector3(1250,0,z+20),new THREE.Vector3(2350,0,z-25)],12,asphalt,"Aurelia City street");
  }

  private addBuilding(x:number,z:number,width:number,depth:number,height:number,color:string):void {
    const baseY=terrainHeight(x,z);
    const building = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),new THREE.MeshStandardMaterial({color,roughness:.82,metalness:.12}));
    building.position.set(x,baseY+height/2-.12,z); building.castShadow=true; building.receiveShadow=true;
    building.name="Aurelia City building"; this.root.add(building);
    const windowMat=new THREE.MeshStandardMaterial({color:"#a9c1ce",emissive:"#526b79",emissiveIntensity:.25,metalness:.2,roughness:.38});
    const rows=Math.max(1,Math.min(5,Math.floor(height/13))),cols=Math.max(2,Math.min(5,Math.floor(width/9)));
    const windows=new THREE.InstancedMesh(new THREE.BoxGeometry(Math.max(1.8,width*.12),Math.max(2,height*.075),.22),windowMat,rows*cols*2);
    const dummy=new THREE.Object3D();let index=0;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const wy=baseY-height/2-.12+height*(row+1)/(rows+1);
      dummy.position.set(x-width/2+width*(col+1)/(cols+1),wy,z-depth/2-.13);dummy.updateMatrix();windows.setMatrixAt(index++,dummy.matrix);
      dummy.position.z=z+depth/2+.13;dummy.updateMatrix();windows.setMatrixAt(index++,dummy.matrix);
    }
    windows.name="building facade windows";this.root.add(windows);
    const rooftop=new THREE.Mesh(new THREE.BoxGeometry(width*.22,Math.max(1.5,height*.035),depth*.2),new THREE.MeshStandardMaterial({color:"#414a52",metalness:.3,roughness:.75}));
    rooftop.position.set(x,baseY+height-.12+.8,z);rooftop.castShadow=true;this.root.add(rooftop);
    this.addCollider(x,z,width/2,depth/2,height-.12);
    this.addStaticShadow(x,z,Math.max(width,depth)*0.72,Math.max(width,depth)*0.55);
  }

  private addStaticShadow(x:number,z:number,width:number,depth:number):void {
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(1,16),new THREE.MeshBasicMaterial({color:"#111820",transparent:true,opacity:.22,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2; shadow.position.set(x,terrainHeight(x,z)+.12,z); shadow.scale.set(width,depth,1); shadow.name="baked-style static shadow"; this.root.add(shadow);
  }

  private buildCity():void {
    const palette=["#747d85","#8b8c86","#5d6873","#a19b8d","#68757b"], random=seededRandom(2481);
    for(let x=520;x<=2250;x+=125) for(let z=-450;z<=1320;z+=125) {
      if(random()<.18) continue;
      const px=x+(random()-.5)*34,pz=z+(random()-.5)*34,height=12+random()*70;
      // Keep building footprints out of the planned city street corridors.
      const avenueIndex=Math.round((px-500)/260);
      const avenueCenter=500+avenueIndex*260;
      const streetIndex=Math.round((pz+400)/260);
      const streetCenter=-400+streetIndex*260;
      if(Math.abs(px-avenueCenter)<28 || Math.abs(pz-streetCenter)<28) continue;
      this.addBuilding(px,pz,34+random()*18,34+random()*18,height,palette[Math.floor(random()*palette.length)]);
    }
  }

  private buildSatelliteCities():void {
    const palette=["#777f87","#92938c","#626e78","#a39b8d","#68777d"];
    const towns=[{cx:-3150,cz:-2600,seed:421,width:7,depth:6},{cx:3450,cz:3400,seed:882,width:6,depth:6}];
    for(const town of towns){
      const random=seededRandom(town.seed);
      for(let ix=0;ix<town.width;ix++)for(let iz=0;iz<town.depth;iz++){
        if(random()<.14)continue;
        const x=town.cx+(ix-(town.width-1)/2)*118+(random()-.5)*24;
        const z=town.cz+(iz-(town.depth-1)/2)*118+(random()-.5)*24;
        const h=14+random()*54,w=30+random()*22,d=30+random()*22;
        // A compact street grid leaves broad clear corridors between blocks.
        if(ix%2===0&&Math.abs(x-town.cx)%236<32)continue;
        if(iz%2===0&&Math.abs(z-town.cz)%236<32)continue;
        this.addBuilding(x,z,w,d,h,palette[Math.floor(random()*palette.length)]);
      }
      const sign=new THREE.Mesh(new THREE.BoxGeometry(90,18,3),new THREE.MeshStandardMaterial({color:"#26333d",emissive:"#17384a",emissiveIntensity:.35}));
      sign.position.set(town.cx,terrainHeight(town.cx,town.cz)+18,town.cz-420);this.root.add(sign);
    }
  }

  private buildIndustrialBasin():void {
    const concrete=new THREE.MeshStandardMaterial({color:"#777d80",roughness:.9}),metal=new THREE.MeshStandardMaterial({color:"#9aa1a5",metalness:.72,roughness:.38});
    for(let i=0;i<12;i++){const x=1900+(i%4)*210,z=1850+Math.floor(i/4)*230,w=new THREE.Mesh(new THREE.BoxGeometry(150,24,105),concrete);
      w.position.set(x,terrainHeight(x,z)+12,z);w.castShadow=true;this.root.add(w);this.addCollider(x,z,75,52.5,24);this.addStaticShadow(x,z,110,80);}
    for(let i=0;i<7;i++){const x=1750+i*125,z=2650+(i%2)*100,t=new THREE.Mesh(new THREE.CylinderGeometry(24,24,42,24),metal);
      t.position.set(x,terrainHeight(x,z)+21,z);t.castShadow=true;this.root.add(t);this.addCollider(x,z,24,24,42);this.addStaticShadow(x,z,36,30);}
  }

  private buildHighlands():void {
    // Snow is vertex-colored onto each mountain's own surface. No overlapping
    // snow-cap mesh means no z-fighting at the snowline.
    const rock = new THREE.Color("#77766f"), snow = new THREE.Color("#e2e8eb");
    const random = seededRandom(99021);
    const mountainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    for (let i = 0; i < 42; i++) {
      const x = -2100 + random() * 2500, z = -3500 + random() * 1250;
      const radius = 130 + random() * 270, height = radius * (1.35 + random() * 1.25);
      const geometry = new THREE.ConeGeometry(radius, height, 9, 7);
      const positions = geometry.attributes.position as THREE.BufferAttribute;
      const colors: number[] = [];
      const snowline = .57 + random() * .035;
      for (let vertex = 0; vertex < positions.count; vertex++) {
        const normalizedHeight = (positions.getY(vertex) + height / 2) / height;
        const blend = THREE.MathUtils.smoothstep(normalizedHeight, snowline, .78);
        const color = rock.clone().lerp(snow, blend);
        colors.push(color.r, color.g, color.b);
      }
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      const mountain = new THREE.Mesh(geometry, mountainMaterial);
      const base = terrainHeight(x, z);
      mountain.position.set(x, base + height / 2 + .35, z);
      mountain.rotation.y = random() * Math.PI * 2;
      mountain.rotation.z = (random() - .5) * .07;
      mountain.castShadow = true; mountain.receiveShadow = true;
      mountain.name = "jagged snowline mountain";
      this.root.add(mountain);
      this.addCollider(x, z, radius * .58, radius * .58, height);
      this.addStaticShadow(x, z, radius * .9, radius * .72);
    }
  }

  private buildVegetation():void {
    const trunkMat=new THREE.MeshStandardMaterial({color:"#514338",roughness:1}),crownMat=new THREE.MeshStandardMaterial({color:"#304d39",roughness:1});
    const trunkGeo=new THREE.CylinderGeometry(.7,1.1,8,6),crownGeo=new THREE.ConeGeometry(5.5,18,7);
    const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,420),crowns=new THREE.InstancedMesh(crownGeo,crownMat,420),o=new THREE.Object3D(),random=this.random;let count=0;
    for(let i=0;i<420;i++){const x=-3700+random()*7200,z=-3900+random()*7600;
      if((x>350&&x<2400&&z> -550&&z<1450)||(x>1650&&x<2800&&z>1700&&z<2900)||x< -2850)continue;
      const y=terrainHeight(x,z),rot=random()*Math.PI*2,s=.7+random()*1.15;
      o.position.set(x,y+4*s,z);o.rotation.set(0,rot,0);o.scale.setScalar(s);o.updateMatrix();trunks.setMatrixAt(count,o.matrix);
      o.position.set(x,y+16*s,z);o.updateMatrix();crowns.setMatrixAt(count,o.matrix);count++;
      this.colliders.push({x,z,halfX:2.1*s,halfZ:2.1*s,minY:y,maxY:y+18*s});
    }
    trunks.count=count;crowns.count=count;trunks.castShadow=true;crowns.castShadow=true;trunks.name="Aurelia tree trunks";crowns.name="Aurelia tree crowns";this.root.add(trunks,crowns);
  }

  private buildLandmarks():void {
    const x=1050,z=0,tower=new THREE.Mesh(new THREE.CylinderGeometry(8,15,180,12),new THREE.MeshStandardMaterial({color:"#aab4bd",metalness:.65,roughness:.3}));
    tower.position.set(x,terrainHeight(x,z)+90,z);tower.castShadow=true;tower.name="Aurelia observation tower";this.root.add(tower);
    this.addCollider(x,z,15,15,180);this.addStaticShadow(x,z,22,18);
  }
}
