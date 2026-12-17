// Each cut has its own rise, knee, break, hem and ease. Units are centimetres.
(() => {
  'use strict';
  const cuts = {
    // fabric, leg radius at knee and hem, hem height, softness, turn-up height and reverse
    9707: ['#444345', 11.55, 10, 9, .97, 0],
    9714: ['#252938', 8.3, 7.65, 21, .34, 4.2, '#686977'],
    9722: ['#38373a', 8.75, 7.4, 9, .54, 0],
    9723: ['#8499ad', 8.55, 7.84, 19.5, .32, 7.3, '#adb7c2'],
    9724: ['#2d2b2d', 11.55, 9.15, 11.5, .63, 5.1, '#84795c'],
    9728: ['#22242c', 11.55, 9.5, 9.5, .83, 0],
    9732: ['#222225', 11.8, 11.45, 6.8, 1.12, 0],
    9733: ['#ebe0d4', 6.93, 6.01, 16, .39, 0],
    9734: ['#28272b', 9.9, 8.4, 10, .78, 0],
    9738: ['#b6a99d', 10.6, 7.8, 11, 1.08, 0],
    9739: ['#1c1d2a', 8.78, 6.15, 13, .8, 0],
    9740: ['#1e1e21', 9.25, 7.15, 9.8, .69, 0],
    9756: ['#908984', 10.25, 8.85, 17, .48, 0]
  };
  const lasts = {
    // upper, outsole, toe length from ankle, half-width, sole height, shaft height
    9768: ['#242426', '#19191b', 21, 5.55, 3.4, 10],
    9769: ['#232326', '#17171a', 20.4, 5.85, 3.5, 24],
    9770: ['#181819', '#1b1b1c', 21.6, 5.7, 3.1, 10],
    9771: ['#332f2e', '#211e1d', 20, 5.45, 2.7, 22],
    9772: ['#594c36', '#29241f', 20.7, 6.15, 4.7, 21],
    9773: ['#322e2c', '#211f1f', 20.3, 5.7, 3.3, 23],
    9774: ['#1d1d1f', '#151516', 24.8, 5.15, 1.4, 22],
    9775: ['#252527', '#19191b', 21, 6.1, 4.6, 22]
  };
  const {sin, cos, PI, max, min, pow, abs, exp} = Math;
  const mix = (a,b,t) => a+(b-a)*t;
  const sat = a => min(1,max(0,a));
  const smooth = (lo,hi,x) => {const t=sat((x-lo)/(hi-lo));return t*t*(3-2*t)};
  const sq = a => a*a;
  const bell = a => exp(-sq(a));
  const curve = (x, pts) => {
    for(let i=2;i<pts.length;i+=2) if(x<=pts[i])
      return mix(pts[i-1],pts[i+1],smooth(pts[i-2],pts[i],x));
    return pts[pts.length-1];
  };
  const greyMetal = '#b3b2ad';
  const sample = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n));
  const yaw = (side,pointed) => side>0 ? (pointed ? .48 : .246) : -.124;
  const stagger = side => -2.8*side;

  function trousers(g,id,look,shoe){
    const num = +id, jeans = [9707,9714,9723,9724,9728].includes(num);
    const olive = num===9724, raw = num===9732, cargo = num===9738, tracks = num===9739;
    const drawstring = tracks || num===9740 || num===9722 || cargo;
    const point=shoe===9774, buckle=shoe===9768, slim=num===9733;
    const bloused=cargo && shoe===9769;
    let [colour,knee,cuff,hem,ease,turn,reverse] = cuts[id];
    if(olive && /unrolled/.test(look.wear||'')){hem=8.8;turn=0}
    // The pointed last always gets the long break, even on a custom pairing.
    // Unroll the turned-up jeans to release the length over the vamp.
    if(point){
      hem=1.42;
      cuff=max(7.1,cuff-.24);
      ease=max(.5,ease);
      turn=0;
    } else if(bloused) {
      // Red Reconstructed and Cargo Bloom gather right at the suede boot tops.
      hem=22.5;
      cuff=6.65;
    } else if(!turn) {
      hem = buckle ? 10.5 : raw ? 4.4 : cargo ? 7.3 : hem-1.8;
    }
    const pattern = num===9734?'window':num===9756?'check':'plain';
    if(pattern!=='plain')colour=window.FitParts.ground?.(id,colour)||colour;
    const contrast = num===9734?'#8e8989':'#554f4b';
    const stitch = cargo?'#86786c':slim?'#cfc4b2':num===9723?'#698195':num===9756?'#746c64':num===9707?'#797470':'#17171b';
    const finish = jeans?'denim':'cloth';
    const body = () => g.part(id,colour,finish,pattern,contrast);
    const thigh = slim?8.83:min(10.6,7.25+knee*.29);
    const sculpted = num===9728;
    const segments=40;
    const shinLevels = Math.ceil((42-hem-18)/2.15);
    const rows = [
      hem,hem+.4,hem+1.4,hem+2.4,hem+3.5,hem+4.5,hem+5.6,hem+6.7,hem+7.8,
      hem+9,hem+10.2,hem+11.5,hem+13,hem+14.5,hem+16,
      ...sample(shinLevels,t=>mix(hem+18,42,t)),
      44,46,48,50,52,54,56,59,62,65,68,71,73,75,77,79,81,83,85,87,89,91,94,97,100,102
    ];

    for(const side of [-1,1]){
      const phase = side*.83+(num%7)*.13;
      const fulness = mix(.49,1.1,ease);
      const breakDepth = point ? 18.85+.38*side : raw ? 13.9 : cuff;
      const hemDepth = point ? max(9,cuff) : max(cuff,7.4);
      const hold = turn ? turn+1.6 : 2.7;
      // From the fork to the waistband, the left and right panels join
      // down the centre front and back. Below it each panel loops into a leg.
      function leg(t,y,offset=0) {
        const angle=t*2*PI-PI/2;
        const x=sin(angle),z=cos(angle), front=max(0,z),back=max(0,-z);
        const h=y-hem, ankle=1-smooth(0,19,h), hip=smooth(76,91,y);
        const pocket=smooth(57,80,y);
        const kneeZ=side===1 ? .45 : 3.8;
        const cz=curve(y,[0,stagger(side),12,stagger(side),50,kneeZ,76,-.4,93,0]);
        const cx=curve(y,[0,14,21,13.25,50,max(knee+.35,(slim?10.78:11.45)+side*.42),68,thigh+.6,76,thigh]);
        const fullness=bloused?3.7:cargo||tracks||sculpted?2.5:1.5;
        const radius=curve(y,[hem,cuff,hem+hold,cuff+.2,hem+hold+6,cuff+fullness*ease,hem+hold+16,cuff+fullness*.83*ease,50,knee,66,mix(knee,thigh,.58),76,thigh]);
        const depth=mix(radius*mix(.98,1.11,pocket),hemDepth,ankle);
        const theta=angle+phase*.42+.16*sin(y*.071+phase);
        const flute=.74*sin(5*theta+.022*y)+.39*sin(8*theta-.022*y)+.44*sin(3*theta+.079*y);
        // Diagonal waves gather at the boot. Place ridges obliquely on each
        // panel so the denim bunches, without parallel rings around a tube.
        const f=h-hold;
        const A=f-4.5+3.7*x*side+z*1.6+phase;
        const B=f-8.3-5.1*x+1.5*z+sin(2*angle+phase);
        const C=f-15.5+6*x-3.8*z-side;
        const crease=(a,w)=>bell(a/w)-.84*bell((a+w*1.14)/(w*.77));
        const weight=(.34+.66*front+.46*back)*smooth(-.8,2.6,f);
        const pooling=(crease(A,1.77)*1.36+crease(B,2.3)*1.13+crease(C,2.4)*.8)*weight;
        const kneeY=y-47-4.2*x*side+3*z;
        const stress=(.29+.68*back+.32*x*x)*(.86*crease(kneeY,2.8)-.84*crease(y-52+6*x-3*back,3.3)+.61*crease(y-40+9*x+1.5*z,3.1));
        const thighY=y-76-5*x+4*back;
        const gathered=front*(.57*crease(thighY,2.4)+.42*crease(thighY-5,2.65)+.43*crease(y-72+6*x,3.1));
        const pleat=(.37*sin(12*angle+phase+.15*y)+.18*sin(16*angle-.13*y))*bell((y-86)/12)*front;
        const loose=fulness*(1-smooth(82,98,y))*(1-smooth(68,76,y)*max(0,-x));
        const seamBulge=(raw?.34:num===9722?.52:.09)*bell((x+.05)/.14)*front;
        const diagonal=.36*crease(y-28+(7.4*x+4.1*z)*side,2.58)+.34*crease(y-59+9.5*x+4*side,3.35);
        const drape=loose*(flute*(.65+.18*ankle+.16*raw)+stress*(slim?1.72:1)+diagonal+pooling*(bloused?1.28:1)+gathered+pleat+seamBulge);
        const relief=offset+drape*(turn ? .27+.73*smooth(turn-1,turn+4,h) : .64+.36*smooth(0,4,h));
        // Let folds settle against the boot, including its side zip, back tab
        // and laces. The inside of a narrow leg must clear the shifted ankle.
        const clearance=shoe ? 1-smooth(25.9,34,y) : 0;
        const halfWidth=max(radius+relief,5.97+max(0,(14-cx)*x)+offset);
        const sx=max(0,cx+mix(radius+relief,halfWidth,clearance)*x);
        const reach=(breakDepth-hemDepth)*sq(front)*(1-smooth(-3,15,h));
        const laceUp=shoe===9769||shoe===9773;
        const guard=(z<0 ? 8.18 : laceUp ? 8.42 : 7.37)+max(0,(stagger(side)-cz)*z);
        const sz=cz+mix(depth+relief,max(depth+relief,guard+offset),clearance)*z+reach;
        const upperWidth=mix(19.7,16.7,smooth(86,102,y));
        const upperDepth=(t<.5 ? 11.8 : 13.6)-1.52*smooth(89,102,y);
        const X=mix(sx,(upperWidth+relief)*sin(t*PI),hip);
        const Z=mix(sz,(upperDepth+relief)*cos(t*PI),hip);
        const waviness=.63*sin(3*angle+phase)+.35*cos(5*angle-phase)-.46*x;
        const lift=point ? 3.61 : turn ? .53 : raw ? 5.8 : max(0,13.6-hem)*.66;
        const Y=max(.68,y+ankle*(waviness*(point ? .62 : ease*.72)+lift*front*front));
        const rot = abs(yaw(side,point))*(1-smooth(15,69,y));
        return [side*(X+(Z-cz)*sin(rot)+(X-cx)*(cos(rot)-1)),Y,cz+(Z-cz)*cos(rot)-(X-cx)*sin(rot)];
      }
      function fabricPanel(t0,t1,y0,y1,offset,cols=10,n=3) {
        g.surface(cols,n,(u,v)=>leg(mix(t0,t1,u),mix(y0,y1,v),offset));
      }
      body();
      const row = v=>rows[Math.round(v*(rows.length-1))];
      const grain=pattern==='plain'&&window.FitParts.cloth?.(id,.41);
      g.surface(segments,rows.length-1,(u,v)=>leg(u,row(v)),false,false,
        grain && ((u,v)=>grain(u,(102-row(v))/(102-hem))));
      // A turned under edge gives the hem visible thickness from below.
      g.part(id,stitch,finish);
      g.surface(segments,1,(u,v)=>leg(u,hem+v*.7,-v*.58),true);
      const seam=(t,width,lift)=>g.surface(1,rows.length-1,(u,v)=>leg(t+width*(u-.5),row(v),lift));
      seam(.5,.008,.13);
      if(!turn && !raw){
        fabricPanel(0,1,hem+1.7,hem+1.92,.11,segments,1);
        fabricPanel(0,1,hem+.27,hem+.42,.11,segments,1);
      }
      if(num===9722){
        g.part(id,'#29282a');
        seam(.244,.006,.14);
      }
      if(olive){
        g.part(id,'#8d7953','denim');
        // The olive edge travels just inside the outside seam.
        seam(.406,.011,.22);
        seam(.42,.004,.22);
      }
      if(turn){
        const darkCuff=olive && look.id==='shearling-grey' && side===-1;
        g.part(id,darkCuff?colour:reverse,'denim');
        fabricPanel(0,1,hem,hem+turn,.52,segments,4);
        g.surface(segments,1,(u,v)=>leg(u,hem+turn-v*.46,.56-.7*v),true);
        g.part(id,stitch,finish);
        fabricPanel(0,1,hem+turn-.65,hem+turn-.44,.63,segments,1);
        fabricPanel(.492,.508,hem,hem+turn,.62,1,4);
        if(num===9723){
          // Pale reverse with the white weft breaking free along the cut edge.
          g.part(id,'#dadad7','denim');
          g.surface(90,1,(u,v)=>leg(u,hem+turn+.23*sin(170*u)+.35*v,.69),true);
          for(let j=0;j<27;j++){
            const t=j/27+.009*sin(12*j);
            g.tube([leg(t,hem+turn,.73),leg(t+.004,hem+turn-.44,.78),
              leg(t-.003,hem+turn-1.22-.77*sin(j*3.7),.73)],[.095,.082,.035],4);
          }
        }
      }
      if(raw){
        g.part(id,'#343336');
        for(const position of [.226,.483]){
          g.surface(2,rows.length-1,(u,v)=>{
            const y=row(v), t=position+.012*sin(.053*y+phase)+.004*sin(1.1*y);
            return leg(t+.009*u,y,.11+.35*sin(PI*u));
          });
          const outside=position>.3;
          for(let i=0;i<(outside?9:5);i++){
            const y=hem+9+i*(outside?8.3:14)+3.1*sin(i*5+phase);
            const a=position+.012*sin(.053*y+phase);
            const p=leg(a,y,.46), length=(outside?8.6:2.8)*(1+.48*sin(i*2+phase));
            const n=outside?1.67:-.58;
            g.tube(sample(6,t=>[p[0]+n*side*t*(.94+.4*sin(7*t+phase)),p[1]-t*length,p[2]+.64*sin(t*3)]),
              [.087,.076,.07,.074,.062,.05,.026],4);
          }
        }
      }
      if(tracks){
        g.part(id,'#f3eee1','cloth');
        for(const t of [.365,.404,.443]){
          g.surface(2,rows.length-1,(u,v)=>leg(t+(u-.5)*.023,row(v),.18));
        }
      }
      // Diagonal side entry, then a welt or pointed back pocket depending on the cut.
      g.part(id,olive?reverse:stitch,finish);
      if(!sculpted && !raw && !tracks)
        g.surface(1,9,(u,v)=>leg(.238+.186*v+(olive?.017:.009)*u,98-7*sin(v*1.4),.18));
      if(jeans){
        g.part(id,colour,finish);
        g.surface(7,6,(u,v)=>leg(.626+.23*u,93-v*(12-4*abs(u-.5)),.37));
        g.part(id,stitch,finish);
        fabricPanel(.622,.858,91.8,92.25,.49,9,1);
        g.surface(8,1,(u,v)=>leg(.626+.23*u,81+4*abs(u-.5)+v*.35,.52));
        g.surface(5,1,(u,v)=>leg(.50+.5*u,96-3*u+.32*v,.19));
      }
      if(sculpted){
        // Two bright rivets on each side of the fly, a horizontal inset
        // towards the hip, then a quieter seam across the knee.
        g.part(id,'#16161c','denim');
        fabricPanel(.173,.496,82.8,83.08,.18,14,1);
        fabricPanel(0,.5,46,46.29,.16,20,1);
        g.part(id,'#e5e2db','metal');
        for(const [t,y] of [[.178,83],[.086,77]])g.oval(leg(t,y,.26),[.49,.49,.31],[],8,4);
      }
      if(cargo){
        // Plain flap with a shallow gusset at the outside of the thigh.
        const pocket = (u,v,h=0) => leg(.297+.289*u,79-v*21.8+.48*sin(PI*u+.16),
          .35+1.36*sin(PI*pow(u,.97))*(.85-.15*cos(PI*v*2)) + h);
        g.part(id,colour);
        g.surface(14,9,pocket);
        for(const a of [0,1])g.surface(1,9,(u,v)=>pocket(a,v,-u*.59));
        g.surface(14,1,(u,v)=>pocket(u,1,-v*1.88*sin(PI*u)));
        g.surface(14,4,(u,v)=>pocket(u,.25*v,.21+.85*v));
        g.part(id,stitch);
        g.surface(14,1,(u,v)=>pocket(u,.228+.019*v,1.12));
        for(const a of [.023,.956])g.surface(1,8,(u,v)=>pocket(a+.011*u,.25+.75*v,.16));
        g.surface(14,1,(u,v)=>pocket(u,.954+.021*v,.14));
      }
      // Waistband, belt loops and top edge.
      body();
      fabricPanel(0,1,98.1,102,.28,20,2);
      g.surface(20,1,(u,v)=>{const [x,y,z]=leg(u,102,.33);return [x*(1-v),y-.5*v,z*(1-v)]});
      g.part(id,stitch);
      fabricPanel(0,1,98,98.28,.36,20,1);
      if(!drawstring){
        body();
        for(const t of [.162,.54,.905])fabricPanel(t-.017,t+.017,97.4,102.1,.7,2,3);
        if(side===1){
          // Fly facing, curving back to the centre seam at its lower end.
          g.part(id,stitch,finish);
          for(const x of [.003,.057,.064])g.surface(1,12,(u,v)=>leg((x+u*.004)*smooth(0,.22,v),85+13*v,.21));
        }
      }
    }
    if(drawstring){
      g.part(id,cargo?'#e9dac6':tracks?'#2e354c':'#414044');
      for(const s of [-1,1]){
        const end=78+s*1.1;
        g.tube([[s*1.6,100,11.2],[s*.5,97.5,11.8],[s*1.4,94.5,12.5],[s*2.25,88,12.9],[s*2.7,end,12.8]],.22,5);
      }
      g.part(id,cargo?'#bfa789':'#888787','metal');
      for(const s of [-1,1]){
        const end=78+s*1.1;
        g.tube([[s*2.7,end,12.8],[s*2.8,end-1.9,12.8]],.26,6);
      }
    }else{
      g.part(id,greyMetal,'metal');
      g.oval([0,100.3,10.86],[.9,.9,.38],[0,0,0],9,4);
    }
  }
  function footwear(g,id){
    const [colour,sole,length,width,base,height] = lasts[id];
    const num=+id, pointed=num===9774, low=height===10, buckle=num===9768;
    const chelsea=num===9772 || num===9775, bumper=num===9775, zip=num===9771 || pointed;
    const worn=num===9771||num===9773;
    const finish = num===9769?'cloth':'leather';
    const toe = pointed? 9.9 : length-5.8;
    const stations = [-7.6,-7.34,-6.9,-6.1,-5.1,-3,0,2.4,4.3,6,7.3,8.6,10.1,11.5,
      12.8,14.2,15.7,17,length-2.1,length-1.12,length-.53,length-.17,length]
      .concat(pointed?[18.5,20,21.6]:worn?[9.6,10.5,10.95,11.93,12.42,13.23,13.75]:[]).sort((a,b)=>a-b);
    const taper = z=> {
      const heel= Math.sqrt(max(0,1-sq(sat((-z-3)/4.6))));
      const end=sat((z-toe)/(length-toe));
      const inner = .83-.08*bell((z-4)/3.3)+.17*bell((z-toe)/6);
      return .01+width*heel*inner*(pointed ? 1-pow(end,1.19) : Math.sqrt(max(0,1-sq(end))));
    };
    const rise = z => (pointed?1.27:.79)*sq(sat((z-12)/(length-12)));
    const welt = z => base+rise(z)+(pointed?2.7*(1-smooth(.2,9.4,z)):0);
    const vamp = z => welt(z)+curve(z,[-7.6,.05,-6.8,5.7,-2,8.7,3,9,8,6.3,13,4.7,length-2,pointed?1.55:3.5,length,.04]);
    const top = (x,z,h=0) => {
      // Two soft creases at the flex point of the worn round-toe boots.
      const pinch=(worn?1.73:1)*(.26*bell((z-12.8+.45*x)/.77)+.18*bell((z-10.4-.25*x)/.53));
      const crown=(vamp(z)-welt(z)-pinch)*pow(max(0,1-sq(x/taper(z))),pointed?.54:.42);
      return [x,welt(z)+crown+h,z];
    };
    const path = (u,v) => stations[Math.round(v*(stations.length-1))];
    for(const s of [-1,1])g.group([s*14,0,stagger(s)],[0,yaw(s,pointed),0],()=>{
      // Contoured sole with a sprung toe, separate heel and two raised welts.
      const wall=(u,v)=>{
        const z=path(u,v), x=taper(z)*1.088;
        const arch=pointed?2.8*(1-smooth(.1,8.5,z)):.55*bell((z-3)/3.5);
        const y=mix(rise(z)+arch,welt(z),u);
        return [(u<.5?-1:1)*x,y,z];
      };
      const soleRows = [[-1,.08],[-.92,0],[.92,0],[1,.08],[1,.75],[.96,.84],[1,.91],[.99,1],[-.99,1],[-1,.91],[-.96,.84],[-1,.75]];
      g.part(id,sole,'rubber');
      g.surface(soleRows.length,stations.length-1,(u,v)=>{
        const [dx,h]=soleRows[Math.round(u*soleRows.length)%soleRows.length];
        const [x,y,z]=wall(h,v);
        return [abs(x)*dx,y,z];
      },true);
      if(pointed){
        // Stacked heel with a scooped front and a thin rubber top piece.
        const heel=(a,t)=>[sin(a)*(3.95+.34*t),3.12*t, -3.51+(cos(a)>0?min(3.85,cos(a)*5.3):cos(a)*(3.5+.32*t))];
        g.surface(20,2,(u,v)=>heel(2*PI*u,v),true);
        g.part(id,'#393739','rubber');
        g.surface(20,1,(u,v)=>heel(2*PI*u,.14+.049*v),true);
      }
      if(chelsea || num===9773 || num===9769){
        g.part(id,sole,'rubber');
        for(let i=-6;i<length-1;i+=1.36){
          const r=taper(i);
          g.box([0,rise(i)+.74,i],[2.26*r,1.47,.92]);
        }
      }
      g.part(id,worn?'#746450':num===9772?'#726246':'#484645','rubber');
      for(const side of [-1,1])g.surface(1,stations.length-1,(u,v)=>{
        const z=path(u,v);return [side*taper(z)*1.094,welt(z)-.15-u*.13,z]
      });
      g.part(id,colour,finish);
      g.surface(20,stations.length-1,(u,v)=>{
        const z=path(u,v), a=PI*(u-.5);
        return top(sin(a)*taper(z),z,-.13);
      },false,false,window.FitParts.cloth?.(id,.25));
      // Boot shaft narrows at the ankle, with a turned edge and a flat cut top.
      const shaft=(a,y,r=0)=>{
        const boot=curve(y,[base,.875,7,.945,13,.875,19,.968]);
        const leather=(worn?.45:zip||chelsea?.23:.12)*bell((y-12)/4.25)*sin(y*1.42+2.5*sin(a));
        return [sin(a)*(4.89*boot+r+leather),y,-.4+cos(a)*(6.53*boot+r+leather)];
      };
      if(low)g.part(null,'#26252a','knit','rib','#373638');
      if(low)g.loft([[7,0,0,4,4.2],[11,0,0,4.1,4.9],[24,0,.55,4.5,5.4]],16);
      g.part(id,colour,finish);
      g.surface(24,low?5:15,(u,v)=>shaft(2*PI*u,mix(welt(0),height,v)),true);
      g.part(id,'#101013','rubber');
      g.surface(20,1,(u,v)=>shaft(2*PI*u,height,-.7*v),true);
      g.surface(20,1,(u,v)=>{
        const [x,y,z]=shaft(2*PI*u,height,-.7);
        return [x*(1-v),y-v*3,z*(1-v)];
      },true);
      g.surface(20,1,(u,v)=>shaft(2*PI*u,height-.9*v,.07),true);
      g.part(id,num===9772?'#756957':'#39393b',finish);
      g.surface(2,9,(u,v)=>shaft(PI+.18*(u-.5),mix(5,height,v),.13));
      if(chelsea){
        g.part(id,num===9772?'#3a342d':'#161618','knit','rib','#343236');
        for(const side of [-1,1])g.surface(7,9,(u,v)=>shaft(side*(PI/2+(u-.5)*1.26),mix(8+sq(u-.5)*10,height-.7,v),.23));
        g.part(id,sole);
        g.tube([[0,height-4,-6.35],[0,height+1.7,-6.73],[0,height+1.7,-5.8],[0,height,-5.7]],.46,6);
        if(bumper){
          // The vertical flutes wrap the front wall and curl onto the toe.
          g.part(id,'#242426','rubber');
          g.surface(66,7,(u,v)=>{
            const a=(u-.5)*PI, z=toe+(length-toe)*cos(a), x=Math.sign(a)*taper(z);
            const ridge=.21*(1-cos(66*PI*u)), lip=.26+ridge;
            const wrap=smooth(.53,1,v), inset=z-wrap*(1.45+1.3*cos(a));
            const shell=top(x*(1-.16*wrap),inset,.14+ridge);
            return [mix(x*1.084+lip*sin(a),shell[0],wrap),
              mix(.45+rise(z)+base*min(1,v*1.84),shell[1],wrap),
              mix(z+lip*cos(a),inset,wrap)];
          });
        }
      }else if(zip){
        g.part(id,'#6b6a68','metal');
        g.surface(2,28,(u,v)=>shaft(-s*(PI/2+.14*(u-.5)),mix(6,height,v),.18));
        g.part(id,greyMetal,'metal');
        g.box(shaft(-s*PI/2,height-1.55,.34),[.43,2.2,.81]);
        g.part(id,'#454346','leather');
        g.surface(1,9,(u,v)=>shaft(s*(1.86+.04*u),mix(5,height,v),.12));
      }else{
        // Eyelets follow the curved instep. Each lace crosses the tongue.
        const lacePoint=(t,side,h)=>top(side*(1.55+t*.32),10.5-5.9*t,h);
        g.part(id,'#3c3939',finish);
        for(const sign of [-1,1])g.surface(1,7,(u,v)=>lacePoint(v,sign*(1.35+.16*u),.17));
        for(let j=0;j<4;j++)for(const sign of [-1,1]){
          const t=j/4;
          g.part(id,'#757271','metal');
          const a=lacePoint(t,sign,.12),b=lacePoint(t+.25,-sign,.12);
          g.oval(a,[.39,.19,.39],[.37,0,0],6,3);
          g.part(id,'#353336','cloth');
          g.tube([a,lacePoint(t+.125,0,.21+sign*.08),b],.18,5);
        }
        if(!low){
          const spacing=(height-13.4)/6;
          for(let j=0;j<6;j++)for(const sign of [-1,1]){
            const y=12.15+j*spacing;
            g.part(id,'#4d4947','metal');
            g.oval(shaft(.39*sign,y,.21),[.37,.37,.26],[],6,3);
            g.part(id,'#302e30','cloth');
            g.tube(sample(5,t=>shaft(.39*sign*(1-2*t),y+t*spacing,.32+sign*.07)),.19,5);
          }
        }
        if(buckle){
          for(const z of [6.7,10.95]){
            g.part(id,colour,'leather');
            g.surface(16,4,(u,v)=>top((u-.5)*8.1,z+3.17*(v-.5),.49));
            g.part(id,'#e7e3d9','metal');
            const frame=[[-1.21,-1.66],[.4,-1.66],[2.66,-1.66],[2.66,1.66],[.4,1.66],[-1.21,1.66]];
            g.tube(frame.map(([x,dz])=>top(x*s,z+dz,.82)),.216,6,true);
            g.tube([top(-1.21*s,z,.86),top(2.38*s,z,.9)],.146,5);
          }
        }
        if(num===9770){
          g.part(id,'#282627','leather');
          g.tube(sample(22,t=>{
            const a=(t-.5)*PI,z=8.3+10.94*cos(a);
            return top(.723*taper(z)*sin(a),z,.03);
          }),.24,6);
        }
      }
    });
  }

  // Neutral shop mannequin for the empty fitting room. Match the upper
  // body at y=97, the trouser stance and the rotation of the selected shoes.
  function mannequin(g,bareLegs,bareFeet) {
    g.part(null,'#d2cec4','skin');
    for(const side of [-1,1]) {
      const z=stagger(side);
      const leg=[
        // height, distance from centre, depth offset, half-width, half-depth
        [4,14,z,3.3,4.2],[6,14,z,3.55,4.65],[8.3,14,z,3.78,4.32],
        [11,14,z-.4,3.32,4.06],[15,13.9,z-.57,3.51,4.23],
        [19,13.76,z-.8,3.92,4.59],[23,13.6,z-.85,4.31,5.12],
        [26,13.46,z-.91,4.92,5.65]
      ];
      if(bareLegs) {
        const knee=side>0 ? .67 : 3.2;
        leg.push([31,13.37,mix(z,knee,.13)-1.4,5.62,6.41],[35,13.13,mix(z,knee,.33)-1.76,5.94,6.74],
          [39,12.55,mix(z,knee,.67)-1.3,5.62,6.27],[43,12.03,knee-.96,5.03,5.47],
          [46,11.65,knee,5.14,5.68],[48.5,11.43,knee+.36,5.67,6.19],
          [51,11.3,knee+.26,5.46,6.25],[54,11.15,knee-.13,5.68,6.6],
          [58,10.82,knee-.38,6.29,7.41],[64,10.3,knee*.74,7.24,8.7],
          [70,9.62,knee*.4,8.22,9.52],[76,9.19,-.32,8.77,10.37],
          [80,8.91,-.67,8.91,10.63],[81,8.8,-.88,8.9,10.89],
          [83,8.7,-1,8.85,11.2],[85,8.61,-1.1,8.72,11.37],
          [88,8.47,-.88,8.57,11.1],[91,8.04,-.64,8.04,10.57],
          [94,7.58,-.27,7.58,9.62],[97,7.3,0,7.3,9]);
      }
      g.surface(28,leg.length-1,(u,v)=>{
        const [y,cx,cz,rx,rz]=leg[Math.round(v*(leg.length-1))];
        const a=2*PI*u-PI/2,b=u*PI,blend=smooth(80,87,y);
        return [side*mix(cx+rx*sin(a),(cx+rx)*sin(b),blend),y,cz+rz*mix(cos(a),cos(b),blend)];
      });
      if(bareFeet)g.group([side*14,0,z],[0,yaw(side,false),0],()=>{
        const foot=[
          // Along the foot, width, arch, instep.
          [-6.3,.1,2.04,2.57],[-5.86,1.92,.75,4.48],[-4.71,2.96,.1,6.12],
          [-3.03,3.57,0,7.32],[0,3.8,.23,8.68],[3,3.85,.84,8.34],
          [6,4.07,.88,6.57],[9.8,4.63,.22,5.04],[12.22,4.9,0,4.11],
          [15,4.76,0,3.58],[17.4,4.24,.08,3.31],[18.73,3.42,.28,3.07],
          [19.62,2.31,.59,2.62],[20.06,.05,1.33,1.54]
        ];
        g.surface(22,foot.length-1,(u,v)=>{
          const a=PI*2*u,[f,w,b,t]=foot[Math.round(v*(foot.length-1))];
          const x=sin(a)*w-side*1.15*smooth(12,20,f);
          return [x,mix(b,t,pow(.5+.5*cos(a),1.31)),f];
        },true);
      });
    }
  }

  window.FitParts.lower = function(g,pieces,look={},only){
    const shoe=Number(pieces.find(piece=>lasts[piece.id])?.id);
    const bottom=pieces.some(piece=>cuts[piece.id]);
    if(!only && look?.custom && (!bottom || !shoe))mannequin(g,!bottom,!shoe);
    for(const {id} of pieces){
      if(cuts[id])trousers(g,id,look,shoe);
      if(lasts[id])footwear(g,id);
    }
  };
})();
