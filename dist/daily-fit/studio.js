'use strict';
// Orthographic studio with an ID and depth buffer. One draw produces both the
// visible surfaces and exact hit tests, even where several garments overlap.
FitParts.studio = function(canvas,refresh){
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
    uniform bool shadowPass;
    out vec3 fromLight;
    // Fixed softbox relative to the camera. Pan and zoom never move the light.
    vec3 lightView(vec3 p){
      vec3 L=normalize(vec3(-.68,.92,.73));
      vec3 x=normalize(vec3(L.z,0.,-L.x));
      return vec3(dot(p,x)/87.,dot(p,cross(L,x))/119.,-dot(p,L)/160.);
    }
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
      vec3 d=lightView(orbit(pos-vec3(0.,84.,0.)));
      fromLight=d*.5+.5;
      if(shadowPass)gl_Position=vec4(d,1.);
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
    in vec3 fromLight;
    uniform highp sampler2DShadow shadowMap;
    uniform sampler2D swatches;
    uniform highp sampler2D artwork;
    uniform bool detailed;
    // Normal offset and filtered depth comparisons keep thin stitching soft.
    float visibility(float angle) {
      vec3 here=fromLight;
      here.z-=(.15+.51*(1.-max(0.,angle)))/320.;
      vec2 stepUV=vec2(1./1536.);
      if(!detailed)return texture(shadowMap,here);
      vec2 dir=vec2(.86,.51);
      float visible=0.;
      for(int i=0;i<12;i++){
        float r=.5+float(i)*.3;
        visible+=texture(shadowMap,here+vec3(stepUV*r*dir,0.));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      return visible/12.;
    }
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float band(float v,float w){
      float pixel=clamp(fwidth(v)*.6,.005,.42);
      return 1.-smoothstep(w-pixel,w+pixel,abs(fract(v+.5)-.5));
    }
    vec3 textile(vec2 uv){
      if(pattern==7)return mix(base,texture(artwork,dye.xy).rgb,dye.z);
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
    // These are samples of the actual cloth in the lookbook. Remove the
    // large-scale lighting in each sample and keep weave, nap and fine folds.
    float fibre(vec2 st, float patchId){
      vec2 cell=vec2(mod(patchId,4.),floor(patchId/4.));
      vec2 coords=abs(fract(st*.5)*2.-1.);
      vec2 uv=(cell+.085+.83*coords)*vec2(.25,.5);
      vec3 weights=vec3(.25,.58,.17);
      float fabric=dot(textureLod(swatches,uv,0.).rgb,weights);
      float average=dot(textureLod(swatches,uv,4.2).rgb,weights);
      return clamp((fabric-average)/max(average,.08),-.52,.55);
    }
    float softBox(vec3 v,vec3 centre,vec2 size) {
      vec3 d=normalize(centre);
      vec3 x=normalize(vec3(d.z,0.,-d.x));
      vec2 q=vec2(dot(v,x),dot(v,cross(d,x)))/size;
      return smoothstep(.0,.5,dot(v,d))*exp(-dot(q*q,q*q));
    }
    void main(){
      vec3 N=normalize(normal+vec3(0.,0.,.00001));
      if(N.z<0.)N=-N;
      vec2 uv=vec2(local.x+local.z*.37,local.y);
      vec3 albedo=textile(uv);
      float grain=hash(floor(local.xy*17.+local.z*8.))-.5;
      bool fabric=finish==0||finish==1||finish==6;
      bool leather=finish==2;
      bool hard=finish==3||finish==7;
      bool porcelain=finish==5;
      vec3 L=normalize(vec3(-.68,.92,.73));
      vec3 F=normalize(vec3(.84,.22,.66));
      vec3 R=normalize(vec3(.61,.45,-.58));
      vec3 V=vec3(0.,0.,1.);
      float rim=pow(1.-clamp(N.z,0.,1.),3.);
      float nl=dot(N,L);
      float vis=visibility(nl);
      float key=max(0.,(nl+.15)/1.15);
      float fill=max(0.,dot(N,F));
      float edge=max(0.,dot(N,R));
      float detail=0.;
      if(fabric||leather){
        float zone=local.y<86.?4.:0.;
        if(finish==1)zone=1.;
        if(finish==6)zone=2.;
        if(leather)zone=3.;
        if(finish==0&&local.y>87.&&base.r>.65&&base.r-base.b>.11)zone=5.;
        if(finish==0&&local.y>87.&&base.r<.28)zone=6.;
        if(finish==1&&base.r-base.g>.23)zone=7.;
        vec2 st=vec2(local.x+.41*local.z+.48*sin(local.y*.18),-local.y+.31*local.z+.66*sin(.32*local.x));
        detail=fibre(st/vec2(14.,26.)+.11,zone);
        if(detailed)detail+=.67*fibre(st.yx/vec2(10.,7.)+.36,zone);
        float yarn=sin(uv.x*15.+sin(uv.y*6.))*cos(uv.y*18.);
        float weave=grain+(finish==6?.42:.18)*yarn;
        albedo*=1.+detail*(leather?.63:.85)+weave*(finish==1?.15:leather?.045:.075);
      }
      vec3 ambient=vec3(.355,.366,.386)+vec3(.105)*N.y;
      vec3 light=ambient+vec3(.63,.61,.58)*key*(.12+.88*vis)+vec3(.19,.203,.22)*fill;
      vec3 lit=albedo*light;
      float gloss=hard?134.:leather?52.:porcelain?23.:finish==4?25.:11.;
      float shine=hard?.66:leather?.16:porcelain?.093:finish==4?.024:.016;
      float spec=pow(max(0.,dot(N,normalize(L+V))),gloss);
      vec3 reflection=reflect(-V,N);
      float streak=softBox(reflection,vec3(-1.,.54,.42),vec2(.16,.7))+
              .53*softBox(reflection,vec3(1.,.16,.1),vec2(.125,.64));
      lit+=vec3(1.,.963,.92)*shine*(spec*vis+streak*(leather||hard?.86:.24));
      lit+=vec3(.79,.88,1.)*(edge*edge*(porcelain?.25:.31)+rim*(fabric?.039:.057));
      if(fabric){
        // Velvet-like grazing scatter along woven fibres, with a matt centre.
        float nap=pow(1.-N.z,2.)*(.15+.85*key*vis);
        lit+=(.5+.5*albedo)*nap*(finish==1?.165:.076);
      }
      if(leather||hard){
        float lobe=pow(max(0.,dot(N,normalize(F+V))),gloss*.73);
        lit+=vec3(.75,.84,.95)*shine*.55*lobe;
        lit+=rim*(leather?.08:.19);
        if(leather)lit*=1.+detail*.18;
      }
      if(hard)lit+=vec3(.38,.4,.43)*pow(abs(sin(4.5*reflection.x+1.4*reflection.y+.4)),12.)*(.21+.65*rim);
      if(finish==8){
        float r=length(local.xz);
        vec2 delta=vec2(abs(local.x)-14.,local.z+sign(local.x)*2.8-5.);
        float d=length(delta/vec2(10.,19.));
        lit=vec3(.35,.35,.36)*(1.-.38*r/50.+.045*sin(r*15.)+.07*grain);
        lit+=vec3(.12)*pow(max(0.,-local.z/50.),2.);
        lit*=(.95-.91*exp(-d*d)-.18*exp(-d*d*.25))*(.62+.38*vis);
      }
      vec3 peak=max(lit-.80,vec3(0.));
      lit=min(lit,vec3(.80))+peak/(1.+peak*4.6);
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
      float gx=dFdx(z)*520.,gy=dFdy(z)*520.;
      vec2 gradient=clamp(vec2(gx,gy),vec2(-.42),vec2(.42));
      vec2 d=vec2(.88,.47);
      for(int i=0;i<18;i++){
        float r=.12+float(i)/18.;
        float delta=(z-texture(depth,uv+texel*(radius*r)*d).r)*520.;
        ao+=smoothstep(.13,1.8*r+.2,delta+dot(gradient,d)*radius*r)*(1.-smoothstep(3.,12.,abs(delta)));
        d=mat2(-.737,.676,-.676,-.737)*d;
      }
      outputColor=vec4(c*(1.012-.93*ao/18.),1.);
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
  const shadow=program(vertex,`#version 300 es
    precision highp float;
    void main(){}`);
  const shadowTarget=gl.createFramebuffer(),shadowTex=gl.createTexture();
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,shadowTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1536,1536,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow map unavailable');
  gl.useProgram(shadow);gl.uniform1i(uniform(shadow,'shadowPass'),1);
  gl.useProgram(scene);gl.uniform1i(uniform(scene,'shadowMap'),2);gl.uniform1i(uniform(scene,'swatches'),3);
  const prints=gl.createTexture(),sheet=FitParts.printSheet;
  gl.uniform1i(uniform(scene,'artwork'),4);
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,prints);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sheet?.width||1,sheet?.height||1,0,
    gl.RGBA,gl.UNSIGNED_BYTE,sheet?.data||new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);
  gl.generateMipmap(gl.TEXTURE_2D);
  function syncPrints(){
    if(!sheet?.changed.length)return;
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,prints);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH,sheet.width);
    for(const {x,y,cell} of sheet.changed){
      gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,cell,cell,gl.RGBA,gl.UNSIGNED_BYTE,
        sheet.data,4*(y*sheet.width+x));
    }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);
    gl.generateMipmap(gl.TEXTURE_2D);
    sheet.changed.length=0;
  }
  const atlas=gl.createTexture(),paper=document.createElement('canvas');
  paper.width=1024;paper.height=512;
  const paint=paper.getContext('2d');
  paint.fillStyle='#808080';paint.fillRect(0,0,1024,512);
  const upload=()=>{
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,atlas);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,paper);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  upload();
  // Swatches are small, plain textile regions of the owned reference photos.
  // No whole outfit or silhouette is projected onto the garment.
  const patches=[
    ['christmas-after-dark',.390,.223,.089,.214],
    ['shearling-blue',.412,.207,.069,.200],
    ['red-thread',.54,.57,.104,.249],
    ['chalk-line',.642,.236,.062,.189],
    ['short-red',.548,.545,.077,.301],
    ['short-red',.294,.25,.068,.165],
    ['black-loose',.439,.209,.131,.242],
    ['red-thread',.351,.236,.089,.195]
  ];
  const origins=new Map();
  Promise.all(patches.map(async ([name,x,y,w,h],i)=>{
    if(!origins.has(name))origins.set(name,new Promise(resolve=>{
      const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);
      img.src='../assets/looks/'+name+'.jpg';
    }));
    const img=await origins.get(name);
    if(img)paint.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,256*(i%4),256*(i>>2),256,256);
  })).then(()=>{origins.clear();if(!gl.isContextLost()){upload();refresh?.()}});
  let lastLight='';
  function render(mesh,camera,moving=false){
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
      syncPrints();
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);last=mesh;lastLight="";
    }
    const {yaw,pitch,center,span,highlight}=camera;
    const key=yaw+'/'+pitch;
    if(lastLight!==key){
      gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget);
      gl.viewport(0,0,1536,1536);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow);
      gl.uniform4f(uniform(shadow,'rotation'),Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
      gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_INT,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,width,height);gl.useProgram(scene);
      lastLight=key;
    }
    gl.uniform1i(uniform(scene,'detailed'),moving?0:1);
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
