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
  function pose(offset,width){
    const d=Math.abs(offset),s=Math.sign(offset);
    return{x:s*width*(.77*Math.min(d,1)+.255*Math.max(0,d-1)),z:55-215*Math.min(d,1)-47*Math.max(0,d-1),angle:-s*59*Math.min(d,1),opacity:d>5?0:1,brightness:Math.max(.45,1-Math.min(d,4)*.12),order:100-Math.round(d*10)};
  }
  function release(origin,delta,velocity,step,length){
    return clamp(Math.round(origin-delta/step-clamp(velocity,-1.8,1.8)*120/step),Math.max(0,origin-4),Math.min(length-1,origin+4));
  }
  const model={clamp,select,pose,release};
  if(typeof module!=='undefined'&&module.exports)module.exports=model;else root.OA_FLOW=model;
})(typeof window!=='undefined'?window:this);
