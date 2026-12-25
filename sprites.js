'use strict';
/* Sprite pixel-art (stile 16 bit). Ingredienti: griglie 16x16; pizzaiolo e sfondo: rettangoli
 * su canvas a bassa risoluzione, ingranditi senza sfumature (imageSmoothingEnabled = false). */

const PAL = {
  K: '#1a0f0a', W: '#ffffff', w: '#c9c9d4', R: '#e0301f', r: '#8f1810',
  Y: '#ffd34a', y: '#c9962a', G: '#4fc03f', g: '#1f6b2a', O: '#f58a24', o: '#b85a14',
  B: '#9a6030', b: '#5a3418', S: '#f2c192', s: '#c98f5f', C: '#fff0c0',
  N: '#3b6fd4', n: '#1f3f8f', L: '#9ad1ff', P: '#f49aa8', p: '#c9566a', M: '#8a8a96', V: '#3a2a4a',
};

const GRIGLIE = {
  pomodoro: [
    '................', '.......gg.g.....', '......gGgGg.....', '.....gGGGGGg....',
    '....KKKGGGKKK...', '...KRRRRRRRRRK..', '..KRRWWRRRRRRRK.', '..KRRWRRRRRRRRK.',
    '..KRRRRRRRRRRrK.', '..KRRRRRRRRRRrK.', '..KRRRRRRRRRrrK.', '...KRRRRRRrrrK..',
    '....KrRRrrrrK...', '.....KKrrrKK....', '.......KKK......', '................'],
  mozzarella: [
    '................', '................', '.....KKKKKK.....', '....KWWWWWWK....',
    '...KWWWWWWWWK...', '..KWWWWWWWWWCK..', '..KWWwWWWWWWCK..', '..KWWWWWWWWWCK..',
    '..KWWWWWWWWCCK..', '..KWWWWWWWCCwK..', '..KCWWWWCCCwwK..', '...KCCCCCCwwK...',
    '....KwwwwwwK....', '.....KKKKKK.....', '................', '................'],
  basilico: [
    '................', '................', '.....KK....KK...', '....KGGK..KGGK..',
    '...KGGGGKKGGGGK.', '...KGgGGGGGGgGK.', '...KGGgGGGGgGGK.', '....KGGgGGgGGK..',
    '.....KGGgGgGK...', '......KGGgGK....', '.......KGgK.....', '.......KbK......',
    '.......KbK......', '................', '................', '................'],
  aglio: [
    '................', '.......K........', '......KwK.......', '......KWK.......',
    '.....KWWWK......', '....KWWWWWK.....', '...KWWwWWWWK....', '..KWWWwWWWWWK...',
    '..KWWWwWWWwWK...', '..KWWWwWWWwWK...', '..KWWWWwWWwWK...', '...KWWWWWWwK....',
    '....KKWWWKK.....', '......KKKK......', '................', '................'],
  origano: [
    '................', '.......G........', '....G..gG.......', '...GG..G..G.....',
    '....Gg.g.GG.....', '..G..gGg.G......', '.GG..gG.gG..G...', '..Gg.gG.G..GG...',
    '...gGgGgG.Gg....', '....gGgGgGg.....', '......gg........', '......gb........',
    '......b.........', '................', '................', '................'],
  prosciutto: [
    '................', '................', '....KKKKKKK.....', '...KPPPPPPPPK...',
    '..KPPPWWPPPPPK..', '.KPPPWWPPPPPPPK.', '.KPPPPPPPPpPPPK.', '.KPPPPPPPPpPPPK.',
    '.KPPPPPpPPPPPpK.', '.KPPPPPpPPPPppK.', '..KPPPPPPPPppK..', '...KppppppppK...',
    '....KKKKKKKK....', '................', '................', '................'],
  funghi: [
    '................', '................', '.....KKKKKK.....', '...KKBBBBBBKK...',
    '..KBBBCBBBBBBK..', '.KBBCCBBBBBCBBK.', '.KBBBBBBBBBBBbK.', '.KBBBBBBBBBBbbK.',
    '..KKKKKKKKKKKK..', '....KCCCCCsK....', '....KCCCCCsK....', '....KCCCCCsK....',
    '....KCCCCsKK....', '.....KKKKKK.....', '................', '................'],
  olive: [
    '................', '................', '................', '.....KKKKKK.....',
    '...KKVVVVVVKK...', '..KVVVVMMVVVVVK.', '..KVVVMMVVVVVVK.', '..KVVVVVKKVVVVK.',
    '..KVVVVVKKVVVVK.', '..KVVVVVVVVVVVK.', '..KVVVVVVVVVVVK.', '...KKVVVVVVKK...',
    '.....KKKKKK.....', '................', '................', '................'],
  carciofi: [
    '................', '.......KK.......', '......KGGK......', '.....KGGgGK.....',
    '....KGGgGGGK....', '...KGgGGGgGGK...', '..KGGgGGGGgGGK..', '..KGGGGgGGGgGK..',
    '..KGgGGGGgGGGK..', '...KGGGgGGGGgK..', '...KgGGGGgGGK...', '....KKGGGGgKK...',
    '......KKbKK.....', '.......KbK......', '........K.......', '................'],
  ananas: [
    '................', '.....G.G.G......', '....GGGGGGG.....', '.....GgGgG......',
    '.....KKKKK......', '....KYYoYYYK....', '...KYoYYYoYYK...', '...KYYoYoYYYK...',
    '...KYoYYYoYYK...', '...KYYYoYYYoK...', '...KYoYYoYYoK...', '...KYYoYYYoYK...',
    '....KyYoYYyK....', '.....KKyyKK.....', '................', '................'],
  pesce: [
    '................', '................', '................', '.........KKK....',
    '...KKKKKKNNNK...', '..KNNNNNNNNNnK..', '.KNNWKNNNNNNnnK.', '.KNNNNNNNNNNnnK.',
    '.KLLLLLLLNNNnK..', '..KLLLLLLNNnK...', '...KKKKKKKNK....', '.........KK.....',
    '................', '................', '................', '................'],
  ciliegie: [
    '................', '.........gGG....', '........gG......', '.......gG..G....',
    '......gG....G...', '.....gG......G..', '...KKKK..KKKK...', '..KRRRRK.KRRRRK.',
    '..KRWRRK.KRWRRK.', '..KRRRRK.KRRRRK.', '..KRRRrK.KRRRrK.', '...KKrKK..KKrKK.',
    '................', '................', '................', '................'],
  banana: [
    '................', '..........KK....', '.........KbK....', '........KYYK....',
    '.......KYYYK....', '......KYYYYK....', '.....KYYYYYK....', '....KYYYYYyK....',
    '...KYYYYYyyK....', '..KYYYYYyyK.....', '.KYYYYyyyK......', '.KYYyyyKK.......',
    '..KKKKK.........', '................', '................', '................'],
  fragola: [
    '................', '....G.GgG.G.....', '.....GGGGG......', '....KKGGGKK.....',
    '...KRRRRRRRK....', '..KRRyRRRRyRK...', '..KRRRRyRRRRK...', '..KRyRRRRRyRK...',
    '...KRRRyRRRK....', '...KRyRRRRrK....', '....KRRRyrK.....', '.....KRRrK......',
    '......KrK.......', '.......K........', '................', '................'],
  cioccolato: [
    '................', '................', '..KKKKKKKKKKKK..', '..KBBBKBBBKBBBK.',
    '..KBBbKBBbKBBbK.', '..KBBBKBBBKBBBK.', '..KKKKKKKKKKKK..', '..KBBBKBBBKBBBK.',
    '..KBBbKBBbKBBbK.', '..KBBBKBBBKBBBK.', '..KKKKKKKKKKKK..', '...KwWWWWWWWK...',
    '................', '................', '................', '................'],
  gamberi: [
    '................', '......KKKK......', '....KKOOOOK.....', '...KOOWOOOOK....',
    '...KOOOOOoK.....', '....KOOOoK......', '.....KOOoK......', '....KOOOoK......',
    '...KOOOooK..KK..', '..KOOOooK..KOK..', '..KOOooK..KOOK..', '...KOoKKKKOOK...',
    '....KKKKKKKK....', '................', '................', '................'],
};

// Griglia -> canvas 16x16 (poi ingrandito senza sfumature)
function spriteDaGriglia(righe) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  righe.forEach((riga, y) => {
    for (let x = 0; x < riga.length; x++) {
      const ch = riga[x];
      if (ch === '.') continue;
      g.fillStyle = PAL[ch];
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}


// ---- Giocatori in campo (tratti presi dai ritratti in img/) ----
const TEN_W = 32, TEN_H = 34;
const GIACCA = '#2c2c3a', GIACCA_L = '#45455a', CALZONI = '#565670';
function spriteGiocatore(chi, colpo) {
  const c = document.createElement('canvas'); c.width = TEN_W; c.height = TEN_H;
  const g = c.getContext('2d'), nic = chi === 'nicola';
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const box = (x, y, w, h, col) => { R(x, y, w, h, PAL.K); R(x + 1, y + 1, w - 2, h - 2, col); };
  const ry = colpo ? 0 : 9;                                // racchetta: azzurra Nicola, arancio Vincenzo
  box(23, ry, 9, 11, nic ? '#3bb4f4' : PAL.O);
  R(25, ry + 2, 5, 7, PAL.W);
  for (let i = 0; i < 3; i++) { R(25, ry + 3 + i * 2, 5, 1, PAL.w); R(25 + i * 2, ry + 2, 1, 7, PAL.w); }
  R(26, ry + 11, 3, 5, PAL.b);
  box(10, 23, 6, 9, CALZONI); box(15, 23, 6, 9, CALZONI);  // gambe e scarpe
  R(9, 31, 7, 3, PAL.K); R(16, 31, 6, 3, PAL.K); R(10, 31, 5, 2, PAL.W); R(17, 31, 4, 2, PAL.W);
  box(5, 13, 5, 9, GIACCA); R(6, 19, 3, 2, PAL.S);         // braccia
  if (colpo) { box(21, 9, 6, 8, GIACCA); R(24, 10, 2, 3, PAL.S); } else { box(21, 13, 5, 9, GIACCA); R(23, 19, 2, 2, PAL.S); }
  box(8, 12, 15, 13, GIACCA); R(9, 13, 1, 10, GIACCA_L); R(21, 13, 1, 10, GIACCA_L);
  if (nic) {                                               // di spalle: ricci e collo di pelo
    box(9, 10, 13, 5, '#1c1c26'); for (let x = 10; x < 21; x += 2) R(x, 11 + x % 4 / 2, 1, 1, GIACCA_L);
    R(15, 16, 1, 8, GIACCA_L);
    R(9, 6, 13, 4, PAL.K); R(9, 7, 1, 2, PAL.s); R(21, 7, 1, 2, PAL.s);   // orecchie
    const hw = [4, 6, 7, 8, 8, 8, 8, 7, 7, 6, 5, 3];
    hw.forEach((w, y) => { R(15.5 - w - 0.5, y, 2 * w + 1, 1, PAL.K); if (y && y < 11) R(16 - w, y, 2 * w - 1, 1, '#8a5a34'); });
    [[11, 2], [15, 1], [18, 3], [9, 5], [13, 5], [17, 6], [20, 5], [11, 8], [15, 8], [18, 9]].forEach(([x, y]) => { R(x, y, 2, 1, '#c99a5c'); R(x + 1, y + 1, 2, 1, '#5e3a20'); });
  } else {                                                 // di fronte: ciuffo, barba grigia sul mento, giacca da pizzaiolo
    R(13, 13, 1, 11, PAL.K); [15, 18, 21].forEach(y => { R(11, y, 1, 1, '#9a9ab0'); R(16, y, 1, 1, '#9a9ab0'); });
    box(9, 1, 13, 13, PAL.S); R(8, 6, 1, 3, PAL.s); R(22, 6, 1, 3, PAL.s);
    R(10, 0, 11, 1, PAL.K); R(9, 1, 13, 3, '#3a221c'); R(10, 4, 3, 1, '#3a221c'); R(15, 4, 4, 1, '#3a221c');
    R(12, 1, 3, 1, '#6a3a2c'); R(17, 2, 3, 1, '#6a3a2c'); R(9, 4, 1, 4, '#5a5a62'); R(21, 4, 1, 4, '#5a5a62');
    R(11, 5, 3, 1, PAL.K); R(17, 5, 3, 1, PAL.K); R(12, 6, 1, 2, PAL.K); R(18, 6, 1, 2, PAL.K);
    R(15, 7, 1, 1, PAL.s);
    R(9, 8, 2, 5, '#2a2024'); R(20, 8, 2, 5, '#2a2024'); R(11, 9, 9, 4, '#2a2024'); R(13, 12, 5, 2, '#8a8a96');
    if (colpo) { R(13, 10, 5, 2, PAL.r); R(13, 10, 5, 1, PAL.W); } else R(13, 10, 5, 1, PAL.W);
  }
  return c;
}

// Campo in terra battuta, a bassa risoluzione
// ingombro = altezza di un tennista: le righe di battuta restano fuori dalle teste
function spriteCampo(w, h, yAlto, yBasso, ingombro) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const R = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))); };
  R(0, 0, w, h, '#a8482a');
  for (let i = 0; i < w * h / 40; i++) R((i * 37) % w, (i * 91 + (i * i) % 13) % h, 1, 1, i % 2 ? '#b9583a' : '#963d22');
  const muro = yAlto - 4;                                  // tribuna
  R(0, 0, w, muro, '#1f3f8f'); R(0, muro - 3, w, 3, '#16306e');
  const tinte = ['#f2c192', '#c98f5f', '#e0301f', '#ffd34a', '#ffffff', '#4fc03f'];
  for (let y = 3, r = 0; y < muro - 8; y += 6, r++)
    for (let x = (r % 2) * 3, i = 0; x < w; x += 6, i++) { R(x, y, 3, 3, tinte[(i * 5 + r * 3) % 2]); R(x - 1, y + 3, 5, 2, tinte[2 + (i * 7 + r) % 4]); }
  const m = y => w * (0.07 - 0.055 * (y - yAlto) / (yBasso - yAlto));   // margine: prospettiva leggera
  const riga = y => R(m(y), y, w - 2 * m(y), 1, '#fff');
  const rete = Math.round((yAlto + yBasso) / 2);
  const s2 = Math.max(rete + 8, yBasso - ingombro), s1 = 2 * rete - s2;
  for (let y = yAlto; y <= yBasso; y++) { R(m(y), y, 1, 1, '#fff'); R(w - m(y) - 1, y, 1, 1, '#fff'); }
  [yAlto, s1, s2, yBasso].forEach(riga);
  R(w / 2, s1, 1, s2 - s1, '#fff');
  for (let x = 0; x < w; x += 3) { R(x, rete - 6, 1, 8, '#2a1a2a'); }
  for (let y = rete - 4; y < rete + 2; y += 3) R(0, y, w, 1, '#2a1a2a');
  R(0, rete - 7, w, 2, '#fff');
  return c;
}

// Pallina finale: parte = 'tutta' | 'su' | 'giu'
function spritePallina(parte, crepe) {
  const n = 40, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x - 19.5, dy = y - 19.5, d = Math.hypot(dx, dy);
    if (d > 19.5) continue;
    const taglio = 20 + [0, 1, 2, 1, 0, -1, -2, -1][x % 8];
    if (parte === 'su' && y >= taglio || parte === 'giu' && y < taglio) continue;
    let col = d > 18 ? '#1a0f0a' : (dx + dy > 14 ? '#a8c020' : dx + dy < -16 ? '#f2ff8a' : '#d8f03a');
    if (d <= 18 && (Math.abs(Math.hypot(dx + 22, dy) - 14) < 1 || Math.abs(Math.hypot(dx - 22, dy) - 14) < 1)) col = '#fff';
    if (parte === 'tutta' && d <= 18 && y === taglio && Math.abs(dx) < crepe * 19) col = '#1a0f0a';
    g.fillStyle = col; g.fillRect(x, y, 1, 1);
  }
  return c;
}
