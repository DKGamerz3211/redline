import * as THREE from "three";

function hash(x:number,z:number){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);}
function smooth(t:number){return t*t*(3-2*t);}
function noise(x:number,z:number){
 const ix=Math.floor(x),iz=Math.floor(z),fx=smooth(x-ix),fz=smooth(z-iz);
 const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,fx),THREE.MathUtils.lerp(c,d,fx),fz)*2-1;
}
function fbm(x:number,z:number){let v=0,amp=.55,f=.0018,total=0;for(let i=0;i<5;i++){v+=noise(x*f,z*f)*amp;total+=amp;amp*=.5;f*=2.05;}return v/total;}
export function terrainHeight(x:number,z:number){
 const radial=Math.sqrt((x/1.08)**2+((z+650)/.92)**2);
 const coast=THREE.MathUtils.smoothstep(2100-radial,0,360);
 const broad=fbm(x,z)*155+fbm(x+800,z-500)*85;
 const ridge=Math.pow(Math.abs(noise(x*.0025,z*.0025)),1.7)*310;
 let h= -38 + coast*(75+broad+ridge);
 const runwayBlend=1-THREE.MathUtils.smoothstep(Math.hypot(x,z+850),95,260);
 h=THREE.MathUtils.lerp(h,-1,runwayBlend);
 return Math.max(-42,h);
}
export function createTerrain(){
 const size=5200,segments=180,positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const color=new THREE.Color();
 for(let z=0;z<=segments;z++)for(let x=0;x<=segments;x++){
  const wx=(x/segments-.5)*size,wz=(z/segments-.5)*size-650;
  const h=terrainHeight(wx,wz);positions.push(wx,h,wz);
  const slope=Math.abs(fbm(wx+10,wz+10)-fbm(wx-10,wz-10));
  if(h<8)color.set("#c8b98d");
  else if(h>390)color.set("#e1e5e7");
  else if(slope>.16)color.set("#777b76");
  else if(h>220)color.set("#526b59");
  else color.set("#47704d");
  const variation=(noise(wx*.035,wz*.035)+1)*.035;color.multiplyScalar(.94+variation);
  colors.push(color.r,color.g,color.b);
 }
 for(let z=0;z<segments;z++)for(let x=0;x<segments;x++){
  const a=z*(segments+1)+x,b=a+1,c=a+segments+1,d=c+1;indices.push(a,c,b,b,c,d);
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96}));mesh.frustumCulled=true;mesh.receiveShadow=false;return mesh;
}
export function createOcean(){
 const geometry=new THREE.PlaneGeometry(16000,16000,1,1);
 const material=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  vertexShader:`varying vec2 vUv; varying vec3 vWorld; uniform float uTime;
   void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*.002+uTime)*1.4+cos(p.y*.0017+uTime*.7)*1.1;vec4 world=modelMatrix*vec4(p,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vWorld;uniform float uTime;
   void main(){float wave=sin(vWorld.x*.018+uTime*1.2)*cos(vWorld.z*.014-uTime);float shine=smoothstep(.88,1.0,wave)*.22;vec3 deep=vec3(.018,.12,.19);vec3 shallow=vec3(.035,.28,.34);vec3 col=mix(deep,shallow,clamp((wave+1.0)*.23,0.0,.45))+shine;gl_FragColor=vec4(col,1.0);}`
 });
 const ocean=new THREE.Mesh(geometry,material);ocean.rotation.x=-Math.PI/2;ocean.position.y=-1;return ocean;
}
