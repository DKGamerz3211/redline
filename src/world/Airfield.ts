import * as THREE from "three";
export function createAirfield(){
 const root=new THREE.Group();
 const asphalt=new THREE.MeshStandardMaterial({color:"#30383d",roughness:.9});
 const concrete=new THREE.MeshStandardMaterial({color:"#62686a",roughness:.95});
 const paint=new THREE.MeshBasicMaterial({color:"#e7e5d7"});
 const runway=new THREE.Mesh(new THREE.PlaneGeometry(112,1380),asphalt);runway.rotation.x=-Math.PI/2;runway.position.set(0,.2,-850);root.add(runway);
 const taxi=new THREE.Mesh(new THREE.PlaneGeometry(230,28),concrete);taxi.rotation.x=-Math.PI/2;taxi.position.set(0,.12,-100);root.add(taxi);
 const markings=new THREE.InstancedMesh(new THREE.BoxGeometry(2.8,.08,36),paint,28),dummy=new THREE.Object3D();
 for(let i=0;i<28;i++){dummy.position.set(0,.28,-1480+i*47);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();markings.setMatrixAt(i,dummy.matrix);}root.add(markings);
 const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(8,.08,2.5),paint,18);
 for(let i=0;i<18;i++){dummy.position.set(-43+(i%9)*10.7,.29,-1510+Math.floor(i/9)*18);dummy.updateMatrix();bars.setMatrixAt(i,dummy.matrix);}root.add(bars);
 const buildingMat=new THREE.MeshStandardMaterial({color:"#7b8589",roughness:.82});
 const hangarGeo=new THREE.BoxGeometry(54,22,38),hangars=new THREE.InstancedMesh(hangarGeo,buildingMat,4);
 for(let i=0;i<4;i++){dummy.position.set(155+i*68,11,-1100);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();hangars.setMatrixAt(i,dummy.matrix);}root.add(hangars);
 const tower=new THREE.Group();
 const base=new THREE.Mesh(new THREE.BoxGeometry(22,42,22),buildingMat);base.position.y=21;tower.add(base);
 const glass=new THREE.Mesh(new THREE.BoxGeometry(28,10,28),new THREE.MeshStandardMaterial({color:"#284c5b",metalness:.35,roughness:.2}));glass.position.y=46;tower.add(glass);tower.position.set(-155,0,-1120);root.add(tower);
 const lightMat=new THREE.MeshBasicMaterial({color:"#ffcf83"});
 const lights=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,5),lightMat,42);
 for(let i=0;i<42;i++){const side=i%2?1:-1,step=Math.floor(i/2);dummy.position.set(side*65,.7,-1510+step*62);dummy.scale.setScalar(1.6);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);}root.add(lights);
 return root;
}
