export class HUD {\n private units:"imperial"|"metric"="imperial";\n setUnits(units:"imperial"|"metric"){this.units=units;}
 private get=(id:string)=>document.getElementById(id);
 set(id:string,value:string){const el=this.get(id);if(el)el.textContent=value;}
 update(data:{speed:number;altitude:number;heading:number;throttle:number;g:number;time:number;passed:number;distance:number;camera:string;stall:boolean}){
  this.set("speed",String(Math.round(data.speed*(this.units==="imperial"?1.94384:3.6))).padStart(3,"0"));
  this.set("altitude",String(Math.round(data.altitude*(this.units==="imperial"?3.28084:1))).padStart(5,"0"));
  this.set("heading",String(Math.round((data.heading+360)%360)).padStart(3,"0"));
  this.set("throttle",String(Math.round(data.throttle*100)).padStart(2,"0")+"%");
  this.set("g-load",data.g.toFixed(1)+" G");this.set("target-distance",data.distance<10000?Math.round(data.distance)+" M":"—");
  this.set("mission-progress",String(data.passed).padStart(2,"0")+" / 08");this.set("mission-time",new Date(data.time*1000).toISOString().slice(14,19));this.set("camera-mode",data.camera);
  const fill=this.get("throttle-fill") as HTMLElement|null;if(fill)fill.style.width=(data.throttle*100)+"%";
  const warning=this.get("stall-warning");if(warning)warning.classList.toggle("hidden",!data.stall);
 }
}
