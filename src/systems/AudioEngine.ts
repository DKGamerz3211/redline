const THREE_CLAMP=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export class AudioEngine {
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private engine:OscillatorNode|null=null;private wind:OscillatorNode|null=null;private engineGain:GainNode|null=null;private windGain:GainNode|null=null;private engineVolume=0.65;
 start(){if(this.ctx)return;const Ctx=window.AudioContext;if(!Ctx)return;this.ctx=new Ctx();this.master=this.ctx.createGain();this.master.gain.value=.22;this.master.connect(this.ctx.destination);
  this.engine=this.ctx.createOscillator();this.engine.type="sawtooth";this.engineGain=this.ctx.createGain();this.engineGain.gain.value=.025;this.engine.connect(this.engineGain).connect(this.master);this.engine.start();
  this.wind=this.ctx.createOscillator();this.wind.type="triangle";this.windGain=this.ctx.createGain();this.windGain.gain.value=.004;this.wind.connect(this.windGain).connect(this.master);this.wind.start();
 }
 setEngineVolume(value:number){this.engineVolume=THREE_CLAMP(value,0,1);}
 setVolume(value:number){if(this.master&&this.ctx)this.master.gain.setTargetAtTime(THREE_CLAMP(value,0,1)*.32,this.ctx.currentTime,.04);}
 update(throttle:number,speed:number){if(!this.ctx||!this.engine||!this.wind)return;if(this.ctx.state==="suspended")void this.ctx.resume();this.engine.frequency.setTargetAtTime(65+throttle*190,this.ctx.currentTime,.08);this.wind.frequency.setTargetAtTime(90+speed*1.4,this.ctx.currentTime,.12);this.engineGain?.gain.setTargetAtTime((.018+throttle*.055)*this.engineVolume,this.ctx.currentTime,.12);this.windGain?.gain.setTargetAtTime(Math.min(.055,speed*.00012),this.ctx.currentTime,.2);}
 checkpoint(){if(!this.ctx||!this.master)return;const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type="sine";osc.frequency.setValueAtTime(880,this.ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(1320,this.ctx.currentTime+.12);gain.gain.setValueAtTime(.12,this.ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+.22);osc.connect(gain).connect(this.master);osc.start();osc.stop(this.ctx.currentTime+.23);}
}
