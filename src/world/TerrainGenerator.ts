import * as THREE from "three";

function hash(x:number,z:number){const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);}
function smooth(t:number){return t*t*(3-2*t);}
function noise(x:number,z:number){
 const ix=Math.floor(x),iz=Math.floor(z),fx=smooth(x-ix),fz=smooth(z-iz);
 const a=hash(ix,iz),b=hash(ix+1,iz),c=hash(ix,iz+1),d=hash(ix+1,iz+1);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,fx),THREE.MathUtils.lerp(c,d,fx),fz)*2-1;
}
function fbm(x:number,z:number){let v=0,amp=.55,f=.0018,total=0;for(let i=0;i<5;i++){v+=noise(x*f,z*f)*amp;total+=amp;amp*=.5;f*=2.05;}return v/total;}
function makeGroundTexture(){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)return new THREE.CanvasTexture(canvas);
 const image=ctx.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,n=hash(x*1.7,y*1.7),grain=hash(x*9.1,y*9.1);
  const v=THREE.MathUtils.clamp(104+n*36+grain*20,45,170);
  image.data[i]=v*.82;image.data[i+1]=v*.91;image.data[i+2]=v*.76;image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.repeat.set(18,18);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
export function terrainHeight(x:number,z:number){
 const radial=Math.sqrt((x/1.08)**2+((z+650)/.92)**2);
 const coast=THREE.MathUtils.smoothstep(2100-radial,0,360);
 const broad=fbm(x,z)*155+fbm(x+800,z-500)*85;
 const ridge=Math.pow(Math.abs(noise(x*.0025,z*.0025)),1.7)*310;
 let h=-38+coast*(75+broad+ridge);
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
  if(h<8)color.set("#bcae88");else if(h>390)color.set("#d4d8da");else if(slope>.16)color.set("#777b76");else if(h>220)color.set("#526b59");else color.set("#47704d");
  const variation=(noise(wx*.035,wz*.035)+1)*.035;color.multiplyScalar(.94+variation);
  colors.push(color.r,color.g,color.b);
 }
 for(let z=0;z<segments;z++)for(let x=0;x<segments;x++){const a=z*(segments+1)+x,b=a+1,c=a+segments+1,d=c+1;indices.push(a,c,b,b,c,d);}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,map:makeGroundTexture(),roughness:.94,metalness:0});
 const mesh=new THREE.Mesh(geo,material);mesh.frustumCulled=true;mesh.receiveShadow=true;return mesh;
}
export function createOcean(){
 const geometry=new THREE.PlaneGeometry(16000,16000,1,1);
 const material=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  vertexShader:`varying vec3 vWorld;varying vec3 vNormal;uniform float uTime;
   void main(){vec3 p=position;float a=sin(p.x*.002+uTime*.55)*.22+cos(p.y*.0017-uTime*.42)*.16;p.z+=a;
   vec4 world=modelMatrix*vec4(p,1.0);vWorld=world.xyz;vNormal=normalize(mat3(modelMatrix)*normal);
   gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`varying vec3 vWorld;varying vec3 vNormal;uniform float uTime;
   void main(){
    vec2 uv=vWorld.xz;
    float waveA=sin(uv.x*.022+uTime*1.25)*cos(uv.y*.017-uTime*.82);
    float waveB=sin((uv.x+uv.y)*.047-uTime*1.7)*.22;
    float ripple=waveA*.5+waveB;
    vec3 N=normalize(vNormal+vec3(cos(uv.x*.025+uTime)*.055,0.0,sin(uv.y*.023-uTime)*.055));
    vec3 V=normalize(cameraPosition-vWorld);
    float fresnel=pow(1.0-max(dot(N,V),0.0),4.0);
    vec3 deep=vec3(.008,.055,.09),shallow=vec3(.025,.20,.25);
    vec3 sky=vec3(.36,.55,.68);
    vec3 water=mix(deep,shallow,clamp(.35+ripple*.22,0.0,.75));
    float sunSpec=pow(max(dot(reflect(normalize(vec3(-.45,-.8,-.3)),N),V),0.0),90.0);
    vec3 col=mix(water,sky,fresnel*.78)+vec3(1.0,.82,.58)*sunSpec*.7;
    gl_FragColor=vec4(col,1.0);
   }`
 });
 geometry.computeBoundingBox();geometry.computeBoundingSphere();const ocean=new THREE.Mesh(geometry,material);ocean.frustumCulled=true;ocean.rotation.x=-Math.PI/2;ocean.position.y=-40.5;return ocean;
}
