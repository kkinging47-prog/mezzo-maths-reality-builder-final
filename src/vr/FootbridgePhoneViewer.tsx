import { useState } from 'react';
import { PhoneViewer, type ViewerAction } from './PhoneViewer';
import { GroundBox, Tree, House, FlowingWater, BridgeBuild, AnimatedLearners } from '../components/BridgeVRConstructionSite';
import { bridgeVisualStage } from './phoneVR';
import type { FootbridgeController } from '../footbridge/useFootbridgeProject';
export default function FootbridgePhoneViewer({c,title,detail,onBack,onNext,canNext,onClose}:{c:FootbridgeController;title:string;detail:string;onBack:()=>void;onNext:()=>void;canNext:boolean;onClose:()=>void}){
 const [testStart,setTestStart]=useState<number|null>(null);
 const stage=bridgeVisualStage(c.state);
 const validCrossing=c.state.constructionComplete&&c.state.testingAuthorised&&['STABLE','SLIGHT MOVEMENT'].includes(c.state.normalTestStatus??'');
 const selectedSite=c.state.scenario.sites.find(s=>s.id===c.state.selectedSiteId);
 const actions:ViewerAction[]=[
   {id:'session-back',label:'Previous session',run:onBack},
   {id:'session-next',label:'Next unlocked session',run:onNext,disabled:!canNext},
   {id:'questions',label:'Return to lesson activity',run:onClose},
   {id:'crossing',label:'Replay approved crossing',run:()=>setTestStart(Date.now()),disabled:!validCrossing},
 ];
 const facts=[selectedSite?selectedSite.name+' · '+selectedSite.spanMetres+' m span':'Explore Adom and Nkabom',c.state.selectedBridgeSystem?c.state.scenario.designCards[c.state.selectedBridgeSystem].name:'No bridge design selected',c.completedCount+'/30 actions completed'].join(' • ');
 return <PhoneViewer title={title} detail={detail+' • '+facts+' • Schematic, not to engineering scale'} actions={actions} position={[-4.6,2.2,3.1]} target={[0,1,0]}>
  <GroundBox position={[-4,-.08,0]} scale={[4.6,.16,9.4]} color="#6baf43"/>
  <GroundBox position={[4,-.08,0]} scale={[4.6,.16,9.4]} color="#8bbe54"/>
  <FlowingWater/><GroundBox position={[-4.5,.01,0]} scale={[1.2,.05,6.4]} color="#d9f99d"/>
  <GroundBox position={[4.5,.01,0]} scale={[1.2,.05,6.4]} color="#bbf7d0"/>
  <BridgeBuild buildStage={stage} showLabels={false}/><AnimatedLearners buildStage={stage} testStart={validCrossing?testStart:null}/>
  <House position={[-5.35,.03,-2.3]} color="#fde68a" label="Adom homes" showLabels={false}/>
  <House position={[-5.15,.03,1.95]} color="#bfdbfe" label="Adom community" showLabels={false}/>
  <House position={[5.1,.03,-2.1]} color="#fbcfe8" label="Nkabom school" showLabels={false}/>
  <House position={[5.35,.03,2]} color="#ddd6fe" label="Nkabom clinic" showLabels={false}/>
  {[-1,1].flatMap(x=>[-3.8,3.5].map(z=><Tree key={x+'-'+z} position={[x*5.8,0,z]} scale={.85}/>))}
 </PhoneViewer>
}
