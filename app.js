/* Doodle Panic (voorheen Krabbel) — teken-en-raadspel voor whiteboard of papier + telefoon/iPad */
(() => {
'use strict';
const $ = (q, el = document) => el.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'krabbel-v1';

/* ---------- vaste gegevens ---------- */
const standaardTaal = navigator.language.toLowerCase().startsWith('nl') ? 'nl' : 'en';
const tr = (nl, en) => SET.taal === 'nl' ? nl : en;
const CATS = {
  ding:   {get naam(){return tr('Ding','Object')},            ic:'◆', c:['#FFE6B0','#FFC15C','#E07A1F']},
  dier:   {get naam(){return tr('Dier & persoon','Animal & person')},  ic:'●', c:['#FFC2D3','#FF5C8A','#B0164A']},
  doen:   {get naam(){return tr('Doen','Action')},            ic:'⚡', c:['#B8FFE8','#3EF0B8','#0E9C72']},
  plek:   {get naam(){return tr('Plek','Place')},            ic:'▲', c:['#CFE1FF','#5B9BFF','#2340B5']},
  pittig: {get naam(){return tr('Pittig','Tricky')},          ic:'✦', c:['#E6D3FF','#B07CFF','#5B2BC9']},
};
const ICON = {
  ding:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  dier:'<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.5" r="1.8"/><circle cx="14" cy="6.5" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><path d="M12 11.5c-3 0-5.5 3.5-5.5 6 0 1.6 1.3 2.5 2.8 2.5 1 0 1.7-.5 2.7-.5s1.7.5 2.7.5c1.5 0 2.8-.9 2.8-2.5 0-2.5-2.5-6-5.5-6z"/>',
  doen:'<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/>',
  plek:'<path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  pittig:'<path d="M12 22c-4 0-6.5-2.7-6.5-6.3 0-3.8 3-5.7 3.5-9.7 2 1.3 3 3.2 3 5 1-.8 1.6-2.2 1.6-3.6 2.9 1.9 4.9 4.9 4.9 8.3C18.5 19.3 16 22 12 22z"/>',
  iedereen:'<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8z"/>',
};
const BASIS = ['ding','dier','doen','plek','pittig'];
const TEAMKLEUR = [
  {c:['#FFD0DC','#FF5C8A','#A3123F'], tekst:'#FF8FB0'},
  {c:['#C8F1FF','#3FC8FF','#0B6FA8'], tekst:'#7FDBFF'},
  {c:['#EEFFC2','#B8F03A','#5E8A0B'], tekst:'#CFF57A', donker:true},
  {c:['#FFE3C2','#FF9A3D','#B0500B'], tekst:'#FFB877'},
  {c:['#E4DCFF','#8B7CFF','#4B2FC9'], tekst:'#B3A8FF'},
  {c:['#C9FFF4','#2DE0C0','#0B8A75'], tekst:'#7FF0DA', donker:true},
  {c:['#FFF6C2','#FFD93D','#B08A0B'], tekst:'#FFE680', donker:true},
  {c:['#FFFFFF','#C9C6E0','#6E6A90'], tekst:'#E6E4F5', donker:true},
  {c:['#FFD6FF','#E94CF5','#8A0FA0'], tekst:'#F49BFF'},
  {c:['#FFE2CC','#C9773D','#6E3510'], tekst:'#E0A577'},
];
const MAXTEAMS = 10;
const NAMEN = ['Team Ananas','Potloodpiraten','Stiftenvreters','De Krabbelaars','Kliederkoppen','Tekentijgers','Schetsheksen','Lijntjeslegendes','Gumgangsters','Krijtkanonnen'];
const NAMEN_EN = ['Team Pineapple','Pencil Pirates','Marker Munchers','Doodle Crew','Ink Blots','Tiger Tails','Sketch Wizards','Line Legends','Rubber Ducks','Chalk Champs'];
const namenVoor = taal => taal==='nl' ? NAMEN : NAMEN_EN;
const LENGTE = {solo:{kort:14,normaal:20,lang:30}, klassiek3:{kort:16,normaal:22,lang:30}, klassiek:{kort:24,normaal:36,lang:48}, krabbel:{kort:12,normaal:18,lang:26}, kind:{kort:12,normaal:16,lang:22}, ouderkind:{kort:12,normaal:16,lang:22}};
/* dobbelsteen: klassiek kiesbaar (1-3 of 1-6), kinderspellen altijd 1-3 en om de beurt */
const dobbelVoor = v => v==='klassiek' ? SET.dobbel : 3;
const nogEensVoor = v => v==='klassiek' ? SET.nogEens : false;
/* geschatte speelduur in minuten: kleine simulatie van het echte verloop */
function schatMin(v, L, n){
  if(!['klassiek','kind','ouderkind'].includes(v)) return null;
  const die = dobbelVoor(v), again = nogEensVoor(v), fin = VARIANT[v].finale, p = v==='klassiek' ? .7 : .75;
  const beurt = (v==='kind' ? SET.tijdK : v==='ouderkind' ? 75 : SET.tijd)/60*.75 + .45;
  let tot = 0; const N = 400;
  for(let i=0;i<N;i++){ const pos = Array(n).fill(0); let c = 0;
    for(;;){ tot++; if(Math.random()<p){ if(fin && pos[c]>=L-1) break; pos[c] = Math.min(L-1, pos[c]+1+Math.floor(Math.random()*die)); if(!fin && pos[c]>=L-1) break; if(!again) c=(c+1)%n; } else c=(c+1)%n; } }
  return Math.round(tot/N*beurt/5)*5;
}

const lftVan = p => p.kind ? (p.lft && p.lft!=='18' ? p.lft : '7') : '18';
const lftKort = p => ({4:tr('4-6 jr','4-6 y'),7:tr('7-9 jr','7-9 y'),10:tr('10-12 jr','10-12 y'),13:tr('13-17 jr','13-17 y'),18:'18+'})[lftVan(p)];
/* ---------- woorden ---------- */
const WOORD = {nl:{}, en:{}};
for (const [taal, lijst] of Object.entries({nl:window.WOORDEN, en:window.WOORDEN_EN})) {
  for (const k of BASIS) {
    WOORD[taal][k] = lijst[k].trim().split('\n').map(r => {
      const [w,a,n,e,o] = r.split('|');
      return {w, a: a ? a.split(';') : [], n:+n, e:e||'', o:o||''};
    });
  }
}

/* ---------- staat ---------- */
let S = null;
const nieuweInstellingen = () => ({
  taal:standaardTaal, stap:1, mode:'klassiek', opts:{stelen:true,snel:true,pittig:true,iedereen:true,wissel:true},
  niveau:'gezin', duur:'normaal', tijd:60, tijdK:90, aantal:3, solo:[], dobbel:3, nogEens:true,
  teams:namenVoor(standaardTaal).map((naam, naamIndex) => ({naam, naamIndex, spelers:[]})),
});
let SET = nieuweInstellingen();
let PREV = null;            // voor herstel
let T = null;               // lopende klok
let ui = {};                // tijdelijke dingen per scherm

function bewaar(){ try{ localStorage.setItem(KEY, JSON.stringify({S,SET})); }catch(e){} }
function laad(){
  try{
    const d = JSON.parse(localStorage.getItem(KEY));
    if(!d) return;
    if(d.SET){
      SET = Object.assign(nieuweInstellingen(), d.SET);
      if(!['nl','en'].includes(SET.taal)) SET.taal = standaardTaal;
      // Oude spellen hebben geen naamIndex. Bewaar onbekende namen als eigen invoer.
      const oud = namenVoor(d.SET.taal || 'nl');
      SET.teams.forEach(team => {
        if(!('naamIndex' in team)) team.naamIndex = oud.indexOf(team.naam);
      });
      while(SET.teams.length < MAXTEAMS){
        const naamIndex = oud.findIndex(n => !SET.teams.some(team => team.naam===n));
        SET.teams.push({naam:oud[naamIndex], naamIndex, spelers:[]});
      }
    }
    S = d.S || null;
    if(S && !S.taal) S.taal = 'nl';
    if(SET.niveau==='volwassen') SET.niveau='moeilijk';
    if(S && S.niveau==='volwassen') S.niveau='moeilijk';
    if(S && !S.variant){ S.variant = S.mode; S.finale = S.mode==='klassiek'; }
  }catch(e){}
}

/* ---------- geluid ---------- */
let AC = null;
function audio(){ if(!AC){ try{ AC = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state==='suspended') AC.resume(); return AC; }
function toon(f, dur=.12, type='sine', vol=.18, when=0, slide=0){
  const a = audio(); if(!a) return;
  const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if(slide) o.frequency.exponentialRampToValueAtTime(slide, t+dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t+.01); g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t+dur+.05);
}
const SND = {
  tik:   () => toon(1250,.05,'square',.06),
  tak:   () => toon(880,.05,'square',.05),
  klik:  () => toon(660,.06,'triangle',.12),
  stap:  () => toon(520+Math.random()*80,.09,'triangle',.14,0,780),
  start: () => { toon(523,.14,'sine',.2); toon(784,.22,'sine',.2,.12); },
  goed:  () => [523,659,784,1047].forEach((f,i)=>toon(f,.28,'triangle',.18,i*.09)),
  steel: () => { [0,.28,.56].forEach(w => toon(1320,.16,'square',.2,w)); toon(1760,.35,'square',.2,.84); },
  op:    () => { toon(196,.9,'sine',.3); toon(147,1.1,'sine',.25,.05); },
  dobbel:() => { for(let i=0;i<9;i++) toon(300+Math.random()*500,.04,'square',.05,i*.08); },
  win:   () => [523,659,784,1047,784,1047,1319].forEach((f,i)=>toon(f,.35,'triangle',.18,i*.12)),
};

/* ---------- scherm aan houden ---------- */
let lock = null;
async function wakker(){ try{ if('wakeLock' in navigator && !lock){ lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release',()=>lock=null); } }catch(e){} }
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible' && S) wakker(); });

/* ---------- schalen ---------- */
// Telefoon: eigen staande indeling (ontwerpbreedte 430, hoogte volgt het scherm). iPad/computer: vast 1366x1024.
const TEL = Math.min(screen.width, screen.height) < 600;
let TOESTEL;
if(TEL) document.documentElement.classList.add('phone');
const PC = !TEL && !(navigator.maxTouchPoints > 0);   // computer zonder aanraakscherm
function schaal(){
  const st = $('#stage');
  if(!TEL){ const s = Math.min(innerWidth/1366, innerHeight/1024); st.style.transform = `translate(-50%,-50%) scale(${s})`; return; }
  if(innerWidth > innerHeight) return;                       // liggend: draai-melding, niets herschalen
  const a = document.activeElement;
  if(a && a.tagName==='INPUT' && ui.telH) return;            // toetsenbord open: indeling laten staan
  const s = innerWidth/430, H = innerHeight/s;
  ui.telH = H;
  const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;top:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(pr); const cs = getComputedStyle(pr), sat = parseFloat(cs.paddingTop)/s || 0, sab = parseFloat(cs.paddingBottom)/s || 0; pr.remove();
  // Safari (iOS 26) vervaagt de strook onder de statusbalk: knoppen daar net onder zetten. Als app op het beginscherm is dat niet nodig.
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  // Safari (iOS 26) legt de pagina onder de statusbalk en vervaagt die strook; soms meldt hij daarbij geen inzet.
  let top = sat;
  if(!app){
    if(sat > 20) top = sat + 24;
    else if(innerHeight > screen.height * 0.85) top = 62 + 20;   // geen balk bovenin: pagina loopt onder de statusbalk door
  }
  ui.meet = {iw:innerWidth, ih:innerHeight, sw:screen.width, sh:screen.height, sat:Math.round(sat*s), sab:Math.round(sab*s), app:!!app, top:Math.round(top), s:+s.toFixed(3)};
  const bs = Math.min(398/880, (H*0.34)/700);                // bord: zo breed als kan, hooguit ruim een derde van de hoogte
  const ring = Math.max(220, Math.min(340, H - Math.max(top,10) - sab - 420));   // klok zo groot als past; knoppen vullen de rest
  st.style.cssText = `position:fixed;top:0;transform-origin:top center;width:430px;height:${H}px;transform:translateX(-50%) scale(${s});--sat:${Math.max(top,10)}px;--sab:${Math.max(sab,0)}px;--bs:${bs};--bw:${880*bs}px;--bh:${700*bs}px;--ring:${ring}px`;
}
/* iOS (app op beginscherm): na het toetsenbord blijft het scherm soms korter, met een zwarte balk onderin.
   Het hele beeld even uit- en aanzetten laat iOS de echte hoogte opnieuw meten. */
let maxIH = innerHeight;
function herstelHoogte(){
  if(!TEL) return;
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if(!app || innerWidth > innerHeight) return;
  if(innerHeight >= maxIH - 4 && innerHeight >= screen.height - 4){ schaal(); return; }
  const rol = [...document.querySelectorAll('#stage *')].filter(e => e.scrollTop > 0).map(e => [e, e.scrollTop]);
  const b = document.body; b.style.display = 'none'; void b.offsetHeight; b.style.display = '';
  rol.forEach(([e,t]) => e.scrollTop = t);
  schaal(); if($('#home').classList.contains('on')) pasHome();
}
document.addEventListener('focusout', e => { if(e.target.tagName==='INPUT') setTimeout(herstelHoogte, 150); });
document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') setTimeout(herstelHoogte, 150); });
addEventListener('resize', () => { maxIH = Math.max(maxIH, innerHeight); schaal(); if($('#home').classList.contains('on')) pasHome(); }); addEventListener('orientationchange', () => setTimeout(schaal, 300));

/* ---------- achtergrond ---------- */
const SFEER = {
  paars:[['#3B1FA8','5%','0%',700,500],['#6A1250','60%','10%',600,600],['#0B3B66','35%','60%',700,420]],
  roze: [['#5A1236','25%','15%',800,600],['#3B1FA8','45%','35%',500,400]],
  mint: [['#0C4A3B','0%','10%',900,800],['#3B1FA8','65%','0%',600,600]],
  goud: [['#5A3A08','0%','10%',900,800],['#6A1250','65%','0%',600,600]],
  rood: [['#5A0F1E','10%','10%',900,800],['#3B1FA8','65%','0%',600,600]],
};
function sfeer(naam){
  const a = $('#aurora'); a.innerHTML = SFEER[naam].map(([c,l,t,w,h]) => `<i style="background:${c};left:${l};top:${t};width:${w}px;height:${h}px"></i>`).join('');
}

/* ---------- hulpjes ---------- */
const orbStijl = (k, glow=28) => { const c = TEAMKLEUR[k].c; return `background:radial-gradient(circle at 30% 25%,${c[0]},${c[1]} 50%,${c[2]});box-shadow:0 0 ${glow}px -4px ${c[1]}`; };
const catGrad = k => k==='iedereen' ? 'conic-gradient(from 45deg,#FFC15C,#FF5C8A,#B07CFF,#5B9BFF,#3EF0B8,#FFC15C)' : `linear-gradient(135deg,${CATS[k].c[0]},${CATS[k].c[1]} 45%,${CATS[k].c[2]})`;
const catNaam = k => k==='iedereen' ? tr('Iedereen raadt mee','All play') : CATS[k].naam;
const catIc = (k, kl='currentColor') => `<svg viewBox="0 0 24 24" width="18" height="18" style="flex:none;vertical-align:-3px" fill="${k==='iedereen'?kl:'none'}" stroke="${k==='iedereen'?'none':kl}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${ICON[k]}</svg>`;
const initiaal = n => { const w = n.replace(/^(team|de|het)\s+/i,'').trim(); return (w[0]||'?').toUpperCase(); };
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
function show(id){ document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id===id)); }
function modal(id, on=true){ $('#'+id).classList.toggle('on', on); }

/* ================================================================
   HOME
   ================================================================ */
function home(){
  stopKlok(); sfeer('paars'); show('home');
  $('#home-verder').style.display = (S && !S.klaar) ? '' : 'none';
  pasHome();
  if(ui.updateCheck) setTimeout(ui.updateCheck, 400);
}
// telefoon: past het beginscherm niet, laat dan eerst de drie stapjes en daarna de uitleg weg
function pasHome(){
  if(!TEL) return;
  const h = $('#home'), c = $('.home-c');
  h.classList.remove('laag','krap');
  const vol = () => c.scrollHeight > c.clientHeight + 1;
  if(vol()) h.classList.add('laag');
  if(vol()) h.classList.add('krap');
}

/* ================================================================
   INSTELLEN
   ================================================================ */
let OPTIES, NIVEAU, NIVNAAM, LFT, VARIANT;
function vertaalSpel(){
  OPTIES = [
    ['stelen',  tr('Stelen','Steal'),                 tr('Laatste 15 seconden mogen alle teams meeraden. Gestolen = 1 stap.','All teams can guess in the last 15 seconds. Steal for 1 step.')],
    ['snel',    tr('Snel geraden telt dubbel','Double for speed'),tr('Binnen 30 seconden geraden = 2 stappen, daarna 1.','Guess within 30 seconds for 2 steps, then 1.')],
    ['pittig',  tr('Durf je Pittig?','Try Tricky?'),         tr('Vóór je beurt mag je een Pittig-kaart kiezen voor +1 stap extra.','Pick a Tricky card before your turn for 1 extra step.')],
    ['iedereen',tr('Iedereen raadt mee','All play'),      tr('Na elke ronde één kaart waarbij alle teams tegelijk raden.','After each round, all teams guess the same card.')],
    ['wissel',  tr('Ander woord','Swap word'),             tr('Eén keer per beurt een ander woord, zonder straf.','Swap one word per turn with no penalty.')],
  ];
  /* ---------- niveaus ---------- */
  NIVEAU = [['kind',tr('Kinderen','Kids'),tr('Makkelijk','Easy'),[1]], ['gezin',tr('Gezin','Family'),tr('Voor iedereen','For everyone'),[1,2]], ['moeilijk',tr('Moeilijk','Hard'),tr('Meer uitdaging','A challenge'),[2,3]], ['zwaar',tr('Nog moeilijker','Harder'),tr('Fanatiek','Competitive'),[3,4]], ['extreem',tr('Heel moeilijk','Very hard'),tr('Voor kenners','For experts'),[4,5]]];
  NIVNAAM = Object.fromEntries(NIVEAU.map(x=>[x[0],x[1]])); NIVNAAM.volwassen = tr('Moeilijk','Hard');
  /* ---------- leeftijd per speler ---------- */
  LFT = [['4',tr('4 – 6 jaar','Ages 4 – 6'),tr('Woord met plaatje, voor wie nog niet leest','Picture clues for children who can’t read yet')],['7',tr('7 – 9 jaar','Ages 7 – 9'),tr('Makkelijke woorden met plaatje','Easy words with pictures')],['10',tr('10 – 12 jaar','Ages 10 – 12'),tr('Makkelijke en gewone woorden','Easy and everyday words')],['13',tr('13 – 17 jaar','Ages 13 – 17'),tr('Gewone en lastige woorden, nooit de zwaarste','Everyday and harder words, never the hardest')],['18',tr('Volwassen','Adult'),tr('Het niveau dat je voor het spel kiest','The level you choose for the game')]];
  VARIANT = {
    klassiek: {naam:tr('Klassiek','Classic'), kort:tr('De bekende regels, met dobbelsteen','Familiar rules with a die'), engine:'klassiek', finale:true,
      regels:[tr('Het vakje waar je pion staat bepaalt de soort kaart','Your square sets the card type'),tr('Geraden? Gooi de dobbelsteen en teken meteen weer (of kies: om de beurt)','Got it? Roll and draw again (or choose to take turns)'),tr('Dobbelsteen 1 – 3 of 1 – 6, jij kiest','Choose a die with 1 – 3 or 1 – 6'),tr('Niet geraden: het volgende team is aan de beurt','Missed it? The next team plays'),tr('Sterrenvakje: alle teams raden mee','Star square? All teams guess'),tr('Op de finish nog één woord raden om te winnen','Guess one last word at the finish to win')]},
    krabbel: {naam:tr('Panic-regels','Panic rules'), kort:tr('Nieuwe regels, jij kiest wat meedoet','Mix and match the rules'), engine:'krabbel', finale:false,
      regels:[tr('Geen dobbelsteen: geraden = vooruit','Skip the die. Guess right to move ahead'),tr('Om de beurt, iedereen tekent even vaak','Take turns so everyone draws equally often'),tr('Wie na de ronde het verst voorbij de finish is, wint','Furthest past the finish at the end of the round wins')]},
    kind: {naam:tr('Kinderen','Kids'), kort:tr('Woord mét plaatje, meer tijd, simpel','Easy words, pictures and more time'), engine:'klassiek', finale:false,
      regels:[tr('Bij elk woord een plaatje: ook voor kinderen die nog niet lezen','Every word has a picture for kids who can’t read yet'),tr('Alleen makkelijke, bekende woorden','Easy, familiar words only'),tr('Meer tijd per beurt (standaard 90 seconden)','Longer turns (90 seconds by default)'),tr('Geraden? Gooi de dobbelsteen (1 – 3), dan is het volgende team','Got it? Roll (1 – 3), then pass to the next team'),tr('Om de beurt: niemand zit lang te wachten','Take turns so no one waits long'),tr('Wie als eerste bij de finish is, wint','First to the finish wins'),tr('Geen Pittig-kaarten, niemand kan stelen','No Tricky cards or stealing'),tr('Eén keer per beurt mag je een ander woord kiezen','Swap one word per turn')]},
    solo: {naam:tr('Ieder voor zich','Solo'), kort:tr('3 tot 10 spelers, zonder teams','3 to 10 players, no teams'), engine:'solo', finale:false,
      regels:[tr('Geen teams: iedereen speelt voor zichzelf','Every player plays for themselves'),tr('Om de beurt tekent één speler, alle anderen raden','Take turns drawing while everyone else guesses'),tr('Wie het eerst raadt: 2 punten, binnen 30 seconden 3','First correct guess scores 2 points, or 3 within 30 seconds'),tr('De tekenaar krijgt 1 punt als iemand het raadt','The artist scores 1 point if someone gets it'),tr('Punten zijn stappen op het bord','Each point moves you one square'),tr('Bereikt iemand de finish, dan wordt de ronde afgemaakt: wie het verst is, wint','When someone reaches the finish, complete the round. Furthest ahead wins')]},
    ouderkind: {naam:tr('Ouder & kind','Parent & child'), kort:tr('Teams met kinderen én ouders, om en om','Kids and parents take turns'), engine:'klassiek', finale:false,
      regels:[tr('Elk team heeft minstens één kind en één ouder','Each team needs at least one child and one parent'),tr('Om de beurt tekent een kind en een ouder','Children and parents take turns drawing'),tr('Kind tekent: woord mét plaatje, 90 seconden','Child draws a word with a picture in 90 seconds'),tr('Ouder tekent: iets lastiger woord, 60 seconden, maar wel te raden voor het kind','Parent draws a harder word in 60 seconds, still easy enough for a child to guess'),tr('Geraden? Gooi de dobbelsteen (1 – 3), dan is het volgende team','Got it? Roll (1 – 3), then pass to the next team'),tr('Wie als eerste bij de finish is, wint','First to the finish wins')]},
  };
}
const isKidVar = v => v==='kind' || v==='ouderkind';
function setup(stap){
  if(stap) SET.stap = stap;
  if(!VARIANT[SET.mode]) SET.mode = 'klassiek';
  sfeer('paars'); show('setup');
  const st = SET.stap, V = VARIANT[SET.mode], vm = SET.mode;
  const lengtes = {kort:tr('Kort','Short'),normaal:tr('Normaal','Standard'),lang:tr('Lang','Long')};
  const s3 = vm==='kind' ? `${lengtes[SET.duur].toLowerCase()} · ${SET.tijdK} s`
           : vm==='ouderkind' ? `${lengtes[SET.duur].toLowerCase()} · 90 / 60 s`
           : `${NIVNAAM[SET.niveau]} · ${lengtes[SET.duur].toLowerCase()} · ${SET.tijd} s`;
  const nav = [[tr('Spelvorm','Game mode'), V.naam], vm==='solo' ? [tr('Spelers','Players'), `${SET.solo.length} ${tr("spelers",SET.solo.length===1?"player":"players")}`] : ['Teams', `${SET.aantal} teams`], [isKidVar(vm)?tr('Speelduur','Game length'):tr('Niveau & tijd','Level & time'), s3]];
  $('#setup-nav').innerHTML = `<div class="lab" style="margin-bottom:8px">${tr('Nieuw spel','New game')}</div>` + nav.map((n,i) =>
    `<button class="step ${st===i+1?'on':''} ${st>i+1?'done':''}" data-stap="${i+1}"><span class="n">${st>i+1?'✓':i+1}</span><span><div class="t">${n[0]}</div><div class="d">${esc(n[1])}</div></span></button>`).join('')
    + `<div style="margin-top:auto" class="lab">Tip</div><div style="font-size:15px;color:var(--mute);margin-top:8px;line-height:1.45">${TEL?tr('Leg de telefoon waar iedereen hem hoort, met het geluid aan. Het scherm blijft aan.','Put the phone where everyone can hear it, with sound on. The screen stays on.'):PC?tr('Zet de laptop waar iedereen hem hoort, met het geluid aan.','Put the laptop where everyone can hear it, with sound on.'):tr('Zet de iPad liggend op een standaard waar iedereen hem ziet, met het geluid aan.','Place the iPad sideways on a stand where everyone can see it, with sound on.')}</div>`;

  let h = '';
  if(st===1){
    const icoon = {klassiek:'⚄', krabbel:'✦', solo:'◉', kind:'🧸', ouderkind:'👨‍👧'};
    h = `<div class="h2 disp">${tr('Hoe wil je spelen?','How do you want to play?')}</div><div class="lead">${tr('Kies een spelvorm. Rechts zie je meteen hoe die werkt.','Choose a mode to see how it works.')}</div>
    <div class="vwrap">
      <div class="vlist">` + Object.entries(VARIANT).map(([k,v]) =>
        `<button class="vrow glass ${vm===k?'sel':''}" data-mode="${k}"><span class="vic">${icoon[k]}</span><span><div class="vt">${v.naam}${k==='klassiek'?`<span class="aanb">${tr('Aanbevolen','Recommended')}</span>`:''}</div><div class="vd">${v.kort}</div></span><span class="radio"></span></button>`).join('') + `</div>
      <div class="vdet glass"><div class="mt disp">${V.naam}</div><ul class="vul">${V.regels.map(r=>`<li>${r}</li>`).join('')}</ul>` +
      (vm==='krabbel' ? `<div class="lab" style="margin:18px 0 2px">${tr('Regels aan of uit','Toggle rules')}</div>` + OPTIES.map(([k,t,d]) =>
        `<button class="opt ${SET.opts[k]?'on':''}" data-opt="${k}"><span><div class="ot">${t}</div><div class="od">${d}</div></span><span class="tog"></span></button>`).join('') : '') +
      (isKidVar(vm) ? `<div class="vpics"><span>🐘</span><span>🚀</span><span>🍦</span><span>🏰</span><span>🦋</span></div><div class="od" style="margin-top:8px">${tr('Zo ziet de tekenaar het woord, met plaatje erbij.','The artist sees a picture with the word.')}</div>` : '') +
      `</div>
    </div>`;
  }
  if(st===2 && vm==='solo'){
    h = `<div class="h2 disp">${tr('Wie spelen er mee?','Who’s playing?')}</div><div class="lead">${tr('Iedereen speelt voor zichzelf: 3 tot 10 spelers. Tik op de <b style="color:var(--ding)">leeftijd</b> naast een naam: kinderen krijgen woorden die bij hun leeftijd passen.','3 to 10 players, each playing solo. Tap the <b style="color:var(--ding)">age</b> beside a name so children get words suited to their age.')}</div>
    <div class="solo-list">` + SET.solo.map((p,j) => `<div class="srow glass"><span class="orb" style="${orbStijl(j)}"></span><span class="sn">${esc(p.naam)}</span><button class="kid2 ${p.kind?'on':''}" data-skind="${j}">${lftKort(p)}</button><button class="sdel" data-sdel="${j}" aria-label="${tr('Verwijder','Remove')}">×</button></div>`).join('') +
      (SET.solo.length < MAXTEAMS ? `<form class="addp srow-add glass" data-soloadd><input placeholder="${tr('Naam speler ','Player ')}${SET.solo.length+1}" maxlength="16" enterkeyhint="done"><button>${tr('+ Erbij','+ Add')}</button></form>` : '') + `</div><div class="warn" id="warn"></div>`;
  }
  if(st===2 && vm!=='solo'){
    const lead = vm==='kind' ? tr('Namen van de kinderen invullen mag, hoeft niet. Tik op de <b style="color:var(--ding)">leeftijd</b> om die aan te passen.','Children’s names are optional. Tap an <b style="color:var(--ding)">age</b> to change it.')
      : vm==='ouderkind' ? tr('Zet in elk team minstens één kind en één ouder. Tik op <b style="color:var(--ding)">Ouder</b> om aan te geven wie een kind is en hoe oud.','Add at least one child and one parent per team. Tap <b style="color:var(--ding)">Parent</b> to set a child’s age.')
      : tr('Namen invullen hoeft niet: dan zegt het spel alleen welk team tekent. Met namen houdt het spel bij wie er aan de beurt is. Tik op de <b style="color:var(--ding)">leeftijd</b> naast een naam: kinderen krijgen woorden die bij hun leeftijd passen.','Names are optional. Without them the game just says which team draws; with them it tracks whose turn it is. Tap the <b style="color:var(--ding)">age</b> beside a name so children get words suited to their age.');
    h = `<div class="h2 disp">${tr('Wie spelen er mee?','Who’s playing?')}</div><div class="lead">${lead}</div>
    <div class="count">` + [2,3,4,5,6,7,8,9,10].map(n => `<button class="${SET.aantal===n?'sel':''}" data-aantal="${n}">${n}</button>`).join('') + `<span style="align-self:center;margin-left:18px;color:var(--mute);font-size:17px">teams</span></div>
    <div class="teams ${SET.aantal>4?'veel':''}">` + SET.teams.slice(0,SET.aantal).map((t,i) => `
      <div class="tcard glass">
        <div class="thead"><span class="orb" style="${orbStijl(i)}"></span><input class="tname" data-tnaam="${i}" value="${esc(t.naam)}" maxlength="22" placeholder="${tr('Eigen teamnaam','Your team name')}" aria-label="${tr('Teamnaam, tik om zelf te typen','Team name, tap to type your own')}"><button class="dice-n" data-shuffle="${i}" aria-label="${tr('Andere naam','New name')}">↻</button></div>
        <div class="players">${t.spelers.map((p,j) => `<span class="pl"><span>${esc(p.naam)}</span><button class="kid ${p.kind?'on':''}" data-kind="${i}.${j}">${vm==='ouderkind'&&!p.kind?tr('Ouder','Parent'):lftKort(p)}</button><button data-del="${i}.${j}" aria-label="${tr('Verwijder','Remove')}">×</button></span>`).join('') || `<span style="color:var(--dim);font-size:16px;padding:10px 0">${vm==='ouderkind'?tr('Nog geen spelers','No players yet'):tr('Namen mag, hoeft niet','Names are optional')}</span>`}</div>
        <form class="addp" data-add="${i}"><input placeholder="${vm==='kind'?tr('Naam kind','Child’s name'):tr('Naam speler','Player name')}" maxlength="16" enterkeyhint="done"><button>${tr('+ Erbij','+ Add')}</button></form>
      </div>`).join('') + `</div><div class="warn" id="warn"></div>`;
  }
  if(st===3){
    const min = vm==='solo' ? {kort:'± 20 min',normaal:'± 30 min',lang:'± 45 min'} : vm==='klassiek' ? {kort:'± 25 min',normaal:'± 45 min',lang:'± 70 min'} : vm==='krabbel' ? {kort:'± 20 min',normaal:'± 35 min',lang:'± 60 min'} : {kort:'± 15 min',normaal:'± 25 min',lang:'± 35 min'};
    const nn = vm==='solo' ? SET.solo.length : SET.aantal;
    for(const k of ['kort','normaal','lang']){ const m = schatMin(vm, bordLengte(vm,k,nn), nn); if(m) min[k] = `± ${m} min`; }
    const duur = `<div class="seg-row"><div class="lab">${tr('Speelduur','Game length')}</div><div class="seg">
      ${['kort','normaal','lang'].map(k => `<button class="${SET.duur===k?'sel':''}" data-duur="${k}"><b>${lengtes[k]}</b><small>${min[k]} · ${tr('bord van ','board of ')}${bordLengte(vm,k,SET.aantal)+(vm==='solo'?1:0)}${tr(' vakjes',' squares')}</small></button>`).join('')}
    </div></div>`;
    if(vm==='kind'){
      h = `<div class="h2 disp">${tr('Speelduur','Game length')}</div><div class="lead">${tr('Alle woorden zijn kinderwoorden, met een plaatje erbij.','Every word is child-friendly and comes with a picture.')}</div>${duur}
      <div class="seg-row"><div class="lab">${tr('Tijd per beurt','Time per turn')}</div><div class="seg">
        ${[[60,tr('Vlot','Quick')],[90,tr('Standaard','Standard')],[120,tr('Rustig, voor de kleintjes','Slow, for little ones')]].map(([k,t]) => `<button class="${SET.tijdK===k?'sel':''}" data-tijdk="${k}"><b>${k} sec</b><small>${t}</small></button>`).join('')}
      </div></div>`;
    } else if(vm==='ouderkind'){
      h = `<div class="h2 disp">${tr('Speelduur','Game length')}</div><div class="lead">${tr('De woorden en de tijd regelt Doodle Panic zelf, passend bij wie er tekent.','Doodle Panic sets the words and time for whoever is drawing.')}</div>${duur}
      <div class="seg-row"><div class="lab">${tr('Zo is het verdeeld','How it works')}</div><div class="seg">
        <div class="info glass"><b>${tr('🧸 Kind tekent','🧸 Child draws')}</b><small>${tr('Makkelijk woord mét plaatje · 90 seconden','Easy word with a picture · 90 seconds')}</small></div>
        <div class="info glass"><b>${tr('Ouder tekent','Parent draws')}</b><small>${tr('Iets lastiger, wel te raden voor een kind · 60 seconden','Harder, but a child can guess it · 60 seconds')}</small></div>
      </div></div>`;
    } else {
      h = `<div class="h2 disp">${tr('Niveau en speelduur','Level and length')}</div><div class="lead">${tr('Kinderen krijgen altijd woorden die bij hun leeftijd passen, ook op Heel moeilijk.','Children always get words suited to their age, even on Very hard.')}</div>
      <div class="seg-row"><div class="lab">${tr('Niveau van de woorden','Word level')}</div><div class="seg vijf">
        ${NIVEAU.map(([k,t,d]) => `<button class="${SET.niveau===k?'sel':''}" data-niveau="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div>${duur}
      <div class="seg-row"><div class="lab">${tr('Tijd per beurt','Time per turn')}</div><div class="seg">
        ${[[45,tr('Snel','Fast')],[60,tr('Standaard','Standard')],[90,tr('Rustig','Relaxed')]].map(([k,t]) => `<button class="${SET.tijd===k?'sel':''}" data-tijd="${k}"><b>${k} sec</b><small>${t}</small></button>`).join('')}
      </div></div>` + (vm==='klassiek' ? `
      <div class="seg-row duo"><div><div class="lab">${tr('Dobbelsteen','Die')}</div><div class="seg">
        ${[[3,'1 – 3',tr('Kleine stappen','Small steps')],[6,'1 – 6',tr('Zoals het origineel','Original rules')]].map(([k,t,d]) => `<button class="${SET.dobbel===k?'sel':''}" data-dobbel="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div><div><div class="lab">${tr('Na goed geraden','After a correct guess')}</div><div class="seg">
        ${[[1,tr('Nog een keer','Go again'),tr('Zoals het origineel','Original rules')],[0,tr('Om de beurt','Take turns'),tr('Daarna volgend team','Next team plays')]].map(([k,t,d]) => `<button class="${+SET.nogEens===k?'sel':''}" data-nogeens="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div>
      </div></div>` : '');
    }
  }
  $('#setup-body').innerHTML = h;
  $('#setup-body').classList.toggle('dicht', st===3 && vm==='klassiek');
  $('#setup-foot').innerHTML = `<button class="ghost glass" data-terug>${st===1?tr('← Terug','← Back'):tr('← Vorige','← Back')}</button>` +
    (st<3 ? `<button class="btn" data-verder>${tr('Volgende: ','Next: ')}${['',vm==='solo'?tr('spelers','players'):'teams',isKidVar(vm)?tr('speelduur','length'):tr('niveau en tijd','level & time')][st]} →</button>` : `<button class="btn" data-startspel>${tr('Start het spel ▶','Start game ▶')}</button>`);
}
function bordLengte(mode, duur, n){
  const b = LENGTE[mode==='klassiek' && SET.dobbel===3 ? 'klassiek3' : mode][duur];
  const veel = n>4 ? Math.max(.75, 1-(n-4)*.04) : 1;
  if(mode==='krabbel'){ return Math.round(b * ({2:1.3,3:1.15}[n] || 1)); }
  return mode==='solo' ? b : Math.round(b * veel);
}
function teamsOk(){
  if(SET.mode==='solo') return SET.solo.length < 3 ? tr('Ieder voor zich speel je met minstens 3 spelers.','Solo needs at least 3 players.') : '';
  for(let i=0;i<SET.aantal;i++){ const t = SET.teams[i]; if(!t.spelers.length && SET.mode==='ouderkind') return tr(`Team "${t.naam}" heeft nog geen spelers.`, `“${t.naam}” has no players yet.`); if(!t.naam.trim()) return tr('Elk team heeft een naam nodig.','Every team needs a name.');
    if(SET.mode==='ouderkind' && (!t.spelers.some(p=>p.kind) || !t.spelers.some(p=>!p.kind))) return tr(`Team "${t.naam}" heeft minstens één kind én één ouder nodig. Tik op Kind/Ouder om te wisselen.`, `“${t.naam}” needs at least one child and one parent. Tap Child/Parent to switch.`); }
  return '';
}

$('#setup').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  const d = b.dataset;
  if(d.stap){ const n=+d.stap; if(n===3 && teamsOk()){ SET.stap=2; setup(); $('#warn').textContent = teamsOk(); return; } setup(n); }
  else if(d.mode){ SET.mode=d.mode; SND.klik(); setup(); }
  else if(d.opt){ SET.opts[d.opt]=!SET.opts[d.opt]; SND.klik(); setup(); }
  else if(d.aantal){ SET.aantal=+d.aantal; SND.klik(); setup(); }
  else if(d.skind!==undefined){ kiesLeeftijd(SET.solo[+d.skind]); return; }
  else if(d.sdel!==undefined){ SET.solo.splice(+d.sdel,1); setup(); }
  else if(d.shuffle){
    const team = SET.teams[+d.shuffle], namen = namenVoor(SET.taal);
    let vrij = namen.filter(n => !SET.teams.some(t => t.naam===n));
    // Als alle namen bezet zijn, wissel met een ongebruikte standaardnaam.
    if(!vrij.length && team.naamIndex>=0){
      vrij = SET.teams.slice(SET.aantal).filter(t => t.naamIndex>=0).map(t => t.naam);
    }
    if(vrij.length){
      const naam = vrij[rnd(vrij.length)];
      const ander = SET.teams.find(t => t.naam===naam && t.naamIndex>=0);
      if(ander){ ander.naam=team.naam; ander.naamIndex=team.naamIndex; }
      team.naam=naam; team.naamIndex=namen.indexOf(naam);
    }
    setup();
  }
  else if(d.kind){ const [i,j]=d.kind.split('.').map(Number); kiesLeeftijd(SET.teams[i].spelers[j]); return; }
  else if(d.del){ const [i,j]=d.del.split('.').map(Number); SET.teams[i].spelers.splice(j,1); setup(); }
  else if(d.niveau){ SET.niveau=d.niveau; setup(); }
  else if(d.duur){ SET.duur=d.duur; setup(); }
  else if(d.tijd){ SET.tijd=+d.tijd; setup(); }
  else if(d.tijdk){ SET.tijdK=+d.tijdk; setup(); }
  else if(d.dobbel){ SET.dobbel=+d.dobbel; setup(); }
  else if(d.nogeens!==undefined){ SET.nogEens = d.nogeens==='1'; setup(); }
  else if('terug' in d){ if(SET.stap===1) home(); else setup(SET.stap-1); }
  else if('verder' in d){ if(SET.stap===2){ const w=teamsOk(); if(w){ $('#warn').textContent=w; return; } } setup(SET.stap+1); }
  else if('startspel' in d){ startSpel(); }
  bewaar();
});
/* leeftijd kiezen: klein venster met grote knoppen */
let lftDoel = null;
function kiesLeeftijd(p){
  lftDoel = p; const kids = SET.mode==='kind';
  $('#lft-titel').textContent = tr(`Hoe oud is ${p.naam}?`, `How old is ${p.naam}?`);
  $('#lft-keus').innerHTML = LFT.filter(x => !(kids && ['13','18'].includes(x[0]))).map(([k,t,d]) => `<button class="${lftVan(p)===k?'sel':''}" data-lft="${k}"><b>${k==='18'&&SET.mode==='ouderkind'?tr('Ouder','Parent'):t}</b><small>${d}</small></button>`).join('');
  modal('leeftijd');
}
$('#leeftijd').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.lft && lftDoel){ const k = b.dataset.lft; lftDoel.kind = k!=='18'; lftDoel.lft = k; SND.klik(); }
  modal('leeftijd', false); lftDoel = null; bewaar(); setup();
});
$('#setup').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, inp = f.querySelector('input'), n = inp.value.trim();
  if('soloadd' in f.dataset){ if(!n || SET.solo.length>=MAXTEAMS) return; SET.solo.push({naam:n.slice(0,16), kind:false, lft:'18'}); bewaar(); setup(); const nf = document.querySelector('form[data-soloadd] input'); if(nf) nf.focus(); return; }
  const i = +f.dataset.add;
  if(!n) return; { const kind = SET.mode==='kind' || (SET.mode==='ouderkind' && SET.teams[i].spelers.some(p=>!p.kind) && !SET.teams[i].spelers.some(p=>p.kind)); SET.teams[i].spelers.push({naam:n.slice(0,16), kind, lft: kind ? '7' : '18'}); } bewaar(); setup();
  const nf = document.querySelector(`form[data-add="${i}"] input`); if(nf) nf.focus();
});
$('#setup').addEventListener('focusin', e => { if(e.target.classList && e.target.classList.contains('tname')) setTimeout(()=>e.target.select(), 0); });
$('#setup').addEventListener('input', e => { if(e.target.dataset.tnaam!==undefined){ const team = SET.teams[+e.target.dataset.tnaam]; team.naam = e.target.value; team.naamIndex = -1; bewaar(); } });

/* ================================================================
   SPEL
   ================================================================ */
const PITTIG_NIV = ['zwaar','extreem'];   // Pittig-vakjes alleen op deze niveaus
function maakBord(mode, L, variant, niveau){
  const v = [];
  // patroon zonder dezelfde soort naast elkaar
  const vol = ['ding','doen','dier','plek','pittig','ding','dier','doen','plek','ding','pittig','dier','plek','doen'];
  const pat = isKidVar(variant) || !PITTIG_NIV.includes(niveau) ? ['ding','dier','doen','plek','dier','ding','plek','doen'] : vol;
  for(let i=0;i<L;i++) v.push(pat[i % pat.length]);
  if(mode==='klassiek') for(let i=6;i<L-1;i+=7) v[i]='iedereen';
  v[0]='start'; v[L-1]='finish';
  return v;
}
function startSpel(){
  const solo = SET.mode==='solo', n = solo ? SET.solo.length : SET.aantal, L = bordLengte(SET.mode, SET.duur, n) + (solo ? 1 : 0);
  S = {
    taal:SET.taal, variant:SET.mode, mode:VARIANT[SET.mode].engine, finale:VARIANT[SET.mode].finale, opts:{...SET.opts}, niveau:SET.niveau, tijd: SET.mode==='kind' ? SET.tijdK : SET.tijd, L,
    bord: maakBord(VARIANT[SET.mode].engine, L, SET.mode, SET.niveau),
    teams: solo ? SET.solo.map((p,i) => ({naam:p.naam, kleur:i, spelers:[{...p}], pos:0, beurt:0, klaar:false}))
      : SET.teams.slice(0,n).map((t,i) => ({naam:t.naam.trim(), kleur:i, spelers:ordenSpelers(t.spelers.length ? t.spelers : [{naam:'', kind:false, lft:'18'}]), pos:0, beurt:rnd(t.spelers.length||1), klaar:false})),
    dobbel: dobbelVoor(SET.mode), nogEens: nogEensVoor(SET.mode),
    cur: 0, ronde: 1, fase:'beurt', gebruikt:{}, beurtNr:0, pittigGok:false, iedereenBeurt:null, tiebreak:null, klaar:false,
  };
  S.cur = rnd(n);
  S.startTeam = S.cur;
  PREV = null; bewaar(); audio(); wakker(); bord();
}

/* ---- wie tekent / welke kaart ---- */
function tekenaar(){
  if(S.iedereenBeurt) { const t = S.teams[S.iedereenBeurt.team]; return {team:S.iedereenBeurt.team, speler:t.spelers[t.beurt % t.spelers.length]}; }
  const t = S.teams[S.cur]; return {team:S.cur, speler:t.spelers[t.beurt % t.spelers.length]};
}
const tekNaam = tk => tk.speler.naam || S.teams[tk.team].naam;
function kaartSoort(){
  if(S.iedereenBeurt || S.tiebreak) return 'iedereen';
  const t = S.teams[S.cur];
  if(S.mode==='krabbel' && S.pittigGok) return 'pittig';
  const v = S.bord[Math.min(t.pos, S.L-1)];
  if(v==='start' || v==='finish'){ // vrije keuze: soort per beurt rouleren
    return BASIS[(S.beurtNr + S.cur) % 4];
  }
  return v;
}
function ordenSpelers(lijst){
  const sp = lijst.map(p=>({...p, kind: SET.mode==='kind' ? true : p.kind, lft: SET.mode==='kind' && (!p.lft || +p.lft>=13) ? '7' : p.lft}));
  if(SET.mode!=='ouderkind') return sp;
  const k = sp.filter(p=>p.kind), o = sp.filter(p=>!p.kind), uit = [];
  while(k.length || o.length){ if(k.length) uit.push(k.shift()); if(o.length) uit.push(o.shift()); }
  return uit;
}
function tijdVoor(speler){ return S.variant==='ouderkind' ? (speler.kind && lftVan(speler)!=='13' ? 90 : 60) : S.tijd; }
const metPlaatje = speler => speler.kind && ['4','7'].includes(lftVan(speler));
function niveausVoor(speler){
  const spel = S.variant==='kind' ? [1,2] : S.variant==='ouderkind' ? [1,2] : (NIVEAU.find(x=>x[0]===S.niveau) || NIVEAU[2])[3];
  const a = lftVan(speler);
  if(a==='18') return S.variant==='kind' ? [1] : spel;
  if(a==='13'){ const f = spel.filter(x=>x<=3); return f.length ? f : [2,3]; }
  const kl = a==='10' ? [1,2] : [1], max = Math.max(...spel);
  return kl.filter(x=>x<=max);
}
function trekWoord(soort, speler){
  const cat = soort==='iedereen' ? BASIS[rnd(4)] : soort;
  const nv = niveausVoor(speler);
  S.gebruikt[cat] = S.gebruikt[cat] || [];
  const pic = metPlaatje(speler), ok = x => nv.includes(x.n) && (!pic || x.e);
  let pool = WOORD[S.taal][cat].filter(x => ok(x) && !S.gebruikt[cat].includes(x.w));
  if(!pool.length){ S.gebruikt[cat] = []; pool = WOORD[S.taal][cat].filter(ok); }
  if(!pool.length) pool = WOORD[S.taal][cat];
  const x = pool[rnd(pool.length)]; S.gebruikt[cat].push(x.w);
  return {...x, cat, pic};
}

/* ---- bordscherm ---- */
function bord(){
  stopKlok(); show('board'); sfeer('paars');
  const st = S.teams;
  $('#b-pills').innerHTML = `<div class="pill glass">${VARIANT[S.variant].naam}</div><div class="pill glass">${tr('Ronde ','Round ')}<b>${S.ronde}</b></div>${isKidVar(S.variant)?'':`<div class="pill glass">${tr('Niveau ','Level ')}<b>${NIVNAAM[S.niveau]}</b></div>`}<button class="pill glass sq hamb" data-menu aria-label="Menu"><i></i><i></i><i></i></button>`;
  tekenBord();
  // stand
  const volg = st.map((t,i)=>({t,i})).sort((a,b)=>b.t.pos-a.t.pos);
  if(S.mode==='solo') $('#b-stand').innerHTML = volg.map(({t,i},n) => `<div class="team solo-t"><span class="rk">${n+1}</span><span class="orb" style="${orbStijl(t.kleur, i===S.cur?34:16)};width:30px;height:30px${i===S.cur?';outline:3px solid rgba(255,255,255,.18);outline-offset:3px':''}"></span><div class="nm" style="${i===S.cur?'color:#fff':''}">${esc(t.naam)}${t.spelers[0].kind?` <span class="kidtag">${lftKort(t.spelers[0])}</span>`:''}</div><div class="sc disp ${i===S.cur?'gtxt':''}">${t.pos}<small>${t.pos===1?tr('punt','point'):tr('punten','points')}</small></div></div>`).join('');
  else $('#b-stand').innerHTML = volg.map(({t,i}) => `<div class="team"><span class="orb" style="${orbStijl(i, i===S.cur?40:24)}${i===S.cur?';outline:3px solid rgba(255,255,255,.18);outline-offset:3px':''}"></span><div style="min-width:0"><div class="nm">${esc(t.naam)}</div><div class="pls">${t.spelers.map((p,j)=> (j===t.beurt%t.spelers.length && i===tekenaar().team) ? `<b style="color:#fff">${esc(p.naam)}</b>` : esc(p.naam)).join(' · ')}</div></div><div class="sc disp ${i===S.cur?'gtxt':''}">${Math.min(t.pos+1,S.L)}<small>${tr('van ','of ')}${S.L}</small></div></div>`).join('');
  $('#b-legend').innerHTML = BASIS.filter(k => S.bord.includes(k)).map(k => `<div class="lg"><span class="lgi" style="color:${CATS[k].c[0]};border-color:${CATS[k].c[1]};box-shadow:0 0 14px -4px ${CATS[k].c[1]}">${catIc(k)}</span>${CATS[k].naam}</div>`).join('') +
    (S.mode==='klassiek' || (S.mode==='krabbel' && S.opts.iedereen) ? `<div class="lg"><span class="lgi" style="color:#fff;border-color:#E879F9;box-shadow:0 0 14px -4px #E879F9">${catIc('iedereen')}</span>${S.mode==='klassiek'?tr('Iedereen (★)','All play (★)'):tr('Iedereen: na ronde','All play after round')}</div>` : '');
  $('#b-stand').classList.toggle('veel', S.teams.length>6);
  { const verberg = S.teams.length>5, lg = $('#b-legend'); lg.style.display = lg.previousElementSibling.style.display = lg.previousElementSibling.previousElementSibling.style.display = verberg ? 'none' : ''; }
  $('#b-herstel').disabled = !PREV;
  // volgende beurt
  const tk = tekenaar(), tm = S.teams[tk.team], kl = TEAMKLEUR[tm.kleur];
  const av = $('#b-avatar'); av.textContent = initiaal(tekNaam(tk)); av.style.cssText = orbStijl(tm.kleur, 60) + ';box-shadow:0 0 0 6px rgba(255,255,255,.06),0 0 60px -6px '+kl.c[1];
  let small = tr('Volgende beurt','Next turn'), line = '', chips = '', knop = '';
  if(S.fase==='gooien'){
    small = tr('Geraden! Nog een keer','Got it! Go again'); line = `<span style="color:${kl.tekst}">${esc(tm.naam)}</span>${tr(' mag gooien',' rolls')}`;
    knop = `<button class="btn" data-gooi>${tr('Gooi de dobbelsteen ⚄','Roll the die ⚄')}</button>`;
  } else {
    const soort = kaartSoort();
    if(S.iedereenBeurt) small = tr('Einde ronde · iedereen raadt mee','Round over · all play');
    if(S.tiebreak) small = tr('Gelijkspel · beslissende kaart','Tie · deciding card');
    if(S.finale && tm.pos>=S.L-1 && !S.iedereenBeurt) small = tr('Finale · raad dit woord en je wint','Final · guess this word to win');
    line = S.mode==='solo' ? `<span style="color:${kl.tekst}">${esc(tk.speler.naam)}</span>${tr(' tekent, ',' draws, ')}<span class="gtxt">${tr('iedereen raadt','everyone guesses')}</span>` : !tk.speler.naam ? `<span style="color:${kl.tekst}">${esc(tm.naam)}</span>${tr(' tekent',' draws')}${soort==='iedereen' ? tr(' voor <span class="gtxt">iedereen</span>',' for <span class="gtxt">everyone</span>') : ''}` : `<span style="color:${kl.tekst}">${esc(tk.speler.naam)}</span>${tr(' tekent ',' draws ')}${soort==='iedereen' ? tr('voor <span class="gtxt">iedereen</span>','for <span class="gtxt">everyone</span>') : tr('voor ','for ')+esc(tm.naam)}`;
    chips = `<span class="chip" style="color:#06060C;background:${catGrad(soort)}">${catIc(soort)} ${catNaam(soort)}${soort==='iedereen'?'':tr('-kaart',' card')}</span>`;
    if(S.mode==='krabbel' && S.opts.pittig && !S.iedereenBeurt && !S.tiebreak) chips += `<button class="chip dare ${S.pittigGok?'on':''}" data-gok>${S.pittigGok?tr('✓ Pittig gekozen: +1 stap','✓ Tricky card +1 step'):tr('Durf je Pittig? +1 stap','Try Tricky? +1 step')}</button>`;
    if(tk.speler.kind) chips += `<span class="chip" style="color:var(--ding);box-shadow:0 0 0 1px rgba(255,193,92,.5) inset">${tr('Woord voor ','Word for ')}${lftKort(tk.speler)}</span>`;
    knop = `<button class="btn" data-geef>${tr('Geef de ','Pass the ')}${TOESTEL}${tk.speler.naam ? tr(' aan ',' to ')+esc(tk.speler.naam) : tr(' aan de tekenaar',' to the artist')} →</button>`;
  }
  $('#b-next').innerHTML = `<div class="who"><small>${small}</small><div class="line disp">${line}</div><div class="chips">${chips}</div></div>${knop}`;
  bewaar();
}
const TILT = 24;

const rgba = (hex,a) => { const n = parseInt(hex.slice(1),16); return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`; };
function bordIndeling(L, W, H){
  let best = null;
  for(let C=4; C<=12; C++){
    let R = 1; while(R*C + (R-1) < L) R++;
    const s = Math.min(W/C, H/(2*R-1), 124);
    const leeg = R*C + (R-1) - L;
    if(!best || s > best.s + .5 || (Math.abs(s-best.s)<=.5 && C > best.C)) best = {C, R, s, leeg};
  }
  return best;
}
function tekenBord(){
  const box = $('#b-board'), W = 880, H = 690, L = S.L;
  const {C, R, s} = bordIndeling(L, W, H);
  const rows = 2*R-1, ox = (W - C*s)/2, oy = (H - rows*s)/2;
  const pos = []; let r = 0, k = 0;
  while(pos.length < L){
    const col = r%2 ? C-1-k : k;
    pos.push([ox + s*(col+.5), oy + s*(2*r+.5)]);
    k++;
    if(k===C && pos.length < L){ pos.push([ox + s*(col+.5), oy + s*(2*r+1.5)]); r++; k = 0; }
  }
  ui.pos = pos; ui.sz = s;
  const t = s - 10, pts = pos.map(p=>p.join(',')).join(' ');
  const hier = new Set(S.teams.map(x => Math.min(x.pos, L-1)));
  let h = `<div class="plane" style="transform:rotateX(${TILT}deg)">
    <svg viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px"><defs>
      <linearGradient id="trk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5CFF"/><stop offset=".5" stop-color="#D946EF"/><stop offset="1" stop-color="#FF8A4C"/></linearGradient>
      <filter id="gw" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="14"/></filter></defs>
      <polyline points="${pts}" fill="none" stroke="url(#trk)" stroke-width="${s*.9}" stroke-linejoin="miter" opacity=".22" filter="url(#gw)"/>
      <polyline points="${pts}" fill="none" stroke="#0B0A16" stroke-width="${s}" stroke-linejoin="miter" stroke-linecap="square"/>
      <polyline points="${pts}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${s}" stroke-linejoin="miter" stroke-linecap="square" stroke-dasharray="1 ${s-1}"/>
      <polyline points="${pts}" fill="none" stroke="url(#trk)" stroke-width="2" opacity=".9"/>
    </svg>`;
  S.bord.forEach((v,i) => {
    const [x,y] = pos[i];
    let cls = 'tile2', st = `left:${x}px;top:${y}px;width:${t}px;height:${t}px;animation-delay:${(i*0.07).toFixed(2)}s;`, inner = '';
    if(v==='start'){ cls += ' t-start'; inner = `<svg viewBox="0 0 24 24" class="ti" style="width:${t*.3}px;height:${t*.3}px;margin-top:${t*.22}px"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="#14122A" stroke-width="2.4"/></svg><span class="tl">START</span>`; }
    else if(v==='finish'){ cls += ' t-finish'; inner = `<span class="tl fl">FINISH</span>`; }
    else {
      const c = v==='iedereen' ? ['#FFFFFF','#E879F9','#7C5CFF'] : CATS[v].c;
      if(v==='iedereen') cls += ' t-all';
      else st += `background:linear-gradient(155deg,${rgba(c[1],.42)},${rgba(c[2],.14)} 70%),#0E0C1C;border-color:${rgba(c[1],.9)};box-shadow:0 0 26px -8px ${c[1]},inset 0 0 22px -8px ${c[1]};`;
      if(hier.has(i)) cls += ' here';
      inner = `<svg viewBox="0 0 24 24" class="ti" style="width:${t*.4}px;height:${t*.4}px;color:${c[0]}" fill="${v==='iedereen'?'url(#)':'none'}">${v==='iedereen'?ICON.iedereen.replace('<path','<path fill="#fff" stroke="none"'):ICON[v]}</svg><span class="tn">${i+1}</span>`;
    }
    h += `<div class="${cls}" style="${st}"><i class="c1"></i><i class="c2"></i>${inner}</div>`;
  });
  S.teams.forEach((x,i) => {
    h += `<div class="pawn3" id="pawn${i}"><span class="shd"></span><span class="fig" style="transform:rotateX(${-TILT}deg)"><span class="orb3 ${i===S.cur?'now':''}" style="${orbStijl(x.kleur, i===S.cur?40:20)}">${initiaal(x.naam)}</span><span class="stem" style="background:linear-gradient(${TEAMKLEUR[x.kleur].c[1]},transparent)"></span></span></div>`;
  });
  box.innerHTML = h + '</div>';
  zetPionnen();
}
function zetPionnen(){
  const groep = {};
  S.teams.forEach((t,i) => { const k = Math.min(t.pos, S.L-1); (groep[k] = groep[k] || []).push(i); });
  for(const k in groep){ const g = groep[k], [x,y] = ui.pos[k];
    g.forEach((i,j) => { const el = $('#pawn'+i); if(!el) return; const n = g.length, per = n>4 ? Math.ceil(n/2) : n, col = j % per, row = Math.floor(j / per), cnt = row ? n-per : per, dx = (col-(cnt-1)/2)*(n>6 ? Math.min(22, ui.sz*.19) : Math.min(34, ui.sz*.36)), dy = n>4 ? (row ? (n>6?10:14) : (n>6?-10:-14)) : (n>1 ? (j%2 ? 6 : -6) : 0);
      el.classList.toggle('klein', n>6); el.style.left = (x+dx)+'px'; el.style.top = (y+dy)+'px'; }); }
}
async function loop(team, van, naar){
  const stap = naar>van ? 1 : -1;
  const fig = $('#pawn'+team+' .fig');
  for(let p=van; p!==naar; p+=stap){ S.teams[team].pos = p+stap; zetPionnen(); if(fig){ fig.classList.remove('hop'); void fig.offsetWidth; fig.classList.add('hop'); } SND.stap(); await wacht(380); }
}
const wacht = ms => new Promise(r => setTimeout(r, ms));
function toast(txt, team){
  const t = $('#toast'); t.innerHTML = txt; t.className = 'toast glass';
  if(team!==undefined) t.style.color = TEAMKLEUR[S.teams[team].kleur].tekst; else t.style.color = '';
  requestAnimationFrame(()=>t.classList.add('show')); clearTimeout(ui.tt); ui.tt = setTimeout(()=>t.classList.remove('show'), 1800);
}

$('#board').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b || ui.bezig) return;
  const d = b.dataset;
  if('gok' in d){ S.pittigGok = !S.pittigGok; SND.klik(); bord(); }
  else if('geef' in d){ geheim(); }
  else if('gooi' in d){ gooi(); }
  else if('menu' in d){ modal('menu'); }
  else if('regels' in d){ regels(); }
  else if('herstelknop' in d){ if(PREV){ S = JSON.parse(PREV); PREV = null; bord(); toast(tr('Laatste beurt hersteld','Last turn undone')); } }
});

/* ---- dobbelsteen (klassiek) ---- */
const OGEN = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function ogen(n){ $('#die').innerHTML = [...Array(9)].map((_,i)=>`<i style="visibility:${OGEN[n].includes(i)?'visible':'hidden'}"></i>`).join(''); }
async function gooi(){
  ui.bezig = true; const w = $('#dice'); w.classList.add('on'); $('#dice-txt').textContent = '';
  const die = $('#die'); die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); SND.dobbel();
  const zijden = S.dobbel || 6;
  for(let i=0;i<9;i++){ ogen(1+rnd(zijden)); await wacht(90); }
  const n = 1+rnd(zijden); ogen(n); $('#dice-txt').textContent = tr(`${n} ${n===1?'stap':'stappen'} vooruit`, `Move forward ${n} ${n===1?'step':'steps'}`); await wacht(1100);
  w.classList.remove('on');
  const t = S.teams[S.cur], van = t.pos, naar = Math.min(S.L-1, van+n);
  await loop(S.cur, van, naar);
  t.beurt++; S.beurtNr++; S.fase = 'beurt'; ui.bezig = false;
  if(naar>=S.L-1 && !S.finale){ await wacht(400); return winnaar(S.cur); }
  if(naar>=S.L-1) toast(tr('Op de finish! Nu het finalewoord','At the finish! One last word'), S.cur);
  if(S.nogEens===false){ volgendeTeam(); S.beurtNr--; }
  bord();
}

/* ================================================================
   GEHEIM WOORD
   ================================================================ */
function geheim(){
  audio(); wakker();
  const tk = tekenaar(), tm = S.teams[tk.team], soort = kaartSoort();
  ui.kaart = trekWoord(soort, tk.speler); ui.soort = soort; ui.gezien = false; ui.wissel = ((S.mode==='krabbel' && S.opts.wissel) || isKidVar(S.variant) || S.mode==='solo') ? 1 : 0; ui.tijd = tijdVoor(tk.speler);
  bewaar();
  sfeer('roze'); show('secret');
  $('#sc-kick').textContent = soort==='iedereen' ? tr('Iedereen raadt mee','All play') : tm.naam; $('#sc-kick').style.color = TEAMKLEUR[tm.kleur].tekst;
  $('#sc-big').innerHTML = tk.speler.naam ? `${tr('Alleen ','Only ')}<span class="gtxt">${esc(tk.speler.naam)}</span>${tr(' kijkt',' may look')}` : tr('Alleen <span class="gtxt">de tekenaar</span> kijkt','Only <span class="gtxt">the artist</span> may look');
  vulKaart(false);
}
function vulKaart(open){
  const k = ui.kaart, soort = ui.soort;
  const card = $('#sc-card');
  if(!open){
    card.innerHTML = `<div class="holo"></div><div class="lock"><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="4.5" y="10.5" width="15" height="10"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><rect x="11" y="14.5" width="2" height="2" fill="#fff"/></svg></div><div class="dots">${'<i></i>'.repeat(7)}</div>`;
  } else {
    const lang = k.w.length > 16 ? (k.w.length > 22 ? 'xl' : 'l') : '';
    card.innerHTML = `<div class="holo"></div><span class="cat-band" style="background:${catGrad(k.cat)}">${catIc(soort==='iedereen'?'iedereen':k.cat)} ${soort==='iedereen'?tr('Iedereen · ','All play · ')+CATS[k.cat].naam:CATS[k.cat].naam}${k.o?' · '+k.o:''}</span>
      ${k.pic && k.e ? `<div class="emo">${k.e}</div>` : ''}<div class="word disp ${lang} ${k.pic && k.e ? 'sm' : ''}">${esc(k.w)}</div><div class="hint">${k.a.length ? tr('Ook goed: ','Also accepted: ')+k.a.map(esc).join(' · ') : tr('Laat los en het woord verdwijnt','Release to hide the word')}</div>`;
  }
  $('#sc-wissel').style.display = ui.wissel || (S.mode==='krabbel' && S.opts.wissel) || isKidVar(S.variant) || S.mode==='solo' ? '' : 'none';
  $('#sc-wissel').disabled = !ui.wissel || !ui.gezien;
  $('#sc-start').disabled = !ui.gezien;
}
const hold = $('#sc-hold');
function holdAan(e){ e.preventDefault(); hold.classList.add('down'); vulKaart(true); ui.holdT = setTimeout(()=>{ ui.gezien = true; $('#sc-start').disabled=false; $('#sc-wissel').disabled = !ui.wissel; }, 500); }
function holdUit(){ if(!hold.classList.contains('down')) return; hold.classList.remove('down'); clearTimeout(ui.holdT); vulKaart(false); }
hold.addEventListener('pointerdown', holdAan);
['pointerup','pointercancel','pointerleave'].forEach(ev => hold.addEventListener(ev, holdUit));
hold.addEventListener('contextmenu', e => e.preventDefault());
$('#sc-wissel').addEventListener('click', () => { if(!ui.wissel) return; ui.wissel = 0; const tk = tekenaar(); ui.kaart = trekWoord(ui.soort, tk.speler); ui.gezien = false; SND.klik(); vulKaart(false); bewaar(); });
$('#sc-start').addEventListener('click', () => aftellen());
$('#sc-terug').addEventListener('click', () => bord());

/* ================================================================
   AFTELLEN + KLOK
   ================================================================ */
async function aftellen(){
  show('count'); sfeer('paars');
  for(const n of [3,2,1]){ $('#c3').innerHTML = `<b class="disp">${n}</b><small>${tr('Tekenen!','Draw!')}</small>`; SND.tak(); await wacht(900); }
  startKlok();
}
function stopKlok(){ if(T){ ui.verstreken = T.tot - T.rest; clearInterval(T.iv); T = null; } }
function startKlok(){
  stopKlok(); SND.start();
  const alle = ui.soort==='iedereen' || S.mode==='solo';
  T = {tot:ui.tijd, rest:ui.tijd, start:performance.now(), gepauzeerd:false, pauzeVan:0, fase: alle ? 'alle' : 'eigen', lastSec:ui.tijd};
  sfeer(alle ? 'goud' : 'mint'); show('timer');
  bouwKlok(); tikKlok();
  T.iv = setInterval(tikKlok, 100);
}
function bouwKlok(){
  const tk = tekenaar(), tm = S.teams[tk.team], kl = TEAMKLEUR[tm.kleur];
  const stealing = T.fase==='stelen', alle = T.fase==='alle';
  const kleur = (stealing||alle) ? ['#FFE6B0','#FFC15C','#FF5C8A'] : ['#B8FFE8','#3EF0B8','#5B9BFF'];
  ui.ringKleur = kleur;
  $('#ring').innerHTML = ringSvg(kleur) + `<div class="t"><b class="disp" id="secs" style="background:linear-gradient(180deg,#fff 30%,${kleur[0]});-webkit-background-clip:text;background-clip:text;color:transparent">${ui.tijd}</b><span style="${stealing?'color:#FFC15C':''}">${stealing?tr('stelen!','steal!'):tr('seconden','seconds')}</span></div>`;
  const soortNaam = CATS[ui.kaart.cat].naam + (ui.kaart.o ? ' · ' + ui.kaart.o : '');
  let head = `<div class="who">${esc(tekNaam(tk))}${tr(' tekent',' draws')}</div><div class="onderwerp" style="background:${catGrad(ui.kaart.cat)}">${catIc(ui.kaart.cat)} ${tr('Onderwerp: ','Topic: ')}${soortNaam}</div>`;
  if(alle && S.mode==='solo') head += `<div class="tn disp gtxt">${tr('Iedereen raadt!','Everyone guesses!')}</div><div class="rules">${tr('Wie het eerst het goede woord roept: tik op zijn naam.<br>Raden = <b>2 punten</b>, binnen 30 s <b>3</b>. ','Tap whoever gets it first.<br>Score <b>2 points</b>, or <b>3</b> within 30 s. ')}${esc(tk.speler.naam)}${tr(' krijgt <b>1 punt</b>.',' scores <b>1 point</b>.')}</div>`;
  else if(alle) head += `<div class="tn disp gtxt">${tr('Iedereen raadt mee!','All play!')}</div><div class="rules">${tr('Wie het eerst het goede woord roept: tik dat team aan.','Tap the first team to get it right.')}${S.mode==='krabbel'?tr(' Winnaar <b>+1 stap</b>, tekenaar-team ook <b>+1</b>.',' Winner <b>+1 step</b>, artist’s team <b>+1</b> too.'):tr(' Dat team gooit en gaat verder.',' That team rolls and plays on.')}</div>`;
  else if(stealing) head += `<div class="tn disp" style="background:linear-gradient(120deg,#FFE0A3,#FFC15C 40%,#FF8A4C);-webkit-background-clip:text;background-clip:text;color:transparent">${tr('Iedereen mag stelen!','Anyone can steal!')}</div><div class="rules">${tr('Wie het eerst het goede woord roept: tik dat team aan.','Tap the first team to get it right.')}${tr(' Stelen = <b>1 stap</b>.',' Steal for <b>1 step</b>.')}</div>`;
  else {
    head += `<div class="tn disp">${esc(tm.naam)} <span style="color:${kl.tekst}">${tr('raadt','guesses')}</span></div>`;
    head += `<div class="mini ${S.teams.length>5?'twee':''}" style="margin-top:14px">` + S.teams.map((t,i)=>`<div class="r"><i style="background:${TEAMKLEUR[t.kleur].c[1]};box-shadow:0 0 12px ${TEAMKLEUR[t.kleur].c[1]}"></i>${esc(t.naam)}<b>${Math.min(t.pos+1,S.L)}</b></div>`).join('') + `</div>`;
    if(S.mode==='krabbel'){
      const r = [];
      if(S.opts.snel) r.push(`${tr('Binnen 30 s geraden = ','Within 30 s = ')}<b>${2+(S.pittigGok?1:0)}${tr(' stappen',' steps')}</b>${tr(', daarna ',', then ')}${1+(S.pittigGok?1:0)}`); else r.push(`${tr('Geraden = ','Got it = ')}<b>${1+(S.pittigGok?1:0)} ${S.pittigGok?tr('stappen','steps'):tr('stap','step')}</b>`);
      if(S.opts.stelen) r.push(tr('Laatste 15 s mag iedereen stelen','Anyone can steal in the last 15 s'));
      head += `<div class="rules">${r.join('<br>')}</div>`;
    } else head += `<div class="rules">${tr('Geraden = <b>dobbelsteen gooien</b> en meteen weer tekenen.','Got it? <b>Roll the die</b> and draw again.')}</div>`;
  }
  let knoppen = '';
  if(alle || stealing){
    const n = S.teams.length;
    const lijst = S.tiebreak ? S.tiebreak : S.teams.map((_,i)=>i).filter(i => S.mode!=='solo' || i!==tk.team);
    knoppen = `<div class="steal n${n} ${lijst.length>4?'many':''} ${lijst.length>8?'veel':''}">` + lijst.map(i => { const t = S.teams[i], c = TEAMKLEUR[t.kleur]; const eigen = i===tk.team && stealing;
      return `<button class="tb ${c.donker?'dark':''}" data-team="${i}" style="background:linear-gradient(140deg,${c.c[0]},${c.c[1]} 50%,${c.c[2]});box-shadow:0 20px 50px -14px ${c.c[1]},0 0 0 1px rgba(255,255,255,.3) inset"><small>${S.mode==='solo'?tr('Raadt het','Got it'):eigen?tr('Eigen team','Own team'):alle?tr('Raadt het','Got it'):tr('Steelt','Steals')}</small><span>${esc(t.naam)}</span></button>`; }).join('')
      + `<button class="tb glass" data-niemand><small style="color:var(--mute)">${tr('Niemand','No one')}</small><span>${tr('Niet geraden','Missed it')}</span></button></div>`
      + `<div class="row"><button class="ghost glass" data-pauze>${tr('Pauze','Pause')}</button><button class="ghost glass" data-kijk>${tr('Woord','Word')}</button></div>`;
  } else {
    knoppen = `<button class="yes disp" data-geraden>${tr('✓ Geraden','✓ Got it')}</button><div class="row"><button class="ghost glass" data-pauze>${tr('Pauze','Pause')}</button><button class="ghost glass" data-kijk>${tr('Woord','Word')}</button><button class="ghost glass" data-mis>${tr('Niet gelukt','Missed it')}</button></div>`;
  }
  $('#t-panel').innerHTML = `<div class="head glass">${head}</div>${knoppen}`;
}
function ringSvg(k){
  let s = `<svg viewBox="0 0 700 700"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k[0]}"/><stop offset=".5" stop-color="${k[1]}"/><stop offset="1" stop-color="${k[2]}"/></linearGradient><filter id="rb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter><radialGradient id="core"><stop offset="0" stop-color="${k[1]}" stop-opacity=".16"/><stop offset="1" stop-color="${k[1]}" stop-opacity="0"/></radialGradient></defs><circle cx="350" cy="350" r="250" fill="url(#core)"/><g id="ticks">`;
  for(let i=0;i<60;i++){ const a = i/60*Math.PI*2 - Math.PI/2, r2 = i%5 ? 328 : 318; s += `<line x1="${350+Math.cos(a)*338}" y1="${350+Math.sin(a)*338}" x2="${350+Math.cos(a)*r2}" y2="${350+Math.sin(a)*r2}" stroke-width="${i%5?2:3}"/>`; }
  s += `</g><circle cx="350" cy="350" r="280" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="30"/>
    <circle id="arcB" cx="350" cy="350" r="280" fill="none" stroke="url(#rg)" stroke-width="30" transform="rotate(-90 350 350)" filter="url(#rb)" opacity=".9"/>
    <circle id="arc" cx="350" cy="350" r="280" fill="none" stroke="url(#rg)" stroke-width="30" transform="rotate(-90 350 350)"/>
    <circle id="knob" r="9" fill="#fff"/></svg>`;
  return s;
}
function tikKlok(){
  if(!T || T.gepauzeerd) return;
  const verstreken = (performance.now() - T.start)/1000;
  const rest = Math.max(0, T.tot - verstreken); T.rest = rest;
  const sec = Math.ceil(rest);
  // stelen-fase
  if(T.fase==='eigen' && S.mode==='krabbel' && S.opts.stelen && rest <= 15 && S.teams.length>1){ T.fase='stelen'; SND.steel(); sfeer('goud'); bouwKlok(); const rg = $('#ring'); rg.classList.remove('flits'); void rg.offsetWidth; rg.classList.add('flits'); }
  const frac = rest / T.tot, L = 2*Math.PI*280;
  const arc = $('#arc'), arcB = $('#arcB'); if(!arc) return;
  arc.setAttribute('stroke-dasharray', `${L*frac} ${L}`); arcB.setAttribute('stroke-dasharray', `${L*frac} ${L}`);
  const a = frac*Math.PI*2 - Math.PI/2; const kn = $('#knob'); kn.setAttribute('cx', 350+Math.cos(a)*280); kn.setAttribute('cy', 350+Math.sin(a)*280);
  const ticks = $('#ticks').children; for(let i=0;i<60;i++) ticks[i].setAttribute('stroke', i/60 < frac ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.12)');
  $('#secs').textContent = sec;
  $('#ring').classList.toggle('urgent', sec<=10);
  if(sec !== T.lastSec){ T.lastSec = sec; if(sec<=10 && sec>0) (sec%2?SND.tik:SND.tak)(); }
  if(rest<=0){ stopKlok(); SND.op(); uitslag({type:'op'}); }
}
$('#t-panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b || !T) return; const d = b.dataset;
  if('pauze' in d){ T.gepauzeerd = true; T.pauzeVan = performance.now(); modal('pauze'); }
  else if('geraden' in d){ const tijd = T.tot - T.rest; stopKlok(); SND.goed(); uitslag({type:'goed', team:tekenaar().team, tijd}); }
  else if('mis' in d){ stopKlok(); uitslag({type:'mis'}); }
  else if(d.team!==undefined && S.mode==='solo'){ const i = +d.team; const tijd = T.tot - T.rest; stopKlok(); SND.goed(); uitslag({type:'solo', team:i, tijd}); }
  else if(d.team!==undefined){ const i = +d.team; stopKlok(); SND.goed(); uitslag({type: T && T.fase==='stelen' && i===tekenaar().team ? 'goed' : (ui.soort==='iedereen' ? 'alle' : (i===tekenaar().team?'goed':'steel')), team:i, tijd:ui.tijd}); }
  else if('niemand' in d){ stopKlok(); uitslag({type:'mis'}); }
});
// woord nog even bekijken tijdens de klok (vasthouden)
$('#t-panel').addEventListener('pointerdown', e => { const b = e.target.closest('[data-kijk]'); if(!b) return; b.textContent = ui.kaart.w; b.style.color = '#fff'; });
['pointerup','pointercancel','pointerout'].forEach(ev => $('#t-panel').addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-kijk]'); if(b) b.textContent = tr('Woord','Word'); }));
$('#pauze-verder').addEventListener('click', () => { if(T){ T.start += performance.now() - T.pauzeVan; T.gepauzeerd = false; } modal('pauze', false); });
$('#pauze-stop').addEventListener('click', () => { modal('pauze', false); stopKlok(); uitslag({type:'mis'}); });

/* ================================================================
   UITSLAG + SPELREGELS TOEPASSEN
   ================================================================ */
function uitslag(r){
  PREV = JSON.stringify(S);
  const tk = tekenaar(), k = ui.kaart;
  ui.res = r;
  let titel, sub = '', kleur = '#fff', stappen = 0, wie = null;
  if(r.type==='op' || r.type==='mis'){ titel = r.type==='op' ? tr('Tijd is om','Time’s up') : tr('Niet geraden','Missed it'); sfeer('rood'); }
  else { wie = r.team; const tm = S.teams[wie]; kleur = TEAMKLEUR[tm.kleur].tekst; sfeer('mint');
    titel = r.type==='steel' ? tr('Gestolen!','Stolen!') : tr('Geraden!','Got it!');
    sub = esc(tm.naam);
    if(r.type==='solo'){ const p = r.tijd<=30 ? 3 : 2; sub = `${esc(tm.naam)} +${p} <span style="color:var(--mute)">·</span> <span style="color:${TEAMKLEUR[S.teams[tk.team].kleur].tekst}">${esc(tk.speler.naam)} +1</span>`; }
  }
  show('result');
  $('#r-big').innerHTML = titel; $('#r-big').style.color = r.type==='op'||r.type==='mis' ? '#fff' : '';
  $('#r-big').className = 'res-big disp ' + (r.type==='op'||r.type==='mis' ? '' : 'gtxt');
  $('#r-steps').innerHTML = sub ? `<span style="color:${kleur}">${sub}</span>` : '';
  if(r.type==='solo') $('#r-steps').style.fontSize = '38px'; else $('#r-steps').style.fontSize = '';
  $('#r-word').innerHTML = `${tr('Het woord was','The word was')}<b>${esc(k.w)}</b>`;
  // achteraf toch geraden?
  let late = '';
  if(r.type==='op' || r.type==='mis'){
    const lijst = S.tiebreak || S.teams.map((_,i)=>i).filter(i => S.mode!=='solo' || i!==tk.team);
    late = `<div class="late">${tr('Toch op tijd geraden?','Got it in time?')} ${lijst.map(i => `<button data-laat="${i}" style="color:${TEAMKLEUR[S.teams[i].kleur].tekst}">${esc(S.teams[i].naam)}</button>`).join('')}</div>`;
  }
  $('#r-late').innerHTML = late;
  ui.direct = gooitNa(r);
  $('#r-verder').textContent = ui.direct ? tr('Gooi de dobbelsteen ⚄','Roll the die ⚄') : tr('Naar het bord →','Back to board →');
}
// leidt deze uitslag in klassiek tot gooien (en niet tot winst)?
function gooitNa(r){
  if(S.mode!=='klassiek' || S.tiebreak || r.type==='op' || r.type==='mis') return false;
  if(ui.soort==='iedereen') return !(S.finale && S.teams[r.team].pos >= S.L-1);
  return r.type==='goed' && !(S.finale && S.teams[S.cur].pos >= S.L-1);
}
$('#result').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.laat!==undefined){ const i = +b.dataset.laat; const tk = tekenaar();
    const type = S.mode==='solo' ? 'solo' : ui.soort==='iedereen' ? 'alle' : (i===tk.team ? 'goed' : 'steel'); SND.goed(); uitslag({type, team:i, tijd:ui.tijd}); return; }
  if('verder' in b.dataset) verwerk();
});

async function verwerk(){
  const r = ui.res, tk = tekenaar();
  noteer(r, tk);
  bord(); ui.bezig = true;
  await wacht(350);
  if(S.tiebreak){ await verwerkTiebreak(r); ui.bezig=false; return; }
  if(S.mode==='solo') await soloRegels(r, tk); else if(S.mode==='klassiek') await klassiek(r, tk); else await krabbel(r, tk);
  if(ui.direct && S.fase==='gooien' && !S.klaar){ ui.direct = false; await wacht(250); return gooi(); }
  ui.bezig = false;
}

/* ---- prijsjes: bijhouden ---- */
function noteer(r, tk){
  const st = S.stats || (S.stats = {snel:null, geraden:{}, gestolen:{}, mis:{}, teken:{}});
  const tel = (o,k) => { o[k] = (o[k]||0) + 1; };
  if(r.type==='op' || r.type==='mis'){ tel(st.mis, tk.team); return; }
  tel(st.geraden, r.team);
  if(r.type==='steel') tel(st.gestolen, r.team);
  if(tk.speler.naam && r.type!=='steel') tel(st.teken, tk.team+'|'+tk.speler.naam);
  const sec = Math.max(1, Math.round(ui.verstreken ?? ui.tijd));
  if(r.type!=='steel' && (!st.snel || sec < st.snel.s)) st.snel = {s:sec, w:ui.kaart.w, team:tk.team, naam:tk.speler.naam||''};
}
function prijsjes(){
  const st = S.stats; if(!st) return [];
  const top = o => { const e = Object.entries(o).sort((a,b)=>b[1]-a[1]); return e.length && (e.length===1 || e[0][1]>e[1][1]) ? e[0] : null; };
  const kl = i => TEAMKLEUR[S.teams[i].kleur].tekst, tn = i => `<span style="color:${kl(i)}">${esc(S.teams[i].naam)}</span>`;
  const uit = [];
  if(st.snel) uit.push(['⚡️', tr('Snelste tekening','Fastest drawing'), `${st.snel.naam && S.mode!=='solo' ? `<span style="color:${kl(st.snel.team)}">${esc(st.snel.naam)}</span>` : tn(st.snel.team)}: “${esc(st.snel.w)}” ${tr('in','in')} ${st.snel.s} s`]);
  const t = top(st.teken);
  if(t && S.mode!=='solo'){ const [team, naam] = t[0].split('|'); uit.push(['🖍️', tr('Beste tekenaar','Best artist'), `<span style="color:${kl(+team)}">${esc(naam)}</span>: ${t[1]} ${tr('keer geraden','correct')}`]); }
  else { const g = top(st.geraden); if(g && g[1]>1) uit.push(['🎯', S.mode==='solo'?tr('Beste rader','Best guesser'):tr('Beste raders','Best guessers'), `${tn(+g[0])}: ${g[1]} ${tr('woorden','words')}`]); }
  const d = top(st.gestolen); if(d) uit.push(['🦝', tr('Meesterdief','Master thief'), `${tn(+d[0])} ${tr('stal','stole')} ${d[1]} ${d[1]===1?tr('keer','time'):tr('keer','times')}`]);
  const m = top(st.mis); if(m && m[1]>1) uit.push(['🥔', tr('Aardappelprijs','Potato prize'), `${tn(+m[0])}: ${m[1]}${tr(' keer niet geraden',' missed drawings')}`]);
  return uit.slice(0,4);
}

/* ---- ieder voor zich ---- */
async function soloRegels(r, tk){
  const tekenTeam = tk.team;
  if(r.type==='solo'){
    const p = r.tijd<=30 ? 3 : 2, g = S.teams[r.team];
    toast(`${esc(g.naam)} +${p}`, r.team);
    await loop(r.team, g.pos, g.pos+p); await wacht(250);
    await loop(tekenTeam, S.teams[tekenTeam].pos, S.teams[tekenTeam].pos+1);
  } else toast(tr('Niemand had het','No one got it'));
  await wacht(300);
  S.beurtNr++;
  const volgende = (S.cur + 1) % S.teams.length;
  S.cur = volgende;
  if(volgende === S.startTeam){
    const fin = S.teams.map((t,i)=>({t,i})).filter(x => x.t.pos >= S.L-1);
    if(fin.length){ const max = Math.max(...S.teams.map(t=>t.pos)); return winnaar(S.teams.map((t,i)=>i).filter(i => S.teams[i].pos===max)); }
    S.ronde++;
  }
  bord();
}

/* ---- klassieke regels ---- */
async function klassiek(r, tk){
  const t = S.teams[S.cur];
  const opFinish = t.pos >= S.L-1;
  if(ui.soort==='iedereen'){
    if(r.type==='mis' || r.type==='op'){ volgendeTeam(); toast(tr('Niemand had het','No one got it')); return bord(); }
    // wie raadt, krijgt de beurt en gooit
    t.beurt++;
    if(r.team!==S.cur){ S.cur = r.team; toast(`${esc(S.teams[r.team].naam)}${tr(' pakt de beurt!',' takes the turn!')}`, r.team); }
    else toast(tr('Geraden!','Got it!'), r.team);
    if(S.finale && S.teams[S.cur].pos >= S.L-1) return winnaar(S.cur);
    S.fase = 'gooien'; return bord();
  }
  if(r.type==='goed'){
    if(opFinish && S.finale) return winnaar(S.cur);
    S.fase = 'gooien'; if(!ui.direct) toast(tr('Geraden! Gooi de dobbelsteen','Got it! Roll the die'), S.cur); return bord();
  }
  // niet geraden
  t.beurt++; volgendeTeam(); bord();
}
function volgendeTeam(){
  S.cur = (S.cur + 1) % S.teams.length; S.beurtNr++; S.fase = 'beurt'; S.pittigGok = false;
  if(S.cur === S.startTeam) S.ronde++;
}

/* ---- Krabbel-regels ---- */
async function krabbel(r, tk){
  const gok = S.pittigGok;
  if(S.iedereenBeurt){
    const tekenTeam = S.iedereenBeurt.team;
    S.teams[tekenTeam].beurt++;
    if(r.type!=='mis' && r.type!=='op'){
      toast(`${esc(S.teams[r.team].naam)} +1`, r.team);
      await loop(r.team, S.teams[r.team].pos, S.teams[r.team].pos+1);
      if(r.team!==tekenTeam){ await wacht(250); await loop(tekenTeam, S.teams[tekenTeam].pos, S.teams[tekenTeam].pos+1); }
    } else toast(tr('Niemand had het','No one got it'));
    S.iedereenBeurt = null;
    return eindeRonde();
  }
  const t = S.teams[S.cur];
  t.beurt++;
  if(r.type==='goed'){
    let n = (S.opts.snel && r.tijd <= 30) ? 2 : 1; if(gok) n++;
    toast(`${esc(t.naam)} +${n}`, S.cur);
    await loop(S.cur, t.pos, t.pos+n);
  } else if(r.type==='steel'){
    toast(`${esc(S.teams[r.team].naam)}${tr(' steelt +1',' steals +1')}`, r.team);
    await loop(r.team, S.teams[r.team].pos, S.teams[r.team].pos+1);
  }
  await wacht(300);
  S.pittigGok = false; S.beurtNr++;
  const volgende = (S.cur + 1) % S.teams.length;
  if(volgende === S.startTeam){
    // ronde klaar
    if(S.opts.iedereen){ S.iedereenBeurt = {team: (S.ronde - 1 + S.startTeam) % S.teams.length}; S.cur = volgende; return bord(); }
    S.cur = volgende; return eindeRonde();
  }
  S.cur = volgende; bord();
}
function eindeRonde(){
  const fin = S.teams.map((t,i)=>({t,i})).filter(x => x.t.pos >= S.L-1);
  if(fin.length){
    const max = Math.max(...fin.map(x=>x.t.pos));
    const top = fin.filter(x => x.t.pos===max).map(x=>x.i);
    if(top.length===1) return winnaar(top[0]);
    S.tiebreak = top; toast(tr('Gelijkspel! Beslissende kaart','Tie! Deciding card')); S.cur = top[0]; return bord();
  }
  S.ronde++; S.cur = S.startTeam; bord();
}
async function verwerkTiebreak(r){
  if(r.type==='mis' || r.type==='op'){ toast(tr('Nog een keer!','Try again!')); S.cur = S.tiebreak[(S.tiebreak.indexOf(S.cur)+1) % S.tiebreak.length]; S.teams[S.cur].beurt++; return bord(); }
  winnaar(r.team);
}

/* ================================================================
   WINNAAR
   ================================================================ */
function winnaar(i){
  const samen = Array.isArray(i) ? i : [i]; i = samen[0];
  S.klaar = true; PREV = null; bewaar();
  const t = S.teams[i], kl = TEAMKLEUR[t.kleur];
  sfeer('goud'); show('winner'); SND.win();
  $('#w-trophy').style.cssText = orbStijl(t.kleur, 90);
  $('#w-trophy').innerHTML = `<svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/></svg>`;
  $('#w-title').innerHTML = samen.length>1 ? samen.map(j => `<span style="color:${TEAMKLEUR[S.teams[j].kleur].tekst}">${esc(S.teams[j].naam)}</span>`).join(' &amp; ') + tr('<br>winnen samen!','<br>share the win!') : `<span style="color:${kl.tekst}">${esc(t.naam)}</span><br>${tr('wint!','wins!')}`;
  $('#w-title').style.fontSize = samen.length>1 ? '64px' : '';
  const volg = S.teams.map((t,j)=>({t,j})).sort((a,b)=> (b.j===i)-(a.j===i) || b.t.pos-a.t.pos);
  $('#w-rank').innerHTML = volg.map((x,n) => `<div class="r"><b>${n+1}</b><span class="orb" style="${orbStijl(x.t.kleur,16)};width:24px;height:24px"></span>${esc(x.t.naam)}<em>${S.mode==='solo' ? x.t.pos+tr(' punten',x.t.pos===1?' point':' points') : tr('vakje ','square ')+Math.min(x.t.pos+1,S.L)}</em></div>`).join('');
  const pr = prijsjes();
  $('#w-prijs').innerHTML = pr.map(([ic,t,w]) => `<div class="pz glass"><span class="pzi">${ic}</span><span><small>${t}</small><b>${w}</b></span></div>`).join('');
  $('#w-prijs').style.display = pr.length ? '' : 'none';
  if(TEL){ const w = $('#winner'), c = $('.win-c'); w.classList.remove('krap'); if(c.scrollHeight > c.clientHeight + 1) w.classList.add('krap'); }
  confetti();
}
function confetti(){
  const c = $('#confetti'), x = c.getContext('2d'); c.width = 1366; c.height = 1024;
  const kl = ['#FFC15C','#FF5C8A','#3EF0B8','#5B9BFF','#B07CFF','#fff'];
  const p = [...Array(220)].map(() => ({x:Math.random()*1366, y:-Math.random()*900, w:6+Math.random()*10, h:4+Math.random()*8, v:2+Math.random()*4, r:Math.random()*6, s:(Math.random()-.5)*.2, c:kl[rnd(kl.length)], d:(Math.random()-.5)*1.5}));
  cancelAnimationFrame(ui.cf); let t0 = performance.now();
  (function f(t){ x.clearRect(0,0,1366,1024); for(const q of p){ q.y += q.v; q.x += q.d; q.r += q.s; if(q.y>1040 && t-t0<6000){ q.y = -20; q.x = Math.random()*1366; } x.save(); x.translate(q.x,q.y); x.rotate(q.r); x.fillStyle = q.c; x.fillRect(-q.w/2,-q.h/2,q.w,q.h); x.restore(); }
    if(t-t0 < 11000) ui.cf = requestAnimationFrame(f); else x.clearRect(0,0,1366,1024); })(t0);
}
$('#w-again').addEventListener('click', () => { startSpel(); });
$('#w-new').addEventListener('click', () => { S = null; bewaar(); SET.stap = 1; home(); });

/* ================================================================
   MENU + REGELS
   ================================================================ */
function regels(){
  const opties = OPTIES.filter(([k]) => !S || S.mode!=='krabbel' || S.opts[k])
    .map(([,naam,uitleg]) => `<li><b>${naam}</b>: ${uitleg}</li>`).join('');
  const klassiek = S && S.variant==='klassiek';
  $('#rules-body').innerHTML = SET.taal==='en' ? `
  <div><h3>How to play a turn</h3><ol>
    <li>Check <b>who’s drawing</b> and pass them the ${TOESTEL}.</li>
    <li>Only the artist should look. <b>Hold the button</b> to see the word. Release to hide it.</li>
    <li>Tap <b>Start timer</b> and grab a pen or marker. The timer starts after 3-2-1.</li>
    <li>Draw without letters, numbers or talking. Your team <b>guesses out loud</b>.</li>
    <li>Correct guess? Tap <b>Got it</b>. Check “Also accepted” for other answers that count.</li>
    <li>Made a mistake? Tap <b>Undo</b> on the board to undo the last turn.</li>
  </ol>
  <h3 style="margin-top:22px">Cards</h3><ul>${BASIS.map(k=>`<li><b>${CATS[k].naam}</b>: ${({ding:'a thing',dier:'an animal, job or character',doen:'something you do',plek:'a place or building',pittig:'a difficult or abstract idea, only on the board at Harder and Very hard'})[k]}</li>`).join('')}<li><b>All play</b>: all teams guess together</li></ul></div>
  <div><h3>Solo</h3><ul><li>3 to 10 players, no teams. Take turns drawing while <b>everyone else guesses</b>.</li><li>The first correct guess scores <b>2 points</b>, or <b>3</b> within 30 s. The artist scores <b>1 point</b>. Each point moves you one square.</li></ul>
  <h3 style="margin-top:22px">Kids</h3><ul><li>Every word has a <b>picture</b> so kids who can’t read yet can play too.</li><li>Longer turns and rolls of 1 to 3. <b>Take turns</b> and pass to the next team after rolling. First to the finish wins. Swap one word per turn.</li></ul>
  <h3 style="margin-top:22px">Parent &amp; child</h3><ul><li>Each team has kids and parents who take turns drawing. Teams take turns and roll 1 to 3.</li><li><b>Child draws</b> a word with a picture in 90 s. <b>Parent draws</b> a harder word in 60 s, still easy enough for a child to guess.</li></ul>
  <h3 style="margin-top:22px">Classic</h3><ul>
    <li>Your square sets the card type.</li>
    <li><b>Got it</b>? Roll the die, move ahead and have a teammate draw again${klassiek && S.nogEens===false ? '. <b>In this game, take turns</b> and pass to the next team after rolling' : ''}.</li>
    <li><b>Die</b>: choose 1 to 3 (small steps) or 1 to 6 (original rules) during setup${klassiek ? `. This game uses <b>1 – ${S.dobbel||6}</b>` : ''}.</li>
    <li><b>Missed it</b>? The next team plays.</li>
    <li><b>★ square</b>: all teams guess. The first team to get it right takes the turn and rolls.</li>
    <li>At the <b>finish</b>, guess one more word to win.</li></ul>
  <h3 style="margin-top:22px">Panic rules</h3><ul>
    <li>Play without a die. Guess right to move ahead, then pass to the next team.</li>
    ${opties}
    <li>When a team reaches the finish, complete the round. The team furthest ahead wins. If tied, play a deciding card.</li></ul></div>` : `
  <div><h3>Zo werkt een beurt</h3><ol>
    <li>Het scherm zegt <b>wie er tekent</b>. Geef die speler de ${TOESTEL}.</li>
    <li>Alleen de tekenaar <b>houdt de knop vast</b> en ziet het woord. Loslaten = weg.</li>
    <li>Tik <b>Start de tijd</b>, pak een pen of stift. Na 3-2-1 loopt de klok.</li>
    <li>Tekenen zonder letters, cijfers of praten. Het team <b>raadt hardop</b>.</li>
    <li>Goed geraden? Tik op <b>Geraden</b>. Discussie? Bij "Ook goed" staan woorden die ook tellen.</li>
    <li>Verkeerd getikt? <b>Herstel</b> op het bord zet de laatste beurt terug.</li>
  </ol>
  <h3 style="margin-top:22px">Kaarten</h3><ul>${BASIS.map(k=>`<li><b>${CATS[k].naam}</b>: ${({ding:'een voorwerp',dier:'een dier, beroep of figuur',doen:'iets wat je doet',plek:'een plek of gebouw',pittig:'lastig of abstract, alleen op het bord bij Nog moeilijker en Heel moeilijk'})[k]}</li>`).join('')}<li><b>Iedereen raadt mee</b>: alle teams tegelijk</li></ul></div>
  <div><h3>Ieder voor zich</h3><ul><li>3 tot 10 spelers zonder teams. Om de beurt tekent er één, <b>alle anderen raden</b>.</li><li>Wie het eerst raadt: <b>2 punten</b>, binnen 30 s <b>3</b>. De tekenaar krijgt <b>1 punt</b>. Punten zijn stappen op het bord.</li></ul>
  <h3 style="margin-top:22px">Kinderen</h3><ul><li>Elk woord met een <b>plaatje</b>, ook voor kinderen die nog niet lezen.</li><li>Meer tijd, dobbelsteen van 1 tot 3, <b>om de beurt</b>: na het gooien is het volgende team. Wie het eerst bij de finish is wint. Eén keer per beurt een ander woord.</li></ul>
  <h3 style="margin-top:22px">Ouder &amp; kind</h3><ul><li>Elk team heeft kinderen én ouders. Om de beurt tekent een kind en een ouder. Dobbelsteen van 1 tot 3, teams om de beurt.</li><li><b>Kind tekent</b>: woord met plaatje, 90 s. <b>Ouder tekent</b>: iets lastiger woord, 60 s, maar wel te raden voor het kind.</li></ul>
  <h3 style="margin-top:22px">Klassiek</h3><ul>
    <li>Het vakje waar je pion staat bepaalt de soort kaart.</li>
    <li><b>Geraden</b>: gooi de dobbelsteen, loop vooruit en teken meteen weer (een andere speler van je team)${klassiek && S.nogEens===false ? '. <b>Dit spel: om de beurt</b>, na het gooien is het volgende team' : ''}.</li><li><b>Dobbelsteen</b>: 1 tot 3 (kleine stappen) of 1 tot 6 (zoals het origineel), te kiezen bij het instellen${klassiek ? `. Dit spel: <b>1 – ${S.dobbel||6}</b>` : ''}.</li>
    <li><b>Niet geraden</b>: het volgende team is aan de beurt.</li>
    <li><b>★-vakje</b>: alle teams raden. Wie het heeft, krijgt de beurt en gooit.</li>
    <li>Op de <b>finish</b> moet je nog één woord raden om te winnen.</li></ul>
  <h3 style="margin-top:22px">Panic-regels</h3><ul>
    <li>Geen dobbelsteen: geraden = vooruit, en het volgende team is aan de beurt.</li>
    ${opties}
    <li>Bereikt een team de finish, dan wordt de ronde afgemaakt. Wie dan het verst is, wint. Gelijk? Beslissende kaart.</li></ul></div>`;
  modal('menu', false); modal('rules');
}
$('#menu').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if('dicht' in d) modal('menu', false);
  if('regels' in d) regels();
  if('stop' in d){ modal('menu', false); modal('confirm'); }
  if('naarhome' in d){ modal('menu', false); home(); }
});
$('#rules').addEventListener('click', e => { if(e.target.closest('[data-dicht]') || e.target.id==='rules') modal('rules', false); });
$('#confirm').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if('ja' in b.dataset){ S = null; PREV = null; bewaar(); modal('confirm', false); home(); }
  else modal('confirm', false);
});

/* ---------- home-knoppen ---------- */
$('#home-nieuw').addEventListener('click', () => { audio(); SET.stap = 1; setup(); });
$('#home-snel').addEventListener('click', () => {
  // 2 teams, standaardregels; namen zijn niet nodig (eerder ingevulde namen van team 1 en 2 blijven staan)
  audio();
  Object.assign(SET, {mode:'klassiek', aantal:2, niveau:'gezin', duur:'normaal', tijd:60, dobbel:3, nogEens:true, stap:1});
  startSpel();
});
$('#home-verder').addEventListener('click', () => { audio(); wakker(); if(S.fase==='gooien'||true) bord(); });
$('#home-regels').addEventListener('click', () => regels());

/* ---------- menu op het beginscherm ---------- */
$('#home-menu').addEventListener('click', () => { audio(); modal('hmenu'); });
$('#hmenu').addEventListener('click', e => {
  if(e.target.id==='hmenu'){ modal('hmenu', false); return; }
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if('dicht' in d) modal('hmenu', false);
  else if(d.htaal){ kiesTaal(d.htaal); bewaar(); }
  else if('hregels' in d){ modal('hmenu', false); regels(); }
  else if('hinstall' in d){ modal('hmenu', false); installUitleg(); }
});

/* ---------- op het beginscherm zetten ---------- */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; });
function apparaat(){
  const ua = navigator.userAgent;
  if(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if(/Android/.test(ua)) return 'android';
  if(/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return 'mac';
  if(/Firefox/.test(ua)) return 'firefox';
  return 'pc';
}
function installUitleg(){
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  // echte iconen zoals op het toestel
  const svg = d => `<span class="ik"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
  const deel = svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M8 10H6v11h12V10h-2"/>');
  const plus = svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>');
  const drie = '<span class="ik">•••</span>', drieV = '<span class="ik">⋮</span>', edge = '<span class="ik">···</span>';
  const inst = svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 7v6M9.5 10.5L12 13l2.5-2.5"/>');
  const STAP = {
    ios: [tr('iPhone en iPad','iPhone and iPad'), [
      tr('Open doodlepanic.com in <b>Safari</b>. Kom je uit WhatsApp of een andere app? Kies dan eerst <b>Open in Safari</b>.','Open doodlepanic.com in <b>Safari</b>. Coming from WhatsApp or another app? Choose <b>Open in Safari</b> first.'),
      tr(`Tik op ${drie} naast de adresbalk en dan op <b>Deel</b> ${deel}. Zie je de deelknop ${deel} al staan? Tik daar dan meteen op.`,`Tap ${drie} next to the address bar, then <b>Share</b> ${deel}. If you already see the Share button ${deel}, tap it.`),
      tr(`Scroll omlaag en kies <b>Zet op beginscherm</b> ${plus}.`,`Scroll down and choose <b>Add to Home Screen</b> ${plus}.`),
      tr('Laat <b>Open als webapp</b> aan staan en tik op <b>Voeg toe</b>.','Keep <b>Open as Web App</b> switched on and tap <b>Add</b>.')]],
    android: ['Android', [
      tr(`Open doodlepanic.com in <b>Chrome</b> en tik rechtsboven op ${drieV}.`,`Open doodlepanic.com in <b>Chrome</b> and tap ${drieV} at the top right.`),
      tr('Kies <b>Toevoegen aan startscherm</b> (soms heet het <b>App installeren</b>).','Choose <b>Add to Home screen</b> (sometimes called <b>Install app</b>).'),
      tr('Tik op <b>Installeren</b>.','Tap <b>Install</b>.')]],
    pc: [tr('Computer (Chrome of Edge)','Computer (Chrome or Edge)'), [
      tr(`<b>Chrome:</b> klik rechts in de adresbalk op ${inst}. Of open het menu ${drieV}, kies <b>Casten, opslaan en delen</b> en dan <b>Pagina installeren als app</b>.`,`<b>Chrome:</b> click ${inst} at the right of the address bar. Or open the ${drieV} menu, choose <b>Cast, save, and share</b>, then <b>Install page as app</b>.`),
      tr(`<b>Edge:</b> open het menu ${edge}, kies <b>Apps</b> en dan <b>Deze site als app installeren</b>.`,`<b>Edge:</b> open the ${edge} menu, choose <b>Apps</b>, then <b>Install this site as an app</b>.`)]],
    mac: [tr('Mac (Safari)','Mac (Safari)'), [
      tr(`Kies in de menubalk <b>Archief</b> en dan <b>Voeg toe aan Dock</b>. Of klik op de deelknop ${deel} en kies <b>Voeg toe aan Dock</b>.`,`In the menu bar choose <b>File</b>, then <b>Add to Dock</b>. Or click the Share button ${deel} and choose <b>Add to Dock</b>.`)]],
    firefox: ['Firefox', [tr('Firefox op de computer kan geen apps installeren. Zet een bladwijzer, of open doodlepanic.com in Chrome, Edge of Safari.','Firefox on desktop can’t install apps. Add a bookmark, or open doodlepanic.com in Chrome, Edge or Safari.')]],
  };
  const mijn = apparaat();
  const blok = (k, open) => `<details class="inst ${open?'mine':''}" ${open?'open':''}><summary>${STAP[k][0]}${open?`<em>${tr('jouw apparaat','your device')}</em>`:''}</summary><ol>${STAP[k][1].map(x=>`<li>${x}</li>`).join('')}</ol></details>`;
  let h = '';
  if(standalone) h = `<div class="inst-ok">✓ ${tr('Doodle Panic staat al op je beginscherm.','Doodle Panic is already installed.')}</div>`;
  else if(installPrompt) h = `<button class="btn mint inst-knop" data-nu>${tr('Nu installeren','Install now')}</button>`;
  h += blok(mijn, !standalone) + ['ios','android','pc','mac'].filter(k=>k!==mijn).map(k=>blok(k,false)).join('');
  $('#inst-body').innerHTML = h;
  modal('install');
}
$('#install').addEventListener('click', async e => {
  if(e.target.id==='install' || e.target.closest('[data-dicht]')){ modal('install', false); return; }
  if(e.target.closest('[data-nu]') && installPrompt){ installPrompt.prompt(); const r = await installPrompt.userChoice; installPrompt = null; if(r.outcome==='accepted') modal('install', false); }
});

/* ---------- start ---------- */
const vasteTeksten = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
function kiesTaal(taal){
  SET.taal = taal;
  document.documentElement.lang = taal;
  document.title = tr('Doodle Panic – teken en raad','Doodle Panic – Draw and Guess');
  TOESTEL = TEL ? tr('telefoon','phone') : PC ? 'laptop' : 'iPad';
  if(PC && !TEL) $('.home-foot span').textContent = tr('2 tot 10 teams · whiteboard of papier','2 to 10 teams · whiteboard or paper');
  vertaalSpel();
  for(const team of SET.teams){
    if(team.naamIndex>=0) team.naam = namenVoor(taal)[team.naamIndex];
  }
  for(const [el, nl] of vasteTeksten) el.textContent = tr(nl, el.dataset.en);
  if(TEL){
    $('.home-foot span').textContent = tr('2 tot 10 teams · whiteboard of papier','2 to 10 teams · whiteboard or paper');
    $('#rotate b').textContent = tr('Draai je telefoon','Rotate your phone');
    $('#rotate span').textContent = tr('Op de telefoon speel je Doodle Panic rechtop','Play Doodle Panic in portrait on your phone');
  }
  $('.taal').setAttribute('aria-label', tr('Taal','Language'));
  document.querySelectorAll('[data-htaal]').forEach(b => b.classList.toggle('sel', b.dataset.htaal===taal));
  document.querySelectorAll('[data-taal]').forEach(b => {
    const actief = b.dataset.taal===taal;
    b.classList.toggle('sel', actief);
    b.setAttribute('aria-pressed', actief);
  });
}
$('.taal').addEventListener('click', e => {
  const b = e.target.closest('[data-taal]');
  if(b){ kiesTaal(b.dataset.taal); bewaar(); }
});
laad(); kiesTaal(SET.taal); schaal(); home();
// meetscherm: doodlepanic.com/#meet
function meet(){ const m = ui.meet || {}; let d = $('#meetbox'); if(!d){ d = document.createElement('div'); d.id='meetbox'; document.body.appendChild(d); }
  d.style.cssText = 'position:fixed;left:12px;right:12px;top:45%;z-index:999;background:#fff;color:#000;font:600 16px/1.5 system-ui;padding:14px;white-space:pre-wrap';
  d.textContent = `versie ${document.querySelector('script[src^="app.js"]').src.split('v=')[1]}\nscherm ${m.sw}×${m.sh}  pagina ${m.iw}×${m.ih}\nveilig boven ${m.sat}  onder ${m.sab}\napp ${m.app}  ruimte boven ${m.top}  schaal ${m.s}`; }
if(location.hash==='#meet'){ meet(); addEventListener('resize', () => setTimeout(meet, 200)); }
/* ---------- offline + updates ----------
   Nieuwe versie binnen? Dan meteen laden, maar alleen op het beginscherm (nooit midden in een potje).
   Een lopend spel staat in localStorage en blijft dus bewaard. */
if('serviceWorker' in navigator && location.protocol==='https:'){
  const hadVersie = !!navigator.serviceWorker.controller;        // eerste bezoek: niet herladen
  let nieuw = false;
  window.__updateKlaar = () => nieuw && $('#home').classList.contains('on') && !document.querySelector('.modal.on');
  const probeer = () => { if(window.__updateKlaar()) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if(hadVersie){ nieuw = true; probeer(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    // app kwam terug uit de achtergrond: even kijken of er iets nieuws is
    document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') reg.update().catch(()=>{}); });
  }).catch(()=>{});
  ui.updateCheck = probeer;
}
window.__krabbel = { get S(){ return S; }, get SET(){ return SET; } };
})();
