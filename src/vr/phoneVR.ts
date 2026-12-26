import * as THREE from 'three';

export type OrientationSample = { alpha: number; beta: number; gamma: number };
export function validOrientation(event: Pick<DeviceOrientationEvent, 'alpha'|'beta'|'gamma'>): event is OrientationSample {
  return [event.alpha,event.beta,event.gamma].every(v => typeof v === 'number' && Number.isFinite(v));
}
export function orientationQuaternion(sample: OrientationSample, screenAngle: number) {
  const r = Math.PI / 180;
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(sample.beta*r, sample.alpha*r, -sample.gamma*r, 'YXZ'))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), -Math.PI/2))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1), -screenAngle*r));
}
export function screenAngle() { return screen.orientation?.angle ?? Number((window as Window & {orientation?: number}).orientation ?? 0); }
export const clampEyeSpacing = (v: number) => THREE.MathUtils.clamp(v, .045, .075);
export const dwellReady = (elapsed: number) => elapsed >= 1.25;
export function bridgeVisualStage(state: {selectedSiteId?:string; riverSpanStudent?:number; selectedBridgeSystem?:string; constructionComplete:boolean; testingAuthorised:boolean; normalTestStatus?:string}) {
  if (state.constructionComplete) return state.testingAuthorised ? 6 : 5;
  if (state.riverSpanStudent && state.selectedSiteId) return 1;
  return 0;
}
