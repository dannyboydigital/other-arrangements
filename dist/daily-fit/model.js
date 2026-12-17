'use strict';
// All dimensions are centimetres. Y goes up, +Z faces the camera at zero yaw.
window.FitParts = (() => {
  const tau = Math.PI * 2;
  const diff = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function unit(a) {
    const d = Math.hypot(...a) || 1;
    return [a[0]/d,a[1]/d,a[2]/d];
  }
  function transform([x,y,z],[a=0,b=0,c=0]=[]) {
    const sx=Math.sin(a),cx=Math.cos(a),sy=Math.sin(b),cy=Math.cos(b),sz=Math.sin(c),cz=Math.cos(c);
    return ([i,j,k]) => {
      const r=j*cx-k*sx,s=j*sx+k*cx,t=i*cy+s*sy;
      return [x+t*cz-r*sz,y+t*sz+r*cz,z+s*cy-i*sy];
    };
  }
  function rgb(color) {
    const value=parseInt(color.slice(1),16);
    return [(value>>16)/255,((value>>8)&255)/255,(value&255)/255];
  }
  const finishes=['cloth','knit','leather','metal','rubber','skin','denim','glass','platform','light'];
  const patterns=['plain','stripe','breton','check','window','argyle','rib'];
  function geometry(ids, only, pocket) {
    let sleeve=0,upperBody=false;
    // Place the garment patterns, bag and body in the same relaxed pose
    // before computing surface normals. The stand and flat prints stay level.
    const hood=ids.includes('9717');
    const ramp=(a,b,x)=>{const d=Math.max(0,Math.min(1,(x-a)/(b-a)));return d*d*(3-2*d)};
    function pose(p) {
      if(only||material[8]===255)return p;
      let [x,y,z]=p;
      // Blend the bent elbow into the upper arm and carry the wrist into
      // the pocket. All cloth layers follow the same underlying arm.
      const turnIn=pocket&&sleeve===1;
      if(turnIn){
        const flex=ramp(124,108,y),hand=ramp(95,83,y);
        const u=x-27,dy=y-116;
        const a=-.435*flex,b=-.665*flex;
        const v=dy*Math.cos(a)-z*Math.sin(a);
        const w=dy*Math.sin(a)+z*Math.cos(a);
        x=27+u*Math.cos(b)-v*Math.sin(b)+3.0*ramp(145,119,y);
        y=116+u*Math.sin(b)+v*Math.cos(b)+.6*flex;
        z=w-.4*flex-17.5*hand;
        x+=.7*hand;y-=1.3*hand;
      }else if(pocket&&upperBody&&sleeve===0&&x>0){
        const lift=ramp(0,18,x)*ramp(125,94,y)*ramp(70,85,y);
        y+=lift*(8.35+1.15*Math.sin(z*.68));
        z+=lift*1.35*Math.sin(y*1.12-.23*x);
      }
      const ax=Math.abs(x);
      const arm=turnIn?0:ramp(18,27,ax)*ramp(148,121,y)*ramp(62,78,y);
      const wrist=arm*ramp(119,82,y);
      const neck=ramp(146,164,y);
      const upper=ramp(64,113,y),waist=ramp(10,96,y)*ramp(152,93,y);
      const drop=ramp(8,29,ax)*ramp(104,143,y)*ramp(156,145,y);
      const elbow=arm*ramp(94,115,y);
      // Slight counterturn of the shoulders and head, weight over one leg.
      const ang=.07*waist-.075*upper-.145*neck;
      const c=Math.cos(ang),s=Math.sin(ang);
      const X=x*(1-.054*upper*(1-neck)) - 2.5*waist + upper*.61
         + (x>0 ? 1.29*elbow-4.26*wrist : .49*wrist-.28*elbow);
      const Y=y-2.45*drop - .047*x*upper + .029*x*waist
         + (x>0?2.6*wrist:0) - .037*z*neck;
      const Z=z+.78*upper + (x>0?4.9*wrist-1.24*elbow:.35*wrist)
         + 1.46*ramp(4,43,y)*ramp(87,45,y)*ramp(0,9,x);
      return [X*c+Z*s,Y,Z*c-X*s];
    }
    let vertices=new Float32Array(15*16384),indices=new Uint32Array(60000);
    let n=0,k=0,material,hidden,world=p=>p;
    const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
    function vertex(p) {
      const offset=15*n;
      if(offset+15>vertices.length) {
        const more=new Float32Array(vertices.length*2);
        more.set(vertices);vertices=more;
      }
      const pt=pose(world(p));
      for(let d=0;d<3;d++) {
        vertices[offset+d]=pt[d];
        min[d]=Math.min(min[d],pt[d]);max[d]=Math.max(max[d],pt[d]);
      }
      vertices.set(material,offset+6);
      return n++;
    }
    function face(a,b,c) {
      if(k+3>indices.length){const more=new Uint32Array(indices.length*2);more.set(indices);indices=more}
      indices[k++]=a;indices[k++]=b;indices[k++]=c;
      const i=a*15,j=b*15,m=c*15,v=vertices;
      const x=v[j]-v[i],y=v[j+1]-v[i+1],z=v[j+2]-v[i+2];
      const X=v[m]-v[i],Y=v[m+1]-v[i+1],Z=v[m+2]-v[i+2];
      const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
      for(const start of [i,j,m]){v[start+3]+=nx;v[start+4]+=ny;v[start+5]+=nz}
    }
    const g={
      arm(side){sleeve=side},
      top(value){upperBody=value},
      part(id,color,finish='cloth',pattern='plain',secondary='#eeeeee'){
        hidden=only && only!==id;
        const code=id==='base'?255:id==null?0:ids.indexOf(id)+1;
        if(finish==='skin')color=hood?'#79787a':'#aaa9aa';
        material=[...rgb(color),Math.max(0,finishes.indexOf(finish)),Math.max(0,patterns.indexOf(pattern)),...rgb(secondary),code];
      },
      group(center,rotation,callback){
        const parent=world,local=transform(center,rotation);
        world=p=>parent(local(p));
        try{callback()}finally{world=parent}
      },
      surface(uCount,vCount,point,wrapU=false,wrapV=false,art=null){
        if(hidden)return;
        const nu=uCount+(wrapU?0:1),nv=vCount+(wrapV?0:1),start=n;
        for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
          const u=i/uCount,v=j/vCount;
          const k=vertex(point(u,v))*15;
          // The print replaces the secondary yarn with UV and coverage.
          // Compute UVs in the cut pattern, before posing and draping.
          if(art){
            vertices[k+10]=7;
            vertices.set(art(u,v),k+11);
          }
        }
        for(let j=0;j<vCount;j++){
          const lo=start+j*nu,hi=start+(j+1)%nv*nu;
          for(let i=0;i<uCount;i++){
            const next=(i+1)%nu;
            face(lo+i,lo+next,hi+i);face(hi+i,lo+next,hi+next);
          }
        }
      },
      panel(points){
        if(hidden)return;
        const first=n;
        points.forEach(vertex);
        for(let i=first+2;i<n;i++)face(first,i-1,i);
      },
      loft(rows,segments=32,warp){
        if(hidden)return;
        g.surface(segments,rows.length-1,(u,v)=>{
          const index=Math.round(v*(rows.length-1)),[y,x,z,rx,rz]=rows[index],t=u*tau;
          const p=[x+rx*Math.sin(t),y,z+rz*Math.cos(t)];
          return warp?warp(p,t,index):p;
        },true);
      },
      oval(center,[rx,ry,rz],rotation,segments=20,stacks=12){
        if(hidden)return;
        const tr=transform(center,rotation);
        g.surface(segments,stacks,(u,v)=>{
          const r=Math.sin(v*Math.PI);
          return tr([rx*r*Math.sin(tau*u),-ry*Math.cos(v*Math.PI),rz*r*Math.cos(tau*u)]);
        },true);
      },
      box(center,[w,h,d],rotation){
        if(hidden)return;
        const tr=transform(center,rotation);
        const p=Array.from({length:8},(_,i)=>tr([w*((i&1)-.5),h*(((i>>1)&1)-.5),d*((i>>2)-.5)]));
        for(const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])g.panel(f.map(i=>p[i]));
      },
      tube(points,radius,sides=7,closed=false){
        if(hidden||points.length<2)return;
        const L=points.length;
        let right;
        const frames=points.map((p,i)=>{
          const dir=unit(diff(points[i+1]||(closed?points[0]:p),points[i-1]||(closed?points[L-1]:p)));
          if(!right || Math.abs(right[0]*dir[0]+right[1]*dir[1]+right[2]*dir[2])>.998)
            right=Math.abs(dir[0])>.9?[0,1,0]:[1,0,0];
          const up=unit(cross(dir,right));
          right=cross(up,dir);
          return [right,up];
        });
        g.surface(sides,closed?L:L-1,(u,v)=>{
          const i=Math.round(v*(closed?L:L-1)),r=typeof radius==='number'?radius:radius[i];
          const [a,b]=frames[i],cs=r*Math.cos(tau*u),sn=r*Math.sin(tau*u);
          return points[i].map((x,j)=>x+cs*a[j]+sn*b[j]);
        },true,closed);
      },
      done(){
        for(let i=3;i<n*15;i+=15){
          const len=Math.hypot(vertices[i],vertices[i+1],vertices[i+2])||1;
          vertices[i]/=len;vertices[i+1]/=len;vertices[i+2]/=len;
        }
        return {vertices:vertices.slice(0,n*15),indices:indices.slice(0,k),min,max,ids};
      }
    };
    return g;
  }

  function body(g,pieces,look){
    g.part(null,'#d2cec4','skin');
    g.loft([[97,0,0,14.6,9],[109,0,0,14.4,9],[128,0,0,17.2,10.2],[137,0,0,18,10.7],[142,0,0,19,9.2],[145,0,0,18,7.9],[148,0,0,11,6.2],[150,0,0,5.7,5.4]]);
    for(const s of [-1,1]){
      g.arm(s);
      const grip=s===-1 ? pieces.some(p=>['9759','9766'].includes(p.id)) :
        look?.id==='witching-hour' && pieces.some(p=>p.id==='9767');
      g.loft([[90,s*30,3.5,2.45,3.4],[93,s*30,3,2.5,3.4],[97,s*29.6,2.4,2.8,3.5],[108,s*28.5,.7,4,4.6],[113,s*27.6,.25,4.1,4.6],[118,s*27,0,3.9,4.35],[129,s*24.5,0,4.8,5.35],[138,s*21.2,0,5.8,5.9],[142,s*20,0,5.2,5.1],[145,s*19,0,2.6,3]],22);
      g.group([30*s,92,3],[0,-s*.25,s*.04],()=>{
        g.loft([[-10,0,1,1.9,3.7],[-8,.2*s,.8,2.2,4.1],[-4,0,.35,2.5,3.9],[0,0,0,2.45,3.3]],18);
        for(let f=0;f<4;f++){
          const len=grip?3:[5.7,7.2,7.8,7][f],z=1+(f-1.5)*1.82;
          const pts=[[.35*s,-8,z],[.42*s,-10,z],[-.4*s,-10-.46*len,z+.1],[-s*(grip?2.4:1.3),-10-len*.78,z],[-s*(grip?3.8:1.9),grip?-10.5:-10-len,z-.12]];
          g.tube(pts,[1.1,1.01,.92,.84,.72],10);
          g.oval(pts[4],[.74,.79,.74],[],10,6);
        }
        g.tube([[0,-4,2.5],[-1.6*s,-6,4],[-2.3*s,-8,4.8],[-2.55*s,-10.5,4.3]],[1.9,1.6,1.3,1.03],12);
        g.oval([-2.55*s,-10.5,4.3],[1.04,1.1,1.05],[],12,7);
      });
    }
  }
  function pedestal(g){
    const tier=(c,finish,rows)=>{g.part('base',c,finish);g.loft(rows.map(([y,r])=>[y,0,0,r,r]),128)};
    tier('#262629','metal',[[-10,45],[-9.5,48],[-7.1,48],[-7,49]]);
    tier('#525254','metal',[[-7,49],[-6.4,51],[-2.6,51],[-2.3,50.8]]);
    tier('#e9e8e2','light',[[-2.3,50.85],[-1.72,50.9]]);
    tier('#737478','metal',[[-1.72,50.85],[-.7,50.8],[0,50],[0,48.6]]);
    tier('#37373a','platform',[[0,48.6],[0,.001]]);
    tier('#bfc0bb','metal',[[.045,45.4],[.045,45.1]]);
    for(let i=0;i<96;i++){
      const a=i*tau/96,major=i%8===0;
      g.part('base',major?'#efefeb':'#999999',major?'light':'metal');
      const r=major?46.75:47.3;
      g.box([r*Math.sin(a),.06,r*Math.cos(a)],[major?.52:.21,.05,major?2.6:1.1],[0,a,0]);
    }
  }
  function make(pieces,look,only){
    const ids=pieces.map(p=>p.id);
    const pocket=['christmas-after-dark','short-red','sleeve-study','night-accounts','black-loose','yellow-note','tartan-softened','service-hatch','print-without-noise'].includes(look?.id)||
      (look?.custom&&ids.includes('9732')&&(ids.includes('9696')||ids.includes('9695')));
    const g=geometry(ids,only,pocket);
    if(!only){pedestal(g);body(g,pieces,look)}
    const modules=window.FitParts;
    g.arm(0);modules.lower(g,pieces,look,only);
    g.top(true);modules.tops(g,pieces,look);g.top(false);
    modules.accessories(g,pieces,look);
    return g.done();
  }
  return {make};
})();
