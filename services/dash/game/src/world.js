'use strict';
const districts=['La Habana','Sancti Spíritus','Camagüey','Santiago de Cuba','Pinar del Río','Artemisa','Mayabeque','Matanzas','Cienfuegos','Villa Clara','Ciego de Ávila','Las Tunas','Holguín','Granma','Guantánamo','Isla de la Juventud'];
const palettes=[
 [0x11bfbc,0xf88d67,0x47a8ed,0xffbc38,0xf7849b,0x47ce9c],
 [0x2d9dd3,0xdc658b,0x69d3c3,0xa985e3,0xf6a366],
 [0xe56238,0xffbe25,0xf09826,0xf26656,0xffdc94],
 [0xf4af55,0xd69671,0xfbe4c3,0xd76d50,0x45bac8],
 [0x09bdb3,0xea5858,0x278fc0,0xfeb528,0x9acd5e]];
const accents=[0x098484,0xe94d54,0xffae18,0x1384b5,0xf4608f];
const leaves=[0x0a7461,0x27a94d,0x7fc41d,0x299738,0x55bb27],trim=0xffedc9,blue=0x174563,wood=0x9e4830;
const library={},signs=new Map();
// Conservamos el decorado activo y las piezas compartidas del menú. Al viajar,
// los prototipos fusionados de la ciudad anterior devuelven sus búferes a WebGL.
let buildingDistrict=false,loadedCity=-1;
const districtResources=new Set();
function releasePrototypes(keys){
 // Además de los lotes opacos hay mallas propias de vidrio, agua y tela.
 const shared=new Set(geoms.values()),dead=new Set(),surfaces=new Set();
 for(const key of keys){
  library[key]?.traverse(o=>{
   if(o.geometry&&!shared.has(o.geometry))dead.add(o.geometry);
   if(o.material?.userData.cityOwned)surfaces.add(o.material)
  });
  delete library[key]
 }
 for(const buffer of dead)buffer.dispose();
 for(const surface of surfaces){surface.map?.dispose();surface.dispose()}
}
function switchDistrict(next){
 if(loadedCity===next)return;
 releasePrototypes(districtResources);
 districtResources.clear();
 loadedCity=next
}
function loadDistrict(num){
 buildingDistrict=true;
 try{return makeDistrict(num)}finally{buildingDistrict=false}
}
function prop(p,k,make,x=0,y=0,z=0,ry=0,scale=1){
 let a=library[k];if(!a){a=new T.Group();make(a);library[k]=a;if(buildingDistrict)districtResources.add(k)}
 let o=put(p,a.clone(),x,y,z);o.rotation.y=ry;o.scale.setScalar(scale);return o
}
function label(p,text,x,y,z,w,h,bg='#093f57',fg='#fff8e9'){
 let key=text+bg;
 if(!signs.has(key))signs.set(key,new T.MeshPhongMaterial({map:texture(512,96,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,96);c.fillStyle=fg;c.font='900 62px Verdana, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,50,476)
 })}));
 return plane(p,signs.get(key),x,y,z,w,h)
}
function paving(street){
 const t=texture(1024,1024,c=>{
  let r=seed(234),row=street?34:16,w=street?1024/17:128,h=1024/row;
  c.fillStyle=street?'#847f86':'#ab785f';c.fillRect(0,0,1024,1024);
  for(let y=0;y<row;y++)for(let i=-1;i<1024/w;i++){
   let x=(i+(y%2)*.5)*w,b=y*h;
   // Juntas continuas al repetirse la textura, con caras de piedra irregulares.
   if(street){
    const offset=j=>4.1*sin(TAU*(j*6/17+y*.632));
    const left=x+offset(i),dw=w+offset(i+1)-offset(i),corner=3+r()*5;
    c.fillStyle='#d5c4b5';c.beginPath();c.roundRect(left,b,dw-1.5,h-1.2,corner);c.fill();
    const light=60+r()*10,tone=24+r()*8,sat=10+r()*8;
    const shine=c.createLinearGradient(left,b,left+1.5,b+h);
    shine.addColorStop(0,'hsl('+tone+' '+sat+'% '+(light+3)+'%)');
    shine.addColorStop(1,'hsl('+tone+' '+sat+'% '+(light-4)+'%)');
    c.fillStyle=shine;c.beginPath();c.roundRect(left+.9,b+2.2,dw-2.6,h-4.1,corner);c.fill();
    continue
   }
   c.fillStyle=street?'#d6c5b3':'#fff3c8';c.beginPath();c.roundRect(x,b,w-1,h-1,street?4:2);c.fill();
   c.fillStyle='hsl('+(street?24+r()*7:18+r()*19)+' '+(street?10+r()*9:52+r()*18)+'% '+((street?58:67)+r()*12)+'%)';
   c.beginPath();c.roundRect(x+1,b+1.65,w-2,h-3,street?4:2);c.fill()
  }
  let a=c.getImageData(0,0,1024,1024);
  for(let i=0;i<a.data.length;i+=4){let d=(r()-.5)*18;for(let j=0;j<3;j++)a.data[i+j]+=d}
  c.putImageData(a,0,0);
  if(street){
   for(let x of [341,683]){
    c.fillStyle='#fff3c1da';for(let j=0;j<1024;j+=256)c.fillRect(x-4,j+64,8,128)
   }
   let g=c.createLinearGradient(0,0,1024,0);
   for(let [i,s] of [[0,.44],[.1,.08],[.5,0],[.9,.08],[1,.44]])g.addColorStop(i,'rgba(28,29,49,'+s+')');
   c.fillStyle=g;c.fillRect(0,0,1024,1024)
  }
 });t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const pavingMap=paving(false),roadMap=paving(true);
pavingMap.repeat.set(4,2);
function bouquet(p,x,y,z,r,flower,amount=18){
 for(let i=0;i<amount;i++){
  let a=r()*TAU,w=r();
  ball(p,choose(leaves,r),x+.74*w*sin(a),y+r()*.2,z+.29*w*cos(a),.3,.18,.253,6);
  if(i%2)ball(p,flower,x+.79*w*sin(a),y+.164+r()*.17,z+.29*w*cos(a)+.078,.145,.149,.14,6)
 }
}
function house(p,id,x,z,rot=0,size=1){
 const city=id%5;
 return prop(p,'home'+id,g=>{
  let r=seed(id*18431+87),body=choose(palettes[city],r),accent=choose(accents,r);
  let levels=city===2||city===3?2+(r()>.55):2+Math.floor(2.64*r()),h=levels*3.37,width=11.97;
  let shutter=choose([0x138684,0x267699,0x116052,0x995644,0x3b5369,0xffffff],r);
  box(g,body,0,h/2-.48,-3.78,width,h+.96,7.56);
  for(let i=0;i<levels;i++){
   let y=i*3.37;
   box(g,trim,0,y+.13,.04,width,.24,.18);
   for(let s of sides){
    box(g,trim,5.74*s,y+1.8,.1,.34,3.3,.28);
    box(g,trim,5.74*s,y+3.15,.2,.57,.28,.42)
   }
   for(let j=-1;j<=1;j++){
    const a=j*3.62,b=y+1.55;
    box(g,trim,a,b,.068,1.94,2.66,.16);
    box(g,blue,a,b,.163,1.65,2.44,.08);
    box(g,0x30698a,a,b+.47,.21,1.58,1.34,.024);
    box(g,trim,a,b,.252,.09,2.54,.065);
    box(g,trim,a,b+.57,.254,1.61,.078,.065);
    box(g,trim,a,b+1.38,.145,2.18,.14,.36);
    if(i){
     for(let s of sides){
      box(g,shutter,a+s*1.22,b,.17,.554,2.39,.114);
      for(let k=0;k<5;k++)box(g,shutter,a+s*1.22,b-.86+k*.394,.242,.51,.081,.092).rotation.x=-.35
     }
    }else if(j!==0&&!city){
     for(let s of sides){cyl(g,trim,a+s*1.47,1.58,1.28,.147,.201,3.27);box(g,trim,a+s*1.47,3,1.28,.55,.34,.58)}
    }
   }
   if(i){
    let iron=city===2?wood:blue,balcony=city===2||(!city&&i===1)||r()>.48;
    if(balcony){
     box(g,trim,0,y, .73,width,.29,1.66);
     box(g,iron,0,y+.966,1.48,11.7,.114,.118);
     box(g,iron,0,y+.338,1.48,11.7,.079,.079);
     for(let k=-18;k<=18;k++)box(g,iron,k*.319,y+.54,1.48,k%6?.046:.116,.9,.062);
     if(city===2||r()>.46)for(let j=-1;j<=1;j++){
       box(g,wood,j*3.55,y+.622,1.524,1.62,.37,.39);
       bouquet(g,j*3.55,y+.84,1.595,r,choose([0xff1560,0xeb3180,0xff522a],r),10)
     }
    }
   }
  }
  for(let i=0;i<3;i++)box(g,i===1?body:trim,0,h+i*.181,-3.6,12+i*.165,.216,8.1+i*.224);
  if(city===4){
   for(let i=0;i<4;i++){
    box(g,body,0,h+.8+i*.92,-1.58,8-i*1.8,1,3.3);
    box(g,trim,0,h+1.24+i*.92,-1.58,8.25-i*1.8,.19,3.6)
   }
   cyl(g,trim,0,h+2,.211,.865,.865,.16,24).rotation.x=PI/2;cyl(g,blue,0,h+2,.305,.654,.654,.17,24).rotation.x=PI/2
  }else if(city>0){
   for(let s of sides)box(g,wood,0,h+1.07,-3.6+s*2,12.18,.28,4.86).rotation.x=.365*s
  }else for(let j=-5;j<=5;j++)box(g,trim,j,h+.883,0,.24,.8,.264);
  if(city===0)box(g,trim,0,h+1.29,.01,12,.165,.39);
  for(let k=-6;k<=6;k++){
   let color=(k%2)?trim:accent;
   box(g,color,k*.465,2.587,1,.47,.111,1.91).rotation.x=.315;
   box(g,color,k*.465,2.208,1.889,.47,.266,.092)
  }
  const names=[['CAFÉ  SOL','MALECÓN','SON CUBANO'],['EL PORTAL','CAFÉ  AZUL','MAMEY'],['LAS FLORES','MERCADO','LA PALMA'],['BODEGA','HELADOS','MANÍ'],['BAHÍA','BATIDOS','MARINA']];
  label(g,choose(names[city],r),0,3.077,.594,5.32,.747);
  batch(g)
 },x,0,z,rot,size)
}
function palm(p,x,z,k=1,rot=0){
 const trunk=prop(p,'palm',g=>{
  for(let j=0;j<17;j++){
   let t=j/17;
   rod(g,j%3?0x975439:0xb97643,[t*t*.806,t*5,0],[(t+1/17)**2*.806,(t+1/17)*5+.04,0],.262-.112*t,.214-.102*t,9)
  }
  for(let j=0;j<6;j++)ball(g,[0x834322,0xac6a26,0x885323][j%3],.76+sin(j)*.25,4.86+.074*cos(j),cos(j)*.25,.193,.218,.173,7);
  batch(g);
  const crown=group(g,.806,5,0),r=seed(218);
  for(let j=0;j<15;j++){
   const a=j*2.4,l=2.67+r()*.862-(j>10?.574:0),rise=.42+j*.097;
   const at=(t,d)=>[sin(a)*(l*t+.44*abs(d))+d*cos(a),rise*sin(2.41*t)-(1.89-.084*j)*t*t-.56*abs(d),cos(a)*(l*t+.44*abs(d))-d*sin(a)];
   let color=leaves[(j*3+1)%5];
   for(let s of sides){
    mesh(crown,grid(mobileDevice?21:33,1,(t,u,i)=>at(t,s*(.012+sqrt(sin(t*PI))*.466*(i%3===1?.411+r()*.33:1))*u)),color)
   }
   // Nervadura de dos caras, con menos triángulos que un tubo subpíxel.
   mesh(crown,grid(6,1,(t,u)=>{
    const [x,y,z]=at(t,(u-.5)*.059*(1-.8*t));
    return [x,y+.032,z]
   }),0x92bd2f)
  }
  const palmMesh=batch(crown),{position,color}=palmMesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const light=clamp(.77+.26*position.getY(i)+.047*position.getX(i),.51,1.09);
   color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
  }
  crown.name='fronds'
 },x,0,z,rot,k);
 return trunk
}
function lamp(p,x,z,scale=1){
 prop(p,'lamp',g=>{
  for(let [y,a,b,h] of [[.36,.15,.232,.721],[2,.067,.104,3.47],[3.66,.23,.097,.32],[4.433,.122,.40,.281],[4.689,.023,.096,.292]])cyl(g,0x14394a,0,y,0,a,b,h);
  for(let y of [.67,1,3.6,4.311])cyl(g,gold,0,y,0,y>4?.345:.126,y>4?.345:.126,.077);
  cyl(g,0xffeaba,0,4.055,0,.32,.212,.557,6);
  for(let s of sides)rod(g,blue,[s*.181,3.758,0],[s*.31,4.34,0],.032);
  batch(g)
 },x,0,z,0,scale)
}
function sail(p,x,z,k=1){
 return prop(p,'sail',g=>{
  loft(g,ivory,[[0,1.46,.476],[.593,2.24,.72],[.613,.026,.034]],18);
  cyl(g,wood,0,2.7,0,.052,.075,4.67);
  for(let s of sides)mesh(g,grid(12,1,(t,u)=>[s*(.09+(1-t)*u*1.74),.842+t*(s>0?4:3.26),.388*sin(u*PI)*(1-t)]),s>0?ivory:0xff5634);
  batch(g)
 },x,-.62,z,.41,k)
}
function fort(p,x,z,k=1){
 return prop(p,'fort',g=>{
  box(g,0xd2a275,0,1,-2,12,5.85,5);
  for(let j=-5;j<=5;j++)box(g,0xe4b983,j,4.11,0,.65,.776,1);
  for(let s of sides){
   let f=group(g,4*s,0,0);
   cyl(f,0xe3b484,0,3.01,0,1.489,1.926,6.04,18);
   cyl(f,trim,0,5.98,0,1.743,1.74,.284,18);
   for(let i=0;i<12;i++)box(f,0xe3b484,1.408*sin(i*PI/6),6.31,1.408*cos(i*PI/6),.59,.556,.469).rotation.y=i*PI/6;
   for(let i=-1;i<=1;i++)box(f,blue,i*.961,4.917,i?1.241:1.57,.221,.721,.173);
  }
  batch(g,true)
 },x,0,z,0,k)
}
function garden(p,x,z,k=1){
 return prop(p,'garden',g=>{
  const r=seed(71);
  for(let j=0;j<38;j++){
   let a=TAU*r(),l=.42+.85*r();
   mesh(g,grid(10,2,(u,t)=>{let d=(t-.5)*.381*sin(PI*u);return [cos(a)*u*l+d*sin(a),l*(sin(u*1.94)-.5*u*u)-abs(d)*.63,sin(a)*u*l-d*cos(a)]}),choose(leaves,r))
  }
  bouquet(g,0,.28,0,r,0xff1658);
  for(let j=0;j<12;j++){
   const a=r()*TAU,b=r(),x=.75*b*sin(a),z=.56*b*cos(a),y=.62+r()*.173,fc=j%2?0xff2059:0xff7a1a;
   for(let i=0;i<5;i++)ball(g,fc,x+.066*sin(i*1.257),y+.069*cos(i*1.257),z,.064,.068,.044,7);
   ball(g,0xffdf31,x,y,z+.031,.046,.043,.047,7)
  }
  batch(g)
 },x,0,z,0,k)
}

function flags(p,x,y,z,w,dy=0){
 let q=group(p,x,y,z),height=t=>dy*t-1.36*sin(t*PI);
 line(q,0x473641,Array.from({length:11},(_,i)=>[w*i/10,height(i/10),0]),.024,20,4);
 for(let j=0;j<15;j++){
  let a=(j+.5)/15;
  mesh(q,grid(4,4,(u,t)=>[w*a+(u-.5)*.7*t+.18*(1-t),height(a+(u-.5)*t*.044)-.995*(1-t),sin(t*PI)*.142]),[0xff4a42,0xfcb717,0x00d5bc,ivory,0xfc477d][j%5])
 }
 batch(q);return q
}
const gallery=[],skyBirds=[],boats=[];
function gull(p,x,y,z,k=1){
 let g=group(p,x,y,z);
 for(let s of sides){
  let wing=group(g);
  mesh(wing,grid(8,1,(t,u)=>[t*s,sin(t*2.97)*.29-.08*t,t*.31+.27*u*(1-t)]),ivory);batch(wing)
 }
 g.scale.setScalar(k);skyBirds.push({g,x,y,z});return g
}
function plazaArt(){
 const r=seed(32);
 let tiles=plane(plaza,new T.MeshPhongMaterial({map:pavingMap}),0,-.05,3,20,12);tiles.rotation.x=-PI/2;
 const base=group(plaza);base.name='podium';
 for(let [y,rad,c] of [[-.049,.924,0xd2741a],[-.029,.915,gold],[-.022,.874,0xfff2ce]])cyl(base,c,0,y,0,rad,rad,.04,96);
 batch(base);contact(base,0,0,1.62,.827,.008);
 let rail=group(plaza);box(rail,0xe8aa6d,0,.04,-2.79,17,.26,.57);
 box(rail,trim,0,.228,-2.79,17,.162,.62);
 for(let j=-8;j<=8;j++)box(rail,0xffdda5,j*1.73,.12,-2.81,.219,.356,.687);batch(rail);
 for(let j=0;j<7;j++){
  let z=-6-j*3.28;
  house(plaza,[3,5,1,7,2,16,8][j],-3.86-.084*j,z,1.33,.316);
  gallery.push(palm(plaza,-3.69-j*.176,z+1.31,.52,0));lamp(plaza,-2.87,z,.373)
 }
 box(plaza,0xe1b279,-6,-.38,-14,6.725,.782,21);
 for(let j=0;j<12;j++)house(plaza,2+j*3,-29+j*3.04,-32+r()*1.12,.07,.27);
 box(plaza,trim,-13,-.34,-32,42,.73,4);
 fort(plaza,15,-34,.71);box(plaza,0xeab983,18,-.47,-34,21,1,5);
 for(let j=0;j<9;j++)gallery.push(palm(plaza,-7+j*2.61,-30-r()*2,.424+r()*.38,r()*TAU));
 let tower=group(plaza,16,-.54,-33.6);
 cyl(tower,trim,0,4.5,0,.909,1.22,9,24);cyl(tower,0xeb5641,0,6.21,0,1.039,1.122,1.3,24);
 cyl(tower,blue,0,9,0,1.259,1.232,.36);cyl(tower,0xffc721,0,9.7,0,.788,.811,1.32);
 cyl(tower,0xe7472b,0,10.71,0,.084,1.14,.84);batch(tower);
 for(let [x,z,k] of [[1,-14,.39],[6.76,-11,.528],[-1.81,-8,.249],[4.45,-19,.35]])boats.push(sail(plaza,x,z,k));
 for(let s of sides){
  gallery.push(palm(plaza,s*3.6,-1.89,.649,s<0?.27:2.94));
  gallery.push(palm(plaza,s*4.59,-4.45,.745,s<0?.635:2.85));
  garden(plaza,s*2.98,-1.57,.915);garden(plaza,s*2.57,.59,.832);garden(plaza,s*2.151,1.696,.677);
  garden(plaza,s*3.46,-2.376,1.11)
 }
 for(let j=0;j<9;j++)gull(scene,r()*42-21,3.8+r()*7.76,-19-r()*13,.297+r()*.384);
}
plazaArt();
function liveWorld(t){
 seaMat.uniforms.time.value=t;
 if(plaza.visible&&typeof habanaWelcome==='function')habanaWelcome(t);
 motes.position.set(1.16*sin(t*.63),.816*sin(t*1.33),2.1*cos(.65*t));
 gallery.forEach((o,i)=>o.getObjectByName('fronds').rotation.z=.059*sin(t*1.71+i*2));
 boats.forEach((o,i)=>{o.position.y=-.648+.043*sin(t+i);o.rotation.z=.055*sin(t*1.36+i)});
 skyBirds.forEach(({g,x,y},i)=>{g.position.x=(x+t*(.933+i*.125)+60)%46-23;g.position.y=y+.427*sin(t+i);
  g.children.forEach((o,j)=>o.rotation.z=(j?1:-1)*.378*sin(t*4.25+i))})
}

