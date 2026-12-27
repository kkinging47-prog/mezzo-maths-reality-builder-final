import {advance,construct,finishTest,newProgress,present,revise,tasks,type Mission,type Progress} from './simulation';
export const allowed={angle:[45,60,90],bayWidth:[2.2,2.4,2.5,2.8,3],aisle:[4,5,6,7,8],walkway:[1,1.5,2,2.5],gate:[false,true],accessible:[false,true],purpose:['pedestrian','car','truck','mixed'],strength:['standard','reinforced','heavy'],type:['beam','truss','arch'],width:[1.5,2,2.5,3,4,5,6,7,8],length:[12,14,16,18,20],height:[1.5,2,2.5,3,3.5],pier:[false,true],rails:[false,true],ramp:[false,true]} as const;
export type ProjectState=Progress&{buildStep:number;surveyMarks:number[]};
export type ProjectAction={kind:'inspect';index:number}|{kind:'survey'}|{kind:'answer';stage:number;question:number;choice:number}|{kind:'design';field:string;value:unknown}|{kind:'build'}|{kind:'run'}|{kind:'test'}|{kind:'revise'}|{kind:'present'}|{kind:'reset'};
export type ProjectEvent={id:string;action:ProjectAction};
export const fresh=(m:Mission):ProjectState=>({...newProgress(m),buildStep:0,surveyMarks:[]});
export function apply(p:ProjectState,m:Mission,a:ProjectAction):ProjectState|null{
 if(!a||typeof a!=='object')return null;
 switch(a.kind){
 case 'inspect':return p.stage===1&&!p.surveyed&&[0,1].includes(a.index)&&!p.surveyMarks.includes(a.index)?{...p,surveyMarks:[...p.surveyMarks,a.index]}:null;
 case 'survey':return p.stage===1&&!p.surveyed&&p.surveyMarks.length===2?{...p,surveyed:true}:null;
 case 'answer':{if(p.complete||p.stage!==a.stage||p.question!==a.question||!Number.isInteger(a.choice)||tasks(m,p.stage,p.design)[p.question]?.correct!==a.choice)return null;const n=advance(p,m,a.choice);return n===p?null:{...n,buildStep:p.buildStep,surveyMarks:p.surveyMarks};}
 case 'design':if(p.stage!==2||!Object.prototype.hasOwnProperty.call(fresh(m).design,a.field)||!(allowed[a.field as keyof typeof allowed] as readonly unknown[]|undefined)?.includes(a.value))return null;return {...p,question:0,design:{...p.design,[a.field]:a.value}};
 case 'build':if(p.stage!==4||p.buildStep>=4)return null;return p.buildStep===3?{...construct(p),buildStep:4,surveyMarks:p.surveyMarks}:{...p,buildStep:p.buildStep+1};
 case 'run':return p.stage===5&&p.built?{...p,tested:false,passed:false}:null;
 case 'test':return p.stage===5&&p.built&&!p.tested?{...finishTest(p),buildStep:p.buildStep,surveyMarks:p.surveyMarks}:null;
 case 'revise':return p.stage===3||p.stage===5&&p.built?{...revise(p),buildStep:0,surveyMarks:p.surveyMarks}:null;
 case 'present':return p.stage===5&&p.passed&&p.tested?{...present(p),buildStep:p.buildStep,surveyMarks:p.surveyMarks}:null;
 case 'reset':return fresh(m);
 default:return null;
 }
}
