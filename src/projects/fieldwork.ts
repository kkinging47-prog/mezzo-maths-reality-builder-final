import type {Mission} from './simulation';
export type Point=[number,number,number];
export type Instrument={name:string;label:string;startLabel:string;endLabel:string;start:Point;end:Point;station:number;unit:string;note:string};
export const instruments:Record<Mission,Instrument[]> = {
 parking:[
 {name:'Survey tape',label:'Measure plot frontage',startLabel:'West corner peg',endLabel:'East corner peg',start:[-20,.22,12.5],end:[20,.22,12.5],station:1,unit:'m',note:'Frontage along the south boundary'},
 {name:'Survey tape',label:'Measure site depth',startLabel:'South corner peg',endLabel:'North corner peg',start:[20,.22,12.5],end:[20,.22,-12.5],station:3,unit:'m',note:'Depth along the east boundary'}],
 bridge:[
 {name:'Laser rangefinder',label:'Measure across the stream',startLabel:'Near-bank target',endLabel:'Far-bank target',start:[-6,.8,3.4],end:[6,.8,3.4],station:1,unit:'m',note:'River width; allow 2 m bank setback on each side'},
 {name:'Graduated flood staff',label:'Inspect flood marker',startLabel:'Zero datum',endLabel:'High-water mark',start:[5.8,0,4.4],end:[5.8,2,4.4],station:2,unit:'m',note:'Recorded high-water level above model datum'}]
};
export const reading=(instrument:Instrument)=>Math.round(Math.hypot(...instrument.end.map((v,i)=>v-instrument.start[i]))*100)/100;
export type SurveyStep=0|1|2|3;
export type SurveySession={index:number;step:SurveyStep};
export function aim(session:SurveySession,target:'start'|'end'):SurveySession{
 if(session.step===0&&target==='start')return {...session,step:1};
 if(session.step===1&&target==='end')return {...session,step:2};
 return session;
}
export function capture(s:SurveySession):SurveySession{return s.step===2?{...s,step:3}:s}
export const reveal=(progress:number,index:number,count:number)=>Math.max(0,Math.min(1,progress*count-index));
export const eased=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export const guides:Record<Mission,{name:string;role:string;lines:string[]}[]> = {
 parking:[
 {name:'Mrs. Owusu',role:'Headteacher',lines:['Every morning cars queue outside our school. Children have to walk between them. We need a safer plan, not simply more parking.','Please measure the plot before we decide how many cars can fit.','Keep a separate path for the children. Can your design still hold 18 cars?','We have a limited budget. Check the cost of every part.','Our site crew is ready. Build the approved layout in the right order.','Watch how the cars enter, park and leave. Are children protected?','Show us the evidence that your proposed solution works.']},
 {name:'Kofi',role:'School crossing assistant',lines:['Cars come from both directions. Some stop right across the entrance.','The two corner pegs mark our actual site limits.','Please keep a generous walking route clear of vehicle movements.','Markings and signs need to be counted too.','Watch the crew paint each bay and install the gate.','Check the queue, reserved bays and exit.','Tell us what changed from the original compound.']}],
 bridge:[
 {name:'Ama',role:'Community resident',lines:['The stream blocks our route to school and the market. When it rains, the water rises and crossing becomes dangerous.','Measure the distance between the banks and check the high-water mark.','We need a deck above the flood level and a safe route for everyone.','Our community has a fixed budget. Calculate materials before starting.','The crew will put in foundations, place the deck and finish the supports.','Watch the crossing and the simulated rise in water.','Explain why your bridge is suitable for our community.']},
 {name:'Mr. Mensah',role:'Site supervisor',lines:['There is no reliable crossing. Let us investigate the conditions first.','Use the rangefinder from the near-bank target and sight the far-bank target.','Check span, deck width, clearance and the simulated rating.','Count every deck section and include the approach work.','Watch each component move into place.','Compare all checks against the design requirements.','Present your findings. This is a learning model, not a real engineering approval.']}]
};
