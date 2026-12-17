// Upper-body patterns. Dimensions are centimetres on the dressed figure.
// Each piece owns its seams and hardware, including when it is viewed on its own.
(() => {
  const PI = Math.PI, TAU = 2 * PI;
  const {sin, cos, abs, max, min, sqrt} = Math;
  const sides = [-1, 1];
  const clamp = t => min(1, max(0, t));
  const lerp = (a,b,t) => a + t * (b - a);
  const mix = (a,b,t) => a.map((v,i) => lerp(v,b[i],t));
  const sample = (n,fn) => Array.from({length:n+1}, (_,i) => fn(i/n));
  const signedPower = (a,n) => Math.sign(a) * Math.pow(abs(a),n);
  const tint = (base,amount) => '#' + base.slice(1).match(/../g).map(hex =>
    Math.min(255,Math.max(0,parseInt(hex,16) + amount)).toString(16).padStart(2,'0')).join('');

  // Cut, cloth, weave and contrasting yarn. Keep the attached sleeves of 9676
  // on the same pickable piece. Chiffon uses a tonal lining over darker layers.
  const book = {
    9676:['hybrid','#c53427','check','#f57e51'],
    9677:['shirt','#849ec7','stripe','#e5edf4'],
    9678:['shirt','#edece7'],
    9679:['polo','#1b253c','rib','#303b52'],
    9680:['shirt','#84827f'],
    9681:['tee','#be9e92'],
    9682:['shirt','#c0d1e7','stripe','#6c87b1'],
    9683:['shirt','#ebd7e8','stripe','#b48bb5'],
    9684:['cardigan','#272428','rib','#3e3838'],
    9685:['cardigan','#a52b1b','rib','#c64735'],
    9686:['utility','#212222'],
    9687:['trucker','#627185','plain',null,'denim'],
    9688:['trucker','#c8b596','plain',null,'denim'],
    9689:['shirt','#b4ada1','check','#3c3d44'],
    9690:['shirt','#242633','check','#d1bd97'],
    9691:['tee','#212021'],
    9692:['tee','#1c1c20'],
    9693:['shirt','#e8dece'],
    9694:['blouson','#867d74'],
    9695:['aviator','#d0b693'],
    9696:['shirt','#e9e5e2'],
    9697:['camp','#efe6dc'],
    9698:['trucker','#211f1f','plain',null,'leather'],
    9699:['cardigan','#ce8830','rib','#f1bb65'],
    9700:['bomber','#1c1d22'],
    9701:['mock','#17181a','rib','#37373a'],
    9702:['tank','#191a1b'],
    9703:['tee','#474441'],
    9704:['long','#212122'],
    9705:['henley','#e6daca','rib','#f6ead5'],
    9706:['tee','#191d27'],
    9708:['cardigan','#222224','rib','#393839'],
    9709:['shirt','#816253','check','#2a3445'],
    9710:['cutoff','#c2bcb5','check','#474746'],
    9711:['zip','#1d1e21'],
    9712:['tee','#a53c33'],
    9713:['long','#f1e6cd','breton','#913428'],
    9715:['muscle','#242327'],
    9716:['long','#17181a'],
    9719:['roll','#747271','rib','#908e8b'],
    9720:['sweater','#a20e22'],
    9721:['hoodie','#413834'],
    9726:['tee','#282428'],
    9727:['sweater','#1c1b1c','breton','#debf89'],
    9729:['tee','#242628'],
    9730:['sweater','#1e1d1c'],
    9731:['vest','#e7dbcc','rib','#fff4dd'],
    9735:['sweater','#1d3c5e'],
    9737:['roll','#646364','rib','#838384'],
    9741:['polo','#191a1d'],
    9742:['vest','#9d9b99'],
    9743:['tee','#202124','rib','#37373b'],
    9744:['tee','#302f30'],
    9745:['sweater','#212022'],
    9746:['muscle','#202021'],
    9748:['tee','#505f99'],
    9749:['tank','#18191a'],
    9750:['muscle','#3b3938'],
    9751:['sweater','#a59886','rib','#bfb3a3'],
    9752:['sweater','#25449b','argyle','#5accdf'],
    9753:['shirt','#e1cfae','check','#292628'],
    9754:['plaid','#e4a62b','check','#483831'],
    9757:['shirt','#b72229','check','#292731'],
    'archive-leather':['blouson','#211e1d','plain',null,'leather'],
    'archive-coat':['coat','#1c1b1c'],
    'black-rollneck':['roll','#1a191b','rib','#2e2d2e'],
    'archive-boy-jumper':['sweater','#ddc699','rib','#eedab3'],
    'archive-boy-bomber':['bomber','#1e1e20'],
    'archive-beige-rib-jumper':['sweater','#c5b299','rib','#e1ceb5']
  };

  // Most looks are catalogued inside out. Some entries list the statement
  // piece first. Reorder those garments to follow their styling notes.
  const layers = {
    'red-thread':['9677','9685'],
    'after-hours':['9749','9696'],
    'yellow-note':['9719','9754']
  };
  function draw(g,piece,level,stack,look) {
    const id = piece.id;
    const [kind,dye,weave='plain',yarn,finish] = book[id];
    const is = (...kinds) => kinds.includes(kind);
    const shade = id==='9696' && level ? (look.id==='christmas-after-dark'?'#aaa7aa':'#cbc7c5') : dye;
    const knit = piece.category==='Knitwear';
    const cloth = finish || (knit?'knit':'cloth');
    const part = (color=shade,material=cloth,pattern='plain',thread='#eeeeee') =>
      g.part(id,color,material,pattern,thread);
    const fabric = () => part(shade,cloth,weave,yarn || '#eeeeee');
    const hemColour = tint(shade,-10), topstitch = tint(shade,23);
    const upper = stack.slice(level+1).map(p => book[p.id][0]);
    const jacket = piece.category==='Outerwear' && !is('hoodie','utility');
    const shirt = is('shirt','cutoff','hybrid','camp');
    const fleece = id==='9695'||id==='9687'||id==='9700';
    const cropped = jacket && !is('coat','plaid');
    const bloused = is('bomber','blouson','sweater','hoodie','cardigan','roll','aviator');
    const relaxed = id==='9696' && look.id==='fragile-utility';
    const opened = is('coat','utility','bomber','aviator','trucker','blouson','plaid') && level>0 ||
      is('cardigan') || (shirt && level>0 && !['christmas-after-dark','panel-meeting','two-shirt-logic'].includes(look.id) && !is('camp'));
    const fastened = (id==='9685' && ['red-thread','return-to-library'].includes(look.id)) ||
      (id==='9699' && look.id==='old-new-pattern') || (id==='9710' && look.id==='check-on-skin');
    const short = is('tee','camp','hybrid');
    const tank = is('tank');
    const sleeveless = is('tank','vest','mock','utility','cutoff','muscle');
    const collar = shirt || is('polo','trucker','plaid','aviator','blouson','coat');
    const trim = id==='9696' ? '#f7f4ef' : id==='9729' ? '#c52b28' : topstitch;
    const sheath = id==='9681'||id==='9719'||id==='9716'||tank;
    const bulk = (sheath ? -.65 : 0) + level*1.43 + (jacket||is('utility') ? 1 : 0);
    const length = is('coat')?38 : is('hoodie')?83 : cropped?96 :
      is('tank') && id==='9702'?81 : is('shirt','hybrid','plaid')?87 :
      id==='9716' && look.id==='christmas-after-dark'?102 :
      is('vest','mock')?95 : bloused?93 : 90;
    const spread = is('coat') ? .42 : is('cardigan') ? .28 : is('utility') ? .31 : jacket ? .26 : .24;
    const edge = y => {
      if(relaxed) return .33*clamp((y-122)/20);
      if(fastened) return max(0, y - 119) * .016 + max(0,116-y)*.009;
      if(!opened) return 0;
      const taper = is('cardigan')? .24*clamp((y-126)/24) : 0;
      return spread + taper + .026*sin(y*.14) + (is('coat')?.08*clamp((y-120)/22):0);
    };
    const neckR = 7.1 + level*.67 + (opened?.65:0);
    const neckline = theta => 150.8 + level*.6 -
      (tank ? 10 : is('cardigan')? 4.1 : collar ? 2.1 : 3.6)*Math.pow(max(0,cos(theta)),2);
    const hem = theta => length + (shirt?2.6:1.1)*sin(theta)**2 + .58*sin(theta*3+.4*level) +
      (is('mock')? 2.2*sin(theta):0) + (is('plaid')?.52*sin(theta*18):0);
    const body = (a,y,puff=0) => {
      // Rounded-square cross sections transition from neckline to shoulders,
      // then bow gently away from the hip, with a slight pinch at the welt.
      const top = neckline(a);
      const drop=clamp((top-y)/(7.3+2*cos(a)));
      const high=clamp((145-y)/10);
      const below=clamp((110-y)/17);
      const waist = clamp((135-y)/25)*(1-below*.75);
      const overhang = clamp((97-y)/57);
      const bound = bloused ? clamp((length+8-y)/5) : 0;
      const cap = 1-Math.pow(1-drop,1.85);
      let w = 21 + bulk - 1.35*waist + .6*below + (is('coat') ? overhang * 5 : 0);
      if(tank) w -= 6*(1-high);
      if(is('vest','mock','muscle','cutoff')) w += 1.35*(1-high);
      let d = 12.65 + bulk - .9*waist + .78*below + (is('coat')?overhang*3:0);
      const crush = clamp((length+18-y)/9) * (1-bound);
      const softFold = .42*sin(9*a+.046*y) + .3*cos(13*a-.066*y)+ .18*cos(17*a+.09*y);
      const tension = .55*cos(y*.82+2.3*sin(a*3)+a) + .23*sin(y*1.7-4*cos(a*2));
      const drape = (softFold*(.4+.6*high) + tension*crush + .18*cos(.49*y+sin(a*6)*2))*cap;
      // Keep the ribbed welt just clear of the shirt underneath it.
      const fullness = (bloused? 1.25*crush-(level?.29:1.4)*bound:0) + drape + puff;
      w = lerp(neckR,w,cap)+fullness;
      d = lerp(neckR,d,cap)+fullness;
      return [w*signedPower(sin(a),.91), y, d*signedPower(cos(a),.88)];
    };
    const turn = (u,y) => lerp(edge(y),TAU-edge(y),u);
    const wrap = (u,v) => {
      const angle = turn(u,lerp(151,length,v));
      const y = lerp(neckline(angle),hem(angle),v);
      return body(turn(u,y),y);
    };
    const nu = 44, nv = is('coat') ? 42 : 28;
    fabric();
    g.surface(nu,nv,wrap,!opened);
    const thread = (fn,radius=.18,count=20) => g.tube(sample(count,fn),radius,5);
    const strip = (fn,w=10,h=3) => g.surface(w,h,fn);
    const band = (start,end,color,material=cloth) => {
      part(color,material);
      strip((u,v)=>{const y=lerp(start,end,v);return body(turn(u,y),y,.42)},nu,4);
    };
    const welt = (height,color) => {
      part(color,knit?'knit':cloth,'rib',tint(color,18));
      strip((u,v)=>{
        const a = turn(u,length+height*v);
        return body(a,hem(a)+height*v,.38);
      },nu,4);
    };
    if(bloused) welt(4.6,hemColour);
    if(is('trucker')) welt(3.6,shade);
    part(trim);
    thread(u=>wrap(u,1),shirt?.16:.26,nu);
    // Back yoke, shoulder seams and vents on tailored garments.
    if(collar || jacket){
      part(hemColour);
      thread(t=>body(lerp(1.75,TAU-1.75,t),137-1.6*sin(t*PI),.23),.18,25);
      sides.forEach(s=>{
        thread(t=>body(s*1.51,lerp(151,138,t),.12),.18,9);
        if(jacket) thread(t=>body(PI+s*.54,lerp(136,length+4,t),.32),.16,22);
      });
    }
    const button = (a,y,color='#ddd8cc',size=.59) => {
      const pos = body(a,y,.97);
      part(color,'metal');
      g.oval(pos,[size,size,.24],[0,a,0],8,5);
      part(tint(color,-54),'metal');
      g.oval(body(a,y,1.18),[size*.45,size*.45,.08],[0,a,0],6,4);
    };
    const placket = (s,yBottom,yTop,width,color) => {
      part(color);
      strip((u,v)=>{
        const y=lerp(yBottom,yTop,v);
        return body(s*(edge(y)+u*width),y,.34+sin(u*PI)*.19);
      },4,Math.round((yTop-yBottom)/2.35));
    };
    if(opened || shirt || is('zip','polo','henley') || jacket){
      const end = is('zip')?125 : is('henley','polo')?134 : length+.7;
      const zipped = is('coat','blouson','bomber','aviator','zip');
      const placketTone = id==='9696' ? trim : hemColour;
      sides.forEach(s=>{
        placket(s,end,148,opened ? .12 : .055,placketTone);
        part(zipped ? (id==='archive-boy-bomber'?'#ae8d56':'#968f87') : topstitch,zipped?'metal':cloth);
        if(!is('coat')) thread(t=>{
          const y=lerp(end,148,t);
          return body(s*(edge(y)+(zipped?.017:.083)),y,.66);
        },zipped?.175:.095,32);
      });
      if(zipped && !is('coat')){
        const y=end+1.5;
        part('#bbb1a0','metal');
        g.box(body(edge(y),y,1),[.95,2.65,.45],[0,edge(y),-.18]);
      } else if(fastened) button(.028,118,'#554339',.95);
      else {
        const step=is('coat')?15 : is('cardigan')?11:7.6;
        for(let y=is('cardigan','coat')?129:144;y>end+2;y-=step)
          button(edge(y)+(opened?.065:0),y,is('cardigan','coat')?'#514941':'#dfdac9',is('coat','cardigan')?.9:.52);
      }
    }
    // A turned collar has a standing band plus two independently modelled
    // triangular leaves. Shape the leaves to follow the chest and lapels.
    if(collar || is('roll','mock','bomber','zip')){
      const height = is('roll')?8.5 : is('mock')?5.1 : is('zip')?5.3 : 3.25;
      const furry = fleece ? (id==='9700'?'#29272a':'#efdfc5') : id==='9696'?trim:shade;
      const collarRadius = neckR + (is('roll','mock')?.67:.35);
      const split = opened ? .53 : is('zip')?.34 : 0;
      part(furry, fleece?'knit':cloth, is('roll','mock','bomber')?'rib':weave, yarn || tint(furry,22));
      const neck = (u,v)=>{
        const a=lerp(split,TAU-split,u);
        const r=collarRadius + (.4+sin(v*PI)*.65) + .18*cos(11*a+v);
        return [r*sin(a),lerp(neckline(a)-.55,151.4+height,v)+.23*sin(a*3+v),r*cos(a)];
      };
      g.surface(32,7,neck,!split);
      thread(t=>neck(t,1),.31,32);
      if(is('roll')) thread(t=>neck(t,.26),.34,32);
      if(collar || fleece) sides.forEach(s=>{
        const wide = jacket||fleece;
        const inner = [s*(opened?neckR*.64:.45),152+level*.4,neckR+1.45];
        const side = [s*(neckR+.79),151.7+level*.4,0];
        const tip = body(s*(wide?.65:.32),wide?138.5:141.6,1.34);
        const wing = body(s*(wide?1.21:.95),wide?144.2:145.9,1.32);
        // Lift base collars above the rims of V-necks and knitted vests.
        if(!opened && upper.length) {tip[2]+=1.65;wing[2]+=1.4}
        const leaf = (u,v)=>{
          const p = mix(mix(inner,side,u),mix(tip,wing,u),v);
          p[2]+=1.55*sin(u*PI)+1.95*sin(v*PI);
          return p;
        };
        strip(leaf,8,6);
        thread(t=>leaf(t,1),fleece?.67:.19,10);
        thread(t=>leaf(0,t),fleece?.65:.2,8);
        if(is('coat')){
          const lapel=[body(s*.49,122,1),body(s*.92,141,1.1),body(s*.57,144,1.45)];
          g.panel(lapel);
          g.tube(lapel,.25,5);
        }
      });
    } else if(is('hoodie')) {
      part(hemColour);
      g.oval([0,143,-12.3],[16,12,6],[.12,0,0]);
      part(shade);
      const cowl = t=>[13*sin(TAU*t),151.8-5.4*cos(TAU*t),11.7*cos(TAU*t)];
      g.tube(sample(32,cowl).slice(1),3.6,10,true);
      part(topstitch);
      thread(cowl,.48,32);
      sides.forEach(s=>thread(t=>body(s*(.21+.02*sin(7*t)),147-20*t,.9),.24,10));
    } else {
      part(id==='9729'?'#c62f25':hemColour,'knit');
      thread(u=>wrap(u,0),is('tank')?.48:.82,35);
    }
    // Set-in sleeves, widened over the elbow with gathering behind the cuff.
    function sleeve(s,attached=false){
      const half = short&&!attached;
      const end = half ? (id==='9676'?117:121) : 92.5+1.95*level+(jacket?1:0);
      const top = 147.5+level*.56;
      const radius = 7.15 + level*1.2 + (jacket?1.05:0) + (bloused?.48:0) - (attached?.59:0);
      const frame = (theta,y,puff=0)=>{
        const t=clamp((top-y)/(top-end));
        const shoulder=clamp((top-y)/10);
        const elbow=clamp((138-y)/20);
        const wrist=clamp((118-y)/25);
        const x=lerp(18.9,22.1,shoulder)+elbow*4.9+wrist*3;
        const bunch = sin(clamp((t-.5+.041*s)*2)*PI);
        const taper = half ? 1+t*.12 : 1-.12*elbow-.16*wrist;
        const gathered = half ? 0 : (1.15+.56*level)*bunch;
        const rib = half ? 0 : clamp((y-end-4)/3);
        const twist = .66*sin(.27*y+theta+s) + .31*sin(.74*y-theta);
        const crease = .81*y + 2.2*cos(theta+.25*s) + .84*sin(theta*3) + twist;
        const fold = .28*cos(theta*5+.08*y) + .19*sin(8*theta+.13*y) +
          (.31+.58*bunch)*(.74*sin(crease)+.36*cos(crease*1.82+2*theta+s));
        const r=(radius*taper + gathered + fold*(half?.3:rib) + puff)*
          sqrt(max(.0001,1-(1-shoulder)**2));
        return [s*(x+sin(theta)*r),y,3*wrist+cos(theta)*r*1.08];
      };
      const sleeveColour = attached ? '#462431' : id==='9706'?'#ead8b9' : id==='9697'?'#66b2a8' : id==='9752'?'#7c74af':shade;
      part(sleeveColour,cloth,attached?'plain':weave,yarn||'#eeeeee');
      // The hybrid's plum undersleeves are sewn into its short sleeve.
      g.surface(22,half?13:28,(u,v)=>frame(TAU*u,lerp(attached?122:top,end,v)),true);
      const cuff = (a,b,c,mat=cloth) => {
        part(c,mat);
        strip((u,v)=>frame(TAU*u,lerp(a,b,v),.35),22,max(2,Math.ceil((b-a)*.58)));
      };
      const binding = id==='9729'?'#d62e23' : fleece?(id==='9700'?hemColour:'#f0e0c8'):
        id==='9696'?trim : tint(sleeveColour,-9);
      if(!half||id==='9729') cuff(end,end+(half?1.45:4.2),binding,fleece?'knit':cloth);
      part(binding);
      thread(u=>frame(TAU*u,end,.33),fleece?.59:.25,22);
      if(!half&&shirt) {
        part('#ddd6c4','metal');
        g.oval(frame(.4,end+2, .77),[.45,.45,.28],[0,.4*s,0],8,4);
      }
      if(id==='9729') {
        part('#d82f20');
        thread(t=>frame(1.3,lerp(end,top,t),.58),.55,14);
      }
      if(id==='9720'||id==='9735') yarnBands.forEach(([a,b,c])=>cuff(a,b,c));
      if(id==='archive-boy-bomber'&&s===1){
        part(hemColour);
        strip((u,v)=>frame(1.04+u*.92,119+v*12,.82),6,7);
        part('#bda471','metal');
        thread(t=>frame(1.08,120+10*t,1.05),.21,8);
        g.box(frame(1.08,127,1.2),[.38,3,1],[0,0,-.12]);
      }
      if(id==='9704'||id==='9678') {
        part(id==='9704'?'#ddd7cb':'#393738');
        for(let i=0;i<8;i++){
          const h=103+3.2*i;
          thread(t=>frame(1.13+.52*t,h+1.1*cos(t*PI*(i%3+1)),.61),.36,5);
        }
      }
    }
    const yarnBands = id==='9720' ? [[114,125,'#f0dfc3'],[111,112.5,'#f0dfc3'],[126.5,128,'#f0dfc3']] :
      [101,117,133].flatMap(y=>[[y,y+6,'#e6d3b8'],[y+6,y+8,'#b62920'],[y+8,y+10.5,'#e6a527']]);
    if(id==='9720'||id==='9735') yarnBands.forEach(([a,b,c])=>band(a,b,c));
    if(!sleeveless) sides.forEach(s=>{
      if(is('hybrid')) sleeve(s,true);
      sleeve(s);
    });
    // Shaped patch pockets with separate flaps and metal fastenings.
    function pocket(s,y,a,w,h,flap){
      const face = (u,v,p=.61) => body(s*(a+(u-.5)*w),y-v*h-.78*sin(u*PI)*v,p);
      part(tint(shade,4),cloth,weave,yarn||'#eeeeee');
      strip((u,v)=>face(u,v),8,6);
      part(topstitch);
      thread(t=>face(t,1,.84),.13,8);
      for(const u of [0,1]) thread(t=>face(u,t,.84),.14,7);
      if(flap){
        part(hemColour);
        strip((u,v)=>face(u,v*.33,.87),8,3);
        button(s*a,y-2.75,'#afa592',.56);
      }
    }
    if(is('trucker','plaid')) sides.forEach(s=>{
      pocket(s,134,.69,.52,10.4,true);
      part(topstitch);
      thread(t=>body(s*.49,lerp(122,length+3,t),.36),.13,14);
    });
    if(is('utility')) sides.forEach(s=>{
      pocket(s,108,.7,.64,12,true);
      pocket(s,133,.65,.53,9,s===1);
    });
    if(is('coat','bomber','blouson','aviator','cardigan','hoodie')) sides.forEach(s=>{
      part(topstitch);
      thread(t=>body(s*(.57+.39*t),lerp(113,102,t)-(is('coat')?10:0),.6),.54,13);
    });
    if(id==='9744'||id==='9694') pocket(1,134,.52,.43,9,false);

    // Small garment-specific motifs are stitched onto the curved cloth, so
    // the sides and reverse remain inspectable without a planar image decal.
    const print = (points,colour,weight=.36,back=false) => {
      part(colour);
      g.tube(points.map(([x,y])=>body((back?PI:0)+x*.044,y,.69)),weight,5);
    };
    const loop = (x,y,w,h,colour,weight=.35,back=false) =>
      print(sample(25,u=>[x+w*cos(u*TAU),y+h*sin(u*TAU)]),colour,weight,back);
    const motifs = (x,y,r,colour,back=false) => {
      loop(x,y,r,r,colour,.32,back);
      print(sample(5,u=>[x+r*sin(2*TAU*u),y+r*cos(2*TAU*u)]),colour,.34,back);
    };
    if(id==='archive-boy-jumper'){
      for(const [x,y,w,h] of [[8.5,116,5.9,10.4],[19.3,121,5.2,22.4]]){
        loop(x,y,w,h,'#2b2724',.58);
        for(let n=0;n<13;n++){
          const a=n*TAU/13, i=x+w*cos(a), j=y+h*sin(a);
          print([[i-.9,j-.92],[i+.9,j+.92]],'#2b2724',.3);
          print([[i+.84,j-.9],[i-.84,j+.9]],'#2b2724',.3);
        }
      }
    }
    if(id==='9730'){
      print([[0,143],[-.8,133],[.5,122],[0,112],[1,104]],'#dbc59d',1.6);
      sides.forEach(s=>{
        for(let i=0;i<7;i++){
          const y=138-i*3.5, w=13-abs(i-2)*1.2;
          print([[0,y],[s*w*.45,y+2],[s*w*.8,y+1],[s*w,y-1],[s*w*.93,y-3],[s*w*.6,y-4.5]],'#dfc8a1',.9);
        }
        print([[s*2,98],[s*11,104],[s*9,109],[s*3,104],[s*1,99]],'#d3bc9b',1.33);
      });
    }
    if(id==='9684'){
      motifs(-12.5,133,5.5,'#d99b52');
      motifs(12.5,133,5.5,'#b08747');
      for(const s of sides) print(sample(38,u=>[s*(13+4*u*cos(5*PI*u)),108+6*u*sin(5*PI*u)]),'#b55b3f',.58);
      motifs(0,122,13,'#c99754',true);
    }
    if(id==='9715'){
      loop(8.6,133,1.25,1.35,'#fec345',.85);
      loop(5.4,132,1,1.1,'#ffc342',.82);
      print([[6.4,133],[7.6,136],[9,134],[12,135]],'#87925c',.55);
    }
    if(id==='9703'){
      for(const s of sides){
        const slash=[[-11,122-12*s],[0,122],[11,122+12*s]];
        print(slash,'#ccbb9e',1.85);
        print(slash,'#a75042',1.1);
      }
      for(const bar of [[[0,141],[0,103]],[[-12,122],[12,122]]]){
        print(bar,'#d0c8ad',3.1);
        print(bar,'#984337',2);
      }
    }
    if(id==='9697'||id==='9693'){
      for(let k=0;k<13;k++){
        const x=(k%2?1:-1)*(9+4*sin(k*1.2)), y=138-3.24*k;
        const color=['#2e5372','#c48e37','#467465','#935235'][k%4];
        print([[x,y],[x+2,y-2],[x-1,y-4],[x-.6,y-1],[x,y]],color,.76);
      }
    }
    if(id==='9709'){
      part('#8092a3',cloth,'check','#313342');
      for(const s of sides) {
        strip((u,v)=>{
          const y=(s===1?117:89)+v*(s===1?27:28);
          return body(s*(edge(y)+.09+u*1.17),y,.48);
        },12,12);
      }
      pocket(1,134,.64,.42,9,true);
    }
    if(id==='9691'||id==='9692'||id==='9746'){
      const back=id==='9746';
      const pale=id==='9692'?'#aaa6a0':'#dcd1b5';
      print([[-8,134],[-3,137],[1,126],[7,123],[2,122],[-2,118],[0,108],[-5,117],[-6,122],[-10,125],[-3,125],[-3,134],[-8,134]],pale,.52,back);
      loop(3,128,8,9,id==='9692'?'#868387':'#a13b32',.82,back);
      for(const y of [104,108,112]) print(sample(18,t=>[-10+t*20,y+.75*sin(t*PI*5)]),pale,.25,back);
    }
    if(['9745','9746','9726','9750'].includes(id)) {
      // Abstract embroidered lettering at the original chest placement.
      const w=id==='9750'?10:3.5, off=id==='9726'?7:0;
      for(let i=0;i<7;i++){
        const x=off+w*(i/3-1), h=w*.34;
        print([[x,133],[x+.25*h,133+h],[x+.5*h,133+.35*h],[x+.7*h,133+h]],'#dbc9aa',w*.06);
      }
    }
  }
  window.FitParts.tops = (g,pieces,look={}) => {
    const stack = pieces.filter(p=>Object.prototype.hasOwnProperty.call(book,p.id));
    const order = layers[look?.id];
    if(order) stack.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
    stack.forEach((piece,index)=>draw(g,piece,index,stack,look||{}));
  };
})();
