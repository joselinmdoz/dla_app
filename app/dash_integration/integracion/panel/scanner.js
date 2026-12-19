'use strict';
// Solo el valor alfanumérico del QR sale de este módulo. Nunca se navega a su contenido.
function scannerDLA({read,onStart}){
 const $=id=>document.getElementById(id);
 const video=$('live'),file=$('imageFile'),canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 let serial=0,pass=0,timer=0,limit=0;
 function report(text){$('scanState').textContent=text}
 function stop(message=''){
  ++serial;clearTimeout(timer);clearTimeout(limit);
  const stream=video.srcObject;video.srcObject=null;
  stream?.getTracks().forEach(t=>t.stop());
  $('camera').hidden=true;$('startScan').hidden=false;
  file.value='';pass=0;canvas.width=canvas.height=1;report(message)
 }
 function begin(){
  stop();onStart();
  if(typeof window.jsQR!=='function'){
   report('El lector local no está disponible. Introduce el código manualmente.');return 0
  }
  return serial
 }
 function decode(src,w,h,crop,maxSize){
  const width=crop?Math.min(w,h):w,height=crop?width:h;
  const ratio=Math.min(1,maxSize/Math.max(width,height));
  canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(src,(w-width)/2,(h-height)/2,width,height,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
  return window.jsQR(pixels.data,pixels.width,pixels.height,{inversionAttempts:'dontInvert'})?.data
 }
 function detected(text){
  if(!/^PRUEBA[A-HJ-NP-Z2-9]{26}$/.test(text)){
   stop('Este QR no corresponde a un cupón de prueba de DLA Dash.');return
  }
  stop('QR leído. Falta la validación del servidor.');read(text)
 }
 function sample(id){
  if(id!==serial)return;
  if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
   try{
    const text=decode(video,video.videoWidth,video.videoHeight,true,pass++%3?548:760);
    if(text){detected(text);return}
   }catch{stop('La cámara no pudo leer la imagen. Intenta con otra cámara o una foto.');return}
  }
  timer=setTimeout(()=>sample(id),174)
 }
 async function start(){
  const id=begin();if(!id)return;
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
   stop('La cámara necesita HTTPS o localhost y un navegador compatible. Puedes usar una imagen o escribir el código.');return
  }
  $('camera').hidden=false;$('startScan').hidden=true;
  $('camera').scrollIntoView({block:'nearest'});
  report('Permite el acceso a la cámara para leer el QR.');
  limit=setTimeout(()=>stop('Cámara cerrada por inactividad.'),90000);
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
   if(id!==serial){stream.getTracks().forEach(t=>t.stop());return}
   video.srcObject=stream;
   stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(id===serial)stop('Se interrumpió el acceso a la cámara.')});
   await video.play();if(id!==serial)return;
   report('Buscando el código…');sample(id)
  }catch(e){
   if(id===serial)stop(e.name==='NotAllowedError'?'Permiso de cámara denegado. Usa una imagen o escribe el código.':'No se pudo abrir la cámara. Cierra otras aplicaciones o introduce el código.')
  }
 }
 // Rechazar archivos enormes, animados o ajenos a los formatos admitidos antes de decodificar.
 function dimensions(bytes){
  const a=new DataView(bytes),signature=(i,n)=>String.fromCharCode(...new Uint8Array(bytes,i,n));
  if(a.byteLength<32)return;
  if(a.getUint32(0)===0x89504e47&&a.getUint32(4)===0x0d0a1a0a&&signature(12,4)==='IHDR'){
   for(let off=8;off+12<=a.byteLength;off+=12+a.getUint32(off)){
    if(signature(off+4,4)==='acTL')return;
    if(signature(off+4,4)==='IDAT')break
   }
   return ['image/png',a.getUint32(16),a.getUint32(20)]
  }
  if(a.getUint16(0)===0xffd8){
   let off=2;
   while(off+9<=a.byteLength&&a.getUint8(off++)===255){
    while(off+9<=a.byteLength&&a.getUint8(off)===255)off++;
    const kind=a.getUint8(off++),len=a.getUint16(off);
    if(len<2||kind===218||kind===217)return;
    if([192,193,194].includes(kind))return ['image/jpeg',a.getUint16(off+5),a.getUint16(off+3)];
    off+=len
   }
  }
  if(signature(0,4)==='RIFF'&&signature(8,4)==='WEBP'){
   if(signature(12,4)==='VP8X'&&!(a.getUint8(20)&2))return ['image/webp',1+(a.getUint32(24,true)&16777215),1+(a.getUint32(26,true)>>>8)];
   if(signature(12,4)==='VP8L'){const v=a.getUint32(21,true);return ['image/webp',1+(v&16383),1+((v>>>14)&16383)]}
   if(signature(12,4)==='VP8 ')return ['image/webp',a.getUint16(26,true)&16383,a.getUint16(28,true)&16383]
  }
 }
 async function image(){
  const src=file.files[0];if(!src)return;
  const id=begin();if(!id)return;
  let url;
  try{
   if(src.size>12*1024*1024)throw Error();
   const bytes=await src.arrayBuffer(),[type,w,h]=dimensions(bytes)||[];
   if(!type||w<48||h<48||w*h>18000000||Math.max(w,h)>8192)throw Error();
   if(id!==serial)return;
   const img=new Image();url=URL.createObjectURL(new Blob([bytes],{type}));img.src=url;
   await img.decode();
   if(id!==serial)return;
   const text=decode(img,img.naturalWidth,img.naturalHeight,false,1280)||decode(img,img.naturalWidth,img.naturalHeight,true,900);
   if(text)detected(text);else stop('No se pudo leer el QR. Prueba con una imagen nítida que incluya el margen blanco.')
  }catch{if(id===serial)stop('Elige una imagen PNG, JPG o WebP de hasta 12 MB y 18 megapíxeles.')}
  finally{if(url)URL.revokeObjectURL(url)}
 }
 $('startScan').onclick=start;
 $('stopScan').onclick=()=>stop();
 $('imageScan').onclick=()=>{stop();onStart();file.click()};
 file.addEventListener('change',image);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',()=>stop());
 return {stop}
}
