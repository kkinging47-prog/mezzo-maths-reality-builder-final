import {useEffect,useRef,useState} from 'react';
export function useFullscreen(){
 const region=useRef<HTMLDivElement>(null),toggleButton=useRef<HTMLButtonElement>(null),[expanded,setExpanded]=useState(false);
 const native=useRef(false);
 const close=()=>{const el=region.current;if(el&&document.fullscreenElement===el)void document.exitFullscreen().catch(()=>{});native.current=false;setExpanded(false);toggleButton.current?.focus()};
 const toggle=()=>{if(expanded){close();return}setExpanded(true);const el=region.current;if(el?.requestFullscreen&&!document.fullscreenElement){void el.requestFullscreen().then(()=>{native.current=true}).catch(()=>{/* CSS fullscreen fallback */})}};
 useEffect(()=>{const change=()=>{if(native.current&&!document.fullscreenElement){native.current=false;setExpanded(false);toggleButton.current?.focus()}};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'&&expanded&&!document.fullscreenElement){setExpanded(false);toggleButton.current?.focus()}};document.addEventListener('fullscreenchange',change);window.addEventListener('keydown',key);const old=document.body.style.overflow;if(expanded)document.body.style.overflow='hidden';return()=>{document.removeEventListener('fullscreenchange',change);window.removeEventListener('keydown',key);document.body.style.overflow=old}},[expanded]);
 useEffect(()=>{const el=region.current;return()=>{if(document.fullscreenElement===el)void document.exitFullscreen().catch(()=>{})}},[]);
 return {region,toggleButton,expanded,toggle,close};
}
