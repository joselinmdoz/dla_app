'use strict';
// Piezas arquitectónicas. Las fachadas se orientan hacia +Z antes de situarlas en la calle.
// Paños de cristal y medios puntos repartidos en las mismas mallas de fachada.
// Las piezas planas comparten vértices del plano unitario y se funden con el lote.
function cubPanel(g,c,x,y,z,w,h,angle=0){
 const p=plane(g,c,x,y,z,w,h);
 p.rotation.z=angle;
 return p
}
function cubFan(g,x,y,z,r,k){
 const glass=[0x519fb0,0xfcb242,0xeb6450,0xffda80,0x2b8496,0x71cbc0];
 for(let j=0;j<7;j++){
  const c=glass[(k+3*Math.abs(j-3)+j)%glass.length];
  mesh(g,grid(1,1,(u,w)=>{
   const a=(j+.036+.928*u)*PI/7,b=r*(.27+.69*w);
   return [x+b*cos(a),y+b*sin(a),z]
  }),c)
 }
 cubPanel(g,trim,x,y,z+.028,2*r,.071)
}
function cubTile(g,x,y,k){
 const c=[0x27797d,0xaf5036,0x2c5978,0x9e4035,0x496e76][k%5];
 for(const s of sides)box(g,c,x+.289*s,y,0,.05,.018,12.34);
 for(let j=-7;j<=7;j++){
  const z=j*.804;
  mesh(g,grid(1,1,(u,t)=>[x+(u+t-1)*.244,y+.008,z+(u-t)*.372]),j%2?trim:c);
  mesh(g,grid(1,1,(u,t)=>[x+(u+t-1)*.101,y+.012,z+(u-t)*.175]),j%2?c:trim)
 }
}
function arch(g,x,y,z,width,h,stone,inset,glass=true){
 const a=width/2;
 for(let j=0;j<2;j++){
  let r=a-j*.153,depth=z+j*.083,c=j?inset:stone;
  box(g,c,x,y+h*.5,depth,r*2,h,.136);
  cyl(g,c,x,y+h,depth,r,r,.137,19).rotation.x=PI/2
 }
 for(let s of sides)box(g,stone,x+s*(a-.062),y+h-.074,z+.103,.334,.196,.224);
 box(g,stone,x,y+h+a-.117,z+.142,.211,.31,.14);
 if(glass&&width>1.04&&h>1.365){
  const r=a-.154,k=Math.round(abs(x)*2+y*3+width*3);
  cubFan(g,x,y+h,z+.164,r,k);
  cubPanel(g,0x427886,x,y+h*.71,z+.158,1.88*r,h*.514);
  for(const s of sides){
   cubPanel(g,0x77a6a6,x+s*r*.48,y+h*.786,z+.165,r*.826,h*.26);
   cubPanel(g,k%2?0x755249:0x306470,x+s*r*.48,y+h*.213,z+.165,r*.827,h*.344)
  }
  cubPanel(g,stone,x,y+h*.493,z+.172,.054,h*.986)
 }
}
function tileRoof(g,h){
 for(let s of sides){
  box(g,0x9d3e27,0,h+.738,-2.84+s*1.832,12.3,.239,4.182).rotation.x=s*.373;
  for(let j=-17;j<=17;j++)rod(g,j%2?0xc75931:0xe47849,[j*.354,h+1.53,-2.84],[j*.354,h+.062,-2.84+s*3.82],.094,.11,5)
 }
}
function terrace(g,k){
 for(let j of sides){
  let x=1.296*j;
  cyl(g,wood,x,1.54,0,.046,.059,2.95);
  cyl(g,k?0xf96e34:0x0daca3,x,2.675,0,.087,1.554,.631,10);
  cyl(g,ivory,x,.875,0,.79,.79,.11,16);
  for(let s of sides){
   box(g,wood,x,.484,s*.923,.626,.123,.646);
   for(let i of sides)box(g,wood,x+.249*i,.281,s*.904,.08,.519,.101);
   box(g,wood,x,.896,s*1.18,.605,.773,.065)
  }
  cyl(g,0xffb51f,x+.263,1.107,0,.123,.091,.362)
 }
 batch(g)
}
function lights(g){
 for(let j of sides){
  const at=t=>[t*9,8.311-1.426*cos(PI*.5*t),j*2+t*1.816];
  line(g,0x44271c,Array.from({length:11},(_,i)=>at(-1+i*.2)),.021,14);
  for(let n=-9;n<=9;n++){
   let [x,y,z]=at(n/10);ball(g,n%3===0?0xff9436:0xffed98,x,y-.137,z,.142,.193,.142,7)
  }
 }
 batch(g)
}
function coralTree(g,id){
 const r=seed(459+id*978),height=3.62+r()*.764,phase=r()*TAU;
 loft(g,0x764632,[[-.06,.427,.412],[.384,.252,.243,.028],[1.967,.193,.177,.099],[height,.101,.096,-.303,.288]],8);
 for(let i=0;i<8;i++){
  const a=i*2.4+phase,x=1.407*cos(a),z=1.654*sin(a),y=height+.36+r()*.789;
  rod(g,0x804e34,[.035,1.631+i*.133,.053],[.683*x,y-.441,.672*z],.137,.074,6);
  rod(g,0x8d5937,[.67*x,y-.469,.657*z],[1.251*x,y,1.208*z],.073,.029,5);
  if(i%2===0)rod(g,0x70402e,[0,.151,0],[x*.539,-.033,z*.555],.177,.049,6);
  // Cúmulos de hojas irregulares sobre ramas abiertas de flamboyán.
  for(let j=0;j<3;j++){
   const X=x*(.7+j*.257),Z=z*(.7+j*.257),Y=y-j*.352+r()*.377;
   const color=choose([0x228743,0x419b35,0x5aaa31,0x379342],r);
   mesh(g,grid(9,5,(u,t)=>{
    const b=u*TAU,h=t*PI;
    const R=(1.013+.121*cos(4*b+a)+.084*sin(h*6+2*b+j))*sin(h);
    return [X+cos(b)*R,Y+.71*cos(h)+.13*R*sin(3*b+j),Z+sin(b)*R]
   }),color);
   if(id!==2){
    const color=choose(id%2?[0xde3b2e,0xff582d,0xff8332]:[0xfa4b75,0xd23a81,0xff758c],r);
    for(let k=0;k<3;k++){
     const b=a+(k-1)*.361;
     ball(g,color,X+.719*cos(b),Y+.387+.152*sin(b*6),Z+.785*sin(b),.263,.19,.289,5)
    }
   }
  }
 }
 const tree=batch(g),attr=tree.geometry.attributes;
 for(let j=0;j<attr.color.count;j++){
  const shade=mix(.61,1.22,clamp((attr.position.getY(j)-height+1.023)*.437));
  for(let k=0;k<3;k++)attr.color.array[3*j+k]*=shade
 }
}


function streetProp(g,name,index,x,z,angle,create,y=0,k=1){
 return prop(g,name+index,o=>create(o,index),x,y,z,angle,k)
}
function crewedSail(g,x,z,scale){
 const boat=sail(g,x,z,scale);
 prop(boat,'skipper',o=>{
  ball(o,0x1c8aa8,0,.816,0,.158,.231,.14,8);
  ball(o,0xa55a32,0,1.119,0,.144,.151,.137,9);
  cyl(o,ivory,0,1.227,0,.206,.209,.049,10);
  cyl(o,ivory,0,1.27,0,.114,.129,.075,10);
  for(let s of sides)rod(o,0xa55a32,[.111*s,.896,0],[s*.156,.737,.155],.056,.04,6);
  batch(o).castShadow=false
 },-1.117,0,.405,.883);
 return boat
}
// Sólo se construyen los tramos activos del itinerario elegido.
function makeDistrict(num){
 if(run.area>=4)return makeCuba(num,run.area);
 return [makeHabana,makeTrinidad,makeCamaguey,makeSantiago][run.area](num)
}
function cityZone(d){
 if(run.area>=4)return zonaCuba(d,run.area);
 return [habanaZone,zonaTrinidad,zonaCamaguey,zonaSantiago][run.area](d)
}
