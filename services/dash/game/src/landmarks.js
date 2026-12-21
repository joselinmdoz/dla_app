'use strict';
function landmark(g,id){
 const stone=0xf9da98,teal=0x2b9094;
 if(id===0){
  box(g,trim,0,3.8,0,11.8,8,10.4);
  for(let j=-3;j<=3;j++){
   let x=j*1.57;
   box(g,blue,x,3.8,5.24,1.09,5.7,.155);cyl(g,stone,x,3.68,6.4,.268,.343,7.5,12);
   for(let y of [.59,7.01])box(g,trim,x,y,6.4,.881,.59,.844)
  }
  for(let j=0;j<3;j++)box(g,j===1?stone:trim,0,7.37+j*.39,.44,12.15+j*.35,.41,.01*j+12.855);
  cyl(g,trim,0,10.72,0,3.7,3.922,4.63,32);
  for(let j=0;j<18;j++){
   let a=TAU*j/18;
   box(g,blue,sin(a)*3.867,10.588,cos(a)*3.867,.641,2.88,.255).rotation.y=a;
   cyl(g,stone,sin(a+.17)*4.06,10.662,cos(a+.17)*4.06,.172,.206,4.2)
  }
  cyl(g,stone,0,12.812,0,4.447,4.257,.701,32);
  ball(g,teal,0,13.214,0,3.986,4.885,3.986,32);
  for(let j=0;j<12;j++){
   let a=TAU*j/12;
   line(g,0x61bfa3,Array.from({length:8},(_,j)=>[4.017*sin(a)*cos(j*.197),13.21+4.898*sin(j*.197),4.017*cos(a)*cos(j*.197)]),.075)
  }
  cyl(g,trim,0,18.524,0,.611,.736,1.624);cyl(g,gold,0,19.9,0,.013,.794,1.112)
 }else if(id===1){
  cyl(g,0xca8e62,0,2.77,0,4.7,5.859,6.33,24);
  cyl(g,0xffdca8,0,5.859,0,5.06,4.859,.66,24);
  for(let i=0;i<20;i++)box(g,0xffdfa1,4.65*sin(i*PI/10),6.49,4.65*cos(i*PI/10),.93,1,.81).rotation.y=i*PI/10;
  cyl(g,trim,0,8,0,1.835,2.411,4.283,20);
  cyl(g,0xe95343,0,10.459,0,2.22,2.064,.643,20);
  cyl(g,0xffdf71,0,11.56,0,1.42,1.42,1.582,12);
  for(let j=0;j<8;j++)cyl(g,blue,sin(j*PI/4)*1.452,11.59,cos(j*PI/4)*1.45,.077,.077,1.78);
  cyl(g,blue,0,13.091,0,.08,1.96,1.469,16)
 }else{
  const body=id===2?0xffb224:0xf3ba78;
  box(g,body,0,3.01,0,11.864,6.64,7);
  box(g,trim,0,6.31,0,12.241,.432,7.596);
  for(let j=-1;j<=1;j++){
   let x=j*3.62;
   for(let b=0;b<2;b++){
    let r=1.537-.35*b,m=b?blue:trim;
    box(g,m,x,1.562,3.55+b*.139,r*2,3.48,.167);
    cyl(g,m,x,3.27,3.55+b*.139,r,r,.169,18).rotation.x=PI/2
   }
  }
  for(let x of (id===2?[0]:[-3.85,3.85])){
   let a=group(g,x,6.41,0);
   box(a,body,0,3.181,0,4.021,6.452,4.021);
   for(let s of sides)box(a,trim,1.832*s,3.181,2,.395,6.389,.37);
   for(let y of [.28,3.94,6.48])box(a,trim,0,y,0,4.553,.47,4.519);
   cyl(a,id===2?teal:0xbd5230,0,8.52,0,.065,3.287,3.86,4).rotation.y=.795;
   ball(a,gold,0,10.67,0,.293);
   if(id===2){
    for(let j of [0,1])cyl(a,j?ivory:0x653f27,0,2.019,2.19+j*.111,1.475-j*.182,1.475-j*.182,.124,32).rotation.x=PI/2;
    for(let j=0;j<12;j++)box(a,ink,1.11*sin(j*PI/6),2.019+1.11*cos(j*PI/6),2.425,.069,.203,.062).rotation.z=-j*PI/6;
    rod(a,ink,[0,2.019,2.44],[.57,2.57,2.44],.072);
    rod(a,ink,[0,2.019,2.44],[-.76,2.37,2.44],.064)
   }else{
    box(a,blue,0,2.02,2.196,2.174,2.846,.176);
    cyl(a,gold,0,1.83,2.54,.445,.82,1.278);ball(a,wood,0,1.21,2.544,.23)
   }
  }
 }
 batch(g,true)
}
function clothes(g){
 line(g,wood,[[-9.5,7,0],[0,5.866,.246],[9.5,7,0]],.025,22);
 for(let j=-6;j<=6;j++){
  let c=[0xff4561,ivory,0x21c3eb,0xfee860,ivory][(j+6)%5],x=j*1.31,y=5.853+1.15*(x/9.5)**2;
  const q=group(g,x,y,.188);
  mesh(q,grid(10,6,(u,t)=>[(u-.5)*(.711+t*.161),-(1-t)*(j%2?1.083:1.39),.134*sin(9*u)*t+.37*sin(t*4)]),c);
  if(j%2)for(let s of sides)box(q,c,s*.44,-.186,.108,.346,.366,.079).rotation.z=s*.219;
  for(let s of sides)box(q,wood,.233*s,0,-.08,.052,.212,.108)
 }
 batch(g,true)
}

