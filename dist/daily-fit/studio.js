'use strict';
// Orthographic studio with an ID and depth buffer. One draw produces both the
// visible surfaces and exact hit tests, even where several garments overlap.
FitParts.studio = function(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});
  if(!gl) return null;
  const vertex=`#version 300 es
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 nor;
    layout(location=2) in vec3 tint;
    layout(location=3) in vec2 properties;
    layout(location=4) in vec3 ink;
    layout(location=5) in float code;
    uniform vec3 center;
    uniform vec2 scale;
    uniform vec4 rotation;
    out vec3 normal,local,base,dye;
    flat out int finish,pattern;
    flat out float id;
    vec3 orbit(vec3 v){
      vec2 yaw=vec2(dot(v.xz,rotation.xy),dot(v.zx,vec2(rotation.x,-rotation.y)));
      return vec3(yaw.x,rotation.z*v.y-rotation.w*yaw.y,rotation.w*v.y+rotation.z*yaw.y);
    }
    void main(){
      vec3 p=orbit(pos-center);
      gl_Position=vec4(p.xy*scale,-p.z/260.,1.);
      normal=orbit(nor);local=pos;base=tint;dye=ink;
      finish=int(properties.x);pattern=int(properties.y);id=code;
    }`;
  const fragment=`#version 300 es
    precision highp float;
    in vec3 normal,local,base,dye;
    flat in int finish,pattern;
    flat in float id;
    out vec4 color;
    uniform float focus;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float band(float v,float w){
      float pixel=clamp(fwidth(v)*.6,.005,.42);
      return 1.-smoothstep(w-pixel,w+pixel,abs(fract(v+.5)-.5));
    }
    vec3 textile(vec2 uv){
      if(pattern==1)return mix(base,dye,band(uv.x/.9,.094)*.83);
      if(pattern==2)return mix(base,dye,band(uv.y/6.,.24));
      if(pattern==3){
        vec2 a=uv/3.8;
        float b=max(band(a.x,.035),band(a.y,.035));
        float c=max(band(a.x+.15,.015),band(a.y+.15,.015));
        return mix(base,dye,min(1.,.53*b+.22*c+.095*(band(a.x,.16)+band(a.y,.16))));
      }
      if(pattern==4)return mix(base,dye,max(band(uv.x/5.,.021),band(uv.y/5.,.021))*.84);
      if(pattern==5){
        vec2 a=vec2(uv.x+uv.y*.76,uv.x-uv.y*.76)/10.;
        vec3 b=mix(base,dye,mod(floor(a.x)+floor(a.y),2.));
        return mix(b,vec3(.92,.92,.87),.6*max(band(a.x+.5,.014),band(a.y+.5,.014)));
      }
      if(pattern==6)return base*(.92+.15*band(uv.x/.45,.22));
      return base;
    }
    void main(){
      vec3 N=normalize(normal+vec3(0.,0.,.00001));
      if(N.z<0.)N=-N;
      vec2 uv=vec2(local.x+local.z*.37,local.y);
      vec3 albedo=textile(uv);
      float grain=hash(gl_FragCoord.xy)-.5;
      if(finish==1||finish==6||finish==0){
        float weave=sin(uv.x*16.+sin(uv.y*8.))*cos(uv.y*18.);
        albedo*=1.+(grain+.3*weave)*(finish==1?.16:.085);
      }
      vec3 key=normalize(vec3(-.58,.83,.63));
      vec3 fill=normalize(vec3(.65,.24,.72));
      vec3 pearl=normalize(vec3(.65,.48,-.45));
      vec3 H=normalize(key+vec3(0.,0.,1.));
      float rough=finish==3?116.:finish==7?135.:finish==2?52.:finish==5?24.:10.;
      float shine=finish==3?.93:finish==7?.62:finish==2?.32:finish==5?.22:finish==4?.055:.043;
      float rim=pow(1.-N.z,3.);
      float diffuse=.39+.66*max(0.,dot(N,key))+.22*max(0.,dot(N,fill))+.12*N.y;
      vec3 lit=albedo*diffuse*vec3(1.02,1.,.99);
      lit+=vec3(.78,.88,1.)*(.46*pow(max(0.,dot(N,pearl)),2.)+.06*rim);
      lit+=vec3(1.,.946,.88)*shine*pow(max(0.,dot(N,H)),rough);
      lit+=vec3(.83,.88,1.)*pow(max(0.,dot(N,normalize(vec3(.88,.17,.49)))),rough*.48)*shine*.72;
      lit+=vec3(.9,.93,1.)*rim*(shine*.7+.08);
      if(finish==3||finish==7){
        vec3 r=reflect(vec3(0.,0.,-1.),N);
        lit+=vec3(.57,.58,.6)*pow(abs(sin(4.5*r.x+1.4*r.y+.4)),12.)*(.28+.72*rim);
        lit*=.82+.15*sin(14.*r.x);
      }
      if(finish==8){
        float r=length(local.xz);
        vec2 delta=vec2(abs(local.x)-14.,local.z+sign(local.x)*2.8-5.);
        float d=length(delta/vec2(10.,19.));
        lit=vec3(.35,.35,.36)*(1.-.38*r/50.+.045*sin(r*15.)+.07*grain);
        lit+=vec3(.12)*pow(max(0.,-local.z/50.),2.);
        lit*=.95-.91*exp(-d*d)-.18*exp(-d*d*.25);
      }
      if(finish==9)lit=albedo;
      if(focus>0.&&id==focus)lit+=.065+.18*rim;
      color=vec4(lit,id/255.);
    }`;
  const quad=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const composite=`#version 300 es
    precision highp float;
    uniform highp sampler2D depth;
    uniform sampler2D surface;
    uniform vec2 texel;
    uniform float radius;
    in vec2 uv;
    out vec4 outputColor;
    void main(){
      float z=texture(depth,uv).r;
      if(z>=1.){outputColor=vec4(0.);return;}
      vec3 c=texture(surface,uv).rgb;
      float ao=0.;
      vec2 d=vec2(.88,.47);
      for(int i=0;i<18;i++){
        float r=.12+float(i)/18.;
        float delta=(z-texture(depth,uv+texel*(radius*r)*d).r)*520.;
        ao+=smoothstep(.1,1.7*r+.16,delta)*(1.-smoothstep(3.,15.,delta));
        d=mat2(-.737,.676,-.676,-.737)*d;
      }
      outputColor=vec4(c*(1.03-.84*ao/18.),1.);
    }`;
  function program(v,f){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const scene=program(vertex,fragment),post=program(quad,composite);
  const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  let offset=0;
  [3,3,3,2,3,1].forEach((size,i)=>{
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,60,offset);offset+=size*4;
  });
  gl.bindVertexArray(null);
  const target=gl.createFramebuffer(),rgba=gl.createTexture(),depth=gl.createTexture();
  let last=null,width,height;
  function texture(t,unit,internal,format,type,attachment){
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,type,null);
    for(const parameter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.NEAREST);
    for(const parameter of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,parameter,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,t,0);
  }
  const uniform=(p,n)=>gl.getUniformLocation(p,n);
  gl.useProgram(post);gl.uniform1i(uniform(post,'surface'),0);gl.uniform1i(uniform(post,'depth'),1);
  function render(mesh,camera){
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    if(width!==canvas.width||height!==canvas.height){
      width=canvas.width;height=canvas.height;
      texture(rgba,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.COLOR_ATTACHMENT0);
      texture(depth,1,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.DEPTH_ATTACHMENT);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Studio buffer unavailable');
    }
    gl.viewport(0,0,width,height);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(scene);gl.bindVertexArray(vao);
    if(mesh!==last){
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);last=mesh;
    }
    const {yaw,pitch,center,span,highlight}=camera;
    gl.uniform3fv(uniform(scene,'center'),center);
    gl.uniform4f(uniform(scene,'rotation'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
    gl.uniform2f(uniform(scene,'scale'),2*height/width/span,2/span);
    gl.uniform1f(uniform(scene,'focus'),highlight||0);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.useProgram(post);gl.uniform2f(uniform(post,'texel'),1/width,1/height);
    gl.uniform1f(uniform(post,'radius'),height/span*4.2);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  function pick(x,y){
    const data=new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.readPixels(x,height-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return data[3];
  }
  return {render,pick};
};
