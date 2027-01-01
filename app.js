/* Krabbel — teken-en-raadspel voor whiteboard + iPad */
(() => {
'use strict';
const $ = (q, el = document) => el.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'krabbel-v1';

/* ---------- vaste gegevens ---------- */
const CATS = {
  ding:   {naam:'Ding',            ic:'◆', c:['#FFE6B0','#FFC15C','#E07A1F']},
  dier:   {naam:'Dier & persoon',  ic:'●', c:['#FFC2D3','#FF5C8A','#B0164A']},
  doen:   {naam:'Doen',            ic:'⚡', c:['#B8FFE8','#3EF0B8','#0E9C72']},
  plek:   {naam:'Plek',            ic:'▲', c:['#CFE1FF','#5B9BFF','#2340B5']},
  pittig: {naam:'Pittig',          ic:'✦', c:['#E6D3FF','#B07CFF','#5B2BC9']},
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
];
const NAMEN = ['Team Ananas','Potloodpiraten','Stiftenvreters','De Krabbelaars','Kliederkoppen','Tekentijgers','Schetsheksen','Lijntjeslegendes','Gumgangsters','Krijtkanonnen'];
const OPTIES = [
  ['stelen',  'Stelen',                 'Laatste 15 seconden mogen alle teams meeraden. Gestolen = 1 stap.'],
  ['snel',    'Snel geraden telt dubbel','Binnen 30 seconden geraden = 2 stappen, daarna 1.'],
  ['pittig',  'Durf je Pittig?',         'Vóór je beurt mag je een Pittig-kaart kiezen voor +1 stap extra.'],
  ['iedereen','Iedereen raadt mee',      'Na elke ronde één kaart waarbij alle teams tegelijk raden.'],
  ['wissel',  'Ander woord',             'Eén keer per beurt een ander woord, zonder straf.'],
];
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

/* ---------- niveaus ---------- */
const NIVEAU = [['kind','Kinderen','Makkelijk',[1]], ['gezin','Gezin','Voor iedereen',[1,2]], ['moeilijk','Moeilijk','Meer uitdaging',[2,3]], ['zwaar','Nog moeilijker','Fanatiek',[3,4]], ['extreem','Heel moeilijk','Voor kenners',[4,5]]];
const NIVNAAM = Object.fromEntries(NIVEAU.map(x=>[x[0],x[1]])); NIVNAAM.volwassen = 'Moeilijk';
/* ---------- leeftijd per speler ---------- */
const LFT = [['4','4 – 6 jaar','Woord met plaatje, voor wie nog niet leest'],['7','7 – 9 jaar','Makkelijke woorden met plaatje'],['10','10 – 12 jaar','Makkelijke en gewone woorden'],['13','13 – 17 jaar','Gewone en lastige woorden, nooit de zwaarste'],['18','Volwassen','Het niveau dat je voor het spel kiest']];
const lftVan = p => p.kind ? (p.lft && p.lft!=='18' ? p.lft : '7') : '18';
const lftKort = p => ({4:'4-6 jr',7:'7-9 jr',10:'10-12 jr',13:'13-17 jr',18:'18+'})[lftVan(p)];
/* ---------- woorden ---------- */
const WOORD = {};
for (const k of BASIS) WOORD[k] = WOORDEN[k].trim().split('\n').map(r => { const [w,a,n,e,o] = r.split('|'); return {w, a: a ? a.split(';') : [], n:+n, e:e||'', o:o||''}; });

/* ---------- staat ---------- */
let S = null;
const nieuweInstellingen = () => ({
  stap:1, mode:'klassiek', opts:{stelen:true,snel:true,pittig:true,iedereen:true,wissel:true},
  niveau:'gezin', duur:'normaal', tijd:60, tijdK:90, aantal:3, solo:[], dobbel:3, nogEens:true,
  teams:[0,1,2,3].map(i => ({naam:NAMEN[i], spelers:[]})),
});
let SET = nieuweInstellingen();
let PREV = null;            // voor herstel
let T = null;               // lopende klok
let ui = {};                // tijdelijke dingen per scherm

function bewaar(){ try{ localStorage.setItem(KEY, JSON.stringify({S,SET})); }catch(e){} }
function laad(){ try{ const d = JSON.parse(localStorage.getItem(KEY)); if(d){ if(d.SET) SET = Object.assign(nieuweInstellingen(), d.SET); S = d.S || null; if(SET.niveau==='volwassen') SET.niveau='moeilijk'; if(S && S.niveau==='volwassen') S.niveau='moeilijk'; if(S && !S.variant){ S.variant = S.mode; S.finale = S.mode==='klassiek'; } } }catch(e){} }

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
  steel: () => { toon(440,.18,'sawtooth',.1,0,880); toon(440,.18,'sawtooth',.1,.22,880); },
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
const TOESTEL = TEL ? 'telefoon' : 'iPad';
if(TEL) document.documentElement.classList.add('phone');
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
  const bs = Math.min(398/880, (H*0.34)/700);                // bord: zo breed als kan, hooguit ruim een derde van de hoogte
  const ring = Math.max(220, Math.min(320, H*0.33));
  st.style.cssText = `width:430px;height:${H}px;transform:translate(-50%,-50%) scale(${s});--sat:${Math.max(sat,10)}px;--sab:${Math.max(sab,0)}px;--bs:${bs};--bw:${880*bs}px;--bh:${700*bs}px;--ring:${ring}px`;
}
addEventListener('resize', schaal); addEventListener('orientationchange', () => setTimeout(schaal, 300));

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
const catNaam = k => k==='iedereen' ? 'Iedereen raadt mee' : CATS[k].naam;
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
}

/* ================================================================
   INSTELLEN
   ================================================================ */
const VARIANT = {
  klassiek: {naam:'Klassiek', kort:'De bekende regels, met dobbelsteen', engine:'klassiek', finale:true,
    regels:['Het vakje waar je pion staat bepaalt de soort kaart','Geraden? Gooi de dobbelsteen en teken meteen weer (of kies: om de beurt)','Dobbelsteen 1 – 3 of 1 – 6, jij kiest','Niet geraden: het volgende team is aan de beurt','Sterrenvakje: alle teams raden mee','Op de finish nog één woord raden om te winnen']},
  krabbel: {naam:'Krabbel-regels', kort:'Nieuwe regels, jij kiest wat meedoet', engine:'krabbel', finale:false,
    regels:['Geen dobbelsteen: geraden = vooruit','Om de beurt, iedereen tekent even vaak','Wie na de ronde het verst voorbij de finish is, wint']},
  kind: {naam:'Kinderen', kort:'Woord mét plaatje, meer tijd, simpel', engine:'klassiek', finale:false,
    regels:['Bij elk woord een plaatje: ook voor kinderen die nog niet lezen','Alleen makkelijke, bekende woorden','Meer tijd per beurt (standaard 90 seconden)','Geraden? Gooi de dobbelsteen (1 – 3), dan is het volgende team','Om de beurt: niemand zit lang te wachten','Wie als eerste bij de finish is, wint','Geen Pittig-kaarten, niemand kan stelen','Eén keer per beurt mag je een ander woord kiezen']},
  solo: {naam:'Ieder voor zich', kort:'3 tot 8 spelers, zonder teams', engine:'solo', finale:false,
    regels:['Geen teams: iedereen speelt voor zichzelf','Om de beurt tekent één speler, alle anderen raden','Wie het eerst raadt: 2 punten, binnen 30 seconden 3','De tekenaar krijgt 1 punt als iemand het raadt','Punten zijn stappen op het bord','Bereikt iemand de finish, dan wordt de ronde afgemaakt: wie het verst is, wint']},
  ouderkind: {naam:'Ouder & kind', kort:'Teams met kinderen én ouders, om en om', engine:'klassiek', finale:false,
    regels:['Elk team heeft minstens één kind en één ouder','Om de beurt tekent een kind en een ouder','Kind tekent: woord mét plaatje, 90 seconden','Ouder tekent: iets lastiger woord, 60 seconden, maar wel te raden voor het kind','Geraden? Gooi de dobbelsteen (1 – 3), dan is het volgende team','Wie als eerste bij de finish is, wint']},
};
const isKidVar = v => v==='kind' || v==='ouderkind';
function setup(stap){
  if(stap) SET.stap = stap;
  if(!VARIANT[SET.mode]) SET.mode = 'klassiek';
  sfeer('paars'); show('setup');
  const st = SET.stap, V = VARIANT[SET.mode], vm = SET.mode;
  const s3 = vm==='kind' ? `${({kort:'kort',normaal:'normaal',lang:'lang'})[SET.duur]} · ${SET.tijdK} s`
           : vm==='ouderkind' ? `${({kort:'kort',normaal:'normaal',lang:'lang'})[SET.duur]} · 90 / 60 s`
           : `${NIVNAAM[SET.niveau]} · ${({kort:'kort',normaal:'normaal',lang:'lang'})[SET.duur]} · ${SET.tijd} s`;
  const nav = [['Spelvorm', V.naam], vm==='solo' ? ['Spelers', `${SET.solo.length} spelers`] : ['Teams', `${SET.aantal} teams`], [isKidVar(vm)?'Speelduur':'Niveau & tijd', s3]];
  $('#setup-nav').innerHTML = `<div class="lab" style="margin-bottom:8px">Nieuw spel</div>` + nav.map((n,i) =>
    `<button class="step ${st===i+1?'on':''} ${st>i+1?'done':''}" data-stap="${i+1}"><span class="n">${st>i+1?'✓':i+1}</span><span><div class="t">${n[0]}</div><div class="d">${esc(n[1])}</div></span></button>`).join('')
    + `<div style="margin-top:auto" class="lab">Tip</div><div style="font-size:15px;color:var(--mute);margin-top:8px;line-height:1.45">${TEL?'Leg de telefoon bij het whiteboard, met het geluid aan. Het scherm blijft aan.':'Zet de iPad liggend op een standaard naast het whiteboard, met het geluid aan.'}</div>`;

  let h = '';
  if(st===1){
    const icoon = {klassiek:'⚄', krabbel:'✦', solo:'◉', kind:'🧸', ouderkind:'👨‍👧'};
    h = `<div class="h2 disp">Hoe wil je spelen?</div><div class="lead">Kies een spelvorm. Rechts zie je meteen hoe die werkt.</div>
    <div class="vwrap">
      <div class="vlist">` + Object.entries(VARIANT).map(([k,v]) =>
        `<button class="vrow glass ${vm===k?'sel':''}" data-mode="${k}"><span class="vic">${icoon[k]}</span><span><div class="vt">${v.naam}</div><div class="vd">${v.kort}</div></span><span class="radio"></span></button>`).join('') + `</div>
      <div class="vdet glass"><div class="mt disp">${V.naam}</div><ul class="vul">${V.regels.map(r=>`<li>${r}</li>`).join('')}</ul>` +
      (vm==='krabbel' ? `<div class="lab" style="margin:18px 0 2px">Regels aan of uit</div>` + OPTIES.map(([k,t,d]) =>
        `<button class="opt ${SET.opts[k]?'on':''}" data-opt="${k}"><span><div class="ot">${t}</div><div class="od">${d}</div></span><span class="tog"></span></button>`).join('') : '') +
      (isKidVar(vm) ? `<div class="vpics"><span>🐘</span><span>🚀</span><span>🍦</span><span>🏰</span><span>🦋</span></div><div class="od" style="margin-top:8px">Zo ziet de tekenaar het woord, met plaatje erbij.</div>` : '') +
      `</div>
    </div>`;
  }
  if(st===2 && vm==='solo'){
    h = `<div class="h2 disp">Wie spelen er mee?</div><div class="lead">Iedereen speelt voor zichzelf: 3 tot 8 spelers. Tik op de <b style="color:var(--ding)">leeftijd</b> naast een naam: kinderen krijgen woorden die bij hun leeftijd passen.</div>
    <div class="solo-list">` + SET.solo.map((p,j) => `<div class="srow glass"><span class="orb" style="${orbStijl(j)}"></span><span class="sn">${esc(p.naam)}</span><button class="kid2 ${p.kind?'on':''}" data-skind="${j}">${lftKort(p)}</button><button class="sdel" data-sdel="${j}" aria-label="Verwijder">×</button></div>`).join('') +
      (SET.solo.length < 8 ? `<form class="addp srow-add glass" data-soloadd><input placeholder="Naam speler ${SET.solo.length+1}" maxlength="16" enterkeyhint="done"><button>+ Erbij</button></form>` : '') + `</div><div class="warn" id="warn"></div>`;
  }
  if(st===2 && vm!=='solo'){
    const lead = vm==='kind' ? 'Vul per team de namen van de kinderen in. Tik op de <b style="color:var(--ding)">leeftijd</b> om die aan te passen.'
      : vm==='ouderkind' ? 'Zet in elk team minstens één kind en één ouder. Tik op <b style="color:var(--ding)">Ouder</b> om aan te geven wie een kind is en hoe oud.'
      : 'Vul per team de spelers in. Tik op de <b style="color:var(--ding)">leeftijd</b> naast een naam: kinderen krijgen woorden die bij hun leeftijd passen.';
    h = `<div class="h2 disp">Wie spelen er mee?</div><div class="lead">${lead}</div>
    <div class="count">` + [2,3,4].map(n => `<button class="${SET.aantal===n?'sel':''}" data-aantal="${n}">${n}</button>`).join('') + `<span style="align-self:center;margin-left:18px;color:var(--mute);font-size:17px">teams</span></div>
    <div class="teams">` + SET.teams.slice(0,SET.aantal).map((t,i) => `
      <div class="tcard glass">
        <div class="thead"><span class="orb" style="${orbStijl(i)}"></span><input class="tname" data-tnaam="${i}" value="${esc(t.naam)}" maxlength="22" aria-label="Teamnaam"><button class="dice-n" data-shuffle="${i}" aria-label="Andere naam">↻</button></div>
        <div class="players">${t.spelers.map((p,j) => `<span class="pl"><span>${esc(p.naam)}</span><button class="kid ${p.kind?'on':''}" data-kind="${i}.${j}">${vm==='ouderkind'&&!p.kind?'Ouder':lftKort(p)}</button><button data-del="${i}.${j}" aria-label="Verwijder">×</button></span>`).join('') || '<span style="color:var(--dim);font-size:16px;padding:10px 0">Nog geen spelers</span>'}</div>
        <form class="addp" data-add="${i}"><input placeholder="${vm==='kind'?'Naam kind':'Naam speler'}" maxlength="16" enterkeyhint="done"><button>+ Erbij</button></form>
      </div>`).join('') + `</div><div class="warn" id="warn"></div>`;
  }
  if(st===3){
    const min = vm==='solo' ? {kort:'± 20 min',normaal:'± 30 min',lang:'± 45 min'} : vm==='klassiek' ? {kort:'± 25 min',normaal:'± 45 min',lang:'± 70 min'} : vm==='krabbel' ? {kort:'± 20 min',normaal:'± 35 min',lang:'± 60 min'} : {kort:'± 15 min',normaal:'± 25 min',lang:'± 35 min'};
    const nn = vm==='solo' ? SET.solo.length : SET.aantal;
    for(const k of ['kort','normaal','lang']){ const m = schatMin(vm, bordLengte(vm,k,nn), nn); if(m) min[k] = `± ${m} min`; }
    const duur = `<div class="seg-row"><div class="lab">Speelduur</div><div class="seg">
      ${['kort','normaal','lang'].map(k => `<button class="${SET.duur===k?'sel':''}" data-duur="${k}"><b>${k[0].toUpperCase()+k.slice(1)}</b><small>${min[k]} · bord van ${bordLengte(vm,k,SET.aantal)+(vm==='solo'?1:0)} vakjes</small></button>`).join('')}
    </div></div>`;
    if(vm==='kind'){
      h = `<div class="h2 disp">Speelduur</div><div class="lead">Alle woorden zijn kinderwoorden, met een plaatje erbij.</div>${duur}
      <div class="seg-row"><div class="lab">Tijd per beurt</div><div class="seg">
        ${[[60,'Vlot'],[90,'Standaard'],[120,'Rustig, voor de kleintjes']].map(([k,t]) => `<button class="${SET.tijdK===k?'sel':''}" data-tijdk="${k}"><b>${k} sec</b><small>${t}</small></button>`).join('')}
      </div></div>`;
    } else if(vm==='ouderkind'){
      h = `<div class="h2 disp">Speelduur</div><div class="lead">De woorden en de tijd regelt Krabbel zelf, passend bij wie er tekent.</div>${duur}
      <div class="seg-row"><div class="lab">Zo is het verdeeld</div><div class="seg">
        <div class="info glass"><b>🧸 Kind tekent</b><small>Makkelijk woord mét plaatje · 90 seconden</small></div>
        <div class="info glass"><b>Ouder tekent</b><small>Iets lastiger, wel te raden voor een kind · 60 seconden</small></div>
      </div></div>`;
    } else {
      h = `<div class="h2 disp">Niveau en speelduur</div><div class="lead">Kinderen krijgen altijd woorden die bij hun leeftijd passen, ook op Heel moeilijk.</div>
      <div class="seg-row"><div class="lab">Niveau van de woorden</div><div class="seg vijf">
        ${NIVEAU.map(([k,t,d]) => `<button class="${SET.niveau===k?'sel':''}" data-niveau="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div>${duur}
      <div class="seg-row"><div class="lab">Tijd per beurt</div><div class="seg">
        ${[[45,'Snel'],[60,'Standaard'],[90,'Rustig']].map(([k,t]) => `<button class="${SET.tijd===k?'sel':''}" data-tijd="${k}"><b>${k} sec</b><small>${t}</small></button>`).join('')}
      </div></div>` + (vm==='klassiek' ? `
      <div class="seg-row duo"><div><div class="lab">Dobbelsteen</div><div class="seg">
        ${[[3,'1 – 3','Kleine stappen'],[6,'1 – 6','Zoals het origineel']].map(([k,t,d]) => `<button class="${SET.dobbel===k?'sel':''}" data-dobbel="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div><div><div class="lab">Na goed geraden</div><div class="seg">
        ${[[1,'Nog een keer','Zoals het origineel'],[0,'Om de beurt','Daarna volgend team']].map(([k,t,d]) => `<button class="${+SET.nogEens===k?'sel':''}" data-nogeens="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}
      </div></div>
      </div></div>` : '');
    }
  }
  $('#setup-body').innerHTML = h;
  $('#setup-body').classList.toggle('dicht', st===3 && vm==='klassiek');
  $('#setup-foot').innerHTML = `<button class="ghost glass" data-terug>${st===1?'← Terug':'← Vorige'}</button>` +
    (st<3 ? `<button class="btn" data-verder>Volgende: ${['',vm==='solo'?'spelers':'teams',isKidVar(vm)?'speelduur':'niveau en tijd'][st]} →</button>` : `<button class="btn" data-startspel>Start het spel ▶</button>`);
}
function bordLengte(mode, duur, n){
  const b = LENGTE[mode==='klassiek' && SET.dobbel===3 ? 'klassiek3' : mode][duur];
  if(mode==='krabbel'){ return Math.round(b * ({2:1.3,3:1.15,4:1}[n])); }
  return b;
}
function teamsOk(){
  if(SET.mode==='solo') return SET.solo.length < 3 ? 'Ieder voor zich speel je met minstens 3 spelers.' : '';
  for(let i=0;i<SET.aantal;i++){ const t = SET.teams[i]; if(!t.spelers.length) return `Team "${t.naam}" heeft nog geen spelers.`; if(!t.naam.trim()) return 'Elk team heeft een naam nodig.';
    if(SET.mode==='ouderkind' && (!t.spelers.some(p=>p.kind) || !t.spelers.some(p=>!p.kind))) return `Team "${t.naam}" heeft minstens één kind én één ouder nodig. Tik op Kind/Ouder om te wisselen.`; }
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
  else if(d.shuffle){ const i=+d.shuffle; const bezet=SET.teams.map(t=>t.naam); const vrij=NAMEN.filter(n=>!bezet.includes(n)); SET.teams[i].naam = vrij[rnd(vrij.length)]; setup(); }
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
  $('#lft-titel').textContent = `Hoe oud is ${p.naam}?`;
  $('#lft-keus').innerHTML = LFT.filter(x => !(kids && ['13','18'].includes(x[0]))).map(([k,t,d]) => `<button class="${lftVan(p)===k?'sel':''}" data-lft="${k}"><b>${k==='18'&&SET.mode==='ouderkind'?'Ouder':t}</b><small>${d}</small></button>`).join('');
  modal('leeftijd');
}
$('#leeftijd').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.lft && lftDoel){ const k = b.dataset.lft; lftDoel.kind = k!=='18'; lftDoel.lft = k; SND.klik(); }
  modal('leeftijd', false); lftDoel = null; bewaar(); setup();
});
$('#setup').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, inp = f.querySelector('input'), n = inp.value.trim();
  if('soloadd' in f.dataset){ if(!n || SET.solo.length>=8) return; SET.solo.push({naam:n.slice(0,16), kind:false, lft:'18'}); bewaar(); setup(); const nf = document.querySelector('form[data-soloadd] input'); if(nf) nf.focus(); return; }
  const i = +f.dataset.add;
  if(!n) return; { const kind = SET.mode==='kind' || (SET.mode==='ouderkind' && SET.teams[i].spelers.some(p=>!p.kind) && !SET.teams[i].spelers.some(p=>p.kind)); SET.teams[i].spelers.push({naam:n.slice(0,16), kind, lft: kind ? '7' : '18'}); } bewaar(); setup();
  const nf = document.querySelector(`form[data-add="${i}"] input`); if(nf) nf.focus();
});
$('#setup').addEventListener('input', e => { if(e.target.dataset.tnaam!==undefined){ SET.teams[+e.target.dataset.tnaam].naam = e.target.value; bewaar(); } });

/* ================================================================
   SPEL
   ================================================================ */
function maakBord(mode, L, variant){
  const v = [];
  // patroon zonder dezelfde soort naast elkaar
  const vol = ['ding','doen','dier','plek','pittig','ding','dier','doen','plek','ding','pittig','dier','plek','doen'];
  const pat = isKidVar(variant) ? ['ding','dier','doen','plek','dier','ding','plek','doen'] : vol;
  for(let i=0;i<L;i++) v.push(pat[i % pat.length]);
  if(mode==='klassiek') for(let i=6;i<L-1;i+=7) v[i]='iedereen';
  v[0]='start'; v[L-1]='finish';
  return v;
}
function startSpel(){
  const solo = SET.mode==='solo', n = solo ? SET.solo.length : SET.aantal, L = bordLengte(SET.mode, SET.duur, n) + (solo ? 1 : 0);
  S = {
    variant:SET.mode, mode:VARIANT[SET.mode].engine, finale:VARIANT[SET.mode].finale, opts:{...SET.opts}, niveau:SET.niveau, tijd: SET.mode==='kind' ? SET.tijdK : SET.tijd, L,
    bord: maakBord(VARIANT[SET.mode].engine, L, SET.mode),
    teams: solo ? SET.solo.map((p,i) => ({naam:p.naam, kleur:i, spelers:[{...p}], pos:0, beurt:0, klaar:false}))
      : SET.teams.slice(0,n).map((t,i) => ({naam:t.naam.trim(), kleur:i, spelers:ordenSpelers(t.spelers), pos:0, beurt:rnd(t.spelers.length), klaar:false})),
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
  let pool = WOORD[cat].filter(x => ok(x) && !S.gebruikt[cat].includes(x.w));
  if(!pool.length){ S.gebruikt[cat] = []; pool = WOORD[cat].filter(ok); }
  if(!pool.length) pool = WOORD[cat];
  const x = pool[rnd(pool.length)]; S.gebruikt[cat].push(x.w);
  return {...x, cat, pic};
}

/* ---- bordscherm ---- */
function bord(){
  stopKlok(); show('board'); sfeer('paars');
  const st = S.teams;
  $('#b-pills').innerHTML = `<div class="pill glass">${VARIANT[S.variant].naam}</div><div class="pill glass">Ronde <b>${S.ronde}</b></div>${isKidVar(S.variant)?'':`<div class="pill glass">Niveau <b>${NIVNAAM[S.niveau]}</b></div>`}<button class="pill glass sq" data-menu aria-label="Menu" style="color:#fff;font-size:20px">☰</button>`;
  tekenBord();
  // stand
  const volg = st.map((t,i)=>({t,i})).sort((a,b)=>b.t.pos-a.t.pos);
  if(S.mode==='solo') $('#b-stand').innerHTML = volg.map(({t,i},n) => `<div class="team solo-t"><span class="rk">${n+1}</span><span class="orb" style="${orbStijl(t.kleur, i===S.cur?34:16)};width:30px;height:30px${i===S.cur?';outline:3px solid rgba(255,255,255,.18);outline-offset:3px':''}"></span><div class="nm" style="${i===S.cur?'color:#fff':''}">${esc(t.naam)}${t.spelers[0].kind?` <span class="kidtag">${lftKort(t.spelers[0])}</span>`:''}</div><div class="sc disp ${i===S.cur?'gtxt':''}">${t.pos}<small>${t.pos===1?'punt':'punten'}</small></div></div>`).join('');
  else $('#b-stand').innerHTML = volg.map(({t,i}) => `<div class="team"><span class="orb" style="${orbStijl(i, i===S.cur?40:24)}${i===S.cur?';outline:3px solid rgba(255,255,255,.18);outline-offset:3px':''}"></span><div style="min-width:0"><div class="nm">${esc(t.naam)}</div><div class="pls">${t.spelers.map((p,j)=> (j===t.beurt%t.spelers.length && i===tekenaar().team) ? `<b style="color:#fff">${esc(p.naam)}</b>` : esc(p.naam)).join(' · ')}</div></div><div class="sc disp ${i===S.cur?'gtxt':''}">${Math.min(t.pos+1,S.L)}<small>van ${S.L}</small></div></div>`).join('');
  $('#b-legend').innerHTML = BASIS.filter(k => S.bord.includes(k)).map(k => `<div class="lg"><span class="lgi" style="color:${CATS[k].c[0]};border-color:${CATS[k].c[1]};box-shadow:0 0 14px -4px ${CATS[k].c[1]}">${catIc(k)}</span>${CATS[k].naam}</div>`).join('') +
    (S.mode==='klassiek' || (S.mode==='krabbel' && S.opts.iedereen) ? `<div class="lg"><span class="lgi" style="color:#fff;border-color:#E879F9;box-shadow:0 0 14px -4px #E879F9">${catIc('iedereen')}</span>${S.mode==='klassiek'?'Iedereen (★)':'Iedereen: na ronde'}</div>` : '');
  { const verberg = S.mode==='solo' && S.teams.length>5, lg = $('#b-legend'); lg.style.display = lg.previousElementSibling.style.display = lg.previousElementSibling.previousElementSibling.style.display = verberg ? 'none' : ''; }
  $('#b-herstel').disabled = !PREV;
  // volgende beurt
  const tk = tekenaar(), tm = S.teams[tk.team], kl = TEAMKLEUR[tm.kleur];
  const av = $('#b-avatar'); av.textContent = initiaal(tk.speler.naam); av.style.cssText = orbStijl(tm.kleur, 60) + ';box-shadow:0 0 0 6px rgba(255,255,255,.06),0 0 60px -6px '+kl.c[1];
  let small = 'Volgende beurt', line = '', chips = '', knop = '';
  if(S.fase==='gooien'){
    small = 'Geraden! Nog een keer'; line = `<span style="color:${kl.tekst}">${esc(tm.naam)}</span> mag gooien`;
    knop = `<button class="btn" data-gooi>Gooi de dobbelsteen ⚄</button>`;
  } else {
    const soort = kaartSoort();
    if(S.iedereenBeurt) small = 'Einde ronde · iedereen raadt mee';
    if(S.tiebreak) small = 'Gelijkspel · beslissende kaart';
    if(S.finale && tm.pos>=S.L-1 && !S.iedereenBeurt) small = 'Finale · raad dit woord en je wint';
    line = S.mode==='solo' ? `<span style="color:${kl.tekst}">${esc(tk.speler.naam)}</span> tekent, <span class="gtxt">iedereen raadt</span>` : `<span style="color:${kl.tekst}">${esc(tk.speler.naam)}</span> tekent ${soort==='iedereen' ? 'voor <span class="gtxt">iedereen</span>' : 'voor '+esc(tm.naam)}`;
    chips = `<span class="chip" style="color:#06060C;background:${catGrad(soort)}">${catIc(soort)} ${catNaam(soort)}${soort==='iedereen'?'':'-kaart'}</span>`;
    if(S.mode==='krabbel' && S.opts.pittig && !S.iedereenBeurt && !S.tiebreak) chips += `<button class="chip dare ${S.pittigGok?'on':''}" data-gok>${S.pittigGok?'✓ Pittig gekozen: +1 stap':'Durf je Pittig? +1 stap'}</button>`;
    if(tk.speler.kind) chips += `<span class="chip" style="color:var(--ding);box-shadow:0 0 0 1px rgba(255,193,92,.5) inset">Woord voor ${lftKort(tk.speler)}</span>`;
    knop = `<button class="btn" data-geef>Geef de ${TOESTEL} aan ${esc(tk.speler.naam)} →</button>`;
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
    g.forEach((i,j) => { const el = $('#pawn'+i); if(!el) return; const n = g.length, per = n>4 ? Math.ceil(n/2) : n, col = j % per, row = Math.floor(j / per), cnt = row ? n-per : per, dx = (col-(cnt-1)/2)*Math.min(34, ui.sz*.36), dy = n>4 ? (row ? 14 : -14) : (n>1 ? (j%2 ? 6 : -6) : 0);
      el.style.left = (x+dx)+'px'; el.style.top = (y+dy)+'px'; }); }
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
  else if('herstelknop' in d){ if(PREV){ S = JSON.parse(PREV); PREV = null; bord(); toast('Laatste beurt hersteld'); } }
});

/* ---- dobbelsteen (klassiek) ---- */
const OGEN = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function ogen(n){ $('#die').innerHTML = [...Array(9)].map((_,i)=>`<i style="visibility:${OGEN[n].includes(i)?'visible':'hidden'}"></i>`).join(''); }
async function gooi(){
  ui.bezig = true; const w = $('#dice'); w.classList.add('on'); $('#dice-txt').textContent = '';
  const die = $('#die'); die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); SND.dobbel();
  const zijden = S.dobbel || 6;
  for(let i=0;i<9;i++){ ogen(1+rnd(zijden)); await wacht(90); }
  const n = 1+rnd(zijden); ogen(n); $('#dice-txt').textContent = `${n} ${n===1?'stap':'stappen'} vooruit`; await wacht(1100);
  w.classList.remove('on');
  const t = S.teams[S.cur], van = t.pos, naar = Math.min(S.L-1, van+n);
  await loop(S.cur, van, naar);
  t.beurt++; S.beurtNr++; S.fase = 'beurt'; ui.bezig = false;
  if(naar>=S.L-1 && !S.finale){ await wacht(400); return winnaar(S.cur); }
  if(naar>=S.L-1) toast('Op de finish! Nu het finalewoord', S.cur);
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
  $('#sc-kick').textContent = soort==='iedereen' ? 'Iedereen raadt mee' : tm.naam; $('#sc-kick').style.color = TEAMKLEUR[tm.kleur].tekst;
  $('#sc-big').innerHTML = `Alleen <span class="gtxt">${esc(tk.speler.naam)}</span> kijkt`;
  vulKaart(false);
}
function vulKaart(open){
  const k = ui.kaart, soort = ui.soort;
  const card = $('#sc-card');
  if(!open){
    card.innerHTML = `<div class="holo"></div><div class="lock"><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="4.5" y="10.5" width="15" height="10"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><rect x="11" y="14.5" width="2" height="2" fill="#fff"/></svg></div><div class="dots">${'<i></i>'.repeat(7)}</div>`;
  } else {
    const lang = k.w.length > 16 ? (k.w.length > 22 ? 'xl' : 'l') : '';
    card.innerHTML = `<div class="holo"></div><span class="cat-band" style="background:${catGrad(k.cat)}">${catIc(soort==='iedereen'?'iedereen':k.cat)} ${soort==='iedereen'?'Iedereen · '+CATS[k.cat].naam:CATS[k.cat].naam}${k.o?' · '+k.o:''}</span>
      ${k.pic && k.e ? `<div class="emo">${k.e}</div>` : ''}<div class="word disp ${lang} ${k.pic && k.e ? 'sm' : ''}">${esc(k.w)}</div><div class="hint">${k.a.length ? 'Ook goed: '+k.a.map(esc).join(' · ') : 'Laat los en het woord verdwijnt'}</div>`;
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
  for(const n of [3,2,1]){ $('#c3').innerHTML = `<b class="disp">${n}</b><small>Naar het whiteboard!</small>`; SND.tak(); await wacht(900); }
  startKlok();
}
function stopKlok(){ if(T){ clearInterval(T.iv); T = null; } }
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
  $('#ring').innerHTML = ringSvg(kleur) + `<div class="t"><b class="disp" id="secs" style="background:linear-gradient(180deg,#fff 30%,${kleur[0]});-webkit-background-clip:text;background-clip:text;color:transparent">${ui.tijd}</b><span>seconden</span></div>`;
  const soortNaam = CATS[ui.kaart.cat].naam + (ui.kaart.o ? ' · ' + ui.kaart.o : '');
  let head = `<div class="who">${esc(tk.speler.naam)} tekent</div><div class="onderwerp" style="background:${catGrad(ui.kaart.cat)}">${catIc(ui.kaart.cat)} Onderwerp: ${soortNaam}</div>`;
  if(alle && S.mode==='solo') head += `<div class="tn disp gtxt">Iedereen raadt!</div><div class="rules">Wie het eerst het goede woord roept: tik op zijn naam.<br>Raden = <b>2 punten</b>, binnen 30 s <b>3</b>. ${esc(tk.speler.naam)} krijgt <b>1 punt</b>.</div>`;
  else if(alle) head += `<div class="tn disp gtxt">Iedereen raadt mee!</div><div class="rules">Wie het eerst het goede woord roept: tik dat team aan.${S.mode==='krabbel'?' Winnaar <b>+1 stap</b>, tekenaar-team ook <b>+1</b>.':' Dat team gooit en gaat verder.'}</div>`;
  else if(stealing) head += `<div class="tn disp" style="background:linear-gradient(120deg,#FFE0A3,#FFC15C 40%,#FF8A4C);-webkit-background-clip:text;background-clip:text;color:transparent">Iedereen mag stelen!</div><div class="rules">Wie het eerst het goede woord roept: tik dat team aan. Stelen = <b>1 stap</b>.</div>`;
  else {
    head += `<div class="tn disp">${esc(tm.naam)} <span style="color:${kl.tekst}">raadt</span></div>`;
    head += `<div class="mini" style="margin-top:14px">` + S.teams.map((t,i)=>`<div class="r"><i style="background:${TEAMKLEUR[t.kleur].c[1]};box-shadow:0 0 12px ${TEAMKLEUR[t.kleur].c[1]}"></i>${esc(t.naam)}<b>${Math.min(t.pos+1,S.L)}</b></div>`).join('') + `</div>`;
    if(S.mode==='krabbel'){
      const r = [];
      if(S.opts.snel) r.push(`Binnen 30 s geraden = <b>${2+(S.pittigGok?1:0)} stappen</b>, daarna ${1+(S.pittigGok?1:0)}`); else r.push(`Geraden = <b>${1+(S.pittigGok?1:0)} ${S.pittigGok?'stappen':'stap'}</b>`);
      if(S.opts.stelen) r.push('Laatste 15 s mag iedereen stelen');
      head += `<div class="rules">${r.join('<br>')}</div>`;
    } else head += `<div class="rules">Geraden = <b>dobbelsteen gooien</b> en meteen weer tekenen.</div>`;
  }
  let knoppen = '';
  if(alle || stealing){
    const n = S.teams.length;
    const lijst = S.tiebreak ? S.tiebreak : S.teams.map((_,i)=>i).filter(i => S.mode!=='solo' || i!==tk.team);
    knoppen = `<div class="steal n${n} ${lijst.length>4?'many':''}">` + lijst.map(i => { const t = S.teams[i], c = TEAMKLEUR[t.kleur]; const eigen = i===tk.team && stealing;
      return `<button class="tb ${c.donker?'dark':''}" data-team="${i}" style="background:linear-gradient(140deg,${c.c[0]},${c.c[1]} 50%,${c.c[2]});box-shadow:0 20px 50px -14px ${c.c[1]},0 0 0 1px rgba(255,255,255,.3) inset"><small>${S.mode==='solo'?'Raadt het':eigen?'Eigen team':alle?'Raadt het':'Steelt'}</small><span>${esc(t.naam)}</span></button>`; }).join('')
      + `<button class="tb glass" data-niemand><small style="color:var(--mute)">Niemand</small><span>Niet geraden</span></button></div>`
      + `<div class="row"><button class="ghost glass" data-pauze>Pauze</button><button class="ghost glass" data-kijk>Woord</button></div>`;
  } else {
    knoppen = `<button class="yes disp" data-geraden>✓ Geraden</button><div class="row"><button class="ghost glass" data-pauze>Pauze</button><button class="ghost glass" data-kijk>Woord</button><button class="ghost glass" data-mis>Niet gelukt</button></div>`;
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
  if(T.fase==='eigen' && S.mode==='krabbel' && S.opts.stelen && rest <= 15 && S.teams.length>1){ T.fase='stelen'; SND.steel(); sfeer('goud'); bouwKlok(); }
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
['pointerup','pointercancel','pointerout'].forEach(ev => $('#t-panel').addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-kijk]'); if(b) b.textContent = 'Woord'; }));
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
  if(r.type==='op' || r.type==='mis'){ titel = r.type==='op' ? 'Tijd is om' : 'Niet geraden'; sfeer('rood'); }
  else { wie = r.team; const tm = S.teams[wie]; kleur = TEAMKLEUR[tm.kleur].tekst; sfeer('mint');
    titel = r.type==='steel' ? 'Gestolen!' : 'Geraden!';
    sub = esc(tm.naam);
    if(r.type==='solo'){ const p = r.tijd<=30 ? 3 : 2; sub = `${esc(tm.naam)} +${p} <span style="color:var(--mute)">·</span> <span style="color:${TEAMKLEUR[S.teams[tk.team].kleur].tekst}">${esc(tk.speler.naam)} +1</span>`; }
  }
  show('result');
  $('#r-big').innerHTML = titel; $('#r-big').style.color = r.type==='op'||r.type==='mis' ? '#fff' : '';
  $('#r-big').className = 'res-big disp ' + (r.type==='op'||r.type==='mis' ? '' : 'gtxt');
  $('#r-steps').innerHTML = sub ? `<span style="color:${kleur}">${sub}</span>` : '';
  if(r.type==='solo') $('#r-steps').style.fontSize = '38px'; else $('#r-steps').style.fontSize = '';
  $('#r-word').innerHTML = `Het woord was<b>${esc(k.w)}</b>`;
  // achteraf toch geraden?
  let late = '';
  if(r.type==='op' || r.type==='mis'){
    const lijst = S.tiebreak || S.teams.map((_,i)=>i).filter(i => S.mode!=='solo' || i!==tk.team);
    late = `<div class="late">Toch op tijd geraden? ${lijst.map(i => `<button data-laat="${i}" style="color:${TEAMKLEUR[S.teams[i].kleur].tekst}">${esc(S.teams[i].naam)}</button>`).join('')}</div>`;
  }
  $('#r-late').innerHTML = late;
}
$('#result').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.laat!==undefined){ const i = +b.dataset.laat; const tk = tekenaar();
    const type = S.mode==='solo' ? 'solo' : ui.soort==='iedereen' ? 'alle' : (i===tk.team ? 'goed' : 'steel'); SND.goed(); uitslag({type, team:i, tijd:ui.tijd}); return; }
  if('verder' in b.dataset) verwerk();
});

async function verwerk(){
  const r = ui.res, tk = tekenaar();
  bord(); ui.bezig = true;
  await wacht(350);
  if(S.tiebreak){ await verwerkTiebreak(r); ui.bezig=false; return; }
  if(S.mode==='solo') await soloRegels(r, tk); else if(S.mode==='klassiek') await klassiek(r, tk); else await krabbel(r, tk);
  ui.bezig = false;
}

/* ---- ieder voor zich ---- */
async function soloRegels(r, tk){
  const tekenTeam = tk.team;
  if(r.type==='solo'){
    const p = r.tijd<=30 ? 3 : 2, g = S.teams[r.team];
    toast(`${esc(g.naam)} +${p}`, r.team);
    await loop(r.team, g.pos, g.pos+p); await wacht(250);
    await loop(tekenTeam, S.teams[tekenTeam].pos, S.teams[tekenTeam].pos+1);
  } else toast('Niemand had het');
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
    if(r.type==='mis' || r.type==='op'){ volgendeTeam(); toast('Niemand had het'); return bord(); }
    // wie raadt, krijgt de beurt en gooit
    t.beurt++;
    if(r.team!==S.cur){ S.cur = r.team; toast(`${esc(S.teams[r.team].naam)} pakt de beurt!`, r.team); }
    else toast('Geraden!', r.team);
    if(S.finale && S.teams[S.cur].pos >= S.L-1) return winnaar(S.cur);
    S.fase = 'gooien'; return bord();
  }
  if(r.type==='goed'){
    if(opFinish && S.finale) return winnaar(S.cur);
    S.fase = 'gooien'; toast('Geraden! Gooi de dobbelsteen', S.cur); return bord();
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
    } else toast('Niemand had het');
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
    toast(`${esc(S.teams[r.team].naam)} steelt +1`, r.team);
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
    S.tiebreak = top; toast('Gelijkspel! Beslissende kaart'); S.cur = top[0]; return bord();
  }
  S.ronde++; S.cur = S.startTeam; bord();
}
async function verwerkTiebreak(r){
  if(r.type==='mis' || r.type==='op'){ toast('Nog een keer!'); S.cur = S.tiebreak[(S.tiebreak.indexOf(S.cur)+1) % S.tiebreak.length]; S.teams[S.cur].beurt++; return bord(); }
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
  $('#w-title').innerHTML = samen.length>1 ? samen.map(j => `<span style="color:${TEAMKLEUR[S.teams[j].kleur].tekst}">${esc(S.teams[j].naam)}</span>`).join(' &amp; ') + '<br>winnen samen!' : `<span style="color:${kl.tekst}">${esc(t.naam)}</span><br>wint!`;
  $('#w-title').style.fontSize = samen.length>1 ? '64px' : '';
  const volg = S.teams.map((t,j)=>({t,j})).sort((a,b)=> (b.j===i)-(a.j===i) || b.t.pos-a.t.pos);
  $('#w-rank').innerHTML = volg.map((x,n) => `<div class="r"><b>${n+1}</b><span class="orb" style="${orbStijl(x.t.kleur,16)};width:24px;height:24px"></span>${esc(x.t.naam)}<em>${S.mode==='solo' ? x.t.pos+' punten' : 'vakje '+Math.min(x.t.pos+1,S.L)}</em></div>`).join('');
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
  $('#rules-body').innerHTML = `
  <div><h3>Zo werkt een beurt</h3><ol>
    <li>Het scherm zegt <b>wie er tekent</b>. Geef die speler de ${TOESTEL}.</li>
    <li>Alleen de tekenaar <b>houdt de knop vast</b> en ziet het woord. Loslaten = weg.</li>
    <li>Tik <b>Start de tijd</b>, loop naar het whiteboard. Na 3-2-1 loopt de klok.</li>
    <li>Tekenen zonder letters, cijfers of praten. Het team <b>raadt hardop</b>.</li>
    <li>Goed geraden? Tik op <b>Geraden</b>. Discussie? Bij "Ook goed" staan woorden die ook tellen.</li>
    <li>Verkeerd getikt? <b>Herstel</b> op het bord zet de laatste beurt terug.</li>
  </ol>
  <h3 style="margin-top:22px">Kaarten</h3><ul>${BASIS.map(k=>`<li><b>${CATS[k].naam}</b>: ${({ding:'een voorwerp',dier:'een dier, beroep of figuur',doen:'iets wat je doet',plek:'een plek of gebouw',pittig:'lastig of abstract'})[k]}</li>`).join('')}<li><b>Iedereen raadt mee</b>: alle teams tegelijk</li></ul></div>
  <div><h3>Ieder voor zich</h3><ul><li>3 tot 8 spelers zonder teams. Om de beurt tekent er één, <b>alle anderen raden</b>.</li><li>Wie het eerst raadt: <b>2 punten</b>, binnen 30 s <b>3</b>. De tekenaar krijgt <b>1 punt</b>. Punten zijn stappen op het bord.</li></ul>
  <h3 style="margin-top:22px">Kinderen</h3><ul><li>Elk woord met een <b>plaatje</b>, ook voor kinderen die nog niet lezen.</li><li>Meer tijd, dobbelsteen van 1 tot 3, <b>om de beurt</b>: na het gooien is het volgende team. Wie het eerst bij de finish is wint. Eén keer per beurt een ander woord.</li></ul>
  <h3 style="margin-top:22px">Ouder &amp; kind</h3><ul><li>Elk team heeft kinderen én ouders. Om de beurt tekent een kind en een ouder. Dobbelsteen van 1 tot 3, teams om de beurt.</li><li><b>Kind tekent</b>: woord met plaatje, 90 s. <b>Ouder tekent</b>: iets lastiger woord, 60 s, maar wel te raden voor het kind.</li></ul>
  <h3 style="margin-top:22px">Klassiek</h3><ul>
    <li>Het vakje waar je pion staat bepaalt de soort kaart.</li>
    <li><b>Geraden</b>: gooi de dobbelsteen, loop vooruit en teken meteen weer (een andere speler van je team)${S && S.variant==='klassiek' && S.nogEens===false ? '. <b>Dit spel: om de beurt</b>, na het gooien is het volgende team' : ''}.</li><li><b>Dobbelsteen</b>: 1 tot 3 (kleine stappen) of 1 tot 6 (zoals het origineel), te kiezen bij het instellen${S && S.variant==='klassiek' ? `. Dit spel: <b>1 – ${S.dobbel||6}</b>` : ''}.</li>
    <li><b>Niet geraden</b>: het volgende team is aan de beurt.</li>
    <li><b>★-vakje</b>: alle teams raden. Wie het heeft, krijgt de beurt en gooit.</li>
    <li>Op de <b>finish</b> moet je nog één woord raden om te winnen.</li></ul>
  <h3 style="margin-top:22px">Krabbel-regels</h3><ul>
    <li>Geen dobbelsteen: geraden = vooruit, en het volgende team is aan de beurt.</li>
    ${S && S.mode==='krabbel' ? OPTIES.filter(o=>S.opts[o[0]]).map(o=>`<li><b>${o[1]}</b>: ${o[2]}</li>`).join('') : OPTIES.map(o=>`<li><b>${o[1]}</b>: ${o[2]}</li>`).join('')}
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
$('#home-verder').addEventListener('click', () => { audio(); wakker(); if(S.fase==='gooien'||true) bord(); });
$('#home-regels').addEventListener('click', () => regels());

/* ---------- start ---------- */
if(TEL){
  $('.home-sub').textContent = 'Tekenen op het whiteboard. Raden in teams. Je telefoon houdt alles bij.';
  $('.home-foot').textContent = '2 tot 4 teams · whiteboard + stiften';
  $('#rotate').innerHTML = $('#rotate').innerHTML.replace('Draai je iPad','Draai je telefoon').replace('Krabbel speel je liggend','Op de telefoon speel je Krabbel rechtop');
}
laad(); schaal(); home();
if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
window.__krabbel = { get S(){ return S; }, get SET(){ return SET; } };
})();
