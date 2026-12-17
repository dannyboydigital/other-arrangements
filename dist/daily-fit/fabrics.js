'use strict';
// Pattern coordinates are in a 320 x 480 view of each original Polaroid.
// A row is [distance down the cut, image y, left x, right x]. Split fronts
// include two more x positions for the gap between the button bands.
// Measured sleeve paths are independent, even on apparently symmetric knits.
(() => {
  const parts=window.FitParts;
  const entries=[
    {id:'9730',src:'underneath/bone-china',crop:[76,66,164,178],
      front:[[0,84,143,174],[.13,96,116,198],[.36,130,118,201],[.7,182,111,203],[.90,210,111,205],[1,225,114,204]],
      left:[[0,94,106,118],[.18,120,96,117],[.44,155,86,113],[.72,195,81,108],[.88,217,84,105],[1,235,90,104]],
      right:[[0,94,198,207],[.16,116,204,216],[.44,155,205,226],[.72,193,209,231],[.9,220,214,231],[1,237,218,229]]},
    {id:'9684',src:'looks/embroidery-hour',crop:[72,66,176,183],
      front:[[0,88,125,141,172,182],[.18,100,101,144,173,202],[.4,128,99,145,172,204],[.73,168,94,143,175,202],[1,216,100,136,182,195]],
      left:[[0,93,115,119],[.27,120,93,105],[.54,157,84,105],[.82,197,83,106],[1,224,99,111]],
      right:[[0,91,194,198],[.28,119,202,216],[.59,166,205,233],[.8,195,200,226],[1,215,202,211]]},
    {id:'archive-boy-jumper',src:'looks/shearling-blue',crop:[72,65,167,181],
      front:[[0,78,141,174],[.12,91,117,193],[.34,120,112,198],[.65,168,113,200],[.88,201,112,201],[1,220,113,201]],
      right:[[0,89,197,206],[.15,103,194,214],[.45,147,203,225],[.85,209,208,224],[1,234,208,221]]},
    {id:'9752',src:'underneath/hard-soft',crop:[69,65,180,179],repeat:true,
      front:[[0,78,140,174],[.12,90,121,197],[.31,118,116,201],[.65,171,113,207],[.91,217,111,208],[1,232,111,206]],
      left:[[0,94,113,118],[.22,126,95,111],[.56,173,84,109],[.78,207,81,104],[1,232,87,102]],
      right:[[0,92,200,205],[.22,126,210,221],[.53,170,210,231],[.77,206,213,238],[1,232,215,229]]},
    {id:'9735',src:'looks/colour-graft',crop:[74,64,167,193],repeat:true,
      front:[[0,83,137,178],[.1,93,111,199],[.4,139,115,196],[.71,185,111,194],[.9,214,112,160],[1,233,112,141]],
      left:[[0,93,106,114],[.2,127,95,111],[.45,164,89,109],[.8,216,81,106],[1,243,90,105]],
      right:[[0,91,198,205],[.2,114,204,216],[.55,149,208,225],[.8,181,202,216],[1,200,198,204]]},
    {id:'9720',src:'looks/good-awkwardness',crop:[77,71,157,176],repeat:true,
      front:[[0,98,140,181],[.22,112,133,197],[.54,149,131,198],[.79,180,129,198],[1,214,139,189]],
      left:[[0,98,109,113],[.27,124,102,112],[.52,150,89,111],[.77,181,93,112],[1,214,109,118]],
      right:[[0,98,206,209],[.27,127,207,216],[.55,156,205,222],[.8,184,205,219],[1,209,204,210]]},
    {id:'9709',src:'looks/patch-notes',crop:[74,65,168,187],
      front:[[0,88,131,140,174,184],[.19,107,111,145,170,189],[.45,149,109,143,169,192],[.78,204,108,140,168,193],[1,237,108,134,170,192]],
      left:[[0,95,108,114],[.29,126,95,104],[.68,188,88,101],[1,229,90,103]],
      right:[[0,94,209,212],[.25,127,211,223],[.69,186,214,229],[1,228,205,213]]},
    {id:'9757',src:'underneath/tartan-aperture',crop:[84,67,149,196],repeat:true,
      front:[[0,90,124,141,169,189],[.18,105,113,144,166,196],[.44,146,113,144,165,196],[.78,208,109,139,168,199],[1,242,108,132,172,195]],
      left:[[0,96,106,110],[.3,133,99,110],[.61,181,95,109],[1,235,93,103]],
      right:[[0,96,199,206],[.31,132,201,212],[.61,181,205,216],[1,235,207,217]]},
    {id:'9690',src:'looks/unhurried',crop:[74,67,170,194],repeat:true,
      front:[[0,87,126,137,181,193],[.2,115,114,130,183,207],[.56,169,112,126,180,207],[.8,211,108,123,177,207],[1,248,108,118,177,207]],
      left:[[0,97,109,113],[.27,132,98,110],[.66,191,84,106],[1,238,90,102]],
      right:[[0,98,210,213],[.26,129,209,221],[.65,193,212,233],[1,238,216,228]]},
    {id:'9754',src:'looks/yellow-note',crop:[71,67,169,192],repeat:true,
      front:[[0,87,124,139,176,186],[.2,111,107,142,167,199],[.56,167,110,140,166,198],[.78,202,118,131,169,199],[1,207,116,125,172,199]],
      left:[[0,97,101,105],[.35,134,85,104],[.6,169,82,101],[.83,194,89,105],[1,211,102,111]],
      right:[[0,99,203,207],[.38,154,203,221],[.65,190,205,222],[1,222,214,226]]},
    {id:'9710',src:'underneath/loose-check',crop:[94,65,128,191],repeat:true,
      front:[[0,90,117,145,176,195],[.23,121,116,155,166,202],[.64,183,116,153,167,201],[1,235,111,149,175,207]]},
    {id:'9676',src:'looks/red-reconstructed',crop:[78,65,161,187],repeat:true,
      front:[[0,84,141,176],[.18,111,135,201],[.54,164,130,199],[.78,204,123,198],[1,224,120,201]],
      left:[[0,96,111,116],[.51,125,102,112],[1,157,86,109]],
      right:[[0,95,205,210],[.46,127,205,221],[1,161,207,228]]},
    {id:'9693',src:'underneath/print-without-noise',crop:[96,67,122,197],
      front:[[0,87,125,141,181,193],[.14,103,113,149,170,197],[.45,157,116,146,167,198],[.71,202,114,143,162,201],[1,250,115,141,163,199]]},
    {id:'archive-coat',src:'looks/seams-at-noon',crop:[178,119,66,270],
      rightPanel:true,
      front:[[0,131,203,209],[.25,160,195,213],[.48,205,188,215],[.64,253,187,219],[.8,308,188,226],[1,373,190,232]]},
    // Only the exposed screen-printed part of the flag can be traced.
    {id:'9703',src:'looks/compliance-optional',crop:[113,72,72,156],
      front:[[0,85,148,169],[.22,112,154,178],[.55,163,145,176],[.81,200,135,176],[1,215,125,176]],partial:true},
    {id:'9692',src:'looks/cranes-and-stripes',crop:[94,126,127,134],
      front:[[0,143,168,194],[.29,163,156,199],[.50,183,151,202],[.74,211,146,204],[.87,225,129,204],[1,240,111,200]],
      region:[.43,1],obscured:true},
    {id:'9745',src:'underneath/concrete-blue',crop:[142,106,39,26],badge:[-.39,.39,.18,.36]},
    {id:'9746',src:'looks/unfinished-black',crop:[150,98,24,15],badge:[-.26,.26,.135,.242]},
    {id:'9726',src:'looks/unhurried',crop:[139,105,18,29],badge:[-.30,.025,.15,.34]},
    {id:'9713',src:'looks/tea-then-trouble',crop:[138,80,46,136],repeat:true,
      front:[[0,86,146,176],[1,210,151,180]]},
    {id:'9713-sleeves',src:'underneath/ribbon-of-red',crop:[185,140,46,104],repeat:true,
      left:[[0,165,203,217],[.65,200,206,220],[1,231,209,221]],
      right:[[0,165,203,217],[.65,200,206,220],[1,231,209,221]]}
  ];
  // Small labels are measured in original pixels at 900 x 1350.
  const patches=[
    ['9759','red-thread',150,925,186,110],
    ['9760','ribbon-of-red',427,28,55,29],
    ['9763','print-without-noise',424,46,54,14],
    ['9776','yellow-note',402,32,80,36],
    ['9765','service-hatch',400,51,77,39],
    ['9758','cranes-and-stripes',282,528,54,46],
    ['archive-black-bandana','patch-notes',419,33,18,16]
  ];
  const size=320,columns=5;
  patches.forEach(([id,file,...crop])=>entries.push({id,src:'looks/'+file,crop,pixels:true}));
  // Measured fabric samples for unprinted garments, denim and shoe uppers.
  const swatches=[
    ['9677','underneath/seams-at-noon',94,143,14,52],
    ['9679','looks/pale-varsity',155,113,17,71],
    ['9680','looks/shearling-chambray',151,147,4,40],
    ['9682','looks/cranes-and-stripes',216,178,8,43],
    ['9683','underneath/sleeve-study',211,157,11,49],
    ['9685','looks/red-thread',117,103,21,91],
    ['9686','looks/fragile-utility',121,117,19,44],
    ['9688','looks/mineral-workwear',116,134,16,65],
    ['9694','looks/grey-matter',118,115,19,78],
    ['9695','looks/shearling-grey',121,108,19,94],
    ['9696','looks/christmas-after-dark',127,103,30,98],
    ['9698','looks/hard-soft',123,132,13,67],
    ['9700','looks/soft-shell',104,125,13,63],
    ['9701','underneath/sleeve-study',123,113,75,86],
    ['9702','looks/tartan-aperture',152,186,7,30],
    ['9707','looks/light-industry',111,285,34,127],
    ['9708','looks/unfinished-black',116,107,14,90],
    ['9711','underneath/black-circuit',121,116,26,79],
    ['9714','underneath/bone-china',115,262,28,118],
    ['9716','underneath/loose-check',94,138,10,62],
    ['9717','looks/short-red',145,96,7,43],
    ['9719','looks/yellow-note',147,109,14,88],
    ['9721','underneath/service-hatch',135,127,48,46],
    ['9722','looks/compliance-optional',117,269,23,129],
    ['9723','underneath/print-without-noise',121,277,19,107],
    ['9724','looks/black-loose',181,267,27,130],
    ['9728','underneath/sleeve-study',109,273,26,131],
    ['9729','looks/court-at-midnight',129,104,59,98],
    ['9731','looks/soft-shell',148,108,23,75],
    ['9732','looks/witching-hour',108,283,19,105],
    ['9733','underneath/chalk-line',121,265,12,79],
    ['9734','looks/good-awkwardness',118,261,24,119],
    ['9737','looks/shearling-grey',155,116,15,87],
    ['9738','looks/red-reconstructed',173,271,26,86],
    ['9739','looks/soft-shell',114,286,15,91],
    ['9740','looks/shearling-blue',125,265,23,126],
    ['9741','underneath/late-library',151,117,14,73],
    ['9742','underneath/seams-at-noon',125,101,64,91],
    ['9743','underneath/chalk-line',123,115,72,88],
    ['9744','underneath/ribbon-of-red',127,103,28,86],
    ['9748','looks/blue-print',119,113,58,100],
    ['9749','looks/after-hours',154,125,19,74],
    ['9751','looks/soft-uniform',157,180,8,26],
    ['9756','looks/grey-matter',112,268,28,126],
    ['9762','looks/red-reconstructed',149,24,25,12],
    ['9766','looks/black-loose',74,327,32,55],
    ['9767','looks/witching-hour',216,361,26,24],
    ['9768','looks/shearling-blue',177,459,17,8],
    ['9769','looks/red-reconstructed',172,449,14,15],
    ['9770','looks/good-awkwardness',114,456,17,9],
    ['9771','underneath/print-without-noise',120,449,18,12],
    ['9772','looks/pale-varsity',189,449,18,9],
    ['9773','underneath/bone-china',180,451,17,15],
    ['9774','looks/witching-hour',153,450,10,6],
    ['9775','looks/black-loose',182,454,19,9],
    ['archive-leather','looks/chalk-line',112,112,19,52],
    ['black-rollneck','underneath/shearling-shadow',131,107,54,99],
    ['archive-boy-bomber','looks/shearling-shadow',188,122,14,60],
    ['archive-beige-rib-jumper','underneath/light-industry',121,103,74,91],
    ['9764b','underneath/bone-china',149,14,19,9],
    ['9764g','looks/night-technician',147,17,21,10],
    ['archive-shades','looks/sleeve-study',163,35,11,8],
    ['archive-amber-shades','looks/light-industry',165,34,9,8]
  ];
  swatches.forEach(([id,src,...crop])=>entries.push({id,src,crop,sample:true}));
  const width=size*columns,height=size*4+Math.ceil((entries.length-20)/20)*80;
  const index=new Map();
  entries.forEach((entry,i)=>{
    index.set(entry.id,entry);
    const small=i>=20,k=small?i-20:i,n=small?20:columns;
    const cell=entry.cell=small?80:size;
    const x=k%n*cell,y=(small?size*4:0)+Math.floor(k/n)*cell;
    Object.assign(entry,{x,y,ready:typeof document==='undefined'});
    entry.uv=(u,v,m=1)=>[(x+6+(cell-12)*sat(u))/width,(y+6+(cell-12)*sat(v))/height,sat(m)];
  });
  parts.printLayout={entries,width,height,size,columns};
  function sat(t){return Math.max(0,Math.min(1,t))}
  function lerp(x,y,q){return x+(y-x)*q}
  parts.patch=id=>index.get(id)?.ready && index.get(id).pixels ? index.get(id).uv : undefined;
  // A close view of the real piece, always from its source photograph.
  const focus={
    'archive-coat':[158,221,320], '9717':[157,97,190],
    '9758':[118,190,149], '9759':[82,320,164], '9766':[92,316,165],
    '9767':[222,302,196], 'archive-black-bandana':[160,45,89],
    'archive-shades':[158,42,83],'archive-amber-shades':[158,42,83]
  };
  parts.reference=piece=>{
    const e=index.get(piece.id);
    if(!e)return;
    const [cx,cy,size]=focus[piece.id]||(
      piece.category==='Bottoms'?[157,328,257]:
      piece.category==='Shoes'?[157,411,138]:
      piece.category==='Accessories'?[159,41,82]:[159,157,211]);
    return {src:'../assets/'+e.src+'.jpg',cx,cy,size};
  };
  // Derive the ground yarn of pinstripes and ribbing from the cloth sample
  // while retaining the independently modelled contrast yarn.
  parts.ground=(id,fallback)=>{
    const e=index.get(id),sheet=parts.printSheet;
    if(!sheet || !e?.ready || !e.sample)return fallback;
    if(e.ground)return e.ground;
    const rgb=[0,0,0];
    for(let j=0;j<6;j++)for(let i=0;i<6;i++){
      const [u,v]=e.uv((i+.5)/6,(j+.5)/6);
      const p=4*(Math.floor(v*width)*width+Math.floor(u*height));
      for(let c=0;c<3;c++)rgb[c]+=sheet.data[p+c];
    }
    e.ground='#'+rgb.map((n,c)=>{
      const base=parseInt(fallback.slice(1+c*2,3+c*2),16);
      return Math.round(lerp(base,n/36,.47)).toString(16).padStart(2,'0');
    }).join('');
    return e.ground;
  };
  parts.cloth=(id,strength=.44)=>{
    const e=index.get(id);
    if(!e?.ready || !e.sample)return;
    return (u,v)=>e.uv(.5+.49*Math.sin(2*Math.PI*u),v,strength);
  };
  function interpolate(rows,v) {
    let i=1;
    while(i+1<rows.length && v>rows[i][0])i++;
    const a=rows[i-1],b=rows[i],q=sat((v-a[0])/(b[0]-a[0]));
    return a.map((x,k)=>lerp(x,b[k],q));
  }

  // Project within each pattern panel, not the screen. The same dyed threads
  // stay in the folds when the mannequin turns or the arms change position.
  parts.art=(id,side,opened=false,edgeAt=null)=>{
    const e=index.get(side && id==='9713'?'9713-sleeves':id);
    if(!e?.ready)return;
    if(e.sample){
      // Keep stitched pinstripes and ribbing where the yarn is already modelled.
      if(['9677','9682','9683','9679','9701','9719','9731','9737','9751',
        '9708','archive-beige-rib-jumper','black-rollneck'].includes(id))return;
      return parts.cloth(id,id==='9696'?.25:.54);
    }
    const rows=side<0?e.left:side>0?e.right:e.front;
    if(!rows && (side||!e.badge))return;
    const [x,y,w,h]=e.crop;
    return (u,v)=>{
      const sign=u>.5?-1:1;
      const gap=opened?edgeAt(v):0;
      const a=gap+Math.min(u,1-u)*(2*Math.PI-2*gap);
      const facing=Math.cos(a),seam=Math.sin(gap);
      const q=sat((Math.sin(a)-seam)/(1-seam));
      let t=sign*q*(side||1);
      let coverage=e.repeat?1:sat((facing+.07)*3.5);
      if(e.badge) {
        const [l,r,top,bottom]=e.badge;
        const h=(t-l)/(r-l),k=(v-top)/(bottom-top);
        return e.uv(h,k,coverage*sat(8*Math.min(h,k,1-h,1-k)));
      }
      const [top,bottom]=e.region||[0,1];
      const k=(v-top)/(bottom-top);
      const [,py,left,lBand,rBand,right]=interpolate(rows,sat(k));
      if(e.region) coverage*=sat(18*Math.min(k,1-k));
      if(e.partial){
        // Preserve the direction of the Union flag stripes and the shift
        // of the exposed panel under the open cream shirt.
        const p=(left+lBand-316)/94;
        const span=(lBand-left)/94;
        coverage*=sat((span-Math.abs(t-p))/.055);
        t=(t-p)/span;
      }
      if(e.obscured){
        // The bag hides the left cranes. Leave the occluded area dark.
        const start=lerp(.19,-.36,sat(k/.68))-sat((k-.76)*4.2)*.64;
        coverage*=sat((t-start)*11);
        t=sat((t-start)/(1-start))*2-1;
      }
      let px;
      if(e.rightPanel){
        coverage*=sign===1?sat((q-.04)*12):0;
        px=lerp(left,lBand,q);
      } else if(right!=null){
        px=sign>0?lerp(rBand,right,q):lerp(lBand,left,q);
      } else{
        px=lerp(left,lBand,t*.5+.5);
      }
      return e.uv((px-x)/w,(py-y)/h,coverage);
    };
  };
  // Read the existing same-origin Polaroids on demand. Only the small UV
  // patches are retained, locally, in the current page. No server upload.
  if(typeof document==='undefined')return;
  const sheet=parts.printSheet={width,height,data:new Uint8ClampedArray(4*width*height),changed:[]};
  const requests=new Map();
  const paper=document.createElement('canvas');
  paper.width=paper.height=size;
  const ctx=paper.getContext('2d',{willReadFrequently:true});
  function sample(e,img){
    const [x,y,w,h]=e.crop,ratio=img.naturalWidth/(e.pixels?900:320),n=e.cell;
    ctx.drawImage(img,x*ratio,y*ratio,w*ratio,h*ratio,6,6,n-12,n-12);
    // Six clamped border pixels keep adjacent patches apart in the mipmaps.
    const tile=ctx.getImageData(0,0,n,n).data;
    for(let j=0;j<n;j++){
      const row=4*j*n,src=4*Math.min(n-7,Math.max(6,j))*n;
      if(row!==src)tile.copyWithin(row,src,src+n*4);
      for(let i=0;i<6;i++){
        tile.copyWithin(row+i*4,row+24,row+28);
        tile.copyWithin(row+(n-i-1)*4,row+(n-7)*4,row+(n-6)*4);
      }
      sheet.data.set(tile.subarray(row,row+4*n),4*((j+e.y)*width+e.x));
    }
    e.ready=true;
    sheet.changed.push(e);
  }
  function fetchPrint(src){
    if(!requests.has(src))requests.set(src,new Promise(resolve=>{
      const img=new Image();
      img.decoding='async';
      img.onload=()=>{
        try{
          for(const e of entries)if(e.src===src)sample(e,img);
        }catch(err){console.warn('Cloth sample unavailable',err)}
        resolve();
      };
      img.onerror=()=>{requests.delete(src);resolve()};
      img.src='../assets/'+src+'.jpg';
    }));
    return requests.get(src);
  }
  parts.loadPrints=pieces=>{
    const needed=new Set();
    for(const {id} of pieces){
      for(const e of [index.get(id),index.get(id+'-sleeves')]){
        if(e&&!e.ready)needed.add(e.src);
      }
    }
    return needed.size?Promise.all([...needed].map(fetchPrint)):null;
  };
})();
