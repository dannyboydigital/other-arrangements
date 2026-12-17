// Canvas 2D fallback. Keep a depth buffer for the same meshes and the same tap
// targets as the GPU viewer, including when a garment is hidden by another.
(() => {
  'use strict';
  const {sin, cos, min, max, abs, round, sqrt} = Math;
  const sat = n => min(1, max(0, n));
  const square = n => n*n;
  const repeat = (n, step) => abs(n - round(n/step)*step);
  const line = (d, r, aa) => sat(.5+(r-d)/aa) - sat(.5-(r+d)/aa);

  function fabric(pattern, u, v, aa) {
    switch (pattern) {
      case 1: return .83*line(repeat(u,.9), .085, aa);
      case 2: return sat(.5+(1.44-repeat(v,6))/aa);
      case 3: {
        const x=repeat(u,3.8), y=repeat(v,3.8);
        const fine = min(repeat(u+.57,3.8),repeat(v+.57,3.8));
        return sat(.53*line(min(x,y),.133,aa)+.095*(line(x,.61,aa)+line(y,.61,aa))+.22*line(fine,.057,aa));
      }
      case 4: return .84*line(min(repeat(u,5),repeat(v,5)),.105,aa);
      case 5: {
        const a=u+v*.76, b=u-v*.76;
        return (Math.floor(a/10)+Math.floor(b/10))&1;
      }
      default: return 0;
    }
  }

  // Orthographic projection makes these barycentric UVs exact. Use the
  // same 4-texel filter for isolated Polaroids and the software turntable.
  function sample(data,offset,step,fx,fy) {
    const top=data[offset]*(1-fx)+data[offset+4]*fx;
    const bottom=data[offset+step]*(1-fx)+data[offset+step+4]*fx;
    return ((1-fy)*top+fy*bottom)/255;
  }

  // Screen-space ambient occlusion. Use the surface normal to avoid dimming
  // unbroken sloping planes, and reject distant occluders behind the profile.
  function contacts(width, unit, count=12) {
    const steps = [];
    for(let j=0;j<count;j++){
      const a = j*2.39996, r = max(1,(.33+square(j/count)*7.2)/unit);
      const x=round(cos(a)*r), y=round(sin(a)*r);
      steps.push({offset:x-y*width, column:x, x:x*unit, y:y*unit, radius:(x*x+y*y)*unit*unit});
    }
    return steps;
  }

  // Subpixel-width trims and the platform rings need a little edge smoothing
  // when the image rests. Preserve the exact pick buffer and fine fabric grain.
  function soften(rgba,w,scratch) {
    scratch.set(rgba);
    const s=scratch, row=4*w;
    for(let i=row+4;i<rgba.length-row-4;i+=4) {
      if(i%row===0 || i%row===row-4) continue;
      const n=i-row,e=i+4,a=i+row,b=i-4;
      const adjacent=s[n+3]+s[e+3]+s[a+3]+s[b+3];
      if(adjacent===0) continue;
      if(s[i+3] && adjacent===1020 &&
        abs(4*s[i+1]-s[n+1]-s[e+1]-s[a+1]-s[b+1])<115) continue;
      const weight=s[i+3] ? 5 : 0;
      const sum=weight+adjacent/255;
      for(let j=0;j<3;j++) rgba[i+j]=(s[i+j]*weight+s[n+j]+s[e+j]+s[a+j]+s[b+j])/sum;
      rgba[i+3]=255*sum/9;
    }
  }

  // The same edge functions give visibility from either the viewer or the
  // softbox. The light pass only needs the closest depth at each texel.
  function rasterize(idx,p,w,h,depth,owner) {
    for(let t=0;t<idx.length;t+=3){
      const a=idx[t]*6,b=idx[t+1]*6,c=idx[t+2]*6;
      const x=p[a], y=p[a+1], z=p[a+2];
      const x0=max(0,Math.ceil(min(x,p[b],p[c]))), x1=min(w-1,max(x,p[b],p[c])|0);
      const y0=max(0,Math.ceil(min(y,p[b+1],p[c+1]))), y1=min(h-1,max(y,p[b+1],p[c+1])|0);
      if(x1<x0 || y1<y0) continue;
      const dx=p[b]-x,dy=p[b+1]-y,ex=p[c]-x,ey=p[c+1]-y;
      const det=dx*ey-dy*ex;
      if(abs(det)<1e-7) continue;
      const bx=ey/det, by=-ex/det, tx=-dy/det, ty=dx/det;
      const dz=p[b+2]-z, ez=p[c+2]-z;
      // Slender triangles (straps, pedestal spokes) have very large bounding
      // boxes. Restrict their scanlines to the strip along the longest span.
      const sliver=x1-x0>12 && abs(det)<.22*(x1-x0)*(y1-y0);
      let left=0,right=0,slope=0;
      if(sliver) {
        let lo=a,hi=a;
        if(p[b+1]<y) lo=b; else hi=b;
        if(p[c+1]<p[lo+1])lo=c;
        if(p[c+1]>p[hi+1])hi=c;
        const mid=a+b+c-lo-hi;
        slope=(p[hi]-p[lo])/(p[hi+1]-p[lo+1]);
        const u=p[lo]-slope*p[lo+1], q=p[mid]-slope*p[mid+1];
        left=min(u,q);right=max(u,q);
      }
      for(let j=y0;j<=y1;j++){
        const start=sliver ? max(x0,Math.floor(left+j*slope)) : x0;
        const stop=sliver ? min(x1,Math.ceil(right+j*slope)) : x1;
        let m=bx*(start-x)+by*(j-y), n=tx*(start-x)+ty*(j-y);
        for(let k=j*w+start,end=j*w+stop;k<=end;k++,m+=bx,n+=tx){
          if(m<-.000001 || n<-.000001 || m+n>1.000001) continue;
          const d=z+dz*m+ez*n;
          if(d>depth[k]) {depth[k]=d;if(owner) owner[k]=t}
        }
      }
    }
  }

  // Light basis: +X right on the softbox, +Y up it and +Z toward the light.
  const elev=sqrt(1-.75*.75);
  function keyMap(count,idx,projected,projector,map,size,unit,midX,midY) {
    let extent=1;
    for(let b=0;b<count*6;b+=6){
      const x=(projected[b]-midX)*unit, y=(midY-projected[b+1])*unit,z=projected[b+2];
      const right=.8*x+.6*z, up=.75*y+elev*(.6*x-.8*z);
      projector[b]=right;
      projector[b+1]=-up;
      projector[b+2]=-.45*x+elev*y+.6*z;
      extent=max(extent,abs(right),abs(up));
    }
    const scale=(size*.5-8)/extent;
    for(let b=0;b<count*6;b+=6){
      projector[b]=size*.5+projector[b]*scale;
      projector[b+1]=size*.5+projector[b+1]*scale;
    }
    map.fill(-Infinity,0,size*size);
    rasterize(idx,projector,size,size,map,null);
    return scale;
  }

  function penumbra(map,size,scale,x,y,z,nx,ny,nz,facing,porcelain) {
    // Compare each sample to the local tangent plane. A collar or a raised
    // pocket then casts a shadow without making its own face look stippled.
    if(facing<.035) return 1;
    const px=size*.5+scale*(.8*x+.6*z), py=size*.5-scale*(.75*y+elev*(.6*x-.8*z));
    const pz=(-.45*x+elev*y+.6*z)*scale;
    const col=round(px), row=round(py);
    const slopeX=(.8*nx+.6*nz)/max(.25,facing),slopeY=(.75*ny+elev*(.6*nx-.8*nz))/max(.25,facing);
    const base=row*size+col;
    const bias=max(.4,scale*.105)+.16/facing;
    const offset=(col-px)*slopeX-(row-py)*slopeY-pz-bias;
    // Plain porcelain makes the shadow grid visible at high zoom. Integrate
    // a continuous, smooth kernel over the light's texels on this small area.
    if(porcelain){
      let cover=0,sum=0;
      for(let dy=-5;dy<=5;dy++){
        const b=dy+row-py;
        for(let dx=-5;dx<=5;dx++){
          const a=dx+col-px;
          const falloff=1-(a*a+b*b)/30;
          if(falloff<=0)continue;
          const weight=falloff*falloff;
          const d=map[base+dx+dy*size]*scale+offset+dx*slopeX-dy*slopeY;
          cover+=sat(d*.43)*weight;sum+=weight;
        }
      }
      return 1-.60*cover/sum*sat((facing-.035)*4);
    }
    // Two concentric sets of samples. Rotate the outside ring across adjacent
    // pixels to feather the penumbra rather than tracing the map's texel grid.
    const ring=kernel[(col+row*3)&3];
    let shade=0;
    for(let r=0;r<16;r+=2){
      const dx=ring[r], dy=ring[r+1];
      const d=map[base+dx+dy*size]*scale+offset+dx*slopeX-dy*slopeY;
      shade+=sat(d*.43);
    }
    return 1-.090*shade*sat((facing-.035)*6);
  }
  const kernel=Array.from({length:4},(_,i)=>Array.from({length:16},(_,j)=>{
    const r=j>>1, a=r*2.39996+i*.393;
    return round((.5+r*.8)*(j%2 ? sin(a) : cos(a)));
  }));
  const diffuse = dot => (dot+sqrt(dot*dot+.065))*.5;
  // A soft shoulder preserves pale knit texture and keeps speculars local.
  const tone = c => c<.76 ? c : .76+(c-.76)/(1+3.8*(c-.76));

  window.FitParts.software = function(canvas) {
    const ctx = canvas.getContext('2d');
    let image, depth, owner, selected, projected = new Float32Array(0);
    let projector=new Float32Array(0), map=new Float32Array(0);
    let last=null,base;

    function present(highlight) {
      const rgba=image.data;
      rgba.set(base);
      if(highlight>0 && highlight!==255){
        for(let k=0;k<selected.length;k++) if(selected[k]===highlight){
          const i=k*4;
          for(let j=0;j<3;j++) rgba[i+j]=rgba[i+j]*1.075+23;
        }
      }
      ctx.putImageData(image,0,0);
    }

    function render(mesh, camera, moving) {
      const w=canvas.width, h=canvas.height;
      if(!w || !h) return;
      const {vertices:v, indices:idx} = mesh;
      const {center, yaw, pitch, span, highlight} = camera;
      if(!moving && last && last.mesh===mesh && image.width===w && image.height===h &&
         last.yaw===yaw && last.pitch===pitch && last.span===span &&
         center.every((value,i)=>value===last.center[i])) {
        return present(highlight);
      }
      last=null;
      const cx=cos(yaw), sx=sin(yaw), cy=cos(pitch), sy=sin(pitch);
      const unit=span/h, scale=1/unit, midX=(w-1)*.5, midY=(h-1)*.5;
      if(!image || image.width!==w || image.height!==h){
        image=ctx.createImageData(w,h);
        depth=new Float32Array(w*h);
        owner=new Int32Array(w*h);
        base=new Uint8ClampedArray(owner.buffer);
        selected=new Uint8Array(w*h);
      }
      depth.fill(-Infinity);
      owner.fill(-1);
      selected.fill(0);
      const rgba=image.data;
      rgba.fill(0);
      const count=v.length/15;
      if(projected.length<count*6) projected=new Float32Array(count*6);
      const p=projected;
      for(let a=0,b=0; a<v.length; a+=15,b+=6){
        const x=v[a]-center[0], y=v[a+1]-center[1], z=v[a+2]-center[2];
        const zz=cx*z-sx*x, nz=cx*v[a+5]-sx*v[a+3];
        p[b]=midX+(cx*x+sx*z)*scale;
        p[b+1]=midY-(cy*y-sy*zz)*scale;
        p[b+2]=cy*zz+sy*y;
        p[b+3]=cx*v[a+3]+sx*v[a+5];
        p[b+4]=cy*v[a+4]-sy*nz;
        p[b+5]=cy*nz+sy*v[a+4];
      }

      rasterize(idx,p,w,h,depth,owner);
      const size=min(780,max(212,round(h*.81)));
      let mapScale=0;
      if(!moving){
        if(projector.length<count*6)projector=new Float32Array(count*6);
        if(map.length<size*size)map=new Float32Array(size*size);
        mapScale=keyMap(count,idx,p,projector,map,size,unit,midX,midY);
      }
      const grainTaps=contacts(w,unit), smoothTaps=contacts(w,unit,44);
      const aa=max(.045,unit),sheet=window.FitParts.printSheet;
      for(let k=0;k<owner.length;k++){
        const t=owner[k];
        if(t<0) continue;
        const f=idx[t]*15, id=selected[k]=v[f+14], finish=v[f+9], pattern=v[f+10];
        const i=k*4;
        rgba[i+3]=255;
        if(finish===9) {rgba[i]=255*v[f+6];rgba[i+1]=255*v[f+7];rgba[i+2]=255*v[f+8];continue}
        const x=k%w,y=(k/w)|0,z=depth[k];
        const a=idx[t]*6,b=idx[t+1]*6,c=idx[t+2]*6;
        const dx=p[b]-p[a],dy=p[b+1]-p[a+1],ex=p[c]-p[a],ey=p[c+1]-p[a+1];
        const det=dx*ey-dy*ex, ox=x-p[a], oy=y-p[a+1];
        const m=(ox*ey-oy*ex)/det,n=(oy*dx-ox*dy)/det,l=1-m-n;
        let nx=l*p[a+3]+m*p[b+3]+n*p[c+3];
        let ny=l*p[a+4]+m*p[b+4]+n*p[c+4];
        let nz=l*p[a+5]+m*p[b+5]+n*p[c+5];
        const inv=(nz<0?-1:1)/sqrt(nx*nx+ny*ny+nz*nz+1e-12);
        nx*=inv;ny*=inv;nz*=inv;
        const vx=(x-midX)*unit,vy=(midY-y)*unit,vz=cy*z-sy*vy;
        const X=cx*vx-sx*vz+center[0],Y=cy*vy+sy*z+center[1],Z=sx*vx+cx*vz+center[2];
        const u=X+.37*Z;
        let ink=pattern?fabric(pattern,u,Y,aa):0;
        let r=v[f+11],g=v[f+12],blueInk=v[f+13];
        if(pattern===7 && sheet){
          const j=idx[t+1]*15,q=idx[t+2]*15;
          ink=l*blueInk+m*v[j+13]+n*v[q+13];
          if(ink>0){
            const x=(l*r+m*v[j+11]+n*v[q+11])*sheet.width-.5;
            const y=(l*g+m*v[j+12]+n*v[q+12])*sheet.height-.5;
            const offset=4*((y|0)*sheet.width+(x|0)),step=4*sheet.width,fx=x-(x|0),fy=y-(y|0);
            r=sample(sheet.data,offset,step,fx,fy);
            g=sample(sheet.data,offset+1,step,fx,fy);
            blueInk=sample(sheet.data,offset+2,step,fx,fy);
          }
        }
        const facing=-.45*nx+elev*ny+.6*nz;
        const key=moving ? 1 : penumbra(map,size,mapScale,vx,vy,z,nx,ny,nz,facing,finish===5);
        const fill=diffuse(.72*nx+.13*ny+.68*nz);
        const edge=square(1-nz)*(1-nz), rim=diffuse(.83*nx+.48*ny-.25*nz);
        const cloth=finish===0 || finish===1 || finish===6;
        let light=.37+.097*ny+.625*key*diffuse(facing)+.225*fill;
        let gloss=cloth ? .018 : .044, shine=max(0,-.2516*nx+.36975*ny+.89443*nz);
        let back=max(0,.859*nx+.166*ny+.478*nz);
        shine=square(square(square(shine)));
        back=square(square(back));
        if(finish===2 || finish===3 || finish===7 || finish===5){
          gloss=finish===2 ? .23 : finish===3 ? .72 : finish===5 ? .098 : .45;
          shine*=shine;back*=back;
          if(finish!==5) {shine*=shine;back*=back}
          if(finish===3 || finish===7) {shine*=shine;back*=back}
        }
        let white=key*gloss*shine, blue=(cloth ? .155 : .225)*rim*rim+(.033+.4*gloss)*edge+.66*gloss*back;
        if(finish===2 || finish===4) {
          // Broad strip light across the side of dark leather and rubber.
          blue+=.085*square(max(0,-.89*nx+.3*ny+.34*nz))+.012*(1+ny);
        }
        if(finish===3 || finish===7){
          const rx=2*nx*nz, ry=2*ny*nz, band=square(sin(4.5*rx+1.4*ry+.4));
          white+=.35*square(band*band*band)*(.28+.72*edge);
          const metal=.84+.115*sin(14*rx);
          light*=metal;white*=metal;blue*=metal;
        }
        const hash=Math.imul(k^(k>>>16),0x45d9f3b);
        const noise=Math.imul(hash^(hash>>>16),0x45d9f3b)/4294967296;
        if(cloth){
          // A close-up resolves individual yarns. Fade out the repeating
          // weave below a pixel and leave only a little irregular fibre.
          const wool=finish===1;
          const detail=moving ? 0 : sat((wool ? .47 : .32)*nz/unit-.85);
          let fibre=noise*(wool ? .097 : .061);
          if(detail>0){
            if(wool){
              fibre+=.087*detail*cos(13*u+1.05*sin(Y*15.5))*cos(Y*15.5);
            }else if(finish===6){
              fibre+=.058*detail*sin(22*u+18*Y);
            }else fibre+=.052*detail*sin(u*21)*cos(Y*20);
          }
          light*=1+fibre;
          blue+=.139*fibre;
          if(pattern===6) light*=.92+.15*line(repeat(u,.45),.099,aa);
          if(pattern===5) {
            const thread=.6*line(min(repeat(u+Y*.76+5,10),repeat(u-Y*.76+5,10)),.14,aa);
            white+=.92*thread*light;
            light*=1-thread;
          }
        }
        let shade=1;
        if(finish===8){
          const foot=square((abs(X)-14)/10)+square((Z+Math.sign(X)*2.8-5)/19);
          const radial=sqrt(X*X+Z*Z);
          shade=(.5+.5*key)*max(0,.95-.91*Math.exp(-foot)-.18*Math.exp(-foot*.25));
          light=0;blue=.01;
          white=.35*(1-.38*radial/50+.024*sin(radial*15)+.055*noise)+.12*square(max(0,-Z/50));
        } else if(!moving) {
          let occ=0;
          const taps=finish===5 ? smoothTaps : grainTaps;
          for(let r=0;r<taps.length;r++){
            const step=taps[r], d=depth[k+step.offset]-z;
            if(d<=-9 || d>=9 || !Number.isFinite(d) || x+step.column<0 || x+step.column>=w) continue;
            const dist=step.radius+d*d;
            occ+=max(0,(d*nz+nx*step.x+ny*step.y-.065)/sqrt(dist)-.05)/(1+dist*.037);
          }
          shade=1-min(.49,occ*(finish===5 ? .017 : .095));
        }
        if(moving && id && id!==255 && id===highlight) {light*=1.12;white+=.096+.21*edge}
        rgba[i]=255*tone(shade*((v[f+6]+ink*(r-v[f+6]))*light*1.012+white+blue*.83));
        rgba[i+1]=255*tone(shade*((v[f+7]+ink*(g-v[f+7]))*light+white*.978+blue*.925));
        rgba[i+2]=255*tone(shade*((v[f+8]+ink*(blueInk-v[f+8]))*light*.994+white*.95+blue));
      }
      if(moving) return ctx.putImageData(image,0,0);
      // Cache the base image in triangle storage. Pointer-only changes
      // can now highlight a garment without rerunning either geometry pass.
      soften(rgba,w,base);
      base.set(rgba);
      last={mesh,yaw,pitch,span,center:center.slice()};
      if(highlight) present(highlight);
      else ctx.putImageData(image,0,0);
    }

    function pick(x,y){
      if(!selected || x<0 || y<0 || x>=image.width || y>=image.height) return 0;
      return selected[Math.floor(y)*image.width+Math.floor(x)];
    }
    return {render,pick};
  };
})();
