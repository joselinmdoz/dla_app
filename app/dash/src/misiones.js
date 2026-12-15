'use strict';
// Catálogo global. El identificador es estable aunque se reordene la oferta.
// R cuenta una carrera, T acumula entre partidas, D exige hacerlo con los dos héroes.
const missionCatalog=(()=>{
 const list=[];
 const add=(id,name,label,metric,target,scope,actor,pair=false)=>list.push({id,name,label,metric,target,scope,actor,pair});
 const R=(id,name,label,metric,target,actor=-1)=>add(id,name,label,metric,target,'run',actor);
 const T=(id,name,label,metric,target,actor=-1)=>add(id,name,label,metric,target,'total',actor);
 const D=(id,name,label,metric)=>add(id,name,label,metric,2,'total',-1,true);
 // Primer paseo. Se presentan las acciones antes de pedir combinaciones.
 R('h001','Hasta la esquina','Recorre 120 m','meters',120);
 T('h002','Suelto para la guagua','Recoge 30 monedas de la calle','coins',30);
 T('h003','¡Arriba, mi gente!','Salta 3 veces','jumps',3);
 T('h004','Pasito de casino','Cambia de carril 9 veces','lanes',9);
 T('h005','Por un pelito','Pasa agachado bajo un arco','gates',1);
 T('h006','Dame botella','Recoge una bicicleta','bikes',1);
 R('h007','Ni un rasguño','Supera 8 filas seguidas sin chocar','clean',8);
 R('h008','Medio minuto de fama','Sobrevive 30 segundos','seconds',30);
 T('h009','Cambio en el aire','Cambia de carril durante un salto','airLanes',1);
 T('h010','¿Qué trajo el paquete?','Abre 2 cajas misteriosas','boxes',2);
 T('h011','El oro me sigue','Consigue un imán','magnet',1);
 R('h012','Ni un kilo perdido','Recoge 25 monedas sin tropezar','coinChain',25);
 T('h013','Perdón, permiso','Supera 50 filas de obstáculos','dodges',50);
 T('h014','Desde el balcón','Sube a 3 rampas','ramps',3);
 T('h015','¡Hasta luego, Firulais!','Aguanta una bici hasta que se vaya el perro','dogs',1);
 R('h016','De aquí al Capitolio','Recorre 1.000 m','meters',1000);
 T('h017','Alcancía habanera','Suma 500 monedas, incluidas las de cajas','bank',500);
 T('h018','Por encima del tráfico','Salta 3 autos o motos','vehicles',3);
 T('h019','Con permiso del viento','Aterriza en otro carril en 3 saltos','sideLand',3);
 T('h020','Con la Jefa pegada','Sobrevive 2 s con La Jefa cerca','closeSeconds',2);
 D('h021','Socios del barrio','Recorre 450 m con cada personaje','pair450');
 R('h022','Puntos de reparto','Logra 15.000 puntos','score',15000);
 T('h023','¡Cuidado con el hueco!','Salta 5 baches','skipHole',5);
 T('h024','Con todos los hierros','Recoge 10 potenciadores','powers',10);

 // Se alternan metas de trayecto, precisión, exploración y recuperación.
 T('h025','La vuelta del parque','Pedalea 1.000 m','bikeMeters',1000);
 R('h026','Batido mixto','Usa 3 tipos de potenciador','kinds',3);
 T('h027','Envío certificado','Abre 5 cajas misteriosas','boxes',5);
 T('h028','Correcalles','Cruza desde un extremo al otro de un salto','cross',1);
 T('h029','Arriba y abajo','Deslízate tras aterrizar 5 veces en menos de 2 s','jumpSlide',5);
 R('h030','La libreta de Nico','Recoge 120 monedas con Nico','coins',120,0);
 T('h031','Mensajero en dos ruedas','Abre una caja mientras vas en bici','bikeBox',1);
 T('h032','Me fui por el solar','Escapa de La Jefa 3 veces','escapes',3);
 T('h033','De punta a punta','Acumula 8.000 m','meters',8000);
 T('h034','Plumas al viento','Cambia de carril 12 veces en el aire con Kiko','airLanes',12,1);
 R('h035','Sin pedir prestado','Recorre 70 m seguidos sin tocar monedas','dryMeters',70);
 T('h036','¡Tremenda vista!','Recoge 70 monedas sobre las rampas','highCoins',70);
 T('h037','Cógelas volando','Recoge 80 monedas en el aire','airCoins',80);
 T('h038','Paseo dominical','Recoge 5 bicicletas','bikes',5);
 R('h039','La calle es mía','Supera 30 filas seguidas sin chocar','clean',30);
 T('h040','Se fue la guagua','Activa 4 turbos','turbo',4);
 T('h041','El salto del solar','Salta de una rampa y aterriza en otro carril','rampLand',1);
 T('h042','La acera de enfrente','Avanza 900 m por el carril izquierdo','left',900);
 R('h043','Ni salto ni brinco','Supera 3 filas seguidas sin saltar','noJump',3);
 T('h044','Entre almendrones','Salta 10 autos clásicos','cars',10);
 T('h045','El inspector de obras','Pisa 10 baches y sigue corriendo','holes',10);
 T('h046','El sombrero de Kiko','Pasa 10 arcos agachado con Kiko','gates',10,1);
 R('h047','Dos kilómetros de son','Recorre 2.000 m','meters',2000);
 T('h048','Un poco de todo','Recoge 3 escudos, 3 imanes y 3 dobles','trios',3);

 // Los encargos encadenados y las rachas ahora requieren más control.
 T('h049','¿Y la gasolina?','Salta 15 motocicletas','motos',15);
 T('h050','Saca la cabeza','Salta 12 veces en los 2 s tras deslizarte','slideJump',12);
 T('h051','El perro del vecino','Escapa de Firulais 10 veces','dogs',10);
 T('h052','Premio al esfuerzo','Suma 300.000 puntos','score',300000);
 T('h053','Todo por el centro','Recoge 250 monedas en el carril central','midCoins',250);
 D('h054','Dos ruedas, dos socios','Escapa de Firulais con ambos personajes','pairDog');
 R('h055','Compay, qué apuro','Corre 90 s con Nico','seconds',90,0);
 T('h056','Con la gorra apretada','Salta 12 vallas','fences',12);
 T('h057','Correo aéreo','Abre 3 cajas en pleno salto','airBox',3);
 R('h058','La vuelta sin ayudas','Termina con 250 m o más sin tomar potenciadores','pureFinish',1);
 T('h059','El imán del barrio','Recoge 180 monedas con el imán activo','magnetCoins',180);
 T('h060','Cartero de confianza','Atraviesa 12 arcos sobre la bici','bikeGate',12);
 T('h061','Aterrizaje de lujo','Acaba un salto en una rampa 8 veces','landHigh',8);
 T('h062','Tremenda remontada','Recorre 500 m tras dejar atrás a La Jefa','afterEscape',500);
 R('h063','Salsa con timba','Completa 10 saltos y 10 deslizamientos','steps',10);
 T('h064','El paseo del Prado','Suma 18.000 m','meters',18000);
 T('h065','Por la sombrita','Avanza 600 m agachado','slideMeters',600);
 T('h066','Alas de oro','Recoge 90 monedas en el aire con Kiko','airCoins',90,1);
 R('h067','Escuela de choferes','Salta 5 vehículos en una partida','vehicles',5);
 T('h068','Cuesta arriba','Usa 20 rampas','ramps',20);
 D('h069','Dos mejores marcas','Supera tu récord personal de puntos o haz 1.800 m con cada héroe','pairRecord');
 T('h070','Dos por uno','Recoge 200 monedas con puntos dobles','doubleCoins',200);
 T('h071','El perro y la patrona','Despista a La Jefa en bici y luego a Firulais','both',1);
 R('h072','Todo un caballero','Recoge 120 monedas seguidas sin tropezar','coinChain',120);

 // Primeros desafíos largos. Ninguna meta exige equipos o escenarios futuros.
 T('h073','A ras del piso','Recoge 100 monedas agachado','slideCoins',100);
 T('h074','La ruta de los portales','Pasa agachado bajo 50 arcos','gates',50);
 R('h075','De parque en parque','Recorre 3.000 m','meters',3000);
 T('h076','Frenazo de película','Acelera la caída con un gesto hacia abajo 30 veces','drops',30);
 T('h077','La parranda de Nico','Escapa de La Jefa 8 veces con Nico','escapes',8,0);
 T('h078','Turno de madrugada','Acumula 12 minutos de carrera (720 s)','seconds',720);
 T('h079','El bicitaxi volador','Salta 50 veces con bicicleta','bikeJump',50);
 T('h080','Se rompió la alcancía','Recoge 1.500 monedas en el carril derecho','rightCoins',1500);
 R('h081','Silencio en la bodega','Supera 4 filas seguidas sin tocar monedas','noCoinRows',4);
 T('h082','Patrones de costura','Cambia de carril 40 veces agachado','slideLane',40);
 D('h083','Amigos del Malecón','Llega a 1.500 m con cada personaje','pair1500');
 T('h084','A prueba de agua','Pisa 20 baches inundados y sigue corriendo','wet',20);
 T('h085','Resorte en los zapatos','Salta 50 barriles','barrels',50);
 R('h086','Cuba suena','Sobrevive 180 segundos','seconds',180);
 T('h087','El dueño de la ruta','Recorre 1.200 m por encima de las rampas','highMeters',1200);
 T('h088','La pluma dorada','Abre 18 cajas con Kiko','boxes',18,1);
 T('h089','Que ladre el coro','Escapa 5 veces de Firulais sin tropezar en la bici','cleanDog',5);
 R('h090','¡Qué clase de ritmo!','Supera 60 filas sin chocar','clean',60);
 T('h091','El rey del zigzag','Haz 250 cambios de carril sobre la bici','bikeLane',250);
 T('h092','Vuelta a la manzana','Acumula 35.000 m','meters',35000);
 R('h093','La esquina caliente','Sobrevive a dos persecuciones cercanas de La Jefa','escapes',2);
 T('h094','Sin perder la gorra','Salta 16 vehículos en bicicleta','bikeVehicle',16);
 T('h095','Con el cielo de techo','Acumula 3.000 m en el aire','airMeters',3000);
 D('h096','Café para dos','Abre 3 cajas en una carrera con cada personaje','pairBoxes');

 // Rutas largas y especialidades de cada personaje.
 R('h097','El paquete completo','Recoge los 5 tipos de potenciador','kinds',5);
 T('h098','¡Sigan pasando!','Supera 800 filas de obstáculos','dodges',800);
 T('h099','Licencia de vuelo','Salta entre carriles desde rampas 15 veces','rampLand',15);
 T('h100','¡Cien y contando!','Salta 100 baches','skipHole',100);
 D('h101','Los dos en la pista','Supera 40 filas sin chocar con cada héroe','pairClean');
 R('h102','La rueda de la fortuna','Recoge 250 monedas en bicicleta','bikeCoins',250);
 T('h103','Durmiendo en el portal','Corre 80 s con La Jefa cerca','closeSeconds',80);
 T('h104','Nico, el equilibrista','Pedalea 5.000 m con Nico','bikeMeters',5000,0);
 R('h105','De todo un poco','Salta una moto, un auto y un bache','tripleJump',3);
 T('h106','Turbo en la calle','Recorre 3.000 m con turbo','turboMeters',3000);
 T('h107','Mi gente de la cuadra','Completa 16 carreras de al menos 650 m','finish650',16);
 R('h108','Cinco vueltas al parque','Recorre 5.000 m','meters',5000);
 T('h109','Reparto especial','Abre 15 cajas en bicicleta','bikeBox',15);
 T('h110','Un kilo en cada mano','Recoge 650 monedas en cada carril','balancedCoins',650);
 R('h111','El son de la calle','Logra 500.000 puntos','score',500000);
 T('h112','Pluma motorizada','Salta 35 motos con Kiko','motos',35,1);
 T('h113','Súbeme en la loma','Sube a 15 rampas en bicicleta','bikeRamp',15);
 D('h114','Un dúo de récord','Supera tu marca personal de distancia o haz 2.500 m con cada héroe','pairDistance');
 T('h115','Como un avión','Salta 100 vehículos','vehicles',100);
 T('h116','El perro del solar','Escapa de Firulais 25 veces','dogs',25);
 R('h117','Tumbao de campeón','Supera 100 filas seguidas sin chocar','clean',100);
 T('h118','Paquete con lazo','Salta 20 veces con el escudo activo','shieldJump',20);
 T('h119','Media maratón y pico','Acumula 55.000 m','meters',55000);
 R('h120','El conde del asfalto','Recoge 600 monedas de la calle','coins',600);

 // Metas de dominio. Las pruebas técnicas se intercalan con proyectos acumulativos.
 T('h121','Que siga la función','Escapa 12 veces de La Jefa y corre 100 m más','rebound',12);
 T('h122','Le sobra calle','Recoge 2.500 monedas con Nico','coins',2500,0);
 R('h123','Pista de aterrizaje','Sube a 7 rampas','ramps',7);
 T('h124','Pies para qué los quiero','Recorre 12.000 m en bicicleta','bikeMeters',12000);
 T('h125','Timbal de oro','Recoge 500 monedas sobre las rampas','highCoins',500);
 D('h126','Entre ruedas y plumas','Salta 5 vehículos en una carrera con cada héroe','pairCars');
 T('h127','El cartero veloz','Reúne 10 escudos, 10 imanes y 10 dobles','trios',10);
 T('h128','La Jefa no se rinde','Deja a La Jefa atrás 25 veces','escapes',25);
 R('h129','De sol a sol','Sobrevive 300 segundos','seconds',300);
 T('h130','La cuesta de Kiko','Cambia de carril al saltar de rampa 12 veces con Kiko','rampLand',12,1);
 T('h131','Le puse alas al barrio','Cambia 300 veces de carril en el aire','airLanes',300);
 R('h132','Al son del timbre','Deja atrás a Firulais 3 veces','dogs',3);
 T('h133','De un barrio a otro','Acumula 80.000 m','meters',80000);
 T('h134','Juntos pero no revueltos','Despista a La Jefa en bici y luego al perro 6 veces','both',6);
 R('h135','¡Hoy cobro yo!','Recoge 350 monedas sin tropezar','coinChain',350);
 T('h136','Si no hay puente, salto','Cruza toda la calle de un salto 80 veces','cross',80);
 T('h137','Mensajero del mes','Abre 100 cajas misteriosas','boxes',100);
 D('h138','De visita por el Vedado','Aguanta 135 s en una carrera con cada héroe','pairTime');
 T('h139','Pedaleando bajo palcos','Pasa bajo 65 arcos sobre la bici','bikeGate',65);
 T('h140','Maestro del casino','Completa 200 parejas de salto y deslizamiento','steps',200);
 R('h141','La vuelta de la bahía','Recorre 6.000 m','meters',6000);
 T('h142','Turno de noche','Termina 24 carreras de 1.000 m como mínimo','finish1000',24);
 T('h143','Conductor del año','Recoge 4.000 monedas en bicicleta','bikeCoins',4000);
 R('h144','El barrio te saluda','Supera 140 filas sin chocar','clean',140);
 T('h145','La maratón de Nico','Acumula 42.195 m con Nico','meters',42195,0);
 T('h146','Ciclista de oro','Escapa de Firulais 30 veces sin tropezar en la bici','cleanDog',30);
 D('h147','Kilómetros de amistad','Llega a 3.500 m con ambos héroes','pair3500');

 // Después de ×50 también quedan objetivos para los jugadores de largo recorrido.
 T('h148','Matiné en el Malecón','Corre durante 1.800 s con Kiko','seconds',1800,1);
 T('h149','La banda del asfalto','Salta 300 autos, motos o baches','traffic',300);
 R('h150','Cadena de reparto','Abre 10 cajas misteriosas','boxes',10);
 T('h151','Dos ruedas y un sueño','Consigue 60 bicicletas','bikes',60);
 T('h152','Una de cal y otra de arena','Suma 150 saltos con deslizamiento al aterrizar','jumpSlide',150);
 R('h153','Mirador de La Habana','Recoge 80 monedas de las rampas','highCoins',80);
 T('h154','El vuelo del zunzún','Recoge 2.500 monedas en pleno salto','airCoins',2500);
 T('h155','Con tinta de oro','Acumula 25 millones de puntos','score',25000000);
 D('h156','Dos que no se rinden','Escapa de La Jefa 2 veces por carrera con cada héroe','pairEscape');
 T('h157','Recorriendo los portales','Pasa bajo 500 arcos','gates',500);
 T('h158','La bicicleta del barrio','Pedalea 30.000 m','bikeMeters',30000);
 R('h159','El rey de la pista','Logra 2 millones de puntos','score',2000000);
 T('h160','Calle arriba, calle abajo','Usa 200 rampas','ramps',200);
 T('h161','Toda la cuadra aplaude','Aterriza en otro carril tras 350 saltos','sideLand',350);
 R('h162','Vuelta de honor','Sobrevive 330 segundos','seconds',330);
 T('h163','El cielo de La Habana','Recorre 12.000 m en pleno salto','airMeters',12000);
 T('h164','Entrega a domicilio','Reúne 175 cajas misteriosas','boxes',175);
 R('h165','Con rumbo al faro','Recorre 8.000 m','meters',8000);
 T('h166','Embajador del barrio','Supera 5.000 filas de obstáculos','dodges',5000);
 T('h167','Tesoro de la ciudad','Recoge 30.000 monedas de la calle','coins',30000);
 T('h168','La Habana en el corazón','Suma 200.000 m','meters',200000);
 // Cada fila añade una familia con tres variantes. Las claves y el orden son persistentes.
 const expeditions=[
  ['cleanBike','Pedales de seda','Esquiva # filas consecutivas en bici sin chocar','R',10,18,25],
  ['landingCoins','Monedas al aterrizar','Atrapa # monedas en los 0,6 s siguientes a un aterrizaje','T',65,180,400],
  ['noBrake','Sin freno de mano','Recorre # m seguidos sin tropezar ni pisar baches','R',1400,2600,4600],
  ['dogAir','Perro sin alas','Recoge # monedas en el aire con Firulais detrás','T',100,250,500],
  ['jumpGate','De arriba abajo','Pasa # arcos justo después de aterrizar (2 s)','R',4,8,13],
  ['rainCheck','Lavado exprés','Recoge # monedas mientras te frena un bache','T',12,30,65],
  ['gateChain','A ras del suelo','Cruza # arcos seguidos sin chocar','R',7,15,24],
  ['doubleAir','El doble de alto','Recoge # monedas en el aire con doble puntuación','T',50,120,240],
  ['rampBox','Correo aéreo','Consigue # cajas en la ruta elevada','R',4,8,14],
  ['lateRows','Turno de noche','Supera # filas después del primer minuto','T',225,650,1400],
  ['shieldCoins','Burbuja de oro','Atrapa # monedas con escudo','R',40,80,140],
  ['boxEscape','Entrega urgente','Recoge # cajas antes de 300 m tras escapar de La Jefa','T',3,8,16],
  ['quietRows','A puro pulso','Supera # filas sin escudo ni turbo','R',85,150,245],
  ['sideAir','Alas prestadas','Cambia de carril en el aire # veces sobre la bici','T',40,90,185],
  ['bikeGate','Agacha la gorra','Pasa bajo # arcos en bicicleta','R',5,9,14],
  ['lateBoxes','Último reparto','Consigue # cajas después de los primeros 90 s','T',24,65,125],
  ['midair','Cabeza en las nubes','Pasa # segundos en el aire en una carrera','R',25,48,70],
  ['closeCoins','Que firme la Jefa','Atrapa # monedas con La Jefa pisándote los talones','T',50,140,340],
  ['exactLane','Por el centro','Supera # filas a menos de 20 cm del eje de tu carril','R',70,140,240],
  ['magnetSlide','Aspiradora exprés','Recoge # monedas al deslizarte con imán','T',45,125,250],
  ['traffic','Salto de tráfico','Salta # coches, motos o baches','R',7,15,26],
  ['cleanDog','Firulais pide tregua','Completa # persecuciones de Firulais sin tropezar','T',12,35,65],
  ['highCoins','Por las azoteas','Atrapa # monedas en rampas y plataformas','R',80,160,240],
  ['quickSwitch','Ahora me ves','Cambia de carril # veces a menos de 1 s del cambio anterior','T',480,1400,3000],
  ['escapeRun','Otra vez tú','Escapa de La Jefa # veces en una carrera','R',2,4,6],
  ['afterGate','Peaje pagado','Atrapa # monedas en el segundo siguiente a un arco','T',175,450,900],
  ['balanceRun','Cuba de lado a lado','Ensarta # monedas por carril','R',85,190,315],
  ['stunt','Con mucho estilo','Aterriza # veces en otro carril y recoge una moneda antes de 1 s','T',80,210,420],
  ['bikeBox','Cesta llena','Consigue # cajas en bicicleta','R',4,7,11],
  ['rainOrShine','Secando zapatillas','Salta # baches en bici','T',12,32,65],
  ['skill','La liga del barrio','Alcanza # puntos de habilidad sin multiplicador','R',11000,20000,32000],
  ['doubleRows','Doble jornada','Supera # filas con doble puntuación','T',150,380,850],
  ['clean','Sin un rasguño','Encadena # filas sin choques','R',100,175,270],
  ['rampLand','Del tejado a la acera','Aterriza # veces en otro carril desde una rampa','T',40,90,180],
  ['seconds','El último en dormir','Sobrevive # segundos','R',200,280,370],
  ['dogRows','Mensajero del mes','Esquiva # filas en bici','T',430,1150,2600],
  ['coinChain','Oro sin pausa','Recoge # monedas sin perder la racha','R',420,770,1200],
  ['boxes','Operación almacén','Reúne # cajas jugando','T',100,225,400],
  ['meters','Kilómetro a kilómetro','Recorre # m en una carrera','R',7000,10000,14000],
  ['dodges','Leyenda de la isla','Supera # filas de obstáculos','T',3500,7000,12000]
 ];
 for(let round=0;round<3;round++)for(const [metric,name,phrase,scope,...steps] of expeditions){
  const target=steps[round];
  (scope==='R'?R:T)('c'+(list.length+1),name+' '+['I','II','III'][round],phrase.replace('#',target),metric,target)
 }
 return list;
})();
const missionIndex=new Map(missionCatalog.map(m=>[m.id,m]));
// Tres series independientes, con un objetivo que cambia al superarlo.
function recurring(id){
 if(typeof id!=='string'||!/^m[0-2]-[1-9]\d{0,8}$/.test(id))return;
 const slot=+id[1],round=Number(id.slice(3));
 const ladder=[[168,170,180,184,200,198,202],[169,175,177,183,191,195,199],[190,194,196,172,188,192,206]][slot];
 const m=missionCatalog[ladder[(round+slot*3-1)%ladder.length]];
 const target=Math.ceil(m.target*(1+((round*17+slot*11)%13)/20));
 return {...m,id,target,label:m.label.replace(String(m.target),target+''),name:'Maestría '+(slot+1)+' · '+m.name.slice(0,-2)+' · '+round,recurring:true}
}
const missionById=id=>missionIndex.get(id)||recurring(id);
