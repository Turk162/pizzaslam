'use strict';
/* Pizza Slam: tennis con gli ingredienti, per il regalo di Nicola */

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

// ---- Dati ----
const ING = {
  pomodoro: { n: 'pomodoro', a: "il pomodoro", cad: 'Ti è scappato' },
  mozzarella: { n: 'mozzarella', a: "la mozzarella", cad: 'Ti è scappata' },
  basilico: { n: 'basilico', a: "il basilico", cad: 'Ti è scappato' },
  aglio: { n: 'aglio', a: "l'aglio", cad: 'Ti è scappato' },
  origano: { n: 'origano', a: "l'origano", cad: 'Ti è scappato' },
  prosciutto: { n: 'prosciutto', a: "il prosciutto", cad: 'Ti è scappato' },
  funghi: { n: 'funghi', a: "i funghi", cad: 'Ti sono scappati' },
  olive: { n: 'olive', a: "le olive", cad: 'Ti sono scappate' },
  carciofi: { n: 'carciofi', a: "i carciofi", cad: 'Ti sono scappati' },
  ananas: { n: 'ananas', a: "l'ananas", cad: 'Ti è scappato' },
  pesce: { n: 'pesce', a: "il pesce", cad: 'Ti è scappato' },
  ciliegie: { n: 'ciliegie', a: "le ciliegie", cad: 'Ti sono scappate' },
  banana: { n: 'banana', a: "la banana", cad: 'Ti è scappata' },
  fragola: { n: 'fragola', a: "la fragola", cad: 'Ti è scappata' },
  cioccolato: { n: 'cioccolato', a: "il cioccolato", cad: 'Ti è scappato' },
  gamberi: { n: 'gamberi', a: "i gamberi", cad: 'Ti sono scappati' },
};
const SBAGLIATI = ['ananas', 'pesce', 'ciliegie', 'banana', 'fragola', 'cioccolato', 'gamberi'];
const PIZZE = [
  { nome: 'Marinara',    ing: ['pomodoro', 'aglio', 'origano'] },
  { nome: 'Margherita',  ing: ['pomodoro', 'mozzarella', 'basilico'] },
  { nome: 'Capricciosa', ing: ['pomodoro', 'mozzarella', 'prosciutto', 'funghi', 'olive', 'carciofi'] },
];
// ---- Regolazioni ----
const SET_PER_VINCERE = 3;         // al meglio dei cinque: chi arriva a 3 vince l'incontro
const PRIMO_IMPOSSIBILE = 3;       // nel primo incontro, da questo set in poi non si può vincere: Vincenzo rimonta
const VOLO = 2.1, INTERVALLO = 1.15;   // secondi: durata di un tiro, pausa fra due tiri
const T_ORDINE = 3, T_CONTO = 0.8;

// ---- Stato ----
let W = 0, H = 0, pausa = false, campo = null;
let stato = 'attesa';              // attesa | ordine | gioco | fine
let numSet = 1, pizza = null, impossibile = false;
let o = 0, ultimoNum = 4, durataOrdine = T_ORDINE;
let t = 0, items = [], presi = new Set(), prossimo = 0;
let px = 0, targetX = 0, ax = 0, axDa = 0, axA = 0, colpoN = 0, colpoA = 0;

const leggi = k => { try { return parseInt(localStorage.getItem('nicola_' + k), 10) || 0; } catch (e) { return 0; } };
const scrivi = (k, n) => { try { localStorage.setItem('nicola_' + k, String(n)); } catch (e) {} };
// Prove (?partita=3, ?finale): ignorate sul sito pubblico
const PROVA = location.hostname.endsWith('github.io') ? new URLSearchParams() : new URLSearchParams(location.search);
if (PROVA.has('partita')) { scrivi('incontri', PROVA.get('partita') - 1); scrivi('setN', 0); scrivi('setA', 0); }

// ---- Grafica ----
const sprites = {};
for (const k in ING) sprites[k] = spriteDaGriglia(GRIGLIE[k]);
const NIC = [false, true].map(c => spriteGiocatore('nicola', c));
const AVV = [false, true].map(c => spriteGiocatore('vincenzo', c));
const unita = () => 3;
const uT = () => 3;                // grandezza dei giocatori (più piccolo = visuale più lontana)
const yAvv = () => TEN_H * uT() + 40, yNic = () => H - 30;      // linee di fondo (piedi)
const yTiro = () => yAvv() - 14 * uT(), yPresa = () => yNic() - 20 * uT();
const raggio = () => 15 * uT();

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), vecchia = W;
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pausa = W > H && H < 500;
  $('ruota').classList.toggle('nascosto', !pausa);
  const k = vecchia ? W / vecchia : 0;
  if (k) { px *= k; targetX *= k; ax *= k; axDa *= k; axA *= k; items.forEach(i => { i.x *= k; i.x0 *= k; i.x1 *= k; }); }
  else px = targetX = ax = axDa = axA = W / 2;
  const u = unita();
  campo = spriteCampo(Math.ceil(W / u), Math.ceil(H / u), Math.round(yAvv() / u), Math.round(yNic() / u), Math.round((TEN_H * uT()) / u) + 5);
}
window.addEventListener('resize', resize);

function sprite(img, x, y, w, h) { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function testo(s, x, y, dim, col, bordo) {
  ctx.font = 'bold ' + dim + 'px "Courier New", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (bordo) { ctx.lineWidth = Math.max(3, dim / 6); ctx.strokeStyle = bordo; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}

// ---- Audio (da regalo_mattia) ----
let audio = null, silenzio = null, fraseOk = false;
// Frase del personaggio, caricata da Guido. Finché manca, parte un suono di riserva.
const frase = new Audio('audio/frase.mp3');
frase.preload = 'auto';
frase.addEventListener('loadedmetadata', () => { fraseOk = true; });
function diFrase() {
  if (!fraseOk) { if (audio) [392, 392, 523, 784].forEach((f, i) => nota(f, i * 0.13, 0.2, 'square', 0.08)); return; }
  frase.currentTime = 0;
  const p = frase.play(); if (p && p.catch) p.catch(() => {});
}
const SILENZIO_WAV = 'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
function sbloccaAudioIOS() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    if (!silenzio) {
      silenzio = new Audio(SILENZIO_WAV);
      silenzio.loop = true;
      silenzio.volume = 0.01;
    }
    const p = silenzio.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function avviaAudio() {
  try {
    sbloccaAudioIOS();
    if (!audio) audio = { c: new (window.AudioContext || window.webkitAudioContext)() };
    const r = audio.c.resume(); if (r && r.catch) r.catch(() => {});
  } catch (e) { audio = null; }
}
function nota(freq, ritardo, dur, tipo, vol) {
  const o = audio.c.createOscillator();
  const g = audio.c.createGain();
  o.type = tipo; o.frequency.value = freq;
  o.connect(g).connect(audio.c.destination);
  const s = audio.c.currentTime + ritardo;
  g.gain.setValueAtTime(vol, s);
  g.gain.exponentialRampToValueAtTime(0.001, s + dur);
  o.start(s); o.stop(s + dur + 0.05);
}
function suonoPreso()  { if (audio) [660, 990].forEach((f, i) => nota(f, i * 0.09, 0.15, 'sine', 0.12)); }
function suonoErrore() { if (audio) [300, 220, 150].forEach((f, i) => nota(f, i * 0.15, 0.25, 'sawtooth', 0.1)); }
function fanfara()     { if (audio) [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.18, i === 3 ? 0.7 : 0.2, 'square', 0.08)); }
function suonoTiro() { if (audio) nota(220, 0, 0.08, 'square', 0.06); }

// ---- Logica ----
function fattore() {
  if (impossibile) return Math.exp(t * Math.LN2 / 5.5);    // raddoppia ogni 5,5 s
  if (leggi('incontri') === 0) return numSet === 1 ? 0.75 : 0.95;   // primo incontro: normale, poi un po' più difficile
  // dal secondo: cresce a ogni set vinto, rallenta a ogni altro incontro perso
  return Math.max(0.6, 0.95 + 0.07 * leggi('setN') - 0.1 * (leggi('incontri') - 1));
}
// Una pizza = un set
function ordina() {
  // nel primo incontro una pizza diversa a ogni set; poi marinara, margherita, capricciosa a ogni set vinto
  pizza = PIZZE[(leggi('incontri') === 0 ? numSet - 1 : leggi('setN')) % PIZZE.length];
  items = []; presi = new Set(); prossimo = 0.3; o = 0; ultimoNum = 4; colpoA = 0;
  stato = 'ordine';
}
function inizia() {
  if (leggi('setA') >= SET_PER_VINCERE || leggi('setN') >= SET_PER_VINCERE) {   // incontro nuovo
    if (leggi('setA') >= SET_PER_VINCERE) scrivi('incontri', leggi('incontri') + 1);
    scrivi('setA', 0); scrivi('setN', 0);
  }
  numSet = leggi('setA') + leggi('setN') + 1;
  impossibile = leggi('incontri') === 0 && numSet >= PRIMO_IMPOSSIBILE;
  t = 0;
  px = targetX = ax = axDa = axA = W / 2;
  $('inizio').classList.add('nascosto'); $('fine').classList.add('nascosto');
  ordina();
  durataOrdine = fraseOk ? Math.max(T_ORDINE, Math.min(8, frase.duration + 0.3)) : T_ORDINE;
  diFrase();
}
const aCaso = l => l[Math.floor(Math.random() * l.length)];
function tira() {
  // un ingrediente già in volo non viene ripetuto, così ogni giusto passa una volta sola
  const mancanti = pizza.ing.filter(k => !presi.has(k) && !items.some(i => i.k === k && !i.torna));
  if (impossibile && presi.size + items.filter(i => i.giusto).length >= pizza.ing.length - 1) mancanti.length = 0;   // l'ultimo non arriva mai
  const giusto = mancanti.length > 0 && Math.random() < (impossibile ? 0.5 : 0.65);
  const m = raggio() * 0.8;
  items.push({ k: aCaso(giusto ? mancanti : SBAGLIATI), giusto, v: 0, torna: false,
    x0: ax, x1: m + Math.random() * (W - 2 * m), x: ax, y: yTiro() });
  colpoA = 0.25; suonoTiro();
  axDa = ax; axA = W * (0.2 + Math.random() * 0.6);
}
function mostraFine(titolo, motivo, bottone) {
  $('titoloFine').textContent = titolo; $('motivo').textContent = motivo; $('btnRiprova').textContent = bottone;
  $('set').textContent = 'Set: Nicola ' + leggi('setN') + ' - ' + leggi('setA') + ' Vincenzo';
  setTimeout(() => { if (stato === 'fine') $('fine').classList.remove('nascosto'); }, 600);
}
function perso(motivo) {
  stato = 'fine'; scrivi('setA', leggi('setA') + 1); suonoErrore();
  if (leggi('setA') >= SET_PER_VINCERE) mostraFine('Game over', motivo + ' Vincenzo vince l\'incontro.', 'Ricomincia');
  else mostraFine('Set a Vincenzo', motivo, 'Prossimo set');
}
function vinto() {
  stato = 'fine'; scrivi('setN', leggi('setN') + 1); fanfara();
  const mancano = SET_PER_VINCERE - leggi('setN');
  if (mancano > 0) mostraFine('Set a Nicola!', pizza.nome + ' completata! ' + (mancano === 1 ? 'Ancora un set e hai vinto!' : 'Ancora ' + mancano + ' set per vincere!'), 'Prossimo set');
  else setTimeout(mostraPallina, 700);
}
function aggiornaOrdine(dt) {
  o += dt;
  if (o < durataOrdine) return;
  const n = 3 - Math.floor((o - durataOrdine) / T_CONTO);
  if (n < 1) { stato = 'gioco'; if (audio) nota(1047, 0, 0.3, 'square', 0.1); return; }
  if (n !== ultimoNum) { ultimoNum = n; if (audio) nota(660, 0, 0.15, 'square', 0.1); }
}
function aggiorna(dt) {
  t += dt;
  const f = fattore(), pausaTiro = INTERVALLO / f;
  prossimo -= dt;
  ax = axDa + (axA - axDa) * Math.min(1, Math.max(0, 1 - prossimo / (pausaTiro * 0.8)));
  if (prossimo <= 0) { tira(); prossimo = pausaTiro; }
  for (const it of items) {
    if (it.torna) { it.v += dt / 0.7; }
    else {
      const prima = it.v; it.v += dt * f / VOLO;
      if (prima < 1 && it.v >= 1) {
        // giusto = ingrediente della pizza: va lasciato passare. Gli altri vanno rimandati.
        const nella = ': nella ' + pizza.nome.toLowerCase(), va = ING[it.k].cad.startsWith('Ti sono') ? ' vanno!' : ' va!';
        // nei set veri c'è tolleranza in entrambi i casi
        const largo = impossibile ? 1 : it.giusto ? 0.65 : 1.3;
        if (Math.abs(it.x1 - px) < raggio() * largo) {
          colpoN = 0.25;
          if (it.giusto) return perso('Hai rimandato indietro ' + ING[it.k].a + nella + ' ci' + va);
          suonoTiro();
          it.torna = true; it.v = 0; it.x0 = it.x1; it.x1 = W * (0.15 + Math.random() * 0.7);
        } else {
          if (!it.giusto) return perso(ING[it.k].cad + ' ' + ING[it.k].a + nella + ' non ci' + va);
          presi.add(it.k); suonoPreso();
        }
      }
    }
    const a = it.torna ? yPresa() : yTiro(), b = it.torna ? yTiro() : yPresa();
    it.x = it.x0 + (it.x1 - it.x0) * it.v; it.y = a + (b - a) * it.v;
  }
  items = items.filter(i => i.torna ? i.v < 1 : i.y < H + 60);
  // pizza completa (l'ultimo ingrediente è uscito dal campo): set a Nicola
  if (presi.size === pizza.ing.length && !items.some(i => i.giusto)) vinto();
}

// ---- Disegno ----
function disegnaItem(it) {
  const u = unita(), p = (it.y - yTiro()) / (yPresa() - yTiro());
  const s = 16 * u * (0.65 + 0.35 * p), arco = Math.sin(Math.PI * Math.min(1, Math.max(0, it.v))) * 12 * u;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(it.x - s / 3), Math.round(it.y + s / 2), Math.round(s * 0.66), u);
  sprite(sprites[it.k], it.x - s / 2, it.y - s / 2 - arco, s, s);
}
function disegnaTennista(img, x, yPiedi) {
  const u = uT();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(Math.round(x - 9 * u), Math.round(yPiedi - u), 18 * u, 2 * u);
  sprite(img, x - 16 * u, yPiedi - TEN_H * u, TEN_W * u, TEN_H * u);
}
function disegnaFumetto() {
  const u = unita(), n = pizza.ing.length, col = Math.min(3, n), righe = Math.ceil(n / 3);
  const w = Math.min(W - 24, 340), cella = w / 3, h = 76 + righe * 74;
  const x = (W - w) / 2, y = yAvv() + 5 * u, tr = Math.sin(o * 40) * (o < 0.5 ? 3 : 0);
  ctx.save(); ctx.translate(tr, 0);
  ctx.fillStyle = PAL.K; ctx.fillRect(x - u, y - u, w + 2 * u, h + 2 * u);
  for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(ax - (i + 1.5) * u), y - (4 - i) * u, (2 * i + 3) * u, u);
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(ax - (i + 0.5) * u), y - (3 - i) * u, (2 * i + 1) * u, u);
  testo(pizza.nome.toUpperCase() + '!', W / 2, y + 28, Math.min(30, w / 11), '#c8321f');
  pizza.ing.forEach((k, i) => {
    const cx = W / 2 + (i % 3 - (col - 1) / 2) * cella, cy = y + 74 + Math.floor(i / 3) * 74;
    sprite(sprites[k], cx - 24, cy - 24, 48, 48);
    testo(ING[k].n, cx, cy + 32, Math.min(15, cella / 7), PAL.K);
  });
  testo('Lasciali passare tutti!', W / 2, y + h - 17, Math.min(17, w / 20), '#1f6b2a');
  ctx.restore();
  if (o >= durataOrdine) testo(String(ultimoNum), W / 2, H * 0.68, 90, '#ffd34a', PAL.K);
}
// Tabellone in alto: set vinti nell'incontro in corso
function disegnaTabellone() {
  const h = 30, m = W / 2, dim = Math.min(17, W / 24);
  ctx.fillStyle = 'rgba(26,15,10,.92)'; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = '#3bb4f4'; ctx.fillRect(m - 42, 3, 34, h - 6);
  ctx.fillStyle = '#f58a24'; ctx.fillRect(m + 8, 3, 34, h - 6);
  testo(String(leggi('setN')), m - 25, h / 2 + 1, 20, '#fff', PAL.K);
  testo(String(leggi('setA')), m + 25, h / 2 + 1, 20, '#fff', PAL.K);
  testo('-', m, h / 2, 18, '#ffd34a');
  testo('N. RICCI', (m - 42) / 2, h / 2 + 1, dim, '#fff');
  testo('V. CAPUANO', W - (m - 42) / 2, h / 2 + 1, dim, '#fff');
}
function disegna() {
  const u = unita();
  sprite(campo, 0, 0, campo.width * u, campo.height * u);
  disegnaTennista(AVV[colpoA > 0 || (stato === 'ordine' && Math.floor(o * 6) % 2 === 0) ? 1 : 0], ax, yAvv());
  disegnaTennista(NIC[colpoN > 0 ? 1 : 0], px, yNic());
  items.forEach(disegnaItem);
  disegnaTabellone();
  if (stato === 'ordine') disegnaFumetto();
}
let ultimo = performance.now();
function ciclo(ora) {
  const dt = Math.min(0.05, Math.max(0, (ora - ultimo) / 1000)); ultimo = ora;
  if (!pausa) {
    colpoN -= dt; colpoA -= dt;
    if (stato !== 'fine') px += (targetX - px) * Math.min(1, dt * 22);
    if (stato === 'gioco') aggiorna(dt); else if (stato === 'ordine') aggiornaOrdine(dt);
  }
  disegna();
  requestAnimationFrame(ciclo);
}

// ---- Comandi: dito (spostamento relativo, il dito non copre Nicola), mouse e frecce ----
let ditoX = null;
const limita = x => Math.max(8 * unita(), Math.min(W - 8 * unita(), x));
canvas.addEventListener('pointerdown', e => { ditoX = e.clientX; });
window.addEventListener('pointermove', e => { if (ditoX === null) return; targetX = limita(targetX + (e.clientX - ditoX) * 1.3); ditoX = e.clientX; });
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { ditoX = null; }));
window.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) targetX = limita(targetX + d * 45); });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) frase.pause(); });

// ---- Finale: la pallina da scuotere ----
let scossa = 0, aperta = true, moto = null, sensore = false;
function dipingi(id, img) { const c = $(id); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); }
function mostraPallina() {
  scossa = 0; aperta = false;
  dipingi('palla', spritePallina('tutta', 0));
  // senza HTTPS il telefono non fornisce il movimento: si usa solo il dito
  $('comeScuotere').textContent = window.isSecureContext ? 'Toccala e poi scuoti il telefono!' : 'Scuotila col dito!';
  $('pallina').classList.remove('nascosto');
  ascoltaMoto();
}
function ascoltaMoto() {
  if (sensore) return; sensore = true;
  window.addEventListener('devicemotion', e => {
    // forza dello scuotimento in m/s², gravità esclusa; circa 2 secondi decisi per aprire
    const p = e.acceleration, g = e.accelerationIncludingGravity;
    const forza = p && p.x !== null ? Math.hypot(p.x, p.y, p.z) : g && g.x !== null ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.8) : 0;
    const ora = performance.now(), dt = Math.min(0.1, (ora - (moto || ora)) / 1000); moto = ora;
    if (forza > 5) scuoti(Math.min(forza, 25) / 12 * dt / 2);
  });
}
function scuoti(q) {
  if (aperta) return;
  const prima = Math.floor(scossa * 6); scossa += q;
  $('palla').style.transform = `translate(${(Math.random() - 0.5) * 50}px,${(Math.random() - 0.5) * 30}px) rotate(${(Math.random() - 0.5) * 40}deg)`;
  if (Math.floor(scossa * 6) !== prima) { dipingi('palla', spritePallina('tutta', Math.min(1, scossa))); if (audio) nota(200 + scossa * 500, 0, 0.1, 'square', 0.08); }
  if (scossa >= 1) apri();
}
function apri() {
  aperta = true; fanfara();
  dipingi('su', spritePallina('su')); dipingi('giu', spritePallina('giu'));
  $('pallina').classList.add('nascosto'); $('vittoria').classList.remove('nascosto');
}
let presaPalla = null;
$('palla').addEventListener('pointerdown', e => { presaPalla = { x: e.clientX, y: e.clientY }; });
window.addEventListener('pointermove', e => {
  if (!presaPalla) return;
  scuoti(Math.hypot(e.clientX - presaPalla.x, e.clientY - presaPalla.y) / 2500);
  presaPalla = { x: e.clientX, y: e.clientY };
});
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { presaPalla = null; }));
// iPhone (e Chrome recente): il permesso per il movimento si può chiedere solo durante un tocco
$('pallina').addEventListener('click', () => {
  const D = window.DeviceMotionEvent;
  if (D && D.requestPermission) D.requestPermission().catch(() => {});
});

// ---- Apertura: lo schermo è un pacco, la carta si strappa col dito ----
const pacco = $('pacco'), pg = pacco.getContext('2d'), PU = 4;   // PU = lato di un "pixel" della carta
let carta = null, pw = 0, ph = 0, strappati = 0, ditoP = null;
function incarta() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  pacco.width = W * dpr; pacco.height = H * dpr; pg.setTransform(dpr, 0, 0, dpr, 0, 0);
  pw = Math.ceil(W / PU); ph = Math.ceil(H / PU); carta = new Uint8Array(pw * ph); strappati = 0;
  const R = (x, y, w, h, col) => { pg.fillStyle = col; pg.fillRect(Math.round(x) * PU, Math.round(y) * PU, w * PU, h * PU); };
  R(0, 0, pw, ph, '#c8261c');
  for (let r = 0, y = 4; y < ph; y += 14, r++) for (let x = r % 2 ? 12 : 3, i = 0; x < pw; x += 18, i++) {
    if ((i + r) % 2) { R(x + 2, y, 1, 1, '#ffd34a'); R(x + 1, y + 1, 3, 1, '#2f8f3a'); R(x, y + 2, 5, 1, '#2f8f3a'); R(x + 1, y + 3, 3, 1, '#2f8f3a'); R(x - 1, y + 4, 7, 1, '#2f8f3a'); R(x + 2, y + 5, 1, 1, '#5a3418'); }
    else { R(x + 2, y, 1, 5, '#fff'); R(x, y + 2, 5, 1, '#fff'); R(x + 1, y + 1, 1, 1, '#fff'); R(x + 3, y + 1, 1, 1, '#fff'); R(x + 1, y + 3, 1, 1, '#fff'); R(x + 3, y + 3, 1, 1, '#fff'); }
  }
  const cx = Math.round(pw / 2), cy = Math.round(ph * 0.33);
  R(cx - 6, 0, 12, ph, '#ffd34a'); R(cx - 6, 0, 2, ph, '#fff0a8'); R(cx + 4, 0, 2, ph, '#c9962a');   // nastro
  R(0, cy - 6, pw, 12, '#ffd34a'); R(0, cy - 6, pw, 2, '#fff0a8'); R(0, cy + 4, pw, 2, '#c9962a');
  for (const d of [-1, 1]) {                                                                       // fiocco
    const B = (a, y, w, h, col) => R(d > 0 ? cx + a : cx - a - w, y, w, h, col);
    for (let i = 0; i < 16; i++) B(4 + i, cy + 4 + i, 8, 2, i > 13 ? '#c9962a' : '#e8b030');       // code
    for (let i = 0; i < 26; i++) {
      const a = Math.round(4 + 11 * Math.sin(Math.PI * Math.min(1, (i + 3) / 28)));
      B(3 + i, cy - a - 1, 1, 2 * a + 2, PAL.K); B(3 + i, cy - a, 1, 2 * a, '#ffd34a'); B(3 + i, cy - a, 1, 2, '#fff0a8');
      if (i > 7 && i < 20) B(3 + i, cy - Math.round(a * 0.45), 1, Math.round(a * 0.9), '#c9962a');
    }
  }
  R(cx - 6, cy - 7, 12, 14, PAL.K); R(cx - 5, cy - 6, 10, 12, '#ffd34a'); R(cx - 5, cy - 6, 10, 2, '#fff0a8');
  const tw = Math.min(pw - 10, 78), tx = cx - Math.round(tw / 2), ty = Math.round(ph * 0.56);        // bigliettino
  R(tx - 1, ty - 1, tw + 2, 34, PAL.K); R(tx, ty, tw, 32, '#fff8e0'); R(cx - 1, ty + 2, 3, 2, PAL.K);
  const riga = (s, dy, dim, col) => { pg.font = 'bold ' + dim + 'px "Courier New", monospace'; pg.textAlign = 'center'; pg.textBaseline = 'middle'; pg.fillStyle = col; pg.fillText(s, cx * PU, (ty + dy) * PU); };
  riga('Per Nicola', 10, 32, '#c8261c'); riga('dagli zii del sud', 18, 19, PAL.K); riga('Strappa la carta col dito!', 26, 16, '#1f6b2a');
}
function strappa(x, y) {
  const bx = Math.floor(x / PU), by = Math.floor(y / PU), r = 12;
  for (let j = -r - 2; j <= r + 2; j++) for (let i = -r - 2; i <= r + 2; i++) {
    const X = bx + i, Y = by + j; if (X < 0 || Y < 0 || X >= pw || Y >= ph || carta[Y * pw + X] === 1) continue;
    const d = Math.hypot(i, j) + ((X * 7 + Y * 13) % 5) * 0.6;                                      // bordo irregolare
    if (d < r) { carta[Y * pw + X] = 1; strappati++; pg.clearRect(X * PU, Y * PU, PU, PU); }
    else if (d < r + 1.6) { pg.fillStyle = '#fff8e0'; pg.fillRect(X * PU, Y * PU, PU, PU); }        // bianco della carta strappata
  }
}
// Strappo vero (audio/carta.mp3): gira in loop e si sente solo mentre il dito si muove
let cartaDati = null, cartaBuf = null, cartaVol = null;
fetch('audio/carta.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => { cartaDati = b; }).catch(() => {});
function fruscio() {
  if (!audio || audio.c.state !== 'running') return;
  const c = audio.c;
  if (!cartaVol) {
    if (cartaDati) { const d = cartaDati; cartaDati = null; c.decodeAudioData(d, b => { cartaBuf = b; }, () => {}); }
    if (!cartaBuf) return;
    cartaVol = c.createGain(); cartaVol.gain.value = 0; cartaVol.connect(c.destination);
    const s = c.createBufferSource(); s.buffer = cartaBuf; s.loop = true; s.connect(cartaVol); s.start();
    cartaVol.sorgente = s;
  }
  const g = cartaVol.gain, ora = c.currentTime;
  g.cancelScheduledValues(ora); g.setTargetAtTime(0.12, ora, 0.015); g.setTargetAtTime(0, ora + 0.12, 0.05);
}
function scartato() {
  carta = null; ditoP = null; pacco.classList.add('via');
  fruscio();
  if (cartaVol) {                                          // ultimo strappo mentre la carta cade
    const g = cartaVol.gain, ora = audio.c.currentTime;
    g.cancelScheduledValues(ora); g.setTargetAtTime(0.12, ora, 0.015); g.setTargetAtTime(0, ora + 0.45, 0.12);
    cartaVol.sorgente.stop(ora + 1.5);
  }
  setTimeout(() => pacco.classList.add('nascosto'), 850);
  if (audio && audio.c.state === 'running')                                                         // Jingle Bells
    [[659, 0], [659, 1], [659, 2], [659, 4], [659, 5], [659, 6], [659, 8], [784, 9], [523, 10], [587, 11], [659, 12]].forEach(([f, q]) => nota(f, 0.6 + q * 0.17, 0.25, 'square', 0.07));
}
pacco.addEventListener('pointerdown', e => { if (!carta) return; avviaAudio(); ditoP = { x: e.clientX, y: e.clientY }; strappa(ditoP.x, ditoP.y); fruscio(); });
window.addEventListener('pointermove', e => {
  if (!ditoP || !carta) return;
  const dx = e.clientX - ditoP.x, dy = e.clientY - ditoP.y, n = Math.ceil(Math.hypot(dx, dy) / 16);
  for (let i = 1; i <= n; i++) strappa(ditoP.x + dx * i / n, ditoP.y + dy * i / n);
  ditoP = { x: e.clientX, y: e.clientY }; fruscio();
});
['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, () => { if (!ditoP) return; ditoP = null; avviaAudio(); if (carta && strappati > carta.length * 0.4) scartato(); }));
window.addEventListener('resize', () => { if (carta && !strappati) incarta(); });

resize();
if (!PROVA.has('finale') && leggi('setN') < SET_PER_VINCERE) { incarta(); pacco.classList.remove('nascosto'); }
requestAnimationFrame(ciclo);
$('btnInizia').addEventListener('click', () => { avviaAudio(); inizia(); });
$('btnRiprova').addEventListener('click', () => { avviaAudio(); inizia(); });
// se ha già vinto e ricarica la pagina, ritrova la pallina
if (PROVA.has('finale') || leggi('setN') >= SET_PER_VINCERE) { $('inizio').classList.add('nascosto'); mostraPallina(); }
