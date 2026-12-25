const {createCanvas, Path2D}=require("@napi-rs/canvas");
// WristBell master artwork. Renderer uses a 400-unit round dial. Run render.cjs to re-export.
const materials = [
 {name:'brass',accent:'#ffcf78',light:'#fff8d8',chrome:'#ffdc93',mid:'#e6922d',dark:'#75320b',deep:'#351807',wood:['#200e09','#6a2c18','#d77840','#773219','#40140b','#1c0d09','#873a1a'],sky:'#152238',halo:'#d7892f',floor:'#372210'},
 {name:'silver',accent:'#b8d9ff',light:'#ffffff',chrome:'#d9e8ff',mid:'#8baed4',dark:'#3e5578',deep:'#131e3b',wood:['#090c1b','#273454','#748eb3','#364663','#121932','#070c19','#485687'],sky:'#172444',halo:'#508cf0',floor:'#192d48'},
 {name:'glass',accent:'#79efdb',light:'#effffc',chrome:'#b0ffea',mid:'#31c8af',dark:'#096c76',deep:'#062333',wood:['#031817','#0a5449','#56aca0','#0f574d','#09362e','#071f1b','#0c6c67'],sky:'#102c34',halo:'#0eb296',floor:'#113c37'}
 ,{name:'spirit',accent:'#ff926f',light:'#ffefd4',chrome:'#efbb70',mid:'#986038',dark:'#432921',deep:'#19101a',wood:['#340410','#981c1b','#f94732','#9f1909','#390814'],sky:'#2f171e',halo:'#ef3618'}
 ,{name:'sanqing',accent:'#f3d68d',light:'#ffffe5',chrome:'#ffeab0',mid:'#c49b43',dark:'#725014',deep:'#30240c',wood:['#061a19','#125744','#49b192','#116c4c','#051410'],sky:'#10272c',halo:'#28bc95'}
 ,{name:'tingsha',accent:'#f6ad82',light:'#fff5dc',chrome:'#ffdb9c',mid:'#b46740',dark:'#71331a',deep:'#26120d',sky:'#28172e',halo:'#ed895c'}
 ,{name:'water',accent:'#93dfff',light:'#ffffff',chrome:'#c3f1ff',mid:'#5baacc',dark:'#305277',deep:'#07143b',sky:'#111f38',halo:'#137fee'}
];
function paint(layer,k,scale=2) {
  const cv=createCanvas(400*scale,400*scale);
  const c=cv.getContext('2d'); c.scale(scale,scale);
  const m=materials[k], {accent:A,light:L,chrome:C,mid:M,dark:D,deep:K}=m,PI=Math.PI;
  const solid=(path,col,op=1)=>{c.save();c.globalAlpha*=op;c.fillStyle=col;c.fill(new Path2D(path));c.restore()};
  function line(path,col,w=1,op=1){c.save();c.globalAlpha*=op;c.lineCap=c.lineJoin='round';c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(path));c.restore()}
  function oval(x,y,u,v,col,op=1){c.save();c.globalAlpha*=op;c.beginPath();c.ellipse(x,y,u,v,0,0,2*PI);c.fillStyle=col;c.fill();c.restore()}
  function stops(g,s){s.forEach((p,i)=>typeof p==='string'?g.addColorStop(i/(s.length-1),p):g.addColorStop(p[0],p[1]));return g}
  const lin=(x,y,z,w,s)=>stops(c.createLinearGradient(x,y,z,w),s);
  const rad=(x,y,r,s)=>stops(c.createRadialGradient(x,y,0,x,y,r),s);
  function glow(x,y,r,col,op=1){oval(x,y,r,r,rad(x,y,r,[col,col+'00']),op)}
  const metal=(x,w)=>lin(x-w,0,x+w,0,[[0,K],[.04,D],[.085,M],[.15,C],[.20,L],[.235,C],[.36,M],[.40,C],[.56,M],[.69,D],[.76,K],[.82,D],[.91,M],[.965,L],[1,D]]);
  function star(x,y,r,col,op=1){c.save();c.translate(x,y);c.scale(r,r);solid('M0 -1 Q.08 -.09 .75 0 Q.08 .09 0 1 Q-.08 .09 -.75 0 Q-.08 -.09 0 -1',col,op);c.restore()}
  function sphere(x,y,r) {
    oval(x,y,r,r,rad(x-0.27*r,y-0.4*r,r*1.38,[L,C,M,D,K,M,L]));
    oval(x-r*.33,y-r*.45,r*.28,r*.14,L,.84);
    line('M'+(x-r*.74)+' '+(y+r*.53)+' q'+(r*.66)+' '+(r*.8)+' '+(r*1.42)+' '+(-r*.03),C,r*.06,.62);
  }
  const strip=(x,y,w,h)=>{let p='M'+(x-w)+' '+y+' q0 -1.6 2 -2 h'+(2*w-4)+' q2 0 2 2 v'+h+' q0 2 -2 2 h-'+(2*w-4)+' q-2 0 -2 -2Z';solid(p,K);solid(p,metal(x,w),.98);solid(p,lin(0,y-2,0,y+h+2,[L+'bd',M+'00',K+'ba']));line('M'+(x-w+1)+' '+(y-.9)+' h'+(w*2-2),L,.8,.65)};
  function flares(){
    for(let side of [-1,1]){
      c.save();c.translate(200,202);c.scale(side,1);
      for(let j=0;j<3;j++){
        let x=98+j*17;line('M'+(x-8)+' '+(-32-7*j)+' q'+(19+j*5)+' '+(26+6*j)+' 0 '+(53+j*13),A,3.7-j*.62,1-j*.23)
      } c.restore()
    }
    for(let [x,y,r] of [[110,130,10],[276,115,5],[294,133,12],[90,242,4],[314,250,8],[152,115,4],[104,277,7]]){star(x,y,r,L);glow(x,y,r*1.65,A,.35)}
  }
  function backdrop(){
    c.fillStyle=rad(192,182,214,[m.sky,m.sky,'#080e19','#04080e','#020307']);c.fillRect(0,0,400,400);
    glow(200,173,175,m.halo,.165);glow(200,233,118,m.halo,.125);
    for (let side of [-1,1]){
      c.save();c.translate(200,200);c.scale(side,1);
      for(let j=-13;j<=13;j++){
        let d=j*PI/60, r=191, u=j%5===0?7:3.5;
        line('M'+Math.cos(d)*r+' '+Math.sin(d)*r+' L'+Math.cos(d)*(r-u)+' '+Math.sin(d)*(r-u),j%5===0?A:'#e7eeff',j%5===0?1.9:1,j%5===0?.69:.26);
      }
      c.restore();
    }
  }
  function controls(){
    for (let side of [-1,1]){
      c.save();c.translate(200,200);c.scale(side,1);
      line('M153 -10 L163 0 L153 10','#ffffff',3,.72);
      c.save();c.translate(k===5?29:(k>2&&k<5?14:0),0);
      line('M55 -143 H88',lin(55,0,88,0,[A,A+'00']),1.2,.69);
      solid('M49 -143 l-3 3 -3 -3 3 -3Z',A,.85);
      c.restore();
      c.restore();
    }
    for(let j=0;j<materials.length;j++){
      let x=200+(j-3)*15;
      if(j===k)line('M'+(x-3.6)+' 24h7.2',A,5.3);
      else oval(x,24,2.2,2.2,'#a2aec1',.65)
    }
    let pill='M180 342 H220 A20 20 0 0 1 220 382 H180 A20 20 0 0 1 180 342Z';
    solid(pill,'#e1edff',.085);line(pill,'#e1edff',.85,.21);
    line('M186 356 H214 M186 368 H214',A,2.55);
    for(let [x,y] of [[194,356],[206,368]]){
      oval(x,y,4.85,4.85,A);oval(x,y,2.15,2.15,'#141c26')
    }
  }
  function clapper(){
    solid('M196 184 h8 l.8 92 h-9.6Z',metal(200,5));strip(200,273,7,3.5);
    sphere(200,282.5,14.5);
    oval(200,274.5,11.5,5,K,.55);
  }
  function grip(){
    if(k===4) {
      for(let x of [183,200,217]) {
        let y=x===200?79:86;
        solid('M'+x+' '+y+' l5 11 -1 13 h-8 l-1 -13Z',metal(x,5));
      }
      strip(200,99,22,4);
    } else sphere(200,94,11);
    strip(200,94,16,3.4);
    let wood='M184 97 C172 107 195 132 182 146 Q178 153 187 155 H213 Q222 153 218 146 C205 132 228 107 216 97 Z';
    solid(wood,lin(183,0,217,0,m.wood));
    c.save();c.clip(new Path2D(wood));
    for(let i=0;i<29;i++){
      let x=181+i*1.3;
      line('M'+x+' 97 C'+(x-5)+' 115 '+(x+7)+' 130 '+(x+1)+' 149',i%3?K:L,.48,i%3?.35:.105);
    }
    solid(wood,lin(0,98,0,153,[K+'bd','#ffffff0b',K+'00',K+'6b']));
    line('M186 101 C183 109 196 124 189 142',L,1.85,.34);
    c.restore();
    strip(200,100,17,.8);strip(200,144,16,1.2);strip(200,149,20,4.3);
    solid('M182 154 Q182 159 172 164 H228 Q218 159 218 154Z',metal(200,27));
  }
  function shell(){
    if(k===3){
      for(let s of [-1,1]){
        c.save();c.translate(200,123);c.scale(s,1);
        line('M4 3 Q58 -36 44 -2 Q29 14 4 3', '#7e1617',8);
        line('M4 1 Q58 -38 44 -4 Q29 12 4 1','#fa6045',2.3);
        solid('M10 3 Q45 6 61 48 L50 42 L44 54 Q41 22 10 8Z',lin(25,1,57,46,['#de2820','#921310','#ff4a22']));
        line('M16 8 Q37 10 48 41','#ffac54',1.5,.86);
        c.restore();
      }
    }
    grip();
    if(k===3){for(let j=0;j<3;j++)line('M187 '+(120+4*j)+'l26 4','#c52114',4)}
    let rim=k===0?91:k===1?84:87,crown=k===0?55:k===1?62:70;
    let path='M200 158 C'+(200-crown-11)+' 158 '+(207-crown)+' 212 '+(189-crown)+' 235 Q'+(182-crown)+' 244 '+(203-rim)+' 253 L'+(200-rim)+' 261 Q200 274 '+(200+rim)+' 261 L'+(197+rim)+' 253 Q'+(218+crown)+' 244 '+(211+crown)+' 235 C'+(193+crown)+' 212 '+(200+crown+11)+' 158 200 158Z';
    if(k===2) path='M200 158 C131 158 125 218 126 234 Q126 246 115 254 L113 261 Q200 274 287 261 L285 254 Q274 246 274 234 C275 218 269 158 200 158Z';
    // Outer colour follows the expanding waist. Scanline gradients keep the highlights continuous.
    solid(path,K);
    c.save();c.clip(new Path2D(path));
    let silhouette=new Path2D(path);
    for(let y=158;y<=271;y+=.5){
      // Derive the half-width of each horizontal section from the actual silhouette.
      let l=0,h=92;
      for(let i=0;i<10;i++){let w=(l+h)/2;if(silhouette.isPointInPath(200+w,y))l=w;else h=w}
      let r=Math.max(10,l),u=Math.min(1,(y-158)/90);
      let gradient=lin(200-r,0,200+r,0,[[0,K],[.018,M],[.065,C],[.082,M],[.155,C],[.205+u*.055,L],[.269+u*.05,C],[.39,M],[.465,C],[.6,M],[.705,D],[.805,K],[.87,D],[.947,M],[.965,C],[.987,D],[1,K]]);
      c.fillStyle=gradient;c.fillRect(100,y,200,.9);
    }
    solid(path,lin(0,157,0,258,[[0,K+'bc'],[.045,L+'c0'],[.14,C+'20'],[.39,K+'36'],[.61,K+'30'],[.82,M+'aa'],[.97,L+'86'],[1,K+'98']]));
    solid(path,rad(178,175,65,[L+'bd',L+'08',L+'00']));
    if(k===2){
      solid(path,rad(196,230,74,['#153a4aab','#2974758c','#66d1cf00']));
      line('M137 228 Q135 180 182 167',L,3.2,.48);
      line('M142 234 Q139 195 155 188',L,1.45,.65)
    }
    for(let j=0;j<46;j++){
      let y=165+j*2;
      line('M89 '+y+' q111 '+(7+(y-163)*.105)+' 222 0',j%3?K:L,.55,j%3?.052:.092);
    }
    // Turned horizontal ridges framing the engraving.
    for (let [y,h,alpha] of [[170,12,.5],[174,11,.62],[231,12,.38],[235,13,.72],[239,14,.57],[249,16,.44]]){
      line('M100 '+y+' q100 '+h+' 200 0',K,1.5,alpha);
      line('M100 '+(y+1.5)+' q100 '+h+' 200 0',L,1.3,alpha);
    }
    c.restore();
    // Two-tone inlaid device on the bell.
    const mark=(color,dy)=>{
      c.save();c.translate(200,210+dy);
      for(let j=0;j<2;j++){c.scale(-1,1);line('M19 0 Q24 -1 36 -1.8',color,.97,.95);solid('M26 -1 l3 -2.6 3 2.3 -3 2.6Z',color)}
      if(k===0){
        star(0,0,18,color,.9);
        for(let i=0;i<4;i++){c.rotate(PI*.5);solid('M5 -5 L12 -12 L8 -5 Z',color,.94)}
      }else if(k===1){
        for(let i=0;i<6;i++){c.rotate(PI/3);line('M0 -2 V-16 M-4 -11 L0 -7 L4 -11',color,1.7,.9)}
      }else if(k===3){
        line('M-13 -12 H13 M-7 -16 L0 -7 L7 -16 M-12 0 L-6 -5 L0 0 L6 -5 L12 0 M-9 7 L8 4 L-5 15 L0 10 L8 15 M0 -8 V9', color,2.9);
      }else if(k===4){
        oval(0,0,17,color);oval(0,0,15,dy===0?C:M);
        solid('M0 -15 A15 15 0 0 0 0 15 A7.5 7.5 0 0 0 0 0 A7.5 7.5 0 0 1 0 -15',color);
        oval(0,-7.5,2.6,color);oval(0,7.5,2.6,C)
      }else{
        for(let i=0;i<5;i++){c.rotate(PI*.4);line('M0 -3 Q-10 -10 0 -16 Q10 -10 0 -3',color,1.8,.99)}
      }
      c.restore()
    };
    mark(L,1.45);mark(k===2?'#104544':D,0);
    // Lower lip, inside shadow, and polished front edge.
    let left=200-rim, right=200+rim;
    let lip='M'+left+' 253 Q200 267 '+right+' 253 C'+(right+9)+' 257 '+(right+6)+' 264 '+(right-3)+' 266 Q200 281 '+(left+3)+' 266 C'+(left-6)+' 264 '+(left-9)+' 257 '+left+' 253Z';
    solid(lip,metal(200,rim+5));line(lip,D,1,.62);
    line('M'+left+' 254 Q200 268 '+right+' 254',L,2.1,.82);
    line('M'+left+' 256 Q200 270 '+right+' 256',K,1.2,.35);
    oval(200,268,rim-1,8,metal(200,rim));
    oval(200,268,rim-6.6,5.6,lin(0,263,0,274,[K,D,K]));
    line('M'+(left+4)+' 266 Q200 254 '+(right-4)+' 266',L,1.7,.72);
    line('M'+(left+5)+' 270 Q200 282 '+(right-5)+' 270',C,1.25,.66);
    let gleamX=k===0?160:k===1?158:151;
    glow(gleamX,186,12,L,.74);star(gleamX,186,7,L);
    star(245,263,4,L,.98);
  }
  function tingsha(side){
    const cx=200+side*52, cy=side<0?202:216, tilt=side<0?-.39:.39;
    const cord='M200 95 Q'+(200+side*65)+' 97 '+cx+' '+cy;
    line(cord,'#211214',8);line(cord,'#9f422b',5);line(cord,'#fac570',1.3,.8);
    c.save();c.translate(cx,cy);c.rotate(tilt);c.scale(.76,1);
    for(let j=9;j>=0;j--)oval(0,j,69,69,metal(0,68));
    oval(0,0,68,68,rad(-21,-23,96,[L,C,M,D,K]));
    function ring(r,w,col){c.beginPath();c.arc(0,0,r,0,PI*2);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
    for(let r of [65,59,38,32,28]){ring(r,2.7,D);ring(r-1.3,1,C)}
    for(let j=0;j<12;j++){
      c.rotate(PI/6);line('M-9 -48 Q-4 -54 0 -56 Q7 -52 9 -48 Q4 -42 0 -41 Z',D,2,.9);
      oval(0,-48,2,2,C)
    }
    oval(0,2,25,25,K);sphere(0,-2,24);oval(0,-3,8,8,K);
    line('M0 -3 Q4 -14 -4 -29','#452224',6);line('M0 -3 Q4 -14 -4 -29','#dda06a',1.3);
    star(-39,-38,9,L);c.restore();
    sphere(200,95,9);
  }
  function water(back){
    if(back){
      oval(200,249,89,29,lin(200,215,200,275,[C,D,K,M]));
      for(let j=-11;j<=11;j++){
        let x=200+j*7.6,y=105+((j+11)*31%73),bottom=250+9*Math.cos(j/3);
        if(Math.abs(j)<2)continue;
        line('M'+x+' '+y+'V'+bottom,metal(x,2.3),4.2);oval(x,y,2.2,1.6,C);
      }
    }else{
      solid('M188 90 H212 V214 Q214 222 238 228 H162 Q186 222 188 214Z',metal(200,14));
      oval(200,90,12,4,C);oval(200,90,9,2.5,K);strip(200,207,15,5);
      oval(200,258,87,32,metal(200,87));oval(200,249,90,30,lin(200,215,200,279,[C,M,D,K,D,C]));
      for(let j=-10;j<=10;j++){
        const x=200+j*8.35,y=161+((j+10)*19%57),z=275-17*(j/10)**2;
        line('M'+x+' '+y+'V'+z,metal(x,2.5),4.4);
        sphere(x,z,3);oval(x,y,2.2,1.5,C);
      }
      line('M113 253 Q200 309 287 253',C,2.3);
      star(192,115,8,L);star(145,273,7,L)
    }
  }
  if(layer==='face'){backdrop();controls()}
  if(layer==='bell'){ if(k===5)tingsha(1);else if(k===6)water(false);else shell() }
  if(layer==='striker'){ if(k===5)tingsha(-1);else if(k===6)water(true);else clapper() }
  if(layer==='shine')flares();
  if(layer==='icon'){
    backdrop();
    c.save(); c.translate(200,198); c.rotate(.22);c.scale(1.30,1.30);c.translate(-200,-190);
    shell();clapperVisible();c.restore();
    star(294,102,19,A);star(317,142,6,L);star(99,149,10,L)
  }
  // Only the rod and ball below the opening are visible. The pivot is still inside the shell.
  function clapperVisible(){c.save();c.beginPath();c.rect(0,267,400,133);c.clip();clapper();c.restore()}
  return cv.toBuffer('image/png')
}
module.exports=paint;
