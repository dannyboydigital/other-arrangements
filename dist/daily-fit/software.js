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

  // Screen-space ambient occlusion. Use the surface normal to avoid dimming
  // unbroken sloping planes, and reject distant occluders behind the profile.
  function contacts(width, unit) {
    const steps = [];
    for(let j=0;j<16;j++){
      const a = j*2.39996, r = max(1,(.33+j*j*.026)/unit);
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

  window.FitParts.software = function(canvas) {
    const ctx = canvas.getContext('2d');
    let image, depth, owner, selected, projected = new Float32Array(0);

    function render(mesh, camera, moving) {
      const w=canvas.width, h=canvas.height;
      if(!w || !h) return;
      const {vertices:v, indices:idx} = mesh;
      const {center, yaw, pitch, span, highlight} = camera;
      const cx=cos(yaw), sx=sin(yaw), cy=cos(pitch), sy=sin(pitch);
      const unit=span/h, scale=1/unit, midX=(w-1)*.5, midY=(h-1)*.5;
      if(!image || image.width!==w || image.height!==h){
        image=ctx.createImageData(w,h);
        depth=new Float32Array(w*h);
        owner=new Int32Array(w*h);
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

      // Store only the frontmost triangle per pixel. Shading is deferred until
      // all overlapping sleeves, lining, trim and panels have been resolved.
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
        for(let j=y0;j<=y1;j++){
          let m=bx*(x0-x)+by*(j-y), n=tx*(x0-x)+ty*(j-y);
          for(let k=j*w+x0,end=j*w+x1;k<=end;k++,m+=bx,n+=tx){
            if(m<-.000001 || n<-.000001 || m+n>1.000001) continue;
            const d=z+dz*m+ez*n;
            if(d>depth[k]) {depth[k]=d;owner[k]=t}
          }
        }
      }
      const taps=contacts(w,unit);
      const aa=max(.045,unit);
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
        const ink=pattern?fabric(pattern,u,Y,aa):0;
        const key=max(0,-.486*nx+.696*ny+.529*nz), fill=max(0,.65*nx+.24*ny+.72*nz);
        const edge=square(1-nz)*(1-nz), rim=max(0,.702*nx+.518*ny-.486*nz);
        let light=.39+.12*ny+.66*key+.22*fill;
        let gloss=.043, shine=max(0,-.278*nx+.398*ny+.874*nz);
        let back=max(0,.859*nx+.166*ny+.478*nz);
        shine=square(square(square(shine)));
        back=square(square(back));
        const cloth=finish===0 || finish===1 || finish===6;
        if(finish===2 || finish===3 || finish===7 || finish===5){
          gloss=finish===2 ? .32 : finish===3 ? .93 : finish===5 ? .22 : .62;
          shine*=shine;back*=back;
          if(finish!==5) {shine=square(square(shine));back=square(square(back))}
          if(finish===3 || finish===7) {shine*=shine;back*=back}
        }
        let white=gloss*shine, blue=.46*rim*rim+(.14+.7*gloss)*edge+.72*gloss*back;
        if(finish===3 || finish===7){
          const rx=2*nx*nz, ry=2*ny*nz, band=square(sin(4.5*rx+1.4*ry+.4));
          white+=.58*square(band*band*band)*(.28+.72*edge);
          const metal=.82+.15*sin(14*rx);
          light*=metal;white*=metal;blue*=metal;
        }
        const hash=Math.imul(k^(k>>>16),0x45d9f3b);
        const noise=Math.imul(hash^(hash>>>16),0x45d9f3b)/4294967296;
        if(cloth){
          light*=1+noise*(finish===1 ? .16 : .085);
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
          shade=max(0,.95-.91*Math.exp(-foot)-.18*Math.exp(-foot*.25));
          light=0;blue=.01;
          white=.35*(1-.38*radial/50+.045*sin(radial*15)+.07*noise)+.12*square(max(0,-Z/50));
        } else if(!moving) {
          let occ=0;
          for(let r=0;r<taps.length;r++){
            const step=taps[r], d=depth[k+step.offset]-z;
            if(d<=-9 || d>=9 || !Number.isFinite(d) || x+step.column<0 || x+step.column>=w) continue;
            const dist=step.radius+d*d;
            occ+=max(0,(d*nz+nx*step.x+ny*step.y-.065)/sqrt(dist)-.05)/(1+dist*.037);
          }
          shade=1-min(.65,occ*.091);
        }
        if(id && id!==255 && id===highlight) {light*=1.12;white+=.096+.21*edge}
        const factor=255*shade;
        rgba[i]=factor*((v[f+6]+ink*(v[f+11]-v[f+6]))*light*1.02+white+blue*.78);
        rgba[i+1]=factor*((v[f+7]+ink*(v[f+12]-v[f+7]))*light+white*.946+blue*.88);
        rgba[i+2]=factor*((v[f+8]+ink*(v[f+13]-v[f+8]))*light*.99+white*.88+blue);
      }
      // Recycle the triangle buffer now that visibility is resolved.
      if(!moving) soften(rgba,w,new Uint8ClampedArray(owner.buffer));
      ctx.putImageData(image,0,0);
    }

    function pick(x,y){
      if(!selected || x<0 || y<0 || x>=image.width || y>=image.height) return 0;
      return selected[Math.floor(y)*image.width+Math.floor(x)];
    }
    return {render,pick};
  };
})();
