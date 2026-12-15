'use strict';
// Bajo sincopado, clave 3-2, marimba y ruido filtrado. El reloj del audio marca cada semicorchea.
const sound=(()=>{
 let ac,master,song,fx,noise,next=0,count=0;
 function vol(){
  if(!ac)return;
  for(let [gain,x] of [[master,prefs.mute?0:.53],[song,prefs.music*.01],[fx,prefs.fx*.01]])gain.gain.setTargetAtTime(x,ac.currentTime,.023)
 }
 function start(){
  if(ac){if(ac.state!=='running'&&ac.state!=='closed')ac.resume().catch(()=>{});vol();return}
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  try{ac=new Context()}catch{return}
  if(ac.state!=='running')ac.resume().catch(()=>{});
  master=ac.createGain();song=ac.createGain();fx=ac.createGain();song.connect(master);fx.connect(master);master.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);let a=noise.getChannelData(0);
  for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1;
  vol();next=ac.currentTime+.045;
  let ocean=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),wave=ac.createOscillator(),lvl=ac.createGain();
  ocean.buffer=noise;ocean.loop=true;filter.type='lowpass';filter.frequency.value=533;
  gain.gain.value=.046;wave.frequency.value=.167;lvl.gain.value=.026;wave.connect(lvl);lvl.connect(gain.gain);
  ocean.connect(filter).connect(gain).connect(fx);wave.start();ocean.start()
 }
 function note(f,end,len,amp,type='sine',when=ac.currentTime,out=fx){
  let gain=ac.createGain(),a;
  if(type==='air'){a=ac.createBufferSource();a.buffer=noise;let filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=f;filter.frequency.exponentialRampToValueAtTime(end,when+len);a.connect(filter).connect(gain)}
  else{a=ac.createOscillator();a.type=type;a.frequency.setValueAtTime(f,when);a.frequency.exponentialRampToValueAtTime(end,when+len);a.connect(gain)}
  gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(amp,when+.009);gain.gain.exponentialRampToValueAtTime(.0001,when+len);
  gain.connect(out);a.start(when);a.stop(when+len+.02)
 }
 const hz=m=>440*2**((m-69)/12);
 function tick(running){
  if(!ac||ac.state!=='running')return;
  if(next<ac.currentTime)next=ac.currentTime+.009;
  while(next<ac.currentTime+.143){
   const place=running?prefs.city:0,city=[0,1,2,3,1,1,2,3,0,2,0,3,2,1,3,0][place];
   const transpose=[0,0,0,0,-2,2,-4,4,5,-2,-3,5,2,3,1,2][place];
   let i=count%16,bar=(count>>4)%8,root=[[48,53,55,48,45,50,55,48],[50,55,50,57,47,52,57,50],[53,58,60,53,50,55,60,53],[45,50,52,50,42,47,52,45]][city][bar]+transpose,minor=bar===4||bar===5;
   let beat=(f,e,d,a,t='sine')=>note(f,e,d,a,t,next,song);
   if(i%4===0)beat(146,44,.21,i===0?.326:.156);
   if(city===1&&[2,6,11,15].includes(i))beat(225,97,.25,.162,'triangle');
   if(city===2&&i%2)beat(5330,2020,.138,.17,'air');
   if(city===3&&[1,4,6,9,12,14,15].includes(i)){
    const f=[4,12].includes(i)?153:i===15?366:271;
    beat(f,f*.77,.148,.171);beat(f*1.33,f*1.31,.063,.042,'triangle')
   }
   if(city===2&&[3,10].includes(i)){
    let bell=hz(root+31);beat(bell,bell,.304,.056);beat(bell*2.06,bell*2.07,.146,.019)
   }
   if(city===1&&[0,3,7,11].includes(i)){
    let f=hz(root+(i===0?12:19));beat(f*2.014,f*2,.17,.057,'triangle')
   }
   if(city===3&&i%4===1){let tone=hz(root+19);beat(tone*2.43,tone*2.43,.227,.072);beat(tone,tone,.362,.129)}
   if(running&&count%128===56){
    if(place>=4){
     const pitch=[0,0,0,0,1860,1620,1350,235,282,738,1950,880,587,185,2160,1530][place];
     if(pitch>1000){for(let j=0;j<3;j++)note(pitch+j*96,pitch*(j===1?.75:1.42),.173,.041,'sine',next+.184*j)}
     else if(pitch>500){for(let p of [1,1.5,2.03,3.1])note(pitch*p,pitch*p*.994,1.14,.094/p,'sine',next)}
     else{note(pitch,pitch*.98,1.15,.074,'triangle',next);note(pitch*1.5,pitch*1.49,1.05,.043,'triangle',next)}
    }else if(city===3){note(180,179,1.306,.067,'triangle',next);note(270,269,1.091,.045,'triangle',next)}
    else if(city===2){note(392,385,.163,.047,'square',next);note(392,385,.249,.042,'square',next+.189)}
    else if(city===1){note(1693,2150,.153,.055,'sine',next);note(1920,1409,.228,.048,'sine',next+.166)}
    else if(city===0)note(609,389,1.552,.119,'air',next)
   }
   if([0,6,12,20,24].includes(count%32))beat(1190,923,.087,.114);
   if(i%2===0||running)beat(6900,10800,.072,i%4===2?.123:.045,'air');
   if([4,7,10,13,15].includes(i))beat(i%2?363:213,146,.161,.159);
   if([0,3,7,10,14].includes(i)){let f=hz(root-12+(i===7||i===14?7:0));beat(f,f,.387,.328,'triangle')}
   if(i===2||i===8||i===11||i===14)for(let n of [0,minor?3:4,7]){let f=hz(root+n+12);beat(f,f,.236,.072,'triangle')}
   const leads=[
    [12,-1,-1,16,-1,19,21,-1,-1,19,-1,-1,16,-1,14,-1,12,-1,9,-1,-1,12,-1,16,-1,-1,14,-1,7,-1,-1,-1],
    [19,-1,16,14,-1,12,-1,-1,9,-1,-1,12,-1,14,-1,-1,16,-1,19,-1,21,-1,-1,19,-1,14,16,-1,12,-1,-1,-1],
    [7,-1,-1,12,-1,-1,16,-1,-1,14,-1,12,9,-1,-1,7,-1,12,-1,-1,16,-1,19,-1,-1,21,-1,-1,14,16,-1,-1],
    [12,-1,12,16,-1,-1,19,-1,24,-1,21,-1,-1,19,-1,16,-1,14,-1,19,16,-1,12,-1,-1,7,-1,-1,9,-1,12,-1]
   ];
   let n=leads[city][count%32];
   if(n>=0&&bar!==3){let f=hz(root+n+(minor&&n===16?-1:0));beat(f*1.003,f,.42,.122);beat(f*2.011,f*2,.142,.044)}
   next+=15/(running?[114,107,128,119,105,112,115,122,116,124,117,127,123,111,126,109][place]:102);count++
  }
 }
 let lastBark=-1;
 const voices=new Map();
 // Tres acentos de pantomima. Se sintetizan localmente sin grabación
 // ni texto. Las ráfagas duran menos que el gesto al que acompañan.
 const reactions=new Map();
 function reaction(kind,at){
  if(!prefs.fx||prefs.mute)return;
  if(kind==='tick'||kind==='tock'){
   const f=kind==='tick'?988:740;
   note(f,f*.884,.111,.172,'sine',at);
   note(2.29*f,2.173*f,.059,.107,'sine',at);
   note(2460,1250,.086,.118,'air',at);
   return
  }
  const owl=kind==='gulp'&&typeof selected!=='undefined'&&selected===1;
  if(!reactions.has(kind)){
   // Inspiración, trago y una risa breve con tres ataques desiguales.
   // La vibración y el soplo comparten la misma envolvente.
   const rate=ac.sampleRate,air=noise.getChannelData(0);
   const script=kind==='giggle'?[[0,.119,307,258,.428],[.13,.093,322,247,.392],[.248,.143,281,206,.32]]:
     kind==='gasp'?[[0,.214,237,431,.294]]:[[0,.097,190,365,.254],[.079,.079,291,173,.247]];
   const tail=script[script.length-1];
   const clip=ac.createBuffer(1,Math.ceil((tail[0]+tail[1]+.005)*rate),rate),data=clip.getChannelData(0);
   for(const [start,length,f0,f1,amp] of script){
    const offset=Math.round(start*rate),n=Math.floor(length*rate);
    let phase=0,s=0,l=0;
    for(let i=0;i<n;i++){
     const u=i/n,x=air[i+offset];
     const inhale=kind==='gasp',swallow=kind==='gulp';
     s+=.391*(x-s);l+=.09*(s-l);
     const sweep=Math.sin(Math.PI*u);
     const env=Math.min(1,u*(inhale?4.8:15))*Math.pow(1-u,swallow?.68:inhale?.56:1.16);
     phase+=6.2831853*((1-u)*f0+u*f1+(inhale?43:swallow?38:60)*sweep)*(1+.096*l)/rate;
     const ring=Math.sin(phase)+.34*Math.sin(phase*2+.37)+.191*Math.sin(phase*3-.29);
     const breath=(s-l)*(.391+1.37*Math.pow(u,2))+.126*x;
     const tone=swallow?ring+breath*.39:inhale?ring*(.27-.089*u)+breath*2.94:
      Math.tanh(1.94*ring)*Math.min(1,7*u)+breath*(2.24-1.26*sweep);
     data[offset+i]+=amp*env*Math.tanh(tone)
    }
   }
   if(kind==='giggle'||kind==='gasp'){
    // Resonancias de la cavidad vocal con un filtro biquad por banda.
    // Se calculan una sola vez por clip, sin nodos activos al terminar.
    const bands=kind==='giggle'?[[562,285,.94],[1890,498,.83],[2825,714,.45]]:
      [[927,487,.82],[1483,468,.65],[3063,1990,.47]];
    const source=data.slice();
    for(let i=0;i<data.length;i++)data[i]*=.24;
    for(const [freq,bw,gain] of bands){
     const w=6.2831853*freq/rate,a=Math.sin(w)*bw/(2*freq),b0=gain*a/(1+a);
     const a1=2*Math.cos(w)/(1+a),a2=(a-1)/(a+1);
     let first=0,second=0;
     for(let i=2;i<data.length;i++){
      const out=b0*(source[i]-source[i-2])+a1*first+a2*second;
      data[i]+=out;second=first;first=out
     }
    }
   }
   reactions.set(kind,clip)
  }
  const src=ac.createBufferSource();
  src.buffer=reactions.get(kind);src.playbackRate.value=owl?1.283:1;src.connect(fx);src.start(at)
 }
 function cue(kind,pan=0){
  if(!ac)return;
  let t=ac.currentTime;
  if(kind==='gulp'||kind==='gasp'||kind==='giggle'||kind==='tick'||kind==='tock')return reaction(kind,t);
  const jingles={mischief:[67,72,76,79,74],toss:[76,81,86],alert:[71,70,65],away:[64,74,79],caught:[74,69,65],mission:[72,76,81],unlock:[60,64,67,72,74,76,79,84,88],coin:[84,91],magnet:[68,72,80],shield:[61,68,73,80],double:[76,88,76,88],box:[67,71,74,79,86],start:[60,64,67,72],click:[76],record:[72,76,79,84,91],end:[67,64,60,55],route:[72,79,84]};
  if(jingles[kind])jingles[kind].forEach((n,i)=>note(hz(n),hz(n),kind==='coin'?.15:.4,kind==='coin'?.127:.23,'sine',t+i*(kind==='coin'?.05:.092)));
  if(kind==='bike'||kind==='bell'){
   for(const delay of [0,.151]){note(1140,1133,.78,.219,'sine',t+delay);note(2390,2380,.58,.112,'sine',t+delay)}
  }
  if(kind==='bark'&&!prefs.mute&&prefs.fx){
   const idx=lastBark=(lastBark+1+Math.floor(Math.random()*3))%4;
   const out=ac.createStereoPanner?ac.createStereoPanner():fx;
   if(out!==fx){out.pan.value=clamp(pan,-1,1);out.connect(fx)}
   const phrase=[[196],[231,177],[178,217],[251]][idx];
   const reply=phrase.length>1?.21+.076*Math.random():0;
   phrase.forEach((freq,j)=>{
    const at=t+j*reply,rate=ac.sampleRate,variation=.934+.147*Math.random();
    const src=ac.createBufferSource(),len=[.249,.216,.26,.205][idx]+j*.016;
    // Cada voz se sintetiza una vez. El tono, la resonancia y la
    // separación entre llamadas varían con cada reproducción.
    if(!voices.has(freq)){
     const clip=ac.createBuffer(1,Math.ceil(rate*len),rate),data=clip.getChannelData(0);
     // Pulsos glotales ásperos y tres resonancias de garganta y hocico.
     const rand=noise.getChannelData(0),start=Math.floor(Math.random()*rate);
     let ph=0,grit=0,w=0;
     for(let k=0;k<data.length;k++){
      const a=k/data.length,e=rand[k+start];
      grit+=.033*(e-grit);w+=.29*(e-w);
      const rise=Math.sin(Math.min(1,a*(1.81+.22*j))*Math.PI);
      ph+=freq*(.894+.403*rise-.327*a+.69*grit+.046*Math.sin(93*a+idx))/rate;
      const angle=ph*6.2831853;
      const pulse=Math.sin(angle)+.604*Math.sin(angle*2+.15)+.495*Math.sin(angle*3+.71)+.353*Math.sin(angle*4+1.31)+.259*Math.sin(angle*5)+.15*Math.sin(angle*7);
      const env=Math.min(1,a*29)*Math.pow(1-a,1.17)*(.817+.151*Math.sin(angle*.43)+.061*Math.cos(109*a));
      data[k]=env*Math.tanh(pulse*(1.09-.44*a)+(1.72+2.4*a)*w+.41*e)
     }
     voices.set(freq,clip)
    }
    src.buffer=voices.get(freq);src.playbackRate.value=variation;
    for(const [pitch,end,q,level] of [[846,342,1.926,.922],[1815,917,1.74,.47],[3048,1735,1.83,.237]]){
     const filter=ac.createBiquadFilter(),amp=ac.createGain();
     filter.type='bandpass';filter.Q.value=q;filter.frequency.setValueAtTime(.76*pitch*variation,at);
     filter.frequency.exponentialRampToValueAtTime(1.136*pitch*variation,at+.027);
     filter.frequency.exponentialRampToValueAtTime(end*variation,at+len*.822);
     amp.gain.value=level;src.connect(filter);filter.connect(amp).connect(out)
    }
    if(out!==fx&&j===phrase.length-1)src.onended=()=>out.disconnect();
    src.start(at)
   });return reply
  }
  if(kind==='bark')return 0;
  if(kind==='pant')for(let i=0;i<4;i++)note(1510,925,.132,.31,'air',t+.168*i);
  if(kind==='splash'||kind==='hole'){
   note(164,66,.29,.46,'triangle');note(698,147,.351,.5,'air');
   if(kind==='splash'){
    note(4370,936,.691,.67,'air',t+.013);
    for(let i=0;i<6;i++)note(377+i*65,752+i*115,.086,.126,'sine',t+.05+i*.03)
   }
  }
  if(kind==='dove')for(let j=0;j<4;j++)note(860,2470,.159,.104,'air',t+j*.105);
  if(kind==='hen')for(let j=0;j<3;j++){
   note(535,357,.103,.101,'triangle',t+j*.116);note(975,431,.147,.13,'air',t+j*.116)
  }
  if(kind==='ball')for(let j=0;j<3;j++)note(148,73,.18,.117-j*.024,'sine',t+j*.21);
  if(kind==='boing'){note(172,884,.124,.265,'triangle');note(884,198,.29,.25,'triangle',t+.113)}
  if(kind==='caught')note(369,107,.319,.24,'triangle');
  if(kind==='jump')note(275,825,.309,.272,'triangle');
  if(kind==='slide')note(3740,201,.432,.419,'air');
  if(kind==='hit'){note(142,32,.407,.54,'triangle');note(1146,86,.512,.623,'air')}
  if(kind==='turbo'){note(300,6200,.977,.48,'air');note(150,880,.692,.234,'triangle')}
 }
 function sleep(){if(ac&&ac.state==='running')ac.suspend().catch(()=>{})}
 return {start,vol,cue,tick,sleep}
})();

