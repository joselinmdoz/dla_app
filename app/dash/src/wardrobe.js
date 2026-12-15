'use strict';
function pack(p,owl){
 const g=group(p,0,owl?.316:.304,owl?-.421:-.186);g.name="mochila";
 g.rotation.y=PI;if(owl)g.scale.set(1.48,1.28,1.24);
 mesh(g,polish(g,[[-.263,.024,.026],[-.247,.162,.096],[-.181,.222,.122],[.036,.223,.118],[.146,.206,.109],[.216,.174,.093],[.251,.109,.065],[.266,.015,.014]],24,17,.74),0x0d0d14);
 soft(g,0x292931,0,.01,.038,.412,.469,.208,.69);
 soft(g,0x1b1b21,0,-.126,.126,.375,.192,.119,.57);
 line(g,gold,[[-.18,-.056,.137],[-.13,-.035,.175],[0,-.034,.184],[.132,-.035,.175],[.18,-.056,.137]],.007);
 soft(g,gold,-.12,-.062,.181,.016,.046,.012);
 badge(g,0,.073,.151,.099);
 mesh(g,new T.TorusGeometry(.101,.0046,5,36),0xbd8436,0,.073,.149);
 for(let s of sides){
  line(g,0x966531,[[.179*s,-.164,.153],[.146*s,-.198,.168],[0,-.212,.18]],.0043);
  line(g,0x3d3936,[[.173*s,-.072,.153],[.114*s,-.077,.187],[0,-.115,.189]],.004);
  line(g,0xb77936,[[.195*s,-.046,.096],[.19*s,.133,.104],[.139*s,.204,.11],[0,.222,.123]],.005);
  buckle(g,s*.146,-.128,.182,.048);
  soft(g,0x0f1016,.145*s,-.13,.171,.033,.137,.014);
 }
 for(let j=0;j<17;j++)box(g,0xe2b262,(j-8)*.016,-.037,.184-.011*(1-cos((j-8)*.17)),.009,.011,.008);
 for(const s of sides){
   soft(g,0x1b1b21,s*.209,-.103,.007,.083,.18,.156,.5);
   line(g,0x544738,[[s*.205,-.173,.09],[s*.21,.123,.08],[s*.162,.215,.08],[s*.06,.237,.09]],.007);
 }
 line(g,black,[[-.074,.228,.01],[-.058,.285,.015],[.058,.285,.015],[.074,.228,.01]],.019);batch(g)
}
function scarf(p,owl){
 const g=group(p,0,owl?.459:.53,.002);g.name='pañuelo';if(owl)g.scale.set(2.215,1.854,2.147);
 // Una sola pañoleta con dobladillo y pliegues cruzados. La insignia sigue la tela.
 const surface=(a,t,pad=0)=>{
  const front=max(cos(a),0),point=pow(front,3.32);
  const hem=.022-.183*point+.013*sin(3*a),height=.134+.011*sin(4*a+1)-.034*front;
  const y=mix(hem,height,t);
  const fold=(owl?.005:.012)*(.56*sin(14*t+1.56*sin(3*a))+sin(21*t-1.8*sin(2*a))*.52)*sin(t*PI);
  const r=.229+.018*sin(PI*t)+fold+pad+(owl?.016*t:0);
  return [r*sin(a),y,(r+.021)*cos(a)+.012]
 };
 const cloth=grid(mobileDevice?40:60,mobileDevice?16:22,(u,t)=>surface((u-.5)*TAU,t));
 mesh(g,cloth,0x18181e);
 for(let [t,color,w] of [[0,0x0e0e15,.006],[.05,0x333137,.0019],[1,0x222025,.008]]){
  line(g,color,Array.from({length:39},(_,i)=>surface(TAU*(i/38-.5),t,.001)),w,54,5)
 }
 oval(g,0x16141a,0,.069,0,.22,.051,.21);
 if(owl)mesh(g,grid(mobileDevice?28:44,mobileDevice?9:12,(u,t)=>{
  const x=.073*t*cos(TAU*u),y=-.031-.085*t*sin(TAU*u),a=Math.asin(x/.252),front=cos(a);
  const hem=.022-.183*pow(front,3.32)+.013*sin(3*a),height=.134+.011*sin(4*a+1)-.034*front;
  const [,,z]=surface(a,(y-hem)/(height-hem),.006);
  return [x,y,z]
 },(u,t)=>[.5+.5*t*cos(TAU*u),.5-.5*t*sin(TAU*u)]),emblem);
 const knot=group(g,.195,.093,-.161);knot.name='knot';
 for(let s of [0,1])oval(knot,ink,.036+s*.04,.013+s*.049,-.006,.098,.034,.058).rotation.z=s*.9-.35;
 batch(knot);
 batch(g)
}

function hand(p,s,open=false){
 const h=group(p,0,-.272,.008);
 const palmShape=open?[[-.113,.016,.048],[-.097,.032,.072],[-.061,.041,.073],[-.019,.047,.054],[.041,.052,.051]]:
  [[-.092,.037,.042],[-.079,.056,.065],[-.054,.059,.068],[-.019,.055,.055],[.041,.052,.051]];
 mesh(h,polish(h,palmShape,14,10),skin);
 for(let j=0;j<4;j++){
  // Nudillos y falanges curvadas gradualmente hacia la palma.
  const z=.046-.031*j,t=.134-.008*abs(j-1),width=.0215-.001*j;
  const d=[.209,.224,.209,.184][j],fan=[.083,.023,-.037,-.094][j];
  const finger=open?[[.003*s,-.075,z],[.006*s,-.106,z*1.15],[.004*s,-d*.722,mix(z,fan,.5)],[-.003*s,-d*.89,mix(z,fan,.84)],[-.014*s,-d,fan]]:
   [[s*.033,-.058,z-.004],[s*.034,-.094,z],[s*.014,-t+.005,z],[s*-.016,-t+.002,z],[s*-.037,-t+.021,z]];
  strand(h,[0xf6a265,0xf5a567,0xf09c62,0xee995c][j],finger,
    q=>width*(.96+.058*cos(4*PI*q)-.14*q)*sqrt(clamp((1-q)*8)),
    q=>.019*sqrt(clamp((1-q)*8)),11,7)
 }
 const thumb=open?[[-.019*s,-.031,.022],[-.027*s,-.054,.066],[-.027*s,-.072,.095],[-.047*s,-.096,.129]]:
  [[-.014*s,-.031,.039],[-.036*s,-.057,.062],[-.043*s,-.086,.048],[-.037*s,-.104,.017]];
 strand(h,skin,thumb,
   t=>.029*(1-.31*t)*sqrt(clamp(5-5*t)),t=>.026*sqrt(clamp(5-5*t)),12,8);
 if(open)h.userData.digits=h.children.map(m=>m.geometry.attributes.position.count);
 batch(h);return h
}
function sneaker(q,s){
 // Horma continua desde el talón a la puntera. Un leve arqueo libera
 // el centro de la suela y permite leer el paso al ver al corredor de espaldas.
 const last=[[-.149,.001,.001,-.042],[-.132,.082,.071,.003],[-.084,.105,.091,.012],[.023,.109,.093,.012],[.106,.112,.066,-.009],[.174,.118,.049,-.027],[.229,.097,.039,-.033],[.263,.001,.001,-.043]];
 const sp=a=>Math.sign(a)*pow(abs(a),.635);
 const shoe=(a,z,sole=0)=>{
  const [width,h,offset]=profile(last,z),lift=.012*bell(z/.069,0)+.027*ease(clamp((z-.179)/.09));
  if(!sole)return [width*sp(cos(a)),offset+h*sp(sin(a))+lift,z];
  if(z<-.1489||z>.2629)return [0,(sole===1?-.101:-.069)+lift,z];
  return [(width+.004)*sp(cos(a)),(sole===1?-.101:-.069)+(sole===1?.031:.009)*sp(sin(a))+lift,z]
 };
 for(let i=0;i<3;i++)mesh(q,grid(mobileDevice?14:24,mobileDevice?14:18,(u,t)=>shoe(TAU*u,mix(-.149,.263,t),i)),[0x18171c,ivory,0xd08e38][i]);
 soft(q,0x25232a,0,.057,.062,.117,.086,.145,.71).rotation.x=.441;
 for(const j of sides){
  line(q,j===s?0xffb73e:0x514b43,[[j*.104,.043,-.091],[j*.112,-.006,-.012],[j*.109,.02,.068],[j*.085,.04,.125]],.009);
  line(q,0x413b37,[[j*.114,-.036,.172],[j*.099,.012,.135],[j*.091,.046,.085],[j*.079,.077,.046]],.007);
  for(let i=0;i<4;i++){
   const y=.021+.021*i,z=.162-.028*i;
   ball(q,0xd59743,j*.065,y,z,.012,.012,.013,8);
   rod(q,0x3b3939,[j*.064,y+.005,z],[-j*.049,y+.024,z-.022],.0088)
  }
 }
 for(let i=0;i<7;i++){
  const z=-.084+i*.045,y=shoe(1.5*PI,z,1)[1];
  box(q,i===2||i===5?0xcca56c:0xe7d4b3,0,y,z,.151,.008,.013)
 }
 line(q,0xffb141,[[-.061,-.018,-.141],[0,-.032,-.151],[.061,-.018,-.141]],.008);
 soft(q,gold,0,.105,.069,.062,.014,.017);
 line(q,0x44403e,[[-.094,-.037,.232],[0,.017,.212],[.094,-.037,.232]],.004);
 batch(q)
}
function boy(p){
 let eyes=[],arms=[],legs=[],chest=group(p);
 mesh(chest,polish(chest,[[-.076,.21,.135],[.026,.222,.151],[.18,.211,.143],[.34,.214,.148],[.475,.232,.142],[.564,.116,.098]],24,22),0x101015);
 mesh(chest,polish(chest,[[-.186,.111,.103],[-.154,.222,.139],[-.085,.249,.156],[0,.225,.14]],22,12),0x18171d);
 oval(chest,skin,0,.568,0,.106,.153,.107);
 const shell=[[-.074,.241,.165],[-.033,.247,.17],[.02,.27,.188],[.088,.273,.184],[.156,.246,.17],[.32,.239,.164],[.45,.265,.171],[.506,.268,.165],[.596,.14,.135]];
 for(let s of sides){
  const panel=(u,t,offset=0)=>{
   let y=mix(-.074,.596,t),[w,d]=profile(shell,y),a=mix(.375-.204*t,PI,u);
   let fold=.014*sin(a*4+48*t)*pow(sin(a),3)*bell((t-.226)/.26,0)+.003*sin(t*71+a*4);
   return [s*sin(a)*(w+fold+offset),y+.009*sin(3*a+7*t),cos(a)*(d+fold+offset)]
  };
  mesh(chest,grid(mobileDevice?22:31,mobileDevice?28:39,(u,t)=>panel(u,t)),0x222127);
  for(let u of [.008,.048,.481])line(chest,u<.01?0xcc873c:0x393438,Array.from({length:29},(_,i)=>panel(u,i/28,.002)),u<.01?.008:.0036,32);
  for(let i=0;i<37;i++){
   const [x,y,z]=panel(.008,i/36,.008);
   box(chest,0xffc975,x,y,z,.015,.008,.009)
  }
  line(chest,0x0c0c11,[[.243*s,.029,.098],[.224*s,.092,.125],[.167*s,.178,.135]],.016);
  line(chest,0xffba4b,[[.242*s,.033,.109],[.224*s,.091,.14],[.169*s,.177,.147]],.0071);
  line(chest,0x16151a,[[.181*s,.19,.097],[.211*s,.379,.114],[.216*s,.534,.086],[.196*s,.574,-.04],[.164*s,.47,-.154]],.038);
  line(chest,0x453c31,[[.203*s,.303,.138],[.226*s,.456,.134],[.231*s,.548,.082]],.004);
  buckle(chest,s*.21,.36,.151,.067);
  let u=group(chest,s*.26,.454,0),f=group(u,0,-.285,0);
  mesh(u,polish(u,[[-.327,.057,.063],[-.298,.104,.108],[-.245,.111,.119],[-.213,.097,.106],[-.141,.102,.113],[-.051,.107,.12],[.051,.083,.096],[.097,.005,.005]],26,29),0x1e1d24);
  mesh(f,polish(f,[[-.255,.079,.078],[-.185,.099,.089],[-.153,.107,.103],[-.122,.098,.092],[-.083,.114,.11],[-.008,.107,.105],[.082,.052,.066]],24,26),0x1d1c24);
  line(u,0x343239,[[.044*s,.076,0],[.105*s,-.04,0],[.098*s,-.21,0],[.105*s,-.268,.012]],.004);
  cyl(f,0x16151a,0,-.231,0,.095,.084,.079,28);cyl(f,gold,0,-.222,0,.094,.093,.012,28);
  const palm=hand(f,s);batch(u);batch(f);arms.push({u,f,s,palm});
  let a=group(p,s*.127,-.076,0),b=group(a,0,-.36,0),shoe=group(b,0,-.333,0);
  mesh(a,polish(a,[[-.414,.067,.081],[-.36,.112,.123],[-.286,.124,.134],[-.232,.131,.139],[-.097,.128,.136],[.018,.133,.134],[.075,.041,.06]],28,29,.842),0x18171d);
  soft(a,0x222126,.121*s,-.193,.011,.051,.187,.159,.613);
  line(a,0x48423a,[[s*.142,-.147,.074],[s*.146,-.262,.067],[s*.149,-.279,.011],[s*.144,-.255,-.05],[s*.14,-.148,-.065]],.0037);
  soft(a,0x303036,.142*s,-.136,.011,.02,.061,.155,.48);
  oval(a,0xc49b5c,s*.156,-.149,.015,.009,.011,.01);
  mesh(b,polish(b,[[-.348,.089,.09],[-.285,.098,.098],[-.248,.123,.126],[-.219,.116,.117],[-.19,.119,.104],[-.111,.111,.115],[-.076,.12,.131],[-.042,.105,.109],[.017,.12,.128],[.071,.083,.094]],24,36,.874),0x15141b);
  for(let i=0;i<2;i++)ball(b,0x1b1a1f,0,-.243+i*.055,0,.121,.032,.116,12).rotation.z=s*(.21-.26*i);
  sneaker(shoe,s);batch(a);batch(b);legs.push({a,b,shoe,s})
 }
 buckle(chest,.096,-.069,.172,.031);
 scarf(chest,false);pack(chest,false);const head=boyHead(chest,eyes);batch(chest);
 return {head,chest,eyes,arms,legs}
}
