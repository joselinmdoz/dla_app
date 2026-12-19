'use strict';
// El mango es recto en el asiento y en las dos empuñaduras. El resto
// conserva el nudo y la curva de una rama de madera. Eje local +Z.
function escobaDLA(hips){
 const g=group(hips),bronze=0xb76d29;
 g.name='Escoba de La Jefa';
 const sticks=[[-1.25,0,.034],[-.9,-.021,.044],[-.55,-.009,.04],[-.3,0,.039],[.35,0,.038],[.96,0,.035],[1.21,.013,.039],[1.34,.041,.047],[1.46,.038,.037],[1.492,.034,.025],[1.50,.034,.001]];
 mesh(g,grid(10,sticks.length-1,(u,w,i,j)=>{
  const [z,y,r]=sticks[j];return [sin(u*TAU)*r,y+cos(u*TAU)*r,z]
 }),0xb9763b);
 for(let i=0;i<4;i++){
  const a=i*1.582+.18;
  line(g,i%2?0xe1a05b:0x8b461e,sticks.slice(1,-2).map(([z,y,r],j)=>{
   const b=a+.17*sin(j*2);return [sin(b)*r,y+cos(b)*r,z]
  }),.0021,14,3)
 }
 function ring(z,r,w,c){rod(g,c,[0,0,z-w/2],[0,0,z+w/2],r,r,12)}
 ring(.72,.041,.36,0x512b20);
 for(let z of [.535,.555,.891,.911,1.16])ring(z,.043,.012,0xffbe45);
 // Gavilla escobillada. Una silueta continua bajo los haces irregulares.
 const bark=[0x6a341e,0x904922,0xbe7336,0xd28e44,0xa9602d];
 const tuft=(u,t,extra=0)=>{
  const a=TAU*u+.35*t,r=.048+.056*smoothAt(t,0,.125)+.187*t*t+.009*cos(a*13+t);
  return [sin(a)*(r+extra),cos(a)*(r+extra)*.81-.021-.083*t*(1-t),-.924-1.103*t+.047*sin(a*4)*t*t]
 };
 mesh(g,grid(30,9,(u,t)=>tuft(u,t)),0x914b21);
 const n=mobileDevice?21:29;
 for(let j=0;j<n;j++){
  const k=j/n;
  mesh(g,grid(5,7,(u,t)=>{
   const [x,y,z]=tuft(k,t,.005),a=u*TAU,r=.021+.034*t*t+.009*cos(j*9)*t;
   return [x+r*sin(a),y+r*.92*cos(a),z+t*t*.059*sin(j*7)]
  }),bark[(j*7)%5])
 }
 mesh(g,grid(30,4,(u,t)=>{
  const [x,y,z]=tuft(u,1);return [x*t,y*t,mix(-2.09,z,t)]
 }),0x723817);
 for(const [z,r] of [[-1.119,.144],[-1.285,.154]]){
  rod(g,0x33202a,[0,-.035,z-.068],[0,-.035,z+.068],r+.004,r,16);
  for(let s of [-1,1])rod(g,s<0?bronze:gold,[0,-.035,z+s*.054-.012],[0,-.035,z+s*.054+.012],r+.008,r+.008,16)
 }
 const o=batch(g);o.castShadow=false;g.visible=false;return g
}

// Estado exclusivamente escénico. No consume la semilla de la carrera,
// no forma parte de run, de las verificaciones ni del guardado.
const bruja92={
 activa:true,vuelo:0,
 preparar(){
  if(!this.traje){
   this.traje=vestirBruja(boss);
   this.escoba=escobaDLA(boss.chest.parent)
  }
  this.vuelo=0;
  this.escoba.visible=false;
  this.traje.visible(true)
 },
 // Aproximar el puño cerrado al mango por el centro de los dedos,
 // manteniendo la orientación de las falanges paralela al asta.
 manos(peso,alcanza,lado){
  const palo=this.escoba,rot=palo.getWorldQuaternion(new T.Quaternion());
  for(const {s,f,palm} of boss.arms){
   const estira=alcanza*(s===lado?1:0);
   const mano=rot.clone().multiply(new T.Quaternion().setFromAxisAngle(v(0,0,1),-s*.95));
   const meta=palo.localToWorld(v(0,0,s===1?.741:.593)).sub(v(-s*.011,-.097,0).applyQuaternion(mano));
   if(estira){
    const dest=boss.chest.localToWorld(v(.51*s,.32,1.01));
    meta.lerp(dest,estira)
   }
   reachShoulder(s,meta,peso,.348);
   const local=f.getWorldQuaternion(new T.Quaternion()).invert().multiply(mano);
   palm.quaternion.slerp(local,peso);
   palm.rotation.x-=.61*estira;
   if(s<0)boss.reachHand(0,0,0,estira);
   else boss.warn(0,0,0,estira)
  }
 },
 // La cadera se balancea sobre el asiento. El pecho contrarresta
 // el giro y las piernas se recogen a los dos lados del mango.
 montar(t,vuelo,giro,empuje,alcanza,lado,apoyo,desliza=0){
  const {chest,head,legs}=boss,h=chest.parent,palo=this.escoba;
  const vibracion=sin(4.72*t),vaiven=sin(3.38*t-.7);
  this.vuelo=vuelo;
  this.traje.pose(t,vuelo,giro,empuje);
  palo.visible=desliza<1;
  palo.rotation.set(-.345+.017*vaiven+.048*empuje,0,0);
  palo.position.set(0,-.179,0);
  palo.translateZ(-4.2*desliza);
  if(desliza>0){
   palo.position.y+=desliza*1.42;
   // Entrar y salir por el borde del plano, sin desaparecer junto a la bota.
   const fuera=pow(smoothAt(desliza,.42,1),2);
   if(mode==='intro')palo.position.x+=9*fuera;
   else palo.position.z-=3.6*fuera
  }
  if(vuelo>0){
   const blend=(a,b)=>mix(a,b,vuelo);
   h.position.x*=1-vuelo;
   h.position.y=blend(h.position.y,1.468+.086*vaiven+.068*empuje-.07*alcanza);
   h.rotation.set(blend(h.rotation.x,.026*vibracion+.047*empuje),blend(h.rotation.y,.067*giro),blend(h.rotation.z,.24*giro+.026*vibracion));
   chest.rotation.set(blend(chest.rotation.x,.366+.065*empuje+.156*alcanza+.024*vibracion),blend(chest.rotation.y,-.105*giro-.235*lado*alcanza),blend(chest.rotation.z,-.083*giro-.108*lado*alcanza));
   head.rotation.x=blend(head.rotation.x,-.313-.101*empuje-.115*alcanza+.028*vaiven);
   head.rotation.y=blend(head.rotation.y,-.28*giro+.043*vibracion+.189*lado*alcanza);
   head.rotation.z=blend(head.rotation.z,-.12*giro-.033*vaiven);
   for(const {s,a,b,shoe} of legs){
    a.rotation.set(blend(a.rotation.x,-1.171+s*.089+.058*vaiven),blend(a.rotation.y,s*.092),blend(a.rotation.z,s*.18));
    b.rotation.x=blend(b.rotation.x,1.699+.161*empuje+.088*sin(4.72*t-s));
    shoe.rotation.x=blend(shoe.rotation.x,-.27+.069*vaiven);
    shoe.rotation.y=blend(shoe.rotation.y,s*.167)
   }
   boss.pants()
  }
  if(apoyo>0)this.manos(apoyo,alcanza,lado)
 },
 intro(t){
  const llega=smoothAt(t,1.94,2.49),sube=smoothAt(t,2.38,2.957);
  const giro=smoothAt(t,3.053,3.62),p=boss.root;
  const viraje=sin(giro*PI);
  p.position.x+=(.49+.369*viraje)*sube;
  p.position.z+=(.52+.337*viraje)*sube;
  p.rotation.y=mix(p.rotation.y,mix(-.827,-PI,giro),llega);
  this.montar(t,sube,-viraje*.68,sube,0,1,smoothAt(t,2.284,2.638),1-llega);
  if(sube>0){
   boss.head.rotation.y+=.416*sube*(1-giro);
   boss.head.rotation.x+=.046*sin(38*(t-2.89))*sube*(1-giro)
  }
  // Salto corto, rodilla exterior primero, antes de tomar velocidad.
  const salto=sin(PI*sube);
  if(salto>0){
   boss.chest.parent.position.y+=.165*salto;
   boss.legs[1].a.rotation.z+=.329*salto;
   boss.pants()
  }
  boss.skinArms()
 },
 distancia(gap,bici,entrada,t,lateral){
  // Dejar a Firulais el otro flanco. Este ajuste sólo sirve para
  // encuadrar el vuelo, sin editar el estado del perseguidor.
  const par=bici?smoothAt(bici.age,.42,1.14)*(1-smoothAt(bici.exit,0,.56)):0;
  const alto=gap-par*1.22*smoothAt(gap,1.48,3.71);
  // Al cruzar de un flanco al otro el mango pasa por detrás de la mochila.
  const margen=1-smoothAt(abs(lateral),.35,1.62);
  const z=mix(alto,1.29+.22*sin(t*3),entrada);
  return z+max(0,2.44-z)*margen
 },
 costado(s,entrada){
  const q=s.pursuit;
  // El ala del sombrero es más ancha que la visera. La separación
  // cae de forma continua al cambiar de lado, incluso entre carriles.
  const lado=clamp((q.x-s.x)*1.12,-1,1);
  const x=q.x+lado*(.36+.47*(1-smoothAt(q.gap,1.2,3.96)));
  return mix(clamp(x,-3.75,3.75),1.66,entrada*(1-smoothAt(s.time,.06,.54)))
 },
 carrera(t,s,inclinacion){
  const q=s.pursuit,p=boss.root;
  const impulso=max(1-smoothAt(t,.12,1.41),1-smoothAt(q.elapsed,.19,1.1));
  const giro=clamp(inclinacion+.182*sin(3.19*t)+.426*impulso*q.side,-1,1);
  p.rotation.y-=.128*giro;
  const lado=q.x>=s.x?1:-1;
  this.montar(t,1,giro,impulso,q.reach,lado,1);
  boss.skinArms()
 },
 descenso(t,sec){
  const pie=smoothAt(sec,.157,.604),baja=1-pie;
  const sale=smoothAt(sec,.293,.728);
  this.montar(t,baja,.372*baja,0,0,1,1-smoothAt(sec,.163,.338),sale);
  const salto=sin(PI*pie);
  if(salto>0){
   boss.legs[0].a.rotation.z-=.414*salto;
   boss.legs[0].b.rotation.x+=.284*salto;
   boss.chest.parent.position.y+=.051*salto;
   boss.pants()
  }
 }
};
