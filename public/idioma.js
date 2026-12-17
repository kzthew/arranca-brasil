/* Idiomas: português (padrão), inglês e espanhol. T('texto em português') devolve o texto no idioma escolhido. */
const IDIOMAS=['pt','en','es'];
let LANG=(()=>{try{const s=localStorage.getItem('abr_lang');if(IDIOMAS.includes(s))return s}catch(e){}
  const n=(navigator.language||'pt').slice(0,2);return n==='es'?'es':n==='pt'?'pt':'en'})();
const D={
'Crie sua conta para não perder os carros e o dinheiro':['Create an account so you never lose your cars and money','Crea tu cuenta para no perder tus autos ni tu dinero'],
'Escolha seu nome de piloto':['Choose your driver name','Elige tu nombre de piloto'],
'ENTRAR':['LOG IN','ENTRAR'],'CRIAR CONTA':['CREATE ACCOUNT','CREAR CUENTA'],'COMEÇAR':['START','EMPEZAR'],
'Conectando…':['Connecting…','Conectando…'],
'Nome de piloto':['Driver name','Nombre de piloto'],'Senha (6 ou mais)':['Password (6 or more)','Contraseña (6 o más)'],
'Opções':['Options','Opciones'],'OPÇÕES':['OPTIONS','OPCIONES'],'Veículo':['Vehicle','Vehículo'],'Tunar':['Tune','Tunear'],
'Criar sala':['Create room','Crear sala'],'Entrar':['Join','Entrar'],'CÓDIGO':['CODE','CÓDIGO'],
'Sair da conta':['Log out','Cerrar sesión'],'FECHAR':['CLOSE','CERRAR'],'Idioma':['Language','Idioma'],
'Teclado: segure ↑ para acelerar até a largada, ESPAÇO larga e passa marcha, N solta o nitro. O dinheiro é só do jogo.':['Keyboard: hold ↑ to accelerate until the launch, SPACE launches and shifts gears, N fires the nitro. Money exists only in the game.','Teclado: mantén ↑ para acelerar hasta la salida, ESPACIO arranca y cambia de marcha, N activa el nitro. El dinero es solo del juego.'],
'Fusca:':['Beetle:','Beetle:'],'de soujagah,':['by soujagah,','de soujagah,'],', adaptado (rodas, texturas e vidros).':[', adapted (wheels, textures and windows).',', adaptado (ruedas, texturas y vidrios).'],
'OFICINA':['GARAGE','TALLER'],'Visual':['Looks','Estilo'],'Corrida':['Race','Carrera'],
'Cor da lataria':['Body color','Color de la carrocería'],'Outra cor':['Custom color','Otro color'],'Roda':['Wheels','Ruedas'],'Aerofólio':['Spoiler','Alerón'],'Cor do aerofólio':['Spoiler color','Color del alerón'],'Neon':['Neon','Neón'],
'Opcional: modelo .obj (e textura .png). Só você vê.':['Optional: .obj model (and .png texture). Only you can see it.','Opcional: modelo .obj (y textura .png). Solo tú lo ves.'],
'Valor da aposta (R$)':['Bet amount (R$)','Valor de la apuesta (R$)'],'Aposta definida pelo dono da sala (R$)':['Bet set by the room owner (R$)','Apuesta definida por el dueño de la sala (R$)'],
'1.500 metros (Maldade)':['1,500 meters (Nasty)','1.500 metros (Maldad)'],'3.000 metros':['3,000 meters','3.000 metros'],'♪ Minha música (do seu aparelho)':['♪ My music (from your device)','♪ Mi música (de tu dispositivo)'],'Voltar à música padrão':['Back to default music','Volver a la música predeterminada'],'Música de':['Music by','Música de'],'Arquivo grande demais (máximo 60 MB).':['File too large (60 MB max).','Archivo demasiado grande (máximo 60 MB).'],
'Escapamento esportivo':['Sport exhaust','Escape deportivo'],'Suspensão esportiva':['Sport suspension','Suspensión deportiva'],'Diferencial autoblocante':['Limited-slip differential','Diferencial autoblocante'],'Intercooler':['Intercooler','Intercooler'],
'+5% de potência por nível':['+5% power per level','+5% de potencia por nivel'],'Mais aderência e menos patinagem':['More grip, less wheelspin','Más agarre y menos patinaje'],'Mais tração nas rodas':['More traction','Más tracción'],'Turbo responde melhor e esquenta menos':['Turbo responds faster and runs cooler','El turbo responde mejor y se calienta menos'],
'Acabamento: {x}':['Finish: {x}','Acabado: {x}'],'Altura: {x}':['Ride height: {x}','Altura: {x}'],'Faróis: {x}':['Headlights: {x}','Faros: {x}'],'Chamas no escape: {x}':['Exhaust flames: {x}','Llamas en el escape: {x}'],
'Brilhante':['Glossy','Brillante'],'Fosco':['Matte','Mate'],'Metálico':['Metallic','Metálico'],'Perolado':['Pearl','Perlado'],'Cromado':['Chrome','Cromado'],'Original':['Stock','Original'],'Rebaixado':['Lowered','Rebajado'],'Bem baixo':['Very low','Muy bajo'],'Rastejando':['Slammed','A ras del suelo'],
'Branco':['White','Blanco'],'Azul gelo':['Ice blue','Azul hielo'],'Amarelo':['Yellow','Amarillo'],'Vermelho':['Red','Rojo'],'Verde':['Green','Verde'],'Roxo':['Purple','Morado'],'Sem chamas':['No flames','Sin llamas'],'Laranja':['Orange','Naranja'],'Azul':['Blue','Azul'],
'♪ Tribo da Periferia: {s}':['♪ Tribo da Periferia: {s}','♪ Tribo da Periferia: {s}'],'Faixa não incluída nesta versão.':['Track not included in this version.','Pista no incluida en esta versión.'],'Online':['Online','En línea'],'Cancelar busca':['Cancel search','Cancelar búsqueda'],'Procurando adversário…':['Looking for an opponent…','Buscando rival…'],'Busca cancelada.':['Search cancelled.','Búsqueda cancelada.'],'Nada':['None','Nada'],'Tudo':['All in','Todo'],'Distância':['Distance','Distancia'],'201 metros':['201 meters','201 metros'],'402 metros':['402 meters','402 metros'],
'CORRER':['RACE','CORRER'],'REVANCHE / OFICINA':['REMATCH / GARAGE','REVANCHA / TALLER'],'ACELERAR':['GAS','ACELERAR'],'LARGAR':['LAUNCH','ARRANCAR'],'MARCHA':['SHIFT','CAMBIO'],
'Acelerar':['Accelerate','Acelerar'],'Largar e trocar de marcha':['Launch and shift gears','Arrancar y cambiar de marcha'],'Ligar ou desligar a música':['Turn the music on or off','Activar o desactivar la música'],
'♪ Música: {s}':['♪ Music: {s}','♪ Música: {s}'],'ligada':['on','activada'],'desligada':['off','desactivada'],
'Escolha um arquivo .obj':['Choose an .obj file','Elige un archivo .obj'],'Modelo carregado!':['Model loaded!','¡Modelo cargado!'],'Modelo inválido ou pesado demais':['Invalid or too heavy model','Modelo inválido o demasiado pesado'],
'Este jogo precisa do servidor: rode "node servidor.js" e abra o endereço que ele mostrar.':['This game needs the server: run "node servidor.js" and open the address it shows.','Este juego necesita el servidor: ejecuta "node servidor.js" y abre la dirección que muestre.'],
'Sem conexão com o servidor. Tentando de novo…':['No connection to the server. Trying again…','Sin conexión con el servidor. Reintentando…'],
'Sua conta entrou em outro aparelho.':['Your account was opened on another device.','Tu cuenta se abrió en otro dispositivo.'],
'Nome: 3 a 14 letras ou números, sem espaço.':['Name: 3 to 14 letters or numbers, no spaces.','Nombre: de 3 a 14 letras o números, sin espacios.'],
'A senha precisa de pelo menos 6 caracteres.':['The password needs at least 6 characters.','La contraseña necesita al menos 6 caracteres.'],
'Esse nome já existe.':['That name already exists.','Ese nombre ya existe.'],'Muitas tentativas. Espere um minuto.':['Too many attempts. Wait a minute.','Demasiados intentos. Espera un minuto.'],
'Nome ou senha errados.':['Wrong name or password.','Nombre o contraseña incorrectos.'],
'O servidor perdeu os dados. Entre com nome e senha para recuperar.':['The server lost its data. Log in with your name and password to recover.','El servidor perdió los datos. Entra con tu nombre y contraseña para recuperar.'],
'Dinheiro insuficiente.':['Not enough money.','Dinero insuficiente.'],'Sala não encontrada. Confira o código.':['Room not found. Check the code.','Sala no encontrada. Revisa el código.'],
'Essa sala está cheia.':['That room is full.','Esa sala está llena.'],'Você não tem esse valor para apostar.':["You don't have that much to bet.",'No tienes ese valor para apostar.'],
'Valor de aposta inválido.':['Invalid bet amount.','Valor de apuesta inválido.'],
'Não deu para salvar na nuvem; salvo só neste aparelho.':["Couldn't save to the cloud; saved only on this device.",'No se pudo guardar en la nube; guardado solo en este dispositivo.'],
'Carregando seu progresso…':['Loading your progress…','Cargando tu progreso…'],
'Não consegui ler o progresso salvo. Recarregue a página antes de jogar.':["Couldn't read your saved progress. Reload the page before playing.",'No pude leer tu progreso guardado. Recarga la página antes de jugar.'],
'O progresso fica salvo na sua conta do Claude.':['Your progress is saved to your Claude account.','Tu progreso se guarda en tu cuenta de Claude.'],
'Sem acesso à nuvem: o progresso fica só neste aparelho.':['No cloud access: progress stays only on this device.','Sin acceso a la nube: el progreso queda solo en este dispositivo.'],
'Salas online não disponíveis para você neste link (veja quem pode jogar). Dá para correr com a CPU.':['Online rooms are not available to you on this link (check who can play). You can still race the CPU.','Las salas en línea no están disponibles para ti en este enlace (revisa quién puede jugar). Puedes correr contra la CPU.'],
'A conexão com a sala caiu.':['The room connection dropped.','Se cayó la conexión con la sala.'],'Não deu para abrir a sala. Tente de novo.':["Couldn't open the room. Try again.",'No se pudo abrir la sala. Inténtalo de nuevo.'],
'O rival saiu da sala.':['The rival left the room.','El rival salió de la sala.'],
'SALA':['ROOM','SALA'],'VEÍCULO':['VEHICLE','VEHÍCULO'],'TUNAR':['TUNE','TUNEAR'],'VISUAL':['LOOKS','ESTILO'],'CORRIDA':['RACE','CARRERA'],
'EM USO':['IN USE','EN USO'],'SEU':['OWNED','TUYO'],'Potência':['Power','Potencia'],'Leveza':['Lightness','Ligereza'],'Aderência':['Grip','Agarre'],'traseira':['rear','trasera'],'dianteira':['front','delantera'],
'COMPRAR POR {v}':['BUY FOR {v}','COMPRAR POR {v}'],'FALTAM {v}':['{v} SHORT','FALTAN {v}'],'Compre este carro para tunar.':['Buy this car to tune it.','Compra este auto para tunearlo.'],'MÁXIMO':['MAX','MÁXIMO'],
'Motor (preparação)':['Engine (tuned)','Motor (preparado)'],'Pneu de arrancada':['Drag tires','Llantas de arrancada'],'Câmbio forjado':['Forged gearbox','Caja forjada'],'Alívio de peso':['Weight reduction','Reducción de peso'],
'+18% de potência por nível':['+18% power per level','+18% de potencia por nivel'],'Mais empurrão depois de cada troca':['More push after each shift','Más empuje tras cada cambio'],'Mais aderência na largada':['More grip at launch','Más agarre en la salida'],
'Trocas de marcha mais rápidas':['Faster gear shifts','Cambios de marcha más rápidos'],'6% mais leve por nível':['6% lighter per level','6% más ligero por nivel'],'Impulso extra no botão N':['Extra boost with the N button','Impulso extra con el botón N'],
'prata':['silver','plata'],'dourada':['gold','dorada'],'preta':['black','negra'],'cobre':['copper','cobre'],'vermelha':['red','roja'],'branca':['white','blanca'],'azul':['blue','azul'],
'nenhum':['none','ninguno'],'aerofólio':['spoiler','alerón'],'GT alto':['tall GT','GT alto'],'pato':['ducktail','ducktail'],'biplano':['biplane','biplano'],
'cor do carro':['body color','color del auto'],'carbono':['carbon','carbono'],
'não':['no','no'],'rosa':['pink','rosa'],'verde':['green','verde'],'amarelo':['yellow','amarillo'],'vermelho':['red','rojo'],'branco':['white','blanco'],'roxo':['purple','morado'],
'Roda: {x}':['Wheels: {x}','Ruedas: {x}'],'Aerofólio: {x}':['Spoiler: {x}','Alerón: {x}'],'Cor do aerofólio: {x}':['Spoiler color: {x}','Color del alerón: {x}'],'Neon: {x}':['Neon: {x}','Neón: {x}'],
'Passe o código para seu amigo':['Share the code with your friend','Pasa el código a tu amigo'],'PRONTO':['READY','LISTO'],'na oficina':['in the garage','en el taller'],
'{n} · {c} · tem {v} · {s}':['{n} · {c} · has {v} · {s}','{n} · {c} · tiene {v} · {s}'],'Sair da sala':['Leave room','Salir de la sala'],
'CORRER COM A CPU':['RACE THE CPU','CORRER CONTRA LA CPU'],'ESPERANDO O RIVAL…':['WAITING FOR THE RIVAL…','ESPERANDO AL RIVAL…'],'SEM DINHEIRO PARA ESSA APOSTA':['NOT ENOUGH MONEY FOR THIS BET','SIN DINERO PARA ESTA APUESTA'],
'ACEITAR {v} E CORRER':['ACCEPT {v} AND RACE','ACEPTAR {v} Y CORRER'],'ESTOU PRONTO':["I'M READY",'ESTOY LISTO'],'O código tem 5 letras/números.':['The code has 5 letters/numbers.','El código tiene 5 letras/números.'],
'V':['W','G'],'D':['L','P'],
'QUEIMOU A LARGADA!':['FALSE START!','¡SALIDA EN FALSO!'],'NÃO COMPLETOU':['DID NOT FINISH','NO TERMINÓ'],'CHEGOU!':['FINISH!','¡META!'],
'LARGADA PERFEITA!':['PERFECT LAUNCH!','¡SALIDA PERFECTA!'],'PATINOU!':['WHEELSPIN!','¡PATINÓ!'],'AFOGOU!':['BOGGED DOWN!','¡SE AHOGÓ!'],
'RUIM':['BAD','MALA'],'MÉDIA':['OK','MEDIA'],'EXCELENTE':['EXCELLENT','EXCELENTE'],'ESTOUROU O MOTOR!':['ENGINE BLOWN!','¡EL MOTOR EXPLOTÓ!'],
'VAI!':['GO!','¡YA!'],'Marcha':['Gear','Marcha'],'Aposta de {v}':['Bet: {v}','Apuesta de {v}'],'Faltam {n} m':['{n} m to go','Faltan {n} m'],
'Segure o acelerador até a faixa verde: o carro larga sozinho no VAI!':['Hold the gas to the green zone: the car launches by itself on GO!','Mantén el acelerador hasta la franja verde: ¡el auto arranca solo en YA!'],
'Segure o acelerador até a faixa verde':['Hold the gas up to the green zone','Mantén el acelerador hasta la franja verde'],'e o carro larga sozinho no VAI!':['and the car launches by itself on GO!','y el auto arranca solo en ¡YA!'],
'Toque no + com o ponteiro na faixa verde':['Tap + with the needle in the green zone','Toca + con la aguja en la franja verde'],
'VOCÊ GANHOU!':['YOU WON!','¡GANASTE!'],'PERDEU…':['YOU LOST…','PERDISTE…'],'EMPATE':['DRAW','EMPATE'],
'Reação (s)':['Reaction (s)','Reacción (s)'],'Tempo de pista (s)':['Track time (s)','Tiempo de pista (s)'],'Final (km/h)':['Final (km/h)','Final (km/h)'],'Queimou?':['False start?','¿Salida en falso?'],'SIM':['YES','SÍ'],
'{d} · saldo {v}':['{d} · balance {v}','{d} · saldo {v}'],
};
function T(s,v){let o=s;if(LANG!=='pt'&&D[s]){const i=LANG==='en'?0:1;o=D[s][i]}
  return v?o.replace(/\{(\w+)\}/g,(_,k)=>v[k]):o}
function aplicaIdioma(raiz){
  raiz=raiz||document.body;document.documentElement.lang=LANG==='pt'?'pt-BR':LANG;
  const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const p=n.parentNode&&n.parentNode.nodeName;if(p==='SCRIPT'||p==='STYLE')continue;
    if(n.__pt===undefined){const k=n.nodeValue.trim();if(!k||!D[k])continue;n.__pt=k}
    n.nodeValue=n.nodeValue.match(/^\s*/)[0]+T(n.__pt)+n.nodeValue.match(/\s*$/)[0]}
  for(const el of raiz.querySelectorAll('[placeholder],[aria-label]'))for(const a of ['placeholder','aria-label']){
    if(!el.hasAttribute(a))continue;const k='_pt_'+a;if(el[k]===undefined)el[k]=el.getAttribute(a);el.setAttribute(a,T(el[k]))}
}
