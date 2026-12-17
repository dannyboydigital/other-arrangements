// Each cut has its own rise, knee, break, hem and ease. Units are centimetres.
(() => {
  'use strict';
  const cuts = {
    // fabric, leg radius at knee and hem, hem height, softness, turn-up height and reverse
    9707: ['#494848', 10.4, 8.9, 9, 1, 0],
    9714: ['#242d46', 8.5, 7.9, 21, .4, 4.2, '#747984'],
    9722: ['#454448', 9.6, 8.8, 9, .85, 0],
    9723: ['#91a7b9', 9.5, 9.2, 21, .42, 7.3, '#b9c5ce'],
    9724: ['#2c2c2e', 10.9, 10.1, 14, .62, 5.8, '#838062'],
    9728: ['#242938', 11.1, 9.3, 9.5, .83, 0],
    9732: ['#28282b', 11.2, 11.1, 6.8, 1.35, 0],
    9733: ['#e4d9ca', 7.9, 6.6, 16, .4, 0],
    9734: ['#28272b', 9.9, 8.4, 10, .78, 0],
    9736: ['#c1bdba', 7.8, 6.8, 19, .35, 0],
    9738: ['#b8ab9b', 10.3, 8.1, 11, 1.02, 0],
    9739: ['#202439', 8.4, 6.5, 13, .9, 0],
    9740: ['#262629', 9.7, 8.6, 9.8, .9, 0],
    9756: ['#96918c', 10.4, 9.7, 17, .54, 0]
  };
  const lasts = {
    // upper, outsole, toe length from ankle, half-width, sole height, shaft height
    9768: ['#242426', '#19191b', 21, 5.55, 3.4, 10],
    9769: ['#29292c', '#17171a', 20.4, 5.85, 3.5, 21],
    9770: ['#181819', '#1b1b1c', 21.6, 5.7, 3.1, 10],
    9771: ['#353337', '#18171a', 20, 5.45, 2.7, 22],
    9772: ['#655841', '#242321', 20.7, 6.15, 4.7, 21],
    9773: ['#262528', '#1d1d1e', 20.3, 5.7, 3.3, 23],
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
  const yaw = side => side>0 ? .165 : -.235;
  const stagger = side => -2.8*side;

  function trousers(g,id,look){
    const num = +id, jeans = [9707,9714,9723,9724,9728].includes(num);
    const olive = num===9724, raw = num===9732, cargo = num===9738, tracks = num===9739;
    const drawstring = tracks || num===9740 || num===9722;
    let [colour,knee,cuff,hem,ease,turn,reverse] = cuts[id];
    if(olive && /unrolled/.test(look.wear||'')){hem=8.8;turn=0}
    const check = num===9736 || num===9756;
    const pattern = num===9734?'window':check?'check':'plain';
    const contrast = num===9734?'#7b7879':num===9756?'#6e6864':'#343132';
    const stitch = cargo?'#837663':num===9733?'#b9ac96':num===9723?'#6c8194':num===9756?'#746c64':'#17171b';
    const finish = jeans?'denim':'cloth';
    const body = () => g.part(id,colour,finish,pattern,contrast);
    const thigh = min(10.3,7.8+knee*.21);
    const generous = knee>10;
    const rows = [
      hem,hem+.5,hem+1.2,hem+2.1,hem+3.2,hem+4.4,hem+5.6,hem+7,hem+8.4,
      hem+10,hem+12,hem+14,hem+17,hem+21,hem+25,40,43,46,48,50,52,54,57,
      61,65,69,72,75,77,79,81,82,83,84,86,88,91,94,97,100,102
    ].sort((a,b)=>a-b).filter((n,i,a)=>!i || n-a[i-1]>.2);

    for(const side of [-1,1]){
      const phase = side*.83;
      // Panels share the inseam up to the fork, then fan into two half-rings around the waist.
      function leg(t,y,offset=0) {
        const angle=t*2*PI-PI/2;
        const x=sin(angle), z=cos(angle);
        const h=y-hem, ankle=1-smooth(0,17,h), hip=smooth(82,96,y);
        const loose=ease*(1-hip);
        const pocket = smooth(63,87,y);
        const kneeZ = side===1 ? 1.6 : 3.1;
        const cz = curve(y,[0,stagger(side),14,stagger(side),49,kneeZ,75,.45,92,0]);
        const cx = curve(y,[0,14,20,14,49,12.75+side*.46,73,11.15,82,thigh]);
        const radius = curve(y,[hem,cuff,hem+6,cuff+ease*1.2,hem+15,cuff+ease*.82,47,knee,66,mix(knee,thigh,.42),82,thigh]);
        const depth = radius * mix(.965,1.11,pocket);
        const theta = angle+phase*.43+.1*sin(y*.074+phase);
        // Broad flutes follow the drape, sharper diagonal ridges gather behind the knee and at the break.
        const longitudinal = (.59*sin(5*theta+.034*y)+.31*sin(8*theta-.026*y)+.27*sin(3*theta+.07*y));
        const breakY = h + 2.9*x*side + z*2.5 + phase;
        const fold = (1.15*bell((breakY-5)/1.7)-.91*bell((breakY-7.3)/1.45)
                     +.92*bell((breakY-10)/1.86)-.47*bell((breakY-12)/1.7));
        const back = max(-z,0);
        const kneeY = y-48-3.5*x*side+2*z;
        const stress = bell(kneeY/7)*(.3+.69*back)*sin(kneeY*1.13)
                     + bell((y-78)/5)*.37*sin((y-77)*1.14+3*x);
        const drape = (longitudinal*(.7+.33*ankle+.24*raw)+fold+stress) * loose * (1-smooth(72,82,y)*max(0,-x));
        const seamBulge = (raw?.5:.19)*bell((x-.14)/.12)*max(0,z);
        const relief = drape+offset+seamBulge;
        const sx = max(0,cx+(radius+relief)*x);
        const sz = cz+(depth+relief)*z;
        const upperWidth = mix(18.6,16.7,smooth(91,102,y));
        const upperDepth = (t<.5 ? 11.6 : 12.8)-1.27*smooth(92,102,y);
        const X = mix(sx,(upperWidth+offset)*sin(t*PI),hip);
        const Z = mix(sz,(upperDepth+offset)*cos(t*PI),hip);
        const waviness=(.54*sin(3*angle+phase)+.38*cos(5*angle-phase)-.45*x);
        const Y=y+ankle*(ease*waviness+(hem<12 ? (13-hem)*.53*pow(max(z,0),2) : 0));
        const rot = abs(yaw(side))*(1-smooth(15,69,y));
        return [side*(X+(Z-cz)*sin(rot)+(X-cx)*(cos(rot)-1)),Y,cz+(Z-cz)*cos(rot)-(X-cx)*sin(rot)];
      }
      function fabricPanel(t0,t1,y0,y1,offset,cols=10,n=3) {
        g.surface(cols,n,(u,v)=>leg(mix(t0,t1,u),mix(y0,y1,v),offset));
      }
      body();
      g.surface(32,rows.length-1,(u,v)=>leg(u,rows[Math.round(v*(rows.length-1))]));
      // A turned under edge gives the hem visible thickness from below.
      g.part(id,stitch,finish);
      g.surface(32,1,(u,v)=>leg(u,hem+v*.6,-v*.7),true);
      fabricPanel(.495,.505,hem,98,.09,1,34);
      if(!turn)fabricPanel(0,1,hem+.54,hem+.8,.1,32,1);
      if(turn){
        g.part(id,reverse,'denim');
        fabricPanel(0,1,hem,hem+turn,.52,32,4);
        g.surface(32,1,(u,v)=>leg(u,hem+turn-v*.46,.56-.7*v),true);
        g.part(id,stitch,finish);
        fabricPanel(0,1,hem+turn-.65,hem+turn-.44,.63,32,1);
        fabricPanel(.492,.508,hem,hem+turn,.62,1,4);
      }
      if(raw){
        g.part(id,'#535155');
        const ribbon = (u,v) => {
          const y=mix(hem-.85,96,v);
          const t=.27+.016*sin(.053*y+phase)+.002*sin(3*y);
          return leg(t+.009*u,y,.13+.62*u);
        };
        g.surface(2,50,ribbon);
        g.part(id,'#55545b');
        for(let i=0;i<11;i++){
          const a=i*.091+.012;
          const tip=leg(a,hem,.18);
          tip[1]-=1.1+.8*sin(i*5.6);
          g.panel([leg(a-.004,hem,.18),leg(a+.004,hem,.18),tip]);
        }
      }
      if(tracks){
        g.part(id,'#dddcd2','cloth');
        for(const t of [.462,.5,.538]){
          g.surface(1,rows.length-1,(u,v)=>leg(t+(u-.5)*.018,rows[Math.round(v*(rows.length-1))],.18));
        }
      }
      // Diagonal side entry, then a welt or pointed back pocket depending on the cut.
      g.part(id,olive?reverse:stitch,finish);
      g.surface(1,9,(u,v)=>leg(.3+.17*v+(olive?.019:.011)*u,98-8*sin(v*1.4),.18));
      if(jeans || cargo){
        g.part(id,colour,finish);
        g.surface(7,6,(u,v)=>leg(.626+.23*u,93-v*(12-4*abs(u-.5)),.37));
        g.part(id,stitch,finish);
        fabricPanel(.622,.858,91.8,92.25,.49,9,1);
        g.surface(8,1,(u,v)=>leg(.626+.23*u,81+4*abs(u-.5)+v*.35,.52));
        g.surface(5,1,(u,v)=>leg(.50+.5*u,96-3*u+.32*v,.19));
      }else fabricPanel(.637,.851,89.25,89.98,.18,8,1);
      if(cargo){
        // Bellows pocket wraps around the outer thigh with box pleat and raised flap.
        const pocket = (u,v,h=0) => leg(.239+.305*u,77-v*17,
          .3+1.47*sin(PI*pow(u,.97))*(.86-.17*cos(PI*v*2)) + h);
        g.part(id,colour);
        g.surface(14,9,pocket);
        for(const a of [0,1])g.surface(1,9,(u,v)=>pocket(a,v,-u*.59));
        g.surface(14,1,(u,v)=>pocket(u,1,-v*1.88*sin(PI*u)));
        g.surface(14,4,(u,v)=>pocket(u,.25*v,.67+.37*v));
        g.surface(2,8,(u,v)=>pocket(.39+.22*u,.24+.76*v,.34));
        g.part(id,stitch);
        g.surface(14,1,(u,v)=>pocket(u,.228+.019*v,1.12));
        for(const a of [.39,.6])g.surface(1,8,(u,v)=>pocket(a+.016*u,.25+.75*v,.44));
        g.surface(14,1,(u,v)=>pocket(u,.954+.021*v,.14));
        g.part(id,'#8a7965','metal');
        for(const a of [.16,.84])g.oval(pocket(a,.17,1),[.43,.43,.43],[0,0,0],7,4);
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
      }
    }
    if(drawstring){
      g.part(id,tracks?'#2e354c':'#646266');
      for(const s of [-1,1]){
        const end=86+s*1.3;
        g.tube([[s*1.6,100,11.2],[s*.5,97.5,11.8],[s*1.4,94.5,12.5],[s*2,end,12.9]],.23,5);
        g.tube([[s*2,end,12.9],[s*2.1,end-1.4,13]],.3,6);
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
    const finish = num===9769?'cloth':'leather';
    const toe = pointed? 10.3 : length-5.3;
    const stations = [-7.6,-7.25,-6.6,-5.3,-3,0,3,5,7,9,11,13,15,17,18.5,length-1.1,length-.36,length]
      .concat(pointed?[20,22]:[]).sort((a,b)=>a-b);
    const taper = z=> {
      const heel= Math.sqrt(max(0,1-sq(sat((-z-3)/4.6))));
      const end=sat((z-toe)/(length-toe));
      const inner = .83-.08*bell((z-4)/3.3)+.17*bell((z-toe)/6);
      return .01+width*heel*inner*(pointed ? 1-pow(end,1.27) : Math.sqrt(max(0,1-sq(end))));
    };
    const rise = z => (pointed?1.27:.79)*sq(sat((z-12)/(length-12)));
    const welt = z => base+rise(z)+(pointed?2.7*(1-smooth(.2,9.4,z)):0);
    const vamp = z => welt(z)+curve(z,[-7.6,.05,-6.8,5.7,-2,8.7,3,9,8,6.3,13,4.7,length-2,pointed?1.55:3.5,length,.04]);
    const top = (x,z,h=0) => [x,welt(z)+(vamp(z)-welt(z))*pow(max(0,1-sq(x/taper(z))),.38)+h,z];
    const path = (u,v) => stations[Math.round(v*(stations.length-1))];
    for(const s of [-1,1])g.group([s*14,0,stagger(s)],[0,yaw(s),0],()=>{
      // Contoured sole with a sprung toe, separate heel and two raised welts.
      const wall=(u,v)=>{
        const z=path(u,v), x=taper(z)*1.092;
        const arch=pointed?2.9*bell((z-4.8)/3.7):.52*bell((z-3)/3.5);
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
      if(pointed)g.box([0,1.46,-3.21],[7.87,2.92,7.45]);
      if(chelsea)for(let i=-6;i<20;i+=2.35)
        g.box([0,.59+rise(i),i],[1.96*taper(i),1.14,1.51]);
      g.part(id,num===9772?'#807055':'#555356','rubber');
      for(const side of [-1,1])g.surface(1,stations.length-1,(u,v)=>{
        const z=path(u,v);return [side*taper(z)*1.094,welt(z)-.15-u*.13,z]
      });
      g.part(id,colour,finish);
      g.surface(14,stations.length-1,(u,v)=>{
        const z=path(u,v), a=PI*(u-.5);
        return top(sin(a)*taper(z),z,-.13);
      });
      // Boot shaft narrows at the ankle, with a turned edge and a flat cut top.
      const shaft=(a,y,r=0)=>{
        const boot=curve(y,[base,.93,8,1,13,.89,19,1]);
        return [sin(a)*(4.94*boot+r),y,-.4+cos(a)*(6.67*boot+r)];
      };
      if(low)g.part(null,'#26252a','knit','rib','#373638');
      if(low)g.loft([[7,0,0,4,4.2],[11,0,0,4.1,4.9],[24,0,.55,4.5,5.4]],16);
      g.part(id,colour,finish);
      g.surface(20,9,(u,v)=>shaft(2*PI*u,mix(welt(0),height,v)),true);
      g.part(id,'#101013','rubber');
      g.surface(20,1,(u,v)=>shaft(2*PI*u,height,-.7*v),true);
      g.surface(20,1,(u,v)=>{
        const [x,y,z]=shaft(2*PI*u,height,-.7);
        return [x*(1-v),y-v*3,z*(1-v)];
      },true);
      g.surface(20,1,(u,v)=>shaft(2*PI*u,height-.9*v,.07),true);
      if(chelsea){
        g.part(id,num===9772?'#3a342d':'#161618','knit','rib','#343236');
        for(const side of [-1,1])g.surface(7,7,(u,v)=>shaft(side*(PI/2+(u-.5)*1.26),mix(8+sq(u-.5)*10,height-.7,v),.23));
        g.part(id,sole);
        g.tube([[0,height-4,-6.5],[0,height+2,-7.1],[0,height+2,-5.8],[0,height,-5.7]],.59,6);
        if(bumper){
          g.part(id,'#17171a','rubber');
          g.surface(14,6,(u,v)=>{
            const z=mix(15.1+2.4*cos(u*PI*2),length,v),x=sin(PI*(u-.5))*taper(z);
            return top(x*1.014,z,.08);
          });
        }
      }else if(zip){
        g.part(id,'#6b6a68','metal');
        g.surface(2,8,(u,v)=>shaft(-s*(PI/2+.14*(u-.5)),mix(6,height,v),.1));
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
        if(!low)for(let j=0;j<4;j++)for(const sign of [-1,1]){
          const y=12.8+j*1.84;
          g.tube([shaft(.39*sign,y,.24),shaft(0,y+.92,.26),shaft(-.39*sign,y+1.84,.24)],.18,5);
        }
        if(buckle){
          for(const z of [7.15,10.6]){
            g.part(id,colour,'leather');
            g.surface(12,2,(u,v)=>top((u-.5)*7.2,z+2.04*(v-.5),.48));
            g.part(id,greyMetal,'metal');
            g.tube([[.32,-1.14],[3,-1.14],[3,1.14],[.32,1.14]].map(([x,dz])=>top(x*s,z+dz,.77)),.24,5,true);
            g.tube([top(.34*s,z,.77),top(2.74*s,z,.82)],.15,5);
          }
        }
        if(num===9770){
          g.part(id,'#444447','leather');
          g.tube(sample(22,t=>{
            const a=(t-.5)*PI,z=8.3+10.94*cos(a);
            return top(.723*taper(z)*sin(a),z,.03);
          }),.24,6);
        }
      }
    });
  }

  window.FitParts.lower = function(g,pieces,look={}){
    for(const {id} of pieces){
      if(cuts[id])trousers(g,id,look);
      if(lasts[id])footwear(g,id);
    }
  };
})();
