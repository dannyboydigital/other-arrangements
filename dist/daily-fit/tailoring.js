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
  function spline(points,t) {
    const i = min(points.length-2,Math.floor(t*(points.length-1)));
    const q = t*(points.length-1)-i, a=points[i], b=points[i+1];
    const prev=points[max(i-1,0)], next=points[min(i+2,points.length-1)];
    return a.map((v,k)=>v+.5*q*(b[k]-prev[k]+q*(2*prev[k]-5*v+4*b[k]-next[k]+
      q*(3*(v-b[k])+next[k]-prev[k]))));
  }
  const bell = n => Math.exp(-n*n);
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
  const longSleeved = kind => !['tee','camp','tank','vest','mock','utility','cutoff','muscle'].includes(kind);
  function draw(g,piece,level,stack,look) {
    const id = piece.id;
    const [kind,dye,weave='plain',yarn,finish] = book[id];
    const is = (...kinds) => kinds.includes(kind);
    const shade = id==='9696' && level ? (look.id==='christmas-after-dark'?'#999599':'#cbc7c5') : dye;
    const knit = piece.category==='Knitwear';
    const cloth = finish || (knit?'knit':'cloth');
    const part = (color=shade,material=cloth,pattern='plain',thread='#eeeeee') =>
      g.part(id,color,material,pattern,thread);
    const fabric = () => part(shade,cloth,weave,yarn || '#eeeeee');
    const hemColour = tint(shade,-10), topstitch = tint(shade,23);
    const upper = stack.slice(level+1).map(p => book[p.id][0]);
    const coveredSleeve=upper.some(longSleeved);
    const coveredCollar=upper.some(k=>['coat','trucker','aviator','blouson','plaid','shirt'].includes(k));
    const jacket = piece.category==='Outerwear' && !is('hoodie','utility');
    const shirt = is('shirt','cutoff','hybrid','camp');
    const fleece = id==='9695'||id==='9687'||id==='9700';
    const cropped = jacket && !is('coat','plaid');
    const bloused = is('bomber','blouson','sweater','hoodie','cardigan','roll','aviator');
    const relaxed = id==='9696' && look.id==='fragile-utility';
    const closedCardigan = is('cardigan') && !level;
    const seed = id.split('').reduce((a,c)=>a*.5+c.charCodeAt(0),0);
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
    const loose = ['9684','9685','archive-leather','black-rollneck','9721','9700'].includes(id);
    const fitted = upper.length>0 && !upper.every(type=>['vest','mock','utility','muscle','tank'].includes(type));
    const bulk = (sheath && !level ? -.6 : 0) + level*1.39 + (jacket||is('utility') ? .78 : 0);
    const length = is('coat')?38 : is('hoodie')?83 : cropped?96 :
      is('tank') && id==='9702'?81 : is('shirt','hybrid','plaid')?87 :
      id==='9716' && look.id==='christmas-after-dark'?102 :
      is('vest','mock')?95 : bloused?93 : 90;
    const spread = is('coat') ? .46 : is('cardigan') ? .28 : is('utility') ? .31 : jacket ? .26 : .24;
    const edge = y => {
      if(closedCardigan) return .44*clamp((y-130)/20)+.072*clamp((105-y)/9);
      if(relaxed) return .33*clamp((y-122)/20);
      if(fastened) return max(0, y - 119) * .016 + max(0,116-y)*.009;
      if(!opened) return 0;
      const taper = is('cardigan')? .24*clamp((y-126)/24) : 0;
      const sweep = (is('coat')?.09:shirt?.07:.036)*clamp((y-125)/22)
        + (id==='9693' || id==='9694'?.15:.055)*clamp((115-y)/18);
      return spread + taper + sweep + .026*sin(y*.14+seed);
    };
    const neckR = 7.2 + level*.76 + (opened?.59:0);
    const neckline = theta => 150.8 + level*.52 -
      (tank ? 9 : is('cardigan')? 4.1 : collar ? 3 : 4.2)*Math.pow(max(0,cos(theta)),2);
    const hem = theta => length + (shirt&&!is('hybrid')?4.3:1.42)*sin(theta)**2 +
      .79*sin(theta*3+.4*level) + .35*cos(theta*7+1) + .64*sin(theta) +
      (is('mock')? 2.2*sin(theta):0) + (is('plaid')?.52*sin(theta*18):0);
    const body = (a,y,puff=0) => {
      // Rounded-square cross sections transition from neckline to shoulders,
      // then bow gently away from the hip, with a slight pinch at the welt.
      const top = neckline(a);
      const drop=clamp((top-y)/(8.3+1.8*cos(a)));
      const high=clamp((145-y)/10);
      const below=clamp((110-y)/17);
      const waist = clamp((135-y)/25)*(1-below*.75);
      const overhang = clamp((97-y)/57);
      const bound = bloused ? clamp((length+8-y)/5) : 0;
      const cap = 1-Math.pow(1-drop,1.85);
      const ease = loose && !fitted ? 1.6*high : 0;
      let w = 20.45 + bulk - 1.55*waist + 1.48*below + ease + (is('coat') ? overhang * 5 : 0);
      if(tank) w -= 6*(1-high);
      if(is('vest','mock','muscle','cutoff')) w += 1.35*(1-high);
      let d = 12.64 + bulk - 1.02*waist + 1.55*below + ease*.36 + (is('coat')?overhang*3:0);
      const crush = clamp((length+18-y)/9) * (1-bound);
      // Folds change direction at a seam or a point of tension. On the chest
      // fabric hangs from the clavicle. It gathers diagonally over the hip.
      const side = sin(a), fall = y-108;
      const twist = a + .041*cos(fall*.11+a*3) + fall*.0031;
      const softFold = .46*sin(9*twist-.062*y) + .34*cos(13*twist-.016*y)
        + .19*cos(21*twist+.069*y) + .1*sin(twist*29+.22*y)
        + .28*cos(twist*16+seed+fall*.15)*bell((y-128)/20);
      const stress = fall - 6*side*side - 2.2*side + 2*cos(a*4);
      const diagonal = (1.12*bell(stress/2.25)-.58*bell((stress+2.8)/1.39)
        + .82*bell((stress+6.8+1.2*side)/1.94)-.42*bell((stress+8.8)/1.61))*abs(side);
      const tension = .48*cos(.73*stress+2.7*sin(a*3)+a) + .22*sin(stress*1.62-4*cos(a*2));
      const pull = 1.02*abs(side)*bell((y-119-8*abs(side))/3.45)-.72*abs(side)*bell((y-118-7*abs(side))/1.34);
      const drape = (softFold*(.46+.69*high) + diagonal*.81 + tension*crush + pull
        + .16*cos(.41*y+sin(a*6)*2))*cap;
      // Keep the ribbed welt just clear of the shirt underneath it.
      const fullness = (bloused? (fitted?.69:1.25)*crush-(level?.32:.78)*bound:0) + drape + puff;
      w = lerp(neckR,w,cap)+fullness;
      d = lerp(neckR,d,cap)+fullness;
      // Clearance for the seat and rear patch pockets. The shirt moves over
      // these rather than intersecting them when seen from behind.
      const hip = clamp((104-y)/16);
      if(hip){
        const rear = clamp(-2*cos(a));
        w = max(w,16.99+3.62*hip+.94*level+.19*drape+puff);
        d = max(d,11.69+1.09*hip+1.85*rear+.98*level+.17*drape+puff);
      }
      return [w*signedPower(sin(a),.93), y, d*signedPower(cos(a),.9)];
    };
    const turn = (u,y) => lerp(edge(y),TAU-edge(y),u);
    const wrap = (u,v) => {
      const angle = turn(u,lerp(151,length,v));
      const y = lerp(neckline(angle),hem(angle),v);
      return body(turn(u,y),y);
    };
    const nu = fitted?48:68, nv = is('coat') ? 64 : fitted ? 33 : 44;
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
      const yoke=(u,v)=>body(lerp(1.75,TAU-1.75,u),137-1.6*sin(u*PI)-v*.58,.31+.13*sin(v*PI));
      part(tint(shade,-17),cloth,weave,yarn||'#eeeae4');
      strip(yoke,49,3);
      part(topstitch);
      thread(t=>yoke(t,.17),.066,49);
      sides.forEach(s=>{
        thread(t=>body(s*1.51,lerp(151,138,t),.12),.12,9);
        if(jacket) thread(t=>body(PI+s*.54,lerp(136,length+4,t),.32),.103,40);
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
      part(color,cloth,shirt&&id!=='9696'?weave:'plain',yarn||'#e9e6e3');
      strip((u,v)=>{
        const y=lerp(yBottom,yTop,v);
        return body(s*(edge(y)+u*width),y,.27+sin(u*PI)*.09);
      },4,Math.round((yTop-yBottom)/1.65));
    };
    if(opened || shirt || is('zip','polo','henley') || jacket){
      const end = is('zip')?125 : is('henley','polo')?134 : length+.7;
      const zipped = is('coat','blouson','bomber','aviator','zip');
      const placketTone = id==='9696' ? trim : hemColour;
      sides.forEach(s=>{
        placket(s,end,148,opened ? .12 : .045,placketTone);
        part(zipped ? (id==='archive-boy-bomber'?'#ae8d56':'#968f87') : topstitch,zipped?'metal':cloth);
        if(!is('coat')) thread(t=>{
          const y=lerp(end,148,t);
          return body(s*(edge(y)+(zipped?.017:opened?.103:.043)),y,.37);
        },zipped?.145:.056,42);
      });
      if(zipped && !is('coat')){
        const y=end+1.5;
        part('#bbb1a0','metal');
        g.box(body(edge(y),y,1),[.95,2.65,.45],[0,edge(y),-.18]);
      } else if(fastened) button(.028,118,'#554339',.95);
      else {
        const step=is('coat')?15 : is('cardigan')?11:8.4;
        for(let y=is('cardigan','coat')?129:141.3;y>end+2;y-=step){
          if(level===0 && upper.some(k=>['tee','sweater','vest','mock','muscle']) && y<145 && y>97) continue;
          button(edge(y)+(opened&&!closedCardigan?.065:0),y,is('cardigan','coat')?'#514941':'#dfdac9',is('coat','cardigan')?.9:.52);
        }
      }
    }
    // Roll the collar continuously round the nape. The inner fold follows
    // the base of the neck, while the free edge rests against the yoke.
    if(collar || fleece){
      const ivory = id==='9696', turned = jacket || fleece;
      const openNeck = opened || is('polo','camp');
      const fleeceTone = id==='9700'?'#29272a':'#eedcc0';
      const face = fleece?fleeceTone:ivory?trim:shade;
      const material = fleece?'knit':cloth;
      const standR = neckR-.26;
      const split = openNeck ? .45 : .046;
      const neck = (s,u,v)=>{
        const a=lerp(split,PI,u),front=max(0,cos(a));
        const h=154.3 + .47*level - (openNeck ? 4.7:5.45)*front**2;
        const r=lerp(neckR+.36,standR,v)+.14*sin(PI*v);
        return [s*r*sin(a),lerp(neckline(a)-.6,h,v),r*cos(a)+.36*front];
      };
      const underKnit=upper.some(type=>['tee','sweater','vest','mock','polo'].includes(type));
      const lift=underKnit?1.48:0;
      for(const s of sides){
        part(tint(face,-15),material,weave,yarn||'#eeeae4');
        strip((u,v)=>neck(s,u,v),24,4);
        const e = level*.71;
        const tipHeight=143.95+level*.45+s*.31;
        const path = turned ? [
          [opened?10:6.7, fleece?142.8:139.4, 12.4+e],
          [fleece?15.4:13.4,143.5,10.96+e],
          [fleece?18.65:16.63,144.2,7.46+e],
          [15.37,146.27,3.7],
          [14.47,146.91,-1.85],
          [11.9,146.11,-7.93-e*.61],
          [7.3,145.1,-10.73-e],
          [0,144.8,-11.61-e]
        ] : [
          [openNeck?7.3:4.35,tipHeight-.42,12.91+lift+e],
          [openNeck?8.56:6.35,tipHeight+1.12,11.56+lift+e],
          [8.42+e,tipHeight+2.37,9+lift*.6+e],
          [9.4+e,147.7+e,5.85+lift*.48+e],
          [9.3+e,148.61+e,.64],
          [8.42+e,148.66+e,-4.58-e],
          [5.1,147.9+e,-7.64-e],
          [0,147.67+e,-8.93-e]
        ];
        const fold = (u,v)=>{
          const anchor = neck(s,u,1), rim = spline(path,u);
          if(coveredCollar && (turned||openNeck)){
            rim[0]*=.84;
            rim[2]*=.91;
          }
          rim[0]*=s;
          const p=mix(anchor,rim,v);
          const roll=sin(v*PI);
          p[0]+=s*(.48*(1-u)+sin(u*PI)*.47)*roll;
          p[1]+=.39*roll;
          p[2]+=cos(u*PI)*( .87 + (turned?1.43:1.09) + .13*sin(12*u+s))*roll;
          return p;
        };
        part(face,material,weave,yarn||'#eeeae4');
        strip(fold,30,9);
        thread(t=>fold(t,1),fleece?.65:turned?.21:.12,31);
        thread(t=>fold(0,t),fleece?.57:turned?.23:.11,9);
        part(tint(face,-20),material);
        thread(t=>fold(t,.937),fleece?.19:.056,28);
        thread(t=>fold(.014,t),fleece?.19:.056,9);
        if(is('coat')){
          part(tint(shade,4),cloth);
          const lapel=(u,v)=>{
            const y=lerp(118,143-2.55*u,v);
            const a=edge(y)+.025+u*.48*v;
            return body(s*a,y,1.02+.68*sin(PI*u)*v+.22*u);
          };
          strip(lapel,9,16);
          thread(t=>lapel(1,t),.16,16);
        }
      }
      if(!openNeck){
        part(ivory?trim:shade);
        strip((u,v)=>body((u-.5)*.15,145.5+v*3.15,.44),4,5);
        button(0,147.62,ivory?'#eadfce':'#d9d0bb',.41);
      }
    } else if(is('roll','mock','bomber','zip')){
      const height = is('roll')?5.49 : is('mock')?3.95 : is('zip')?4.64 : 2.36;
      const collarRadius = neckR + (is('roll','mock')?.42:.35);
      const split = opened ? .53 : is('zip')?.34 : 0;
      part(shade,cloth, is('roll','mock','bomber')?'rib':weave, yarn || tint(shade,22));
      const neck = (u,v)=>{
        const a=lerp(split,TAU-split,u);
        const ripple = .52*sin(v*PI*3.4+.91*cos(2*a+v)+.51*sin(5*a));
        const r=collarRadius + .33+sin(v*PI)*.64+ripple+.14*cos(11*a+v);
        return [r*sin(a),lerp(neckline(a)-.55,151.4+height-.7*cos(a),v)+.39*sin(a*3+v),r*cos(a)];
      };
      g.surface(36,15,neck,!split);
      thread(t=>neck(t,1),.31,32);
      if(is('roll')) thread(t=>neck(t,.26),.34,32);
    } else if(is('hoodie')) {
      // The two sides of the hood rise behind the nape and cross at the
      // front, then fall into the back panel with a central taped seam.
      const hood = (u,v)=>{
        const a=lerp(-.31,TAU+.31,u), f=cos(a), b=max(0,-f);
        const roll = .61*sin(PI*3.4*v+1.2*sin(a*2))+.17*cos(a*7);
        const r=14.6+sin(PI*v)+roll;
        const rise=156.7-7.65*f-1.42*bell((a-TAU)/.32);
        const base=143.15-3.4*f-19*b*b;
        const x=(r-2.45*b*(1-v))*sin(a);
        const z=(r+1.2*b+1.26*bell((a-TAU)/.53)+3.6*b*sin(v*PI))*f;
        return [x,lerp(base,rise,v),z];
      };
      part(shade,'knit');
      strip(hood,60,22);
      part(hemColour,'knit');
      thread(u=>hood(u,1),.41,60);
      thread(t=>hood(.5,t),.18,22);
      thread(t=>hood(1,t),.22,18);
      thread(t=>body(lerp(-.94,.94,t),138-3.9*sin(t*PI),.15),.18,23);
      const pouch=(u,v)=>body((u-.5)*(1.71-v*.94),90+v*20,.52+sin(v*PI)*.91);
      part(tint(shade,4));
      strip(pouch,24,16);
      part(hemColour);
      thread(t=>pouch(t,1),.23,16);
      for(const s of [0,1]) thread(t=>pouch(s,t),.31,18);
    } else {
      part(id==='9729'?'#c62f25':hemColour,'knit');
      thread(u=>wrap(u,0),is('tank')?.48:.82,35);
    }
    // Set-in sleeves, widened over the elbow with gathering behind the cuff.
    function sleeve(s,attached=false){
      const half = short&&!attached;
      const rolled = id==='9693' && look.id==='compliance-optional';
      const end = half ? (id==='9676'?117:118.5) : rolled?105 : 92.5+1.79*level+(jacket?.75:0);
      const top = 147.68+level*.72;
      const layerRoom = level*1.05;
      const cuffHeight = half ? 1.79 : shirt ? 5.07 : 4.94;
      const radius = 6.58 + layerRoom + (jacket?.69:0) + (loose?.65:0) - (attached?.4:0);
      const full = (loose||is('bomber','aviator')) && !coveredSleeve;
      const frame = (theta,y,puff=0)=>{
        const t=clamp((top-y)/(top-end)), st=sin(theta), ct=cos(theta);
        const shoulder=clamp((top-y)/10.4);
        const elbow=clamp((138-y)/20);
        const wrist=clamp((118-y)/25);
        const x=lerp(15.54,21.75,1-(1-shoulder)**2.15)+elbow*5.45+wrist*2.51
          + (full?1.05:.64)*bell((y-113)/11) + .36*s*elbow*(1-wrist);
        const z = 3*wrist - .44*elbow*(1-wrist)+s*.2*ct;
        const taper = half ? 1+t*.24 : 1-.09*elbow-.11*wrist;
        const fabricEnd = y-end-cuffHeight;
        const cuffBlend = half?1:clamp((fabricEnd+.55)/(full?3.1:3.9));
        const gathered = half?0:(full?1.27:.61)*bell((fabricEnd-6.8)/6.4);
        // Small irregular lengthwise pleats on the bicep and a few sharper,
        // opposed diagonal compression folds where the sleeve meets the wrist.
        const seam = theta+.22*sin(.122*y+s);
        const lengthwise = .38*cos(5*seam+.036*y)+.18*sin(8*seam+.14*y)+.08*sin(13*theta-.14*y);
        const armFold = y - 116 + 2.8*ct + 2.2*s*st + 1.12*sin(3*theta+s*.4+seed*.53);
        const elbowFold = -.87*bell(armFold/1.24)+.87*bell((armFold-2.08)/1.61)
          +.76*bell((armFold+3.22-3.15*ct)/1.97);
        const a = fabricEnd-4.9+1.94*st - 1.54*cos(2*theta+s+seed*.34);
        const b = fabricEnd-9.34-2.34*st + 1.47*sin(3*theta+s*.74+seed);
        const wrinkles = (.96*bell(a/1.89)-1.04*bell((a-2.15)/1.26)
          +.86*bell(b/1.77)-.67*bell((b-2.89)/1.55))*(full?1.13:.58);
        const fold = lengthwise+(half?.1:1)*(wrinkles+elbowFold*.94);
        const wristR = (sheath?3.72:4.14) + level*.83 + (jacket?.45:0) + (loose?.29:0) + (rolled?1.45:0);
        // Compress hidden sleeves around the arm inside a second long sleeve.
        // This also catches short tees worn under overshirts and coats.
        const bound = 4.05+.78*level+clamp((y-104)/27)*1.98;
        const size=lerp(wristR,radius*taper+gathered+fold,cuffBlend);
        const r=((coveredSleeve ? min(bound,size):size)+puff)*
          sqrt(max(.0001,1-(1-shoulder)**2));
        const tilt = half ? 2.36*st + .63*ct + .43*sin(3*theta+s) : st*.53+.36*s*ct;
        return [s*(x+st*r),y+tilt*t*t,z+ct*r*1.12];
      };
      const sleeveColour = attached ? '#462431' : id==='9706'?'#ead8b9' : id==='9697'?'#66b2a8' : id==='9752'?'#7c74af':shade;
      part(sleeveColour,cloth,attached?'plain':weave,yarn||'#eeeeee');
      // The hybrid's plum undersleeves are sewn into its short sleeve.
      const around = fitted?22:30;
      const rows = half?21:attached?26:fitted?34:53;
      g.surface(around,rows,(u,v)=>frame(TAU*u,lerp(attached?122:top,end,v)),true);
      const cuff = (a,b,c,mat=cloth) => {
        part(c,mat);
        strip((u,v)=>frame(TAU*u,lerp(a,b,v),.22+.09*sin(PI*v)),around,max(3,Math.ceil((b-a)*.8)));
      };
      const binding = id==='9729'?'#d62e23' : fleece?(id==='9700'?hemColour:'#f0e0c8'):
        id==='9696'?trim : tint(sleeveColour,-9);
      if(!half||id==='9729') cuff(end,end+cuffHeight,binding,fleece?'knit':cloth);
      part(binding);
      thread(u=>frame(TAU*u,end,.21),fleece?.37:.14,around);
      part(tint(binding,16));
      thread(u=>frame(TAU*u,end+cuffHeight-.34,.31),.086,around);
      if(!attached){
        // The head of the sleeve is joined to the yoke around its inner arc.
        part(id==='9696'?trim:tint(shade,-12));
        thread(u=>frame(lerp(-PI/5,PI*1.2,u),top-11.25+9.25*sin(u*PI),.13),id==='9696'?.22:.089,26);
      }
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
      g.arm(s);
      if(is('hybrid')) sleeve(s,true);
      sleeve(s);
      g.arm(0);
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
    if(id==='archive-leather') sides.forEach(s=>{
      pocket(s,119,.72,.63,15.5,true);
      part(hemColour);
      const flap = (u,v)=>body(s*(.41+.62*u),119-v*(4.14+2.11*sin(PI*u)),1.12+sin(PI*v)*.45);
      strip(flap,13,6);
      part(topstitch);
      thread(u=>flap(u,.89),.095,13);
      part('#8e8376','metal');
      g.oval(body(s*.72,114.67,1.87),[.69,.67,.22],[0,s*.71,0],10,6);
    });
    if(is('coat','bomber','blouson','aviator','cardigan')&&id!=='archive-leather'&&id!=='9685') sides.forEach(s=>{
      const lip=(u,v)=>body(s*(.61+.33*v+.086*u),lerp(115,102,v)+.6*u-(is('coat')?10:0),.51+.27*sin(u*PI));
      part(hemColour);
      strip(lip,5,13);
      part(topstitch);
      thread(t=>lip(.86,t),.095,13);
    });
    if(id==='9744'||id==='9693') pocket(1,134,.62,.43,9,false);
    if(id==='9694'){
      part(hemColour);
      strip((u,v)=>body(.39+.52*u,130.5+1.83*v,.52),10,3);
      part('#a99e90','metal');
      thread(t=>body(.4+.5*t,131.56,.69),.19,11);
      g.box(body(.82,130.86,.96),[.49,1.9,.35],[0,.82,-.55]);
    }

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
    if(is('coat')){
      // The left front of the archive coat carries a length of tonal threadwork.
      const drawing = (points)=>print(points,'#595454',.117);
      for(const shift of [0,.53]){
        drawing([[11.9+shift,74],[15.8+shift,79],[19+shift,74],[19+shift,64],
          [16.1+shift,60],[16.1+shift,70.2],[11.9+shift,74]]);
        drawing([[15.8+shift,79],[15.8+shift,91],[20+shift,86],[20+shift,75]]);
        drawing([[11.9+shift,74],[11.9+shift,67],[15.8+shift,62]]);
      }
      for(let i=0;i<38;i++){
        const y=42+i*1.74;
        const a=edge(y)+.018;
        part(i%3===0?'#3f3e3f':'#333233');
        thread(u=>body(a+u*(.5+.06*sin(i)),y+u*.84+.18*cos(u*7+i),.34),.075,8);
      }
    }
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
      // Weathered union flag is screen printed, so its parts follow the
      // surface instead of standing proud through the shirt on top.
      const flag=(u,v)=>body(lerp(-.83,.83,u),lerp(94,144,v),.31);
      part('#333746');
      strip(flag,22,38);
      for(const s of sides) for(const [width,colour,h] of [[.095,'#b9a88e',.42],[.058,'#83433e',.49]]){
        part(colour);
        strip((u,v)=>body(lerp(-.83,.83,v),119+s*(v-.5)*43+width*(u-.5)*48,h),4,38);
      }
      for(const [width,colour,h] of [[.23,'#bfad96',.54],[.17,'#8a453f',.65]]){
        part(colour);
        strip((u,v)=>body(lerp(-width,width,u),lerp(94,144,v),h),10,38);
        strip((u,v)=>body(lerp(-.83,.83,u),119+(v-.5)*width*63,h+.05),22,12);
      }
    }
    if(id==='9693'){
      motifs(12,136,2.18,'#aa7433');
      print([[9,138],[11,136],[13,138],[15,136],[16,139]],'#b98c40',.51);
      // Navy polo crest on the lower right panel.
      const navy='#36394e';
      for(let j=0;j<5;j++) print([[9,102+j*.46],[12,101+j*.47],[14,102+j*.58],[17,102+j*.35]],navy,.38);
      print([[8,98],[10,101],[9,105],[8,107],[9,109],[11,107],[12,104],[16,103],[18,102],[17,99],[19,96]],navy,.65);
      print([[12,104],[14,107],[12,109],[16,113]],navy,.48);
      print([[16,102],[14,98],[15,96]],navy,.43);
    }
    if(id==='9697'){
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
    // Swapping shoes or adding a bag needn't undo the original buttoning.
    if(look?.custom){
      const matching = {
        '9716,9696':'christmas-after-dark',
        '9677,9685':'red-thread',
        '9749,9696,9686':'fragile-utility',
        '9703,9693':'compliance-optional'
      }[stack.map(piece=>piece.id).join(',')];
      if(matching) look={...look,id:matching};
    }
    stack.forEach((piece,index)=>draw(g,piece,index,stack,look||{}));
  };
})();
