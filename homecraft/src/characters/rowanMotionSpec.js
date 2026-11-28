// V15 shared motion contract. All values are seconds, metres, radians.
export const MOTIONS=Object.freeze({Idle:4.2,Walk:0.92,Run:0.66,Start:.18,Stop:.22,Turn:.24,Jump:.65,Land:.23,Sit:.65,StandUp:.48,Interact:1.5,Wave:1.8,Sleep:3,Drive:2,Door:.55,Work:1.4});
export const ONE_SHOT=new Set(['Start','Stop','Turn','Jump','Land','StandUp','Door','Sit']);
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0));
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function createMotionState(){
 let current='Idle',elapsed=0,wasAir=false,speed=0,turn=0,sit=0,sleep=0;
 function change(name){if(name!==current){current=name;elapsed=0}}
 return {update(dt,input={}){
  dt=clamp(dt,0,.1);if(input.paused)return {clip:current,elapsed,speed,rate:1,turn,sit,sleep};
  elapsed+=dt;speed+=(clamp(input.speed??(input.moving?(input.run?4.185:2.7):0),0,6)-speed)*(1-Math.exp(-dt*15));
  const air=!!input.airborne||input.jump>0,pose=input.pose||'idle',moving=!!input.moving,heading=wrap(Number(input.turn)||0),gait=input.run?'Run':'Walk';
  turn+=(clamp(heading,-.65,.65)-turn)*(1-Math.exp(-dt*10));
  if(air){change('Jump')}
  else if(wasAir){change('Land')}
  else if(current==='Land'&&elapsed<MOTIONS.Land){}
  else if(input.door){change('Door')}
  else if(current==='Door'&&elapsed<MOTIONS.Door){}
  else if(input.driving){change('Drive')}
  else if(pose==='sleep'){change('Sleep')}
  else if(pose==='sit'){change('Sit')}
  else if(current==='Sit'||current==='Sleep'){change('StandUp')}
  else if(current==='StandUp'&&elapsed<MOTIONS.StandUp){}
  else if(input.greeting){change('Wave')}
  else if(pose==='use'){change(input.work?'Work':'Interact')}
  else if(moving){
   if(current==='Start'&&elapsed<MOTIONS.Start){}
   else if(current==='Turn'&&elapsed<MOTIONS.Turn){}
   else if((current==='Walk'||current==='Run')&&Math.abs(heading)>1.1){change('Turn')}
   else if(['Start','Turn','Walk','Run'].includes(current))change(gait);
   else change('Start');
  }else{
   if(current==='Stop'&&elapsed<MOTIONS.Stop){}
   else if(['Walk','Run','Start','Turn'].includes(current))change('Stop');
   else change('Idle');
  }
  wasAir=air;sit+=(+(pose==='sit')-sit)*(1-Math.exp(-dt*9));sleep+=(+(pose==='sleep')-sleep)*(1-Math.exp(-dt*7));
  // Existing game speed is authoritative. In-place cycles are scaled to actual displacement.
  const rate=current==='Walk'?clamp(speed/2.7,.18,1.4):current==='Run'?clamp(speed/4.185,.22,1.45):1;
  return {clip:current,elapsed,speed,rate,turn,sit,sleep};
 }};
}
export function contactWeight(phase,side){const p=((phase+(side==='R'?.5:0))%1+1)%1;return Math.max(0,Math.min(1,p/.10,(.62-p)/.10))}
