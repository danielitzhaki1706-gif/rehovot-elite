// Project-specific navigation. Floor/sheet relationships come exclusively from the GLB extras.
export function mountEliteNavigation({THREE,state,walk,el,levels,applyFloor,pickSheet,showSheet,selectPlan,initialFrame,switchAsset,toggleCut,resize,allSheets,query}) {
 const buildings=state.atlas.buildings, plots=buildings.filter(b=>/^p20[1-8]$/.test(b.id));
 const sheets=allSheets(),lot=el('plot'),level=el('level'),scope=el('eliteScope'),sel=el('sheets'),tools=el('tools'),plan=el('plan');
 const floorTab=el('eliteFloors'),advanced=tools.querySelector('details'),allText='כל המתחם',basements={'arch-0037':'-1','arch-0038':'-2','arch-0039':'-3'};
 let revision=0,lastQuery=null,storedSize='',floorBoxes=[],plotCenters=[];
 const name=id=>buildings.find(b=>b.id===id)?.name||allText;
 const inPlot=id=>sheets.filter(x=>!id||x.building.id===id);
 const floors=()=>state.floors.filter(r=>r.plot===lot.value);
 const current=()=>sheets.find(x=>x.item.id===sel.value);
 const options=(s,rows)=>s.replaceChildren(...rows.map(([v,t])=>new Option(t,v)));
 options(scope,[['','כל 101 הגיליונות'],...buildings.map(b=>[b.id,b.name+' · '+inPlot(b.id).length+' גיליונות'])]);
 const levelBar=document.createElement('div');levelBar.className='elite-levelbar';levelBar.setAttribute('role','group');levelBar.setAttribute('aria-label','מפלסים במודל');el('levelLabel').after(levelBar);
 function closeWalk(){if(walk.active())walk.stop();toggleCut(false);}
 function panel(open){
  const other=el('toolsBtn');tools.hidden=!open;document.body.dataset.panel=open?'open':'closed';
  floorTab.setAttribute('aria-expanded',String(open));other.setAttribute('aria-expanded',String(open));
 }
 function selectedCaption(){
  const b=lot.value,r=floors().find(f=>f.id===level.value),count=inPlot(b).length;
  const msg=b ? [name(b),r?.name,b==='p208'?'מבנה מתוכנן':''].filter(Boolean).join(' · ') : '';
  el('eliteActive').textContent=msg;el('eliteActive').hidden=!msg;
  el('eliteSelection').textContent=b ? (r ? 'גיליון המודל לקומה זו נבחר. ' : '')+count+' גיליונות זמינים למגרש.' : '8 מגרשי בנייה · 98 גיליונות למגרשים ו־3 גיליונות לדרך 570.';
  el('eliteSheets').textContent=r?'גיליון הקומה':b?'גיליונות מגרש '+b.slice(1):'כל הגיליונות';
  el('eliteWhole').hidden=!b&&state.asset?.id==='district';
  levelBar.replaceChildren();levelBar.hidden=!b;
  if(b){
   const heading=document.createElement('strong');heading.textContent='מפלסים במודל';levelBar.append(heading);
   const list=document.createElement('div');list.className='elite-level-list';
   for(const opt of level.options){const btn=document.createElement('button');btn.type='button';btn.textContent=opt.text;btn.dataset.modelLevel=opt.value;btn.setAttribute('aria-pressed',String(opt.value===level.value));btn.onclick=()=>{level.value=opt.value;level.dispatchEvent(new Event('change'));const next=[...levelBar.querySelectorAll('button')].find(x=>x.dataset.modelLevel===opt.value);next?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest'});};list.append(btn);}levelBar.append(list);
   const selected=list.querySelector('[aria-pressed=true]');if(selected&&selected.offsetTop>list.clientHeight)list.scrollTop=selected.offsetTop-list.offsetTop-15;
  }
  document.querySelectorAll('#elitePlots button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.plot===b)));
 }
 function setSources(building,id){
  scope.value=building||'';const rows=inPlot(scope.value),previous=sel.value;
  options(sel,rows.map(x=>[x.item.id,(scope.value?'':x.building.name+' · ')+x.item.name]));
  sel.value=rows.find(x=>x.item.id===id)?.item.id||rows.find(x=>x.item.id===previous)?.item.id||rows[0]?.item.id||'';
  if(sel.value)showSheet();sheetNote();
 }
 function linked(row){
  return state.floors.filter(f=>f.plot===row?.building.id&&f.sheet===row.item.id).sort((a,b)=>a.order-b.order);
 }
 function sheetNote(){
  const row=current();if(!row)return;
  const links=linked(row),b=row.building.id,base=basements[row.item.id],matches=links.length;
  const btn=el('eliteModel');btn.hidden=b==='p570';
  el('eliteMatch').textContent=b==='p570'?'זהו מסמך תכנון דרך 570. לדרך אין מודל קומה נפרד.':base?'גיליון המרתף מוצג במודל כמישור בגובה המתועד. קירות וקונסטרוקציה אינם ממודלים בו.':matches===1?'גיליון המקור של '+links[0].name+' במודל.':matches>1?'הגיליון משותף ל־'+matches+' מפלסים במודל, לרבות '+links[0].name+' ו'+links[matches-1].name+'.':state.asset?.id==='district'?'גיליון עיון למגרש. לא זוהה קישור מפורש לקומה בגאומטריית המודל.':'אפשר להציג את המבנה כולו ולבדוק את התאמת הגיליון לקומותיו.';
  btn.textContent=base?'למפלס המרתף במודל':matches?'הצגת '+(links.find(f=>f.id===level.value&&lot.value===b)||links[0]).name+' במודל':'הצגת '+name(b)+' במודל';
  const d=row.item.drawing;el('planImg').alt=row.building.name+' · '+d.title;
 }
 function refreshSource(){
  const r=floors().find(f=>f.id===level.value);
  setSources(lot.value,r?.sheet);selectedCaption();
 }
 function openPlans(){
  panel(false);refreshSource();selectPlan(true);sheetNote();
 }
 function changed(){query.delete('floor');query.delete('building');query.delete('item');query.delete('asset');}
 async function choose(b,id='',asset='district'){
  const token=++revision;changed();closeWalk();
  if(state.asset?.id!==asset||!state.root){await switchAsset(asset);if(token!==revision||!state.root)return;}
  lot.value=b||'';levels(id);applyFloor();refreshSource();
 }
 async function modelForRow(row,keepPlan=false){
  if(!row)return;
  const b=row.building.id,s=row.item.id,base=basements[s];
  if(b==='p570'){if(!keepPlan)return;await choose('');setSources(b,s);selectPlan(true);return;}
  const same=lot.value===b?level.value:'';
  await choose(b,'',base?'basement-sheets':'district');
  const refs=linked(row),choice=refs.find(f=>f.id===same)||refs[0];
  if(choice){lot.value=b;levels(choice.id);applyFloor();}
  selectedCaption();setSources(b,s);selectPlan(keepPlan);panel(!keepPlan);
 }
 function assetChanged(){
  if(state.asset?.id==='district'){
   floorBoxes=[];plotCenters=[];
   for(const parcel of plots){
    const ext=new THREE.Box3();for(const f of state.floors.filter(r=>r.plot===parcel.id)){const box=new THREE.Box3().setFromObject(f.node);if(!box.isEmpty()){floorBoxes.push(box);ext.union(box);}}
    if(!ext.isEmpty())plotCenters.push(ext.getCenter(new THREE.Vector3()));
   }
   if(!lot.value)initialFrame();
  }else floorBoxes=[];
  // One source drawing can represent many storeys. A floor URL selects the exact
  // GLB level inside its own parcel, independent of the source sheet number.
  const deepPlot=query.get('building'),deepFloor=query.get('floor');
  if(lastQuery===null&&!query.has('item')&&deepPlot&&deepFloor!==null){
   const pair=state.floors.find(f=>f.plot===deepPlot&&f.id===deepFloor);
   if(pair){lastQuery='floor/'+deepPlot+'/'+deepFloor;lot.value=deepPlot;levels(deepFloor);applyFloor();selectPlan(false);panel(true);}
  }
  refreshSource();
  const anchor=location.hash.slice(1);
  if(lastQuery===null&&anchor){
   if(['film','ziv-videos-section'].includes(anchor)){lastQuery=anchor;el('eliteTour').click();}
   if(['drawings','ziv-drawing-workspace'].includes(anchor)){lastQuery=anchor;floorTab.click();}
   if(['environment','ziv-catalog-section'].includes(anchor)){lastQuery=anchor;el('eliteEvidence').click();}
  }
 }
 function frameDistrict(top=false){
  if(state.asset?.id!=='district'||!state.root||!floorBoxes.length)return false;
  const {camera,controls}=state,ratio=camera.aspect,bounds=new THREE.Box3();
  for(const box of floorBoxes)bounds.union(box);
  const center=bounds.getCenter(new THREE.Vector3()),look=top?new THREE.Vector3(.0001,1,.0001):new THREE.Vector3(...state.asset.eye).sub(new THREE.Vector3(...state.asset.target)).normalize();
  if(!top&&ratio<.85){
   // Look down the long axis of the quarter in portrait. A crosswise view fits its
   // entire width into a narrow strip and gives most of the screen to empty sky.
   let axis=new THREE.Vector3(),length=0;
   for(const a of plotCenters)for(const b of plotCenters){const d=a.clone().sub(b);d.y=0;if(d.lengthSq()>length){axis=d;length=d.lengthSq();}}
   if(length){axis.normalize();if(axis.dot(look)<0)axis.negate();axis.y=1.3;look.copy(axis.normalize());}
  }
  const right=new THREE.Vector3(0,1,0).cross(look).normalize(),up=new THREE.Vector3().crossVectors(look,right);
  const tanY=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanX=tanY*ratio;
  let dist=1;for(const b of floorBoxes)for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const v=new THREE.Vector3(x,y,z).sub(center),depth=v.dot(look);
   dist=Math.max(dist,Math.abs(v.dot(right))/(tanX*(ratio<.8?.93:.86))+depth,Math.abs(v.dot(up))/(tanY*.75)+depth);
  }
  camera.position.copy(center).addScaledVector(look,dist);controls.target.copy(center);controls.update();state.dirty=true;return true;
 }
 for(const b of plots){const btn=document.createElement('button');btn.type='button';btn.dataset.plot=b.id;btn.textContent=b.id.slice(1);btn.setAttribute('aria-label',b.name+(b.id==='p208'?' · מתוכנן':''));btn.onclick=()=>choose(b.id);el('elitePlots').append(btn);}
 floorTab.onclick=()=>{if(!plan.hidden)selectPlan(false);advanced.open=false;panel(tools.hidden);};
 el('toolsBtn').addEventListener('click',()=>{advanced.open=!tools.hidden;floorTab.setAttribute('aria-expanded',String(!tools.hidden));});
 const activeTab=()=>{const mode=el('tourDialog').open?'eliteTour':el('galleryDialog').open?'galleryBtn':!tools.hidden||!plan.hidden?'eliteFloors':'homeTab';for(const id of ['homeTab','eliteFloors','eliteTour','galleryBtn'])el(id).setAttribute('aria-pressed',String(id===mode));floorTab.setAttribute('aria-expanded',String(!tools.hidden));};
 for(const node of [tools,plan,el('tourDialog'),el('galleryDialog')])new MutationObserver(activeTab).observe(node,{attributes:true,attributeFilter:['hidden','open']});
 lot.onchange=()=>{changed();closeWalk();levels();applyFloor();refreshSource();};level.onchange=()=>{changed();closeWalk();applyFloor();refreshSource();};
 el('eliteWhole').onclick=()=>choose('');
 el('eliteSheets').onclick=openPlans;
 el('planBtn').onclick=()=>{if(plan.hidden)openPlans();else selectPlan(false);};
 scope.onchange=()=>setSources(scope.value);sel.onchange=()=>{showSheet();sheetNote();};
 el('eliteModel').onclick=()=>modelForRow(current());
 el('back').onclick=e=>{e.preventDefault();panel(false);setSources('');selectPlan(true);};
 el('back').textContent='כל 101 גיליונות הפרויקט';
 const tour=el('tourDialog'),video=el('eliteVideo'),evidence=el('eliteEvidenceDialog');
 el('eliteTour').onclick=()=>{if(!video.getAttribute('src')){video.src=video.dataset.src;video.preload='metadata';}tour.showModal();};
 el('tourClose').onclick=()=>tour.close();
 tour.addEventListener('close',()=>video.pause());
 el('eliteEvidence').onclick=()=>evidence.showModal();el('evidenceClose').onclick=()=>evidence.close();
 const originalReset=el('reset').onclick;
 el('reset').onclick=()=>{changed();if(state.asset?.id!=='district'){choose('');return;}originalReset();refreshSource();};
 el('homeTab').addEventListener('click',()=>{floorTab.setAttribute('aria-expanded','false');});
 // A point click selects only a floor-bearing building object; dragging continues to orbit.
 const canvas=state.renderer.domElement,ray=new THREE.Raycaster();
 let down=null;
 canvas.addEventListener('pointerdown',e=>{down=e.button===0&&e.isPrimary?[e.clientX,e.clientY]:null;});
 canvas.addEventListener('pointercancel',()=>{down=null;});
 canvas.addEventListener('pointerup',e=>{
  const p=down;down=null;if(!p||!e.isPrimary||state.asset?.id!=='district'||!state.root||walk.active()||Math.hypot(e.clientX-p[0],e.clientY-p[1])>4)return;
  const box=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-box.x)/box.width*2-1,-(e.clientY-box.y)/box.height*2+1),state.camera);
  const pool=state.floors.filter(f=>!lot.value||f.plot===lot.value).filter(f=>!level.value||f.id===level.value).map(f=>f.node);
  const hit=ray.intersectObjects(pool,true)[0];if(!hit)return;
  let node=hit.object;while(node&&!node.userData.plot)node=node.parent;
  if(!node||!plots.some(b=>b.id==='p'+node.userData.plot))return;
  panel(true);selectPlan(false);advanced.open=false;if(lot.value!=='p'+node.userData.plot)choose('p'+node.userData.plot);
 });
 const resizeObserver=new ResizeObserver(()=>{
  const size=el('stage').clientWidth+'x'+el('stage').clientHeight;if(size===storedSize)return;storedSize=size;
  requestAnimationFrame(()=>{resize();if(!state.root||walk.active())return;if(lot.value)applyFloor();else initialFrame();});
 });resizeObserver.observe(el('stage'));
 function followInitialSheet(id){if(lastQuery===id)return;lastQuery=id;const row=sheets.find(x=>x.item.id===id);if(row)void modelForRow(row,true);}
 return {assetChanged,frameDistrict,followInitialSheet};
}
