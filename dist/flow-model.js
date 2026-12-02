'use strict';
(function(root){
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function select(data,state,saved){
    const colours=new Map(data.palettes.map((p,i)=>[p.id,i])),directions=new Map(data.themes.map((t,i)=>[t.id,i])),pinned=new Map((data.pinned||[]).map((id,i)=>[id,i]));
    return data.looks.filter(l=>{
      if(state.view==='saved'?!saved.has(l.id):state.view!=='all'&&l.collection!==state.view)return false;
      if(state.palette!=='all'&&l.palette!==state.palette&&!(state.palette!=='black'&&l.alsoPalettes?.includes(state.palette)))return false;
      if(state.view==='explore'&&state.direction!=='all'&&l.theme!==state.direction)return false;
      return state.piece==='all'||l.items.includes(state.piece);
    }).sort((a,b)=>(state.view==='all'?(a.collection==='core'?0:1)-(b.collection==='core'?0:1):0)||(state.view==='core'?(pinned.get(a.id)??data.looks.length)-(pinned.get(b.id)??data.looks.length):0)||(state.view==='explore'?(directions.get(a.theme)??0)-(directions.get(b.theme)??0):0)||(colours.get(a.palette)-colours.get(b.palette)));
  }
  function pose(offset,width,compact=false){
    const d=Math.abs(offset),s=Math.sign(offset);
    return{x:s*width*((compact ? .68 : .71)*Math.min(d,1)+(compact ? .19 : .23)*Math.max(0,d-1)),z:60-190*Math.min(d,1)-24*Math.max(0,d-1),angle:-s*66*Math.min(d,1),opacity:d>8?0:1,brightness:Math.max(.52,1-Math.min(d,6)*.085),order:100-Math.round(d*10)};
  }
  const step=(width,compact=false)=>Math.max(compact?76:112,width*(compact ? .42 : .57));
  const duration=distance=>clamp(160+Math.abs(distance)*40,180,680);
  function release(origin,delta,velocity,step,length){
    const projected=origin-delta/step-clamp(velocity,-3,3)*210/step;
    return clamp(Math.round(projected),Math.max(0,Math.ceil(origin-16)),Math.min(length-1,Math.floor(origin+16)));
  }
  const model={clamp,select,pose,step,duration,release};
  if(typeof module!=='undefined'&&module.exports)module.exports=model;else root.OA_FLOW=model;
})(typeof window!=='undefined'?window:this);
