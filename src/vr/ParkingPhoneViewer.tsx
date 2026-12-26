import { useState } from 'react';
import { PhoneViewer, type ViewerAction } from './PhoneViewer';
import { VRParkingWorld } from '../components/SmartParkingVRConstructionSite';
import SmartParkingVRConstructionSite from '../components/SmartParkingVRConstructionSite';
import { useParkingPuzzle } from '../parking/useParkingPuzzle';
import ParkingPuzzleControls from '../components/ParkingPuzzleControls';
export default function ParkingPhoneViewer({buildStage,feedback}:{buildStage:number;feedback?:string}){
  const game=useParkingPuzzle();
  const [native,setNative]=useState(false);
  if(buildStage<6)return <section className="card"><h3>Smart Parking VR</h3><p>Complete the six construction questions first. Your parking puzzle will then open in phone VR.</p><strong>{buildStage}/6 construction stages</strong></section>;
  const pending=game.pendingMove;
  const title=game.state.title+' — '+game.state.moves+' moves';
  const detail=game.solved?'Traffic cleared!':pending?game.question.text:game.selected.name+' selected • '+game.state.hint;
  const actions:ViewerAction[]=game.solved?[{id:'next',label:game.levelIndex<game.levelCount-1?'Next level':'Replay levels',run:game.levelIndex<game.levelCount-1?game.nextLevel:()=>game.loadLevel(0)}]:pending?[
    ...game.question.options.map((option,i)=>({id:'answer-'+i,label:option,run:()=>game.answer(i)})),
    {id:'cancel',label:'Cancel move',run:()=>game.selectVehicle(game.selectedId)}
  ]:[
    {id:'prev',label:'Previous vehicle',run:()=>game.selectAdjacent(-1)},
    {id:'next',label:'Next vehicle',run:()=>game.selectAdjacent(1)},
    {id:'back',label:game.selected.orientation==='horizontal'?'Move left':'Move up',disabled:!game.availableMoves.backward,run:()=>game.requestMove(-1)},
    {id:'forward',label:game.selected.orientation==='horizontal'?'Move right':'Move down',disabled:!game.availableMoves.forward,run:()=>game.requestMove(1)}
  ];
  return <div style={{display:'grid',gap:12}}><div><button className="btn btn-ghost" type="button" onClick={()=>setNative(v=>!v)}>{native?'Use phone viewer':'Advanced WebXR headset (optional)'}</button></div>
    {native?<SmartParkingVRConstructionSite buildStage={buildStage} feedback={feedback}/>:<>
      <PhoneViewer title={title} detail={detail+(game.answerFeedback?' • '+game.answerFeedback:'')} actions={actions} position={[6,7,7]} target={[0,0,0]}><VRParkingWorld game={game} labels={false}/></PhoneViewer>
      <ParkingPuzzleControls game={game} compact/>
    </>}
  </div>;
}
