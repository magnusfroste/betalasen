'use strict';
// Betala sen? – the content. core.js (stations, stars, sound, quiz, result) is the starter's engine, unchanged.
// Every shop, payment service, price, fee and rate here is an invented example. The legal facts (reminder fee at
// most 60 kr, collection fee at most 180 kr, a record of non-payment kept three years, …) are Swedish rules.

// ---------- small helpers ----------
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const r2 = (x) => Math.round(x * 100) / 100;
const nf = (x) => { const v = r2(x); return Number.isInteger(v) ? fmt(v) : fmt(v, 2); };
const kr = (x) => `${nf(x)}\u00a0kr`;
const pc = (x, d = 1) => `${fmt(x, d)}\u00a0%`;
const dec = (x, d) => fmt(x, d);
const dz = (x, d) => { const t = fmt(x, d); return t.includes(',') ? t.replace(/,?0+$/, '') : t; }; // no trailing zeros: 1,02 not 1,020
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function parseNum(s) {
  const t = String(s).replace(/[\s  ]/g, '').replace(/kr|%|:-|st|månader|mån/gi, '').replace(',', '.').replace(/^−/, '-');
  return /^-?\d*\.?\d+$/.test(t) ? Number(t) : NaN;
}
const months = (m) => { const y = Math.floor(m / 12), k = m % 12; return [y ? `${y} år` : '', k ? `${k} mån` : ''].filter(Boolean).join(' och ') || '0 mån'; };

// ---------- the quiz bank: [question, right, three wrong, explanation] ----------
const BANK = [
  ['En vara kostar 400 kr. Med avgifter blir det 460 kr. Hur många procent dyrare?', '15 %', '60 %', '13 %', '6 %', '60 / 400 = 0,15 = 15 %. Jämför alltid med det ursprungliga priset.'],
  ['Vilken förändringsfaktor hör till en höjning med 8 %?', '1,08', '0,08', '1,8', '0,92', '100 % + 8 % = 108 % = 1,08.'],
  ['Vilken förändringsfaktor hör till en sänkning med 20 %?', '0,8', '1,2', '0,2', '−0,2', '100 % − 20 % = 80 % = 0,8.'],
  ['En skuld på 1 000 kr växer med 2 % i månaden. Vad är den efter två månader om du inte betalar?', '1 040,40 kr', '1 040 kr', '1 020 kr', '1 400 kr', '1 000 · 1,02 · 1,02 = 1 040,40 kr – den andra månaden räknas räntan på 1 020 kr.'],
  ['Vad betyder ”ränta på ränta”?', 'Räntan räknas också på tidigare ränta', 'Räntan dras två gånger', 'Räntan är dubbelt så hög', 'Räntan betalas i förskott', 'Den ränta som lagts på skulden blir en del av skulden – nästa månad räknas ränta på den också.'],
  ['Hur hög får en påminnelseavgift vara i Sverige?', 'Högst 60 kr', 'Högst 180 kr', 'Högst 10 % av skulden', 'Det finns ingen gräns', 'Högst 60 kr, och bara om avgiften avtalats i förväg.'],
  ['Hur hög får avgiften för ett inkassokrav vara?', 'Högst 180 kr', 'Högst 60 kr', 'Högst 500 kr', 'Lika mycket som skulden', 'Lagen sätter taket 180 kr för ett inkassokrav.'],
  ['Vem registrerar en betalningsanmärkning?', 'Ett kreditupplysningsföretag', 'Kronofogden', 'Butiken', 'Banken du har konto i', 'Kreditupplysningsföretagen registrerar den, med uppgifter från Kronofogden.'],
  ['Hur länge finns en betalningsanmärkning kvar för en privatperson?', 'Tre år', 'Tre månader', 'Ett år', 'Tio år', 'Tre år för en privatperson.'],
  ['När kan en privatperson få en betalningsanmärkning?', 'När Kronofogden beslutat att skulden ska betalas', 'Så fort en faktura är en dag sen', 'När man får en påminnelse', 'När man öppnar ett bankkonto', 'Först när Kronofogden har beslutat i ett betalningsföreläggande (eller liknande) kan den registreras.'],
  ['Vad kan en betalningsanmärkning göra svårare?', 'Att få lån, abonnemang och hyra en lägenhet', 'Att gå i skolan', 'Att handla med kontanter', 'Att få körkort', 'Långivare, telefonbolag och hyresvärdar tar ofta en kreditupplysning – där syns anmärkningen.'],
  ['Vad är en kreditupplysning?', 'Uppgifter om hur du skött din ekonomi', 'Ett lån från staten', 'En faktura', 'Ett kvitto', 'Den visar bland annat inkomst och eventuella betalningsanmärkningar.'],
  ['Hur får du veta att någon tagit en kreditupplysning på dig?', 'Du får en kopia', 'Det får du aldrig veta', 'Det står i skolan', 'Banken ringer', 'Du får en kopia (en omfrågekopia) som visar vem som frågade.'],
  ['Vad visar den effektiva räntan?', 'Vad krediten kostar per år, med avgifter', 'Bara aviavgiften', 'Hur mycket du får låna', 'Bankens vinst', 'Den effektiva räntan tar med både ränta och avgifter.'],
  ['En delbetalning visar ”bara 79 kr/mån” för en hoodie för 499 kr i 12 månader. Vad är viktigast att kolla?', 'Totalkostnaden', 'Färgen på knappen', 'Hur snabb leveransen är', 'Hur många som köpt', '12 betalningar på cirka 79 kr blir nästan 900 kr – mer än priset.'],
  ['Du har 100 kr i veckopeng. Ungefär hur mycket blir det per månad?', 'Cirka 433 kr', '400 kr', '300 kr', '520 kr', '52 veckor / 12 månader ≈ 4,33 veckor per månad. 100 · 52 / 12 ≈ 433 kr.'],
  ['Ett abonnemang kostar 129 kr i månaden. Vad kostar det per år?', '1 548 kr', '1 290 kr', '1 129 kr', '6 708 kr', '12 · 129 = 1 548 kr.'],
  ['Priset höjs med 10 % och sedan med 10 % igen. Hur mycket dyrare totalt?', '21 %', '20 %', '11 %', '100 %', '1,1 · 1,1 = 1,21. Den andra höjningen räknas på det högre priset.'],
  ['Du betalar exakt räntan varje månad. Vad händer med skulden?', 'Den står still', 'Den minskar', 'Den försvinner', 'Den fördubblas', 'Allt du betalar går till räntan, inget till själva skulden.'],
  ['Vad är dröjsmålsränta?', 'Ränta du betalar när du betalar för sent', 'Ränta du får på sparkontot', 'En avgift för att öppna ett konto', 'Ränta på ett bolån', 'Om inget annat avtalats är den referensräntan + 8 procentenheter.'],
  ['Vad krävs för att en person under 18 ska få ta ett lån?', 'Vårdnadshavarens samtycke', 'Ingenting', 'Ett sommarjobb', 'Ett bankkort', 'Den som är under 18 kan inte ta på sig skulder utan vårdnadshavarens samtycke.'],
  ['Vad gäller för kostnaderna på ett snabblån (högkostnadskredit)?', 'Ränta och avgifter får inte bli mer än lånebeloppet', 'Det finns inga regler', 'Räntan får vara hur hög som helst', 'Lånet är gratis första året', 'Kostnadstaket: räntor och avgifter får sammanlagt aldrig bli mer än det du lånade.'],
  ['Du sparar 300 kr i månaden till något för 1 000 kr. Hur många månader tar det?', '4 månader', '3 månader', '3,3 månader', '5 månader', 'Efter 3 månader har du 900 kr – det räcker inte. Efter 4 har du 1 200 kr.'],
  ['Vilket sätt att betala kostar minst om du har pengarna redan nu?', 'Betala direkt', 'Delbetala 12 månader', 'Dela upp i 3 med aviavgift', 'Faktura som du glömmer', 'Utan avgifter och ränta kostar varan exakt priset.'],
  ['En skuld är 2 000 kr och månadsräntan 1,5 %. Hur mycket ränta blir det första månaden?', '30 kr', '300 kr', '3 kr', '15 kr', '2 000 · 0,015 = 30 kr.'],
];

for (const row of BANK) row.forEach((s, i) => { row[i] = s.replace(/(\d) (%|kr|år|mån)/g, '$1\u00a0$2'); });

// ---------- the stations ----------
const G = game({ id: 'betalasen', stations: [
  { id: 'kassa', max: 6, start: startKassa },
  { id: 'budget', max: 6, start: startBudget },
  { id: 'skuld', max: 6, start: startSkuld },
  { id: 'kredit', max: 6, start: startKredit },
  { id: 'plan', max: 5, start: startPlan },
  { id: 'quiz', bank: BANK, n: 8 },
] });
const { feedback, finish } = G;

// ---------- UI pieces ----------
function seg(box, options, current, onPick) {
  box.innerHTML = '';
  for (const o of options) {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = o.label; b.dataset.id = o.id;
    b.setAttribute('aria-pressed', String(o.id === current));
    b.onclick = () => { box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); onPick(o.id); };
    box.append(b);
  }
}
function slider(box, s, onInput) {
  const l = document.createElement('label'); l.className = 'sl';
  l.innerHTML = `<span class="sl-top"><span>${s.label}</span><output></output></span><input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.value}">${s.note ? `<small>${s.note}</small>` : ''}`;
  const inp = l.querySelector('input'); const out = l.querySelector('output');
  const show = () => { out.textContent = s.show(Number(inp.value)); inp.setAttribute('aria-valuetext', out.textContent); };
  inp.addEventListener('input', () => { show(); onInput(Number(inp.value)); });
  show(); box.append(l); return inp;
}
function toggle(box, label, on, onChange) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tog';
  const show = () => { b.setAttribute('aria-pressed', String(on)); b.innerHTML = `<span class="box" aria-hidden="true">${on ? '✔' : ''}</span>${label}`; };
  b.onclick = () => { on = !on; show(); onChange(on); }; show(); box.append(b);
}
function prepare(sid) {
  const tb = $(sid + '-tasks'); tb.hidden = true; tb.innerHTML = '';
  const st = $(sid + '-start'); if (st) { st.hidden = false; st.onclick = () => { st.hidden = true; runTasks(sid, MAKERS[sid](), LEARNED[sid]); tb.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; }
}

// ---------- the task runner: worked example on a miss, the missed task comes back in a new variant ----------
// A task: { level, q, type: 'num' | 'choice', ans, tol, unit, hint, steps: [...], traps: [{ v, msg }], choices: [{ t, ok, msg }], why }
function runTasks(sid, makers, learned, extra = { got: 0, max: 0 }) {
  const box = $(sid + '-tasks'); box.hidden = false;
  const n = makers.length; const queue = makers.map((mk, i) => ({ mk, i, again: false }));
  const marks = Array(n).fill(''); let pos = 0; let got = 0; let streak = 0;
  box.innerHTML = `<div class="progress"><div class="dots" id="${sid}-dots"></div><span class="streak" id="${sid}-streak" aria-live="polite"></span></div>
    <div class="taskcard"><p class="level" id="${sid}-lvl"></p><p class="question" id="${sid}-q"></p><div class="answer" id="${sid}-ans"></div>
    <p class="feedback" id="${sid}-fb" aria-live="assertive"></p><div class="steps" id="${sid}-steps" hidden></div>
    <div class="row"><button class="primary" id="${sid}-next" type="button" hidden>Nästa</button></div></div>`;
  const dots = () => {
    $(sid + '-dots').innerHTML = marks.map((m, i) => `<span class="dot ${m}${!queue[pos]?.again && queue[pos]?.i === i ? ' now' : ''}" aria-label="Uppgift ${i + 1}: ${m === 'ok' ? 'rätt' : m === 'miss' ? 'övad' : 'kvar'}">${m === 'ok' ? '✔' : m === 'miss' ? '↻' : i + 1}</span>`).join('');
    $(sid + '-streak').textContent = streak >= 2 ? `🔥 ${streak} i rad` : '';
  };
  const show = () => {
    const item = queue[pos]; const t = item.mk(); box._task = t; let tries = 0; let over = false; let hinted = false;
    dots();
    $(sid + '-lvl').textContent = item.again ? '↻ Samma sorts uppgift igen, nya siffror' : `${t.level} · uppgift ${item.i + 1} av ${n}`;
    $(sid + '-q').innerHTML = t.q; const fb = $(sid + '-fb'); fb.className = 'feedback'; fb.innerHTML = '';
    const steps = $(sid + '-steps'); steps.hidden = true; steps.innerHTML = '';
    const next = $(sid + '-next'); next.hidden = true;
    const ans = $(sid + '-ans');
    const showSteps = () => { if (t.steps?.length) { steps.innerHTML = `<b>${t.stepsTitle || 'Så här räknar du'}</b><ol>${t.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`; steps.hidden = false; } };
    const right = () => {
      over = true;
      if (!item.again) { if (tries === 0 && !hinted) { got++; marks[item.i] = 'ok'; streak++; } else { marks[item.i] = marks[item.i] || 'miss'; streak = 0; } } else streak++;
      feedback(fb, true, `<b class="sym">✔ Rätt!</b> ${t.why || ''}`); showSteps(); end();
    };
    const wrong = (msg, final) => {
      tries++; streak = 0; G.sk('hint');
      if (!final && tries === 1) { feedback(fb, false, `<b class="sym">✘</b> ${msg || 'Inte riktigt – prova igen.'}${t.hint && !hinted ? `<br><span class="hint">Ledtråd: ${t.hint}</span>` : ''}`); hinted = true; return; }
      over = true; feedback(fb, false, `<b class="sym">✘</b> ${msg ? msg + ' ' : ''}Rätt svar: <b>${t.show}</b>.`); showSteps();
      if (!item.again) { marks[item.i] = 'miss'; queue.push({ mk: item.mk, i: item.i, again: true }); }
      end();
    };
    const end = () => { dots(); next.hidden = false; next.textContent = pos < queue.length - 1 ? 'Nästa' : 'Se resultatet'; next.focus({ preventScroll: true }); };
    if (t.type === 'choice') {
      t.show = t.show || t.choices.find((c) => c.ok).t;
      ans.innerHTML = '<div class="choices"></div>'; const cb = ans.firstChild;
      for (const c of (t.keep ? t.choices : shuffle(t.choices))) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = c.t;
        b.onclick = () => {
          if (over || b.classList.contains('wrong')) return;
          if (c.ok) { b.classList.add('right'); b.insertAdjacentHTML('afterbegin', '✔ '); right(); return; }
          b.classList.add('wrong'); b.insertAdjacentHTML('afterbegin', '✘ ');
          wrong(c.msg, t.choices.length <= 2);
          if (over) cb.querySelectorAll('button').forEach((x) => { const cc = t.choices.find((k) => k.t === x.innerHTML.replace(/^[✔✘] /, '')); if (cc?.ok) { x.classList.add('right'); x.insertAdjacentHTML('afterbegin', '✔ '); } });
        };
        cb.append(b);
      }
    } else {
      t.show = t.show || `${nf(t.ans)}${t.unit === '%' ? ' %' : t.unit ? ' ' + t.unit : ''}`;
      ans.innerHTML = `<div class="numrow"><input id="${sid}-in" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Ditt svar${t.unit ? ' i ' + (t.unit === '%' ? 'procent' : t.unit) : ''}"><span class="unit">${t.unit || ''}</span>
        <button class="primary" id="${sid}-check" type="button">Kolla</button>${t.hint ? `<button class="ghost" id="${sid}-hint" type="button">Ledtråd</button>` : ''}</div>`;
      const inp = $(sid + '-in');
      const check = () => {
        if (over) return; const v = parseNum(inp.value);
        if (Number.isNaN(v)) { fb.className = 'feedback'; fb.textContent = 'Skriv ett tal, till exempel 1 250 eller 12,5.'; return; }
        if (Math.abs(v - t.ans) <= (t.tol ?? 0.005)) { inp.classList.add('ok'); right(); return; }
        const trap = (t.traps || []).find((x) => Math.abs(v - x.v) <= (x.tol ?? t.tol ?? 0.005));
        inp.classList.add('no'); setTimeout(() => inp.classList.remove('no'), 600);
        wrong(trap ? trap.msg : tries === 0 ? 'Inte riktigt – prova igen.' : '');
        if (!over) { inp.select(); }
      };
      $(sid + '-check').onclick = check;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (over) next.click(); else check(); } });
      const hb = $(sid + '-hint'); if (hb) hb.onclick = () => { if (over || hinted) return; hinted = true; G.sk('hint'); fb.className = 'feedback'; fb.innerHTML = `<span class="hint">Ledtråd: ${t.hint}</span>`; hb.disabled = true; };
      if (matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
    }
    next.onclick = () => {
      pos++;
      if (pos < queue.length) { show(); return; }
      streak = 0; dots();
      const total = got + extra.got; const max = n + extra.max;
      box.querySelector('.taskcard').innerHTML = '<div class="endbox"></div>';
      const el = box.querySelector('.endbox');
      finish(sid, total, max, el, `rätt på första försöket. <span class="badge">${learned.badge}: ${total}/${max}</span><p class="learned"><b>Det här kan du nu:</b> ${learned.text}</p>${learned.talk ? `<p class="talk"><b>Fundera:</b> ${learned.talk}</p>` : ''}`);
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  };
  show();
}

const LEARNED = {
  kassa: { badge: 'Kassakoll', text: 'räkna ut vad ett köp kostar med avgifter och hur många procent dyrare det blir än att betala direkt.' },
  budget: { badge: 'Budgetkoll', text: 'göra om veckopeng och sommarjobb till pengar per månad, räkna på abonnemang och använda förändringsfaktor när priser höjs.' },
  skuld: { badge: 'Räntekoll', text: 'räkna med förändringsfaktor och ränta på ränta, och se varför en skuld växer om du bara betalar lite.' },
  kredit: { badge: 'Kreditkoll', text: 'vad som händer när en räkning inte betalas, vad en kreditupplysning är och vad en betalningsanmärkning påverkar.' },
  plan: { badge: 'Planerarkoll', text: 'jämföra tre sätt att köpa samma sak med en enkel modell – vad det kostar och när du får varan.', talk: 'Vilken plan skulle du välja – och varför? Ibland kan det vara värt att betala lite mer för att få något tidigare. När är det det, och när inte?' },
};

// ---------- Station 1: the checkout ----------
const SHOP = [['en hoodie', 499], ['en konsertbiljett', 780], ['hörlurar', 1290], ['ett par sneakers', 1199], ['en mobil', 4800], ['en spelkonsol', 3600], ['en jacka', 1500], ['en keps', 249], ['ett mobilskal', 199], ['en festivalbiljett', 1950], ['ett par jeans', 699], ['en ryggsäck', 899]];
const ITEMS = [{ id: 'hoodie', name: 'Hoodie', emoji: '🧥', price: 499 }, { id: 'mobil', name: 'Mobil', emoji: '📱', price: 4800 }, { id: 'biljett', name: 'Konsertbiljett', emoji: '🎫', price: 780 }];
const PAY = [
  { id: 'nu', name: 'Betala nu med kort', sub: 'dras från kontot direkt' },
  { id: 'sen', name: 'Sennu Faktura', sub: 'betala om 30 dagar · 0 kr om du betalar i tid' },
  { id: 'tre', name: 'Sennu Dela upp i 3', sub: 'en tredjedel i månaden · 0 kr om du betalar i tid' },
  { id: 'del', name: 'Sennu Delbetala', sub: '12 månader · aviavgift 29 kr/mån · månadsränta 1,5 %' },
];
const SCEN = [{ id: 'tid', label: '✔ Betalar i tid' }, { id: 'glom1', label: '⏰ Glömmer en gång' }, { id: 'glom2', label: '⚠ Glömmer helt' }];
function receipt(item, pay, scen) {
  const P = item.price; const lines = [['Varans pris', P]]; let note = ''; let monthly = '';
  if (pay === 'nu') note = 'Kortet dras direkt – inga avgifter, och inget att glömma. Men pengarna måste finnas på kontot nu.';
  if (pay === 'tre') monthly = `${kr(P / 3)} i månaden`;
  if (pay === 'del') {
    const interest = r2(0.015 * P * 13 / 2);
    monthly = `${kr(P / 12 + 0.015 * P + 29)} första månaden`;
    lines.push(['Aviavgifter 12 · 29 kr', 348], ['Ränta, 1,5 % i månaden på det som är kvar', interest]);
  }
  if (pay !== 'nu' && scen === 'glom1') { lines.push(['Påminnelseavgift', 60]); note = 'En påminnelseavgift får vara högst 60 kr – och bara om den avtalats i förväg.'; }
  if (pay !== 'nu' && scen === 'glom2') {
    lines.push(['Påminnelseavgift', 60], ['Inkassokrav', 180]);
    note = 'Plus dröjsmålsränta, som inte räknas med här. Betalar du inte efter inkassokravet kan företaget gå till Kronofogden – och då kan det bli en betalningsanmärkning (se Kreditkollen).';
  }
  const total = lines.reduce((a, l) => a + l[1], 0);
  return { lines, total, more: (total - P) / P * 100, note, monthly };
}
function startKassa() {
  let item = ITEMS[0]; let pay = 'del'; let scen = 'tid';
  const draw = () => {
    const r = receipt(item, pay, scen);
    $('kassa-pay').querySelectorAll('button').forEach((b) => {
      const on = b.dataset.id === pay; b.setAttribute('aria-pressed', String(on));
      const p = PAY.find((x) => x.id === b.dataset.id); const rr = receipt(item, p.id, 'tid');
      b.querySelector('.price').textContent = p.id === 'del' ? `Bara ${kr(Math.round(item.price / 12 + 0.015 * item.price + 29))}/mån*` : p.id === 'tre' ? `${kr(Math.round(item.price / 3))}/mån` : p.id === 'sen' ? `0 kr i dag` : kr(rr.total);
    });
    $('kassa-scen').querySelectorAll('button').forEach((b) => { b.disabled = pay === 'nu' && b.dataset.id !== 'tid'; });
    $('kassa-receipt').innerHTML = `<div class="rc-head">Kvitto <span>${item.emoji} ${item.name}</span></div>
      <table>${r.lines.map(([t, v]) => `<tr><td>${t}</td><td>${kr(v)}</td></tr>`).join('')}
      <tr class="sum"><td>Totalt</td><td>${kr(r.total)}</td></tr></table>
      <p class="more ${r.more > 0.001 ? 'up' : ''}">${r.more > 0.001 ? `▲ ${pc(r.more)} mer än priset (+${kr(r.total - item.price)})` : '= exakt priset'}</p>
      ${r.monthly ? `<p class="fine">Du betalar ${r.monthly}.</p>` : ''}${pay === 'del' ? '<p class="fine">* Det som syns i kassan är månadsbeloppet – inte totalen.</p>' : ''}${r.note ? `<p class="note">${r.note}</p>` : ''}`;
  };
  seg($('kassa-items'), ITEMS.map((i) => ({ id: i.id, label: `${i.emoji} ${i.name} <small>${kr(i.price)}</small>` })), item.id, (id) => { item = ITEMS.find((i) => i.id === id); draw(); });
  const pb = $('kassa-pay'); pb.innerHTML = '';
  for (const p of PAY) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'payopt'; b.dataset.id = p.id;
    b.innerHTML = `<span class="radio" aria-hidden="true"></span><span class="pname"><b>${p.name}</b><small>${p.sub}</small></span><span class="price"></span>`;
    b.onclick = () => { pay = p.id; if (pay === 'nu') { scen = 'tid'; $('kassa-scen').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === 'tid'))); } draw(); };
    pb.append(b);
  }
  seg($('kassa-scen'), SCEN, scen, (id) => { scen = id; draw(); });
  draw(); prepare('kassa');
  // predict first (not scored): the model is shown after a guess
  const model = $('kassa').querySelector('.model'); model.hidden = true; $('kassa-start').hidden = true;
  const truth = receipt(ITEMS[0], 'del', 'tid').more;
  $('kassa-predict').hidden = false;
  $('kassa-predict').innerHTML = `<b>Gissa först.</b> I kassan står det ”Bara 78 kr/mån” för en hoodie för 499 kr, om du delbetalar i 12 månader. Hur mycket mer än priset betalar du till slut?<span class="seg wrap predict" id="kassa-guess"></span>`;
  for (const [label, lo, hi] of [['Inget – samma pris', -1, 0.5], ['Cirka 10 %', 0.5, 25], ['Cirka 40 %', 25, 60], ['Cirka 80 %', 60, 999]]) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.onclick = () => {
      $('kassa-predict').innerHTML = `${truth >= lo && truth < hi ? '✔ Bra gissat!' : `Du gissade ”${label}”.`} Det blir <b>${pc(truth)}</b> mer: aviavgiften 29 kr kommer tolv gånger, och den är stor jämfört med en vara för 499 kr. Prova själv – och jämför med mobilen.`;
      model.hidden = false; $('kassa-start').hidden = false;
    };
    $('kassa-guess').append(b);
  }
}
const MAKERS = {};
MAKERS.kassa = () => [
  () => { const [w, p] = pick(SHOP); const f = pick([19, 29, 39, 45]);
    return { level: 'Nivå 1', q: `Du köper ${w} för ${kr(p)} och väljer faktura. Fakturaavgiften är ${f} kr. Du betalar i tid. Vad kostar köpet totalt?`, ans: p + f, unit: 'kr', hint: 'Lägg ihop priset och avgiften.', steps: [`Pris + avgift: ${kr(p)} + ${f} kr = ${kr(p + f)}`] }; },
  () => { const [w, p] = pick(SHOP); const a = pick([15, 19, 25, 29]);
    return { level: 'Nivå 1', q: `Du delar upp ${w} för ${kr(p)} på 3 betalningar. Varje betalning har en aviavgift på ${a} kr. Vad kostar köpet totalt?`, ans: p + 3 * a, unit: 'kr', hint: 'Det blir en aviavgift för varje betalning.',
      steps: [`Aviavgifter: 3 · ${a} kr = ${3 * a} kr`, `Totalt: ${kr(p)} + ${3 * a} kr = ${kr(p + 3 * a)}`], traps: [{ v: p + a, msg: 'Du räknade bara med en aviavgift – det blir en per betalning, alltså tre.' }] }; },
  () => { const [w, p] = pick(SHOP); const f = pick([0, 19, 29, 39]);
    return { level: 'Nivå 2', q: `Du köper ${w} för ${kr(p)} på faktura (fakturaavgift ${f} kr). Du glömmer att betala och får en påminnelse med den högsta avgift som lagen tillåter. Vad kostar köpet nu?`, ans: p + f + 60, unit: 'kr', hint: 'En påminnelseavgift får vara högst 60 kr.',
      steps: ['Påminnelseavgiften får vara högst 60 kr.', `${kr(p)} + ${f} kr + 60 kr = ${kr(p + f + 60)}`], traps: [{ v: p + f, msg: 'Du glömde påminnelseavgiften.' }, { v: p + f + 180, msg: '180 kr är taket för ett inkassokrav. En påminnelse får kosta högst 60 kr.' }] }; },
  () => { const [w, p] = pick(SHOP); const n = pick([6, 12, 24]); const a = pick([29, 35, 39]); const u = pick([0, 95, 195]);
    return { level: 'Nivå 2', q: `Du delbetalar ${w} för ${kr(p)} på ${n} månader. Uppläggningsavgiften är ${u} kr och aviavgiften ${a} kr per månad. Ingen ränta. Vad kostar köpet totalt?`, ans: p + u + n * a, unit: 'kr', hint: `Aviavgiften kommer ${n} gånger, uppläggningsavgiften en gång.`,
      steps: [`Aviavgifter: ${n} · ${a} kr = ${n * a} kr`, `Totalt: ${kr(p)} + ${u} kr + ${n * a} kr = ${kr(p + u + n * a)}`], traps: [{ v: p + u + a, msg: `Aviavgiften kommer varje månad – ${n} gånger.` }, { v: p + n * a, msg: 'Du glömde uppläggningsavgiften.' }] }; },
  () => { const [w, p] = pick(SHOP.filter((s) => s[1] >= 499)); const extra = pick([0.08, 0.12, 0.15, 0.2, 0.25, 0.3]) * p; const T = Math.round(p + extra); const ans = r2((T - p) / p * 100 * 10) / 10; const exact = (T - p) / p * 100;
    return { level: 'Nivå 3', q: `Med avgifter kostar ${w} totalt ${kr(T)} i stället för ${kr(p)}. Hur många procent dyrare blir det? Avrunda till en decimal.`, ans: Math.round(exact * 10) / 10, tol: 0.051, unit: '%', show: pc(Math.round(exact * 10) / 10), hint: 'Ta skillnaden och dela med det ursprungliga priset.',
      steps: [`Skillnad: ${kr(T)} − ${kr(p)} = ${kr(T - p)}`, `Andel: ${T - p} / ${p} ≈ ${dec((T - p) / p, 4)}`, `I procent: ≈ ${pc(exact)}`], traps: [{ v: T - p, msg: 'Det där är skillnaden i kronor. Procent = skillnaden delat med det ursprungliga priset.' }, { v: (T - p) / T * 100, tol: 0.06, msg: 'Du delade med det nya priset. ”Dyrare än” jämför alltid med det ursprungliga priset.' }], ignore: ans }; },
  () => { const [w, p] = pick([['en keps', 249], ['ett mobilskal', 199], ['en t-shirt', 179], ['en powerbank', 299], ['ett spelkort', 150]]); const f = pick([0, 29]); const fees = f + 60 + 180; const exact = fees / p * 100;
    return { level: 'Kluring', q: `Du köper ${w} för ${kr(p)} på faktura (fakturaavgift ${f} kr) och glömmer helt: påminnelse (högst 60 kr) och inkassokrav (högst 180 kr). Hur många procent av priset är avgifterna? Avrunda till en decimal.`, ans: Math.round(exact * 10) / 10, tol: 0.051, unit: '%', hint: 'Lägg ihop alla avgifter först. Dela sedan med priset.',
      steps: [`Avgifter: ${f} + 60 + 180 = ${fees} kr`, `${fees} / ${p} ≈ ${dec(fees / p, 4)}`, `≈ ${pc(exact)} – ${fees > p ? 'avgifterna är större än själva priset!' : 'en stor del av priset.'}`], traps: [{ v: fees, msg: 'Det är avgifterna i kronor. Dela med priset och gör om till procent.' }] }; },
];

// ---------- Station 2: the monthly budget ----------
function startBudget() {
  const s = { vecka: 100, extra: 200, sommar: 6000, stream: true, musik: false, mobil: 149, mat: 400, klader: 300, spar: 200 };
  const box = $('budget-sliders'); box.innerHTML = '<h3>In</h3>';
  slider(box, { label: 'Veckopeng', min: 0, max: 400, step: 10, value: s.vecka, show: (v) => `${v} kr/vecka`, note: '1 år = 52 veckor = 12 månader' }, (v) => { s.vecka = v; draw(); });
  slider(box, { label: 'Extrajobb (barnvakt, gräsklippning)', min: 0, max: 1500, step: 50, value: s.extra, show: (v) => `${v} kr/mån` }, (v) => { s.extra = v; draw(); });
  slider(box, { label: 'Sommarjobb, hela sommaren', min: 0, max: 20000, step: 500, value: s.sommar, show: (v) => `${fmt(v)} kr`, note: 'utslaget på årets 12 månader' }, (v) => { s.sommar = v; draw(); });
  box.insertAdjacentHTML('beforeend', '<h3>Ut</h3><div class="togs" id="budget-togs"></div>');
  toggle($('budget-togs'), 'Streaming (Flimra) 119 kr/mån', s.stream, (on) => { s.stream = on; draw(); });
  toggle($('budget-togs'), 'Musik (Låtlo) 69 kr/mån', s.musik, (on) => { s.musik = on; draw(); });
  slider(box, { label: 'Mobilabonnemang', min: 0, max: 400, step: 10, value: s.mobil, show: (v) => `${v} kr/mån` }, (v) => { s.mobil = v; draw(); });
  slider(box, { label: 'Mat ute och fika', min: 0, max: 1500, step: 50, value: s.mat, show: (v) => `${v} kr/mån` }, (v) => { s.mat = v; draw(); });
  slider(box, { label: 'Kläder och saker', min: 0, max: 1500, step: 50, value: s.klader, show: (v) => `${v} kr/mån` }, (v) => { s.klader = v; draw(); });
  slider(box, { label: 'Sparande', min: 0, max: 2000, step: 50, value: s.spar, show: (v) => `${v} kr/mån` }, (v) => { s.spar = v; draw(); });
  const draw = () => {
    const vm = s.vecka * 52 / 12; const sm = s.sommar / 12; const inc = vm + s.extra + sm;
    const subs = (s.stream ? 119 : 0) + (s.musik ? 69 : 0);
    const out = [['Abonnemang', subs + s.mobil, 'a'], ['Mat ute och fika', s.mat, 'b'], ['Kläder och saker', s.klader, 'c'], ['Sparande', s.spar, 'd']];
    const exp = out.reduce((a, o) => a + o[1], 0); const left = inc - exp; const base = Math.max(inc, exp) || 1;
    $('budget-out').innerHTML = `<table class="bt"><tr><td>Veckopeng ${s.vecka} · 52 / 12</td><td>${kr(vm)}</td></tr><tr><td>Extrajobb</td><td>${kr(s.extra)}</td></tr><tr><td>Sommarjobb ${fmt(s.sommar)} / 12</td><td>${kr(sm)}</td></tr>
      <tr class="sum"><td>In per månad</td><td>${kr(inc)}</td></tr><tr class="sum"><td>Ut per månad</td><td>${kr(exp)}</td></tr></table>
      <div class="stack" aria-hidden="true">${out.map((o) => `<span class="seg-${o[2]}" style="width:${(o[1] / base * 100).toFixed(2)}%"></span>`).join('')}</div>
      <ul class="legend">${out.map((o) => `<li><i class="sw seg-${o[2]}"></i>${o[0]}: <b>${kr(o[1])}</b>${inc > 0 ? ` (${pc(o[1] / inc * 100, 0)} av inkomsten)` : ''}</li>`).join('')}</ul>
      <p class="left ${left >= 0 ? 'pos' : 'neg'}">${left >= 0 ? `✔ Kvar: ${kr(left)} i månaden` : `⚠ Det fattas ${kr(-left)} i månaden`}</p>
      <p class="fine">Abonnemangen kostar ${kr((subs + s.mobil) * 12)} per år.</p>`;
  };
  draw(); prepare('budget');
}
MAKERS.budget = () => [
  () => { const m = pick([600, 750, 800, 900, 1000, 1200]); const a = pick([119, 99, 129]); const b = pick([149, 179, 199]); const c = pick([150, 200, 250, 300]);
    return { level: 'Nivå 1', q: `Du får ${kr(m)} i månaden. Du betalar streaming ${a} kr, mobilabonnemang ${b} kr och lägger ${c} kr på fika. Hur mycket blir kvar?`, ans: m - a - b - c, unit: 'kr', hint: 'Lägg ihop utgifterna och dra dem från inkomsten.',
      steps: [`Utgifter: ${a} + ${b} + ${c} = ${a + b + c} kr`, `Kvar: ${m} − ${a + b + c} = ${kr(m - a - b - c)}`] }; },
  () => { const a = pick([69, 79, 99, 109, 119, 129, 149, 189]);
    return { level: 'Nivå 1', q: `Ett abonnemang kostar ${a} kr i månaden. Vad kostar det på ett år?`, ans: 12 * a, unit: 'kr', hint: 'Ett år har 12 månader.', steps: [`12 · ${a} kr = ${kr(12 * a)}`], traps: [{ v: 52 * a, msg: 'Det blev per vecka. Priset gäller per månad – ett år har 12 månader.' }] }; },
  () => { const v = pick([50, 75, 100, 120, 150, 200, 250]); const exact = v * 52 / 12;
    return { level: 'Nivå 2', q: `Du får ${v} kr i veckopeng. Hur mycket blir det i genomsnitt per månad? Avrunda till hela kronor.`, ans: Math.round(exact), tol: 0.51, unit: 'kr', hint: 'Räkna först per år (52 veckor) och dela sedan med 12.',
      steps: [`Per år: ${v} · 52 = ${fmt(v * 52)} kr`, `Per månad: ${fmt(v * 52)} / 12 ≈ ${kr(exact)}`, 'En månad är alltså cirka 4,33 veckor – inte 4.'], traps: [{ v: 4 * v, msg: 'En månad är lite mer än fyra veckor: ett år har 52 veckor men bara 12 månader, alltså 52/12 ≈ 4,33 veckor per månad.' }] }; },
  () => { const y = pick([150, 200, 250, 300, 350, 400]); let x; do { x = pick([1199, 1290, 1500, 1750, 2199, 2490, 899, 1050]); } while (x % y === 0);
    const m = Math.ceil(x / y);
    return { level: 'Nivå 2', q: `Du vill köpa hörlurar för ${kr(x)} och sparar ${y} kr i månaden. Hur många månader måste du spara?`, ans: m, unit: 'mån', show: `${m} månader`, hint: 'Hur många hela månader behövs för att det sparade ska räcka?',
      steps: [`${x} / ${y} ≈ ${dec(x / y, 2)}`, `Efter ${m - 1} månader har du ${kr((m - 1) * y)} – det räcker inte.`, `Efter ${m} månader har du ${kr(m * y)} – nu räcker det.`], traps: [{ v: m - 1, msg: `Efter ${m - 1} månader har du bara ${kr((m - 1) * y)}. Du behöver en månad till.` }, { v: r2(x / y), tol: 0.01, msg: 'Du sparar en gång i månaden – svaret är ett helt antal månader. Avrunda uppåt.' }] }; },
  () => { const p = pick([99, 119, 149, 199, 249, 299]); const q = pick([5, 8, 10, 12, 15]); const ans = r2(p * (1 + q / 100));
    return { level: 'Nivå 3', q: `Mobilabonnemanget kostar ${p} kr i månaden och höjs med ${q} %. Vad blir det nya priset?`, ans, tol: 0.011, unit: 'kr', hint: `Förändringsfaktorn för +${q} % är ${dz(1 + q / 100, 2)}.`,
      steps: [`+${q} % → förändringsfaktor 1 + ${dz(q / 100, 2)} = ${dz(1 + q / 100, 2)}`, `${p} · ${dz(1 + q / 100, 2)} = ${kr(ans)}`], traps: [{ v: p + q, msg: `Du lade till ${q} kronor. ${q} % av ${p} kr är ${kr(p * q / 100)}.` }, { v: r2(p * q / 100), msg: 'Det där är bara höjningen. Lägg till den på det gamla priset.' }] }; },
  () => { const q = pick([10, 20, 5, 15]); const f = 1 + q / 100; const ans = r2((f * f - 1) * 100);
    return { level: 'Kluring', q: `Streamingtjänsten höjer priset med ${q} % i år och med ${q} % igen nästa år. Hur många procent dyrare är det sammanlagt?`, ans, tol: 0.011, unit: '%', show: pc(ans, Number.isInteger(ans) ? 0 : 2), hint: 'Multiplicera förändringsfaktorerna.',
      steps: [`Förändringsfaktor: ${dz(f, 2)} · ${dz(f, 2)} = ${dz(f * f, 4)}`, `${dz(f * f, 4)} = 100 % + ${pc(ans, Number.isInteger(ans) ? 0 : 2)}`], traps: [{ v: 2 * q, msg: `Inte ${2 * q} % – den andra höjningen räknas på det redan höjda priset. ${dz(f, 2)} · ${dz(f, 2)} = ${dz(f * f, 4)}.` }] }; },
];

// ---------- Station 3: the debt that grows ----------
function simulate(S, r, payFn, cap = 600) {
  let b = S; let m = 0; let paid = 0; const pts = [S];
  while (b > 0.004 && m < cap) { const i = r2(b * r); b = r2(b + i); const p = Math.min(b, r2(payFn(b))); b = r2(b - p); paid += p; m++; pts.push(b); }
  return { months: m, paid: r2(paid), done: b <= 0.004, pts, left: b };
}
const minPay = (b) => Math.max(0.03 * b, 100);
function startSkuld() {
  const s = { S: 5000, r: 1.5, P: 300 };
  const truth = simulate(5000, 0.015, minPay);
  const opts = [['under2', 'Under 2 år', (m) => m < 24], ['2-5', '2–5 år', (m) => m >= 24 && m < 60], ['5-10', '5–10 år', (m) => m >= 60 && m < 120], ['10+', 'Mer än 10 år', (m) => m >= 120]];
  const model = $('skuld').querySelector('.skuld-model'); model.hidden = true; $('skuld-start').hidden = true;
  $('skuld-predict').innerHTML = `<b>Gissa först.</b> Du har en kortskuld på 5 000 kr med månadsränta 1,5 %. Du betalar bara <b>minsta beloppet</b>: 3 % av skulden, men minst 100 kr (exempel). Hur lång tid tar det att bli skuldfri?<span class="seg wrap predict" id="skuld-guess"></span>`;
  const gb = $('skuld-guess');
  for (const [id, label, test] of opts) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.onclick = () => {
      const ok = test(truth.months);
      $('skuld-predict').innerHTML = `${ok ? '✔ Bra gissat!' : `Du gissade ”${label}”.`} Med bara minsta beloppet tar det <b>${months(truth.months)}</b> och du betalar <b>${kr(truth.paid - 5000)}</b> i ränta. Varför? När skulden krymper, krymper också minsta beloppet. Prova själv nedan.`;
      model.hidden = false; $('skuld-start').hidden = false; draw();
    };
    gb.append(b);
  }
  const box = $('skuld-sliders'); box.innerHTML = '';
  slider(box, { label: 'Skuld', min: 1000, max: 20000, step: 500, value: s.S, show: (v) => kr(v) }, (v) => { s.S = v; draw(); });
  slider(box, { label: 'Månadsränta', min: 0.5, max: 3, step: 0.1, value: s.r, show: (v) => `${dec(v, 1)} % (≈ ${pc((Math.pow(1 + v / 100, 12) - 1) * 100)} per år)` }, (v) => { s.r = v; draw(); });
  slider(box, { label: 'Du betalar varje månad', min: 0, max: 2000, step: 25, value: s.P, show: (v) => kr(v) }, (v) => { s.P = v; draw(); });
  const draw = () => {
    const r = s.r / 100; const fixed = simulate(s.S, r, () => s.P); const mins = simulate(s.S, r, minPay);
    const firstI = r2(s.S * r);
    const X = Math.min(240, Math.max(12, fixed.done ? fixed.months : 240, mins.done ? mins.months : 240));
    const ys = [...fixed.pts.slice(0, X + 1), ...mins.pts.slice(0, X + 1)]; const step = Math.max(...ys) > 10000 ? 2000 : 1000; const Y = Math.ceil(Math.max(...ys) / step) * step;
    const W = 600, H = 320, L = 78, B = 44, T = 18, R = 22;
    const px = (m) => L + (W - L - R) * m / X; const py = (v) => T + (H - T - B) * (1 - v / Y);
    const line = (pts) => pts.slice(0, X + 1).map((v, m) => `${px(m).toFixed(1)},${py(v).toFixed(1)}`).join(' ');
    const yt = [0, Y / 2, Y];
    const xt = X <= 24 ? [0, 6, 12, 18, 24].filter((v) => v <= X) : X <= 120 ? [0, 24, 48, 72, 96, 120].filter((v) => v <= X) : [0, 60, 120, 180, 240].filter((v) => v <= X);
    $('skuld-chart').innerHTML = `${yt.map((v) => `<line x1="${L}" x2="${W - R}" y1="${py(v)}" y2="${py(v)}" class="grid"/><text x="${L - 6}" y="${py(v) + 5}" text-anchor="end" class="ax">${fmt(v)}</text>`).join('')}
      ${xt.map((v) => `<text x="${px(v)}" y="${H - 12}" text-anchor="${v === 0 ? 'start' : 'middle'}" class="ax">${v < 24 ? v + ' mån' : v / 12 + ' år'}</text>`).join('')}
      <polyline points="${line(mins.pts)}" class="l-min"/><polyline points="${line(fixed.pts)}" class="l-fix"/>`;
    $('skuld-legend').innerHTML = `<span><i class="ln fix"></i>Du betalar ${kr(s.P)}/mån</span><span><i class="ln min"></i>Bara minsta beloppet</span><span class="ax-note">kronor kvar · tid</span>`;
    const say = (sim, label) => sim.done ? `<li><b>${label}:</b> skuldfri efter <b>${months(sim.months)}</b>, ränta totalt <b>${kr(sim.paid - s.S)}</b>.</li>` : `<li><b>${label}:</b> ⚠ skulden blir aldrig betald${sim.left > s.S ? ' – den växer' : ''} (efter 50 år är den ${kr(sim.left)}).</li>`;
    $('skuld-out').innerHTML = `<p>Ränta första månaden: ${kr(s.S)} · ${dz(r, 3)} = <b>${kr(firstI)}</b>. ${s.P < firstI ? '⚠ Du betalar mindre än räntan – skulden växer.' : s.P === firstI ? '⚠ Du betalar exakt räntan – skulden står still.' : ''}</p><ul>${say(fixed, `${kr(s.P)} i månaden`)}${say(mins, 'Minsta beloppet')}</ul>`;
  };
  prepare('skuld'); $('skuld-start').hidden = true;
}
MAKERS.skuld = () => [
  () => { const S = pick([2000, 3000, 4000, 5000, 8000, 10000, 6000]); const r = pick([1, 1.5, 2, 2.5]); const ans = r2(S * r / 100);
    return { level: 'Nivå 1', q: `Skulden är ${kr(S)} och månadsräntan ${dec(r, r % 1 ? 1 : 0)} %. Hur mycket ränta läggs på första månaden?`, ans, unit: 'kr', hint: `${dec(r, r % 1 ? 1 : 0)} % = ${dz(r / 100, 3)}`,
      steps: [`${dec(r, r % 1 ? 1 : 0)} % = ${dz(r / 100, 3)}`, `${S} · ${dz(r / 100, 3)} = ${kr(ans)}`], traps: [{ v: S * r, msg: `Glöm inte att procent betyder hundradelar: ${dz(r, 1)} % = ${dz(r / 100, 3)}.` }, { v: r2(S * r / 10), msg: `Procent är hundradelar, inte tiondelar: ${dz(r, 1)} % = ${dz(r / 100, 3)}.` }] }; },
  () => { const r = pick([0.8, 1.2, 1.5, 2, 2.5, 3]); const ans = r2(1 + r / 100) ; const f = 1 + r / 100;
    return { level: 'Nivå 1', q: `Månadsräntan är ${dec(r, r % 1 ? 1 : 0)} %. Vilken förändringsfaktor multiplicerar du skulden med varje månad?`, ans: f, tol: 0.00001, unit: '', show: dz(f, 3), hint: '100 % av skulden plus räntan. Skriv som decimaltal.',
      steps: [`100 % + ${dz(r, 1)} % = ${dz(100 + r, 1)} %`, `${dz(100 + r, 1)} % = ${dz(f, 3)}`], traps: [{ v: r / 100, tol: 0.00001, msg: `${dz(r / 100, 3)} ger bara räntan. Skulden finns kvar också: 1 + ${dz(r / 100, 3)}.` }, { v: r, msg: 'Förändringsfaktorn skrivs som decimaltal: 1 + räntan i hundradelar.' }, { v: 1 + r / 10, tol: 0.00001, msg: `Procent är hundradelar: ${dz(r, 1)} % = ${dz(r / 100, 3)}.` }], ignore: ans }; },
  () => { const S = pick([2000, 3000, 4000, 5000, 6000]); const r = pick([1, 1.5, 2]); const P = pick([100, 150, 200, 250, 300]); const ans = r2(S * (1 + r / 100) - P);
    return { level: 'Nivå 2', q: `Skulden är ${kr(S)}, månadsräntan ${dec(r, r % 1 ? 1 : 0)} %. Räntan läggs på, sedan betalar du ${P} kr. Hur stor är skulden efter månaden?`, ans, unit: 'kr', hint: 'Först växer skulden med räntan, sedan drar du av det du betalar.',
      steps: [`Ränta: ${S} · ${dz(r / 100, 3)} = ${kr(S * r / 100)}`, `Med ränta: ${kr(S + S * r / 100)}`, `Efter betalningen: ${kr(S + S * r / 100)} − ${P} kr = ${kr(ans)}`], traps: [{ v: S - P, msg: 'Du glömde räntan, som läggs på innan du betalar.' }] }; },
  () => { const S = pick([1000, 2000, 2500, 4000, 5000]); const r = pick([1.5, 2, 2.5, 3]); const f = 1 + r / 100; const exact = S * f ** 3;
    return { level: 'Nivå 2', q: `Du är skyldig ${kr(S)} med månadsräntan ${dec(r, r % 1 ? 1 : 0)} %. Du betalar ingenting på 3 månader. Hur stor är skulden då? Avrunda till hela kronor.`, ans: Math.round(exact), tol: 0.51, unit: 'kr', hint: `Multiplicera med ${dz(f, 3)} tre gånger.`,
      steps: [`Förändringsfaktor: ${dz(f, 3)}`, `${S} · ${dz(f, 3)}³ = ${S} · ${dec(f ** 3, 6)}`, `≈ ${kr(exact)} ≈ ${kr(Math.round(exact))}`],
      traps: [{ v: Math.round(S * (1 + 3 * r / 100)), tol: 0.51, msg: 'Det blir ränta utan ränta på ränta. Varje månad räknas räntan på den nya, större skulden.' }] }; },
  () => { const S = pick([2000, 4000, 5000, 6000, 8000]); const r = pick([1, 1.5, 2]); const I = r2(S * r / 100); const kind = pick(['still', 'grow', 'shrink']);
    const P = kind === 'still' ? I : kind === 'grow' ? r2(I * pick([0.5, 0.6, 0.8])) : I + pick([50, 100, 150]);
    return { level: 'Nivå 3', type: 'choice', keep: true, q: `Skulden är ${kr(S)} och månadsräntan ${dec(r, r % 1 ? 1 : 0)} %. Du betalar ${kr(P)} varje månad. Vad händer med skulden?`,
      choices: [{ t: '↘ Den minskar', ok: kind === 'shrink', msg: 'Jämför det du betalar med räntan.' }, { t: '→ Den står still', ok: kind === 'still', msg: 'Jämför det du betalar med räntan.' }, { t: '↗ Den växer', ok: kind === 'grow', msg: 'Jämför det du betalar med räntan.' }],
      steps: [`Ränta: ${S} · ${dz(r / 100, 3)} = ${kr(I)} i månaden`, kind === 'still' ? `Du betalar exakt räntan – inget går till själva skulden.` : kind === 'grow' ? `Du betalar ${kr(P)}, mindre än räntan – skulden växer med ${kr(I - P)} första månaden.` : `Du betalar ${kr(P - I)} mer än räntan – så mycket minskar skulden första månaden.`] }; },
  () => { const r = pick([1, 1.5, 2, 2.5]); const exact = ((1 + r / 100) ** 12 - 1) * 100;
    return { level: 'Kluring', q: `Ett kort har månadsräntan ${dec(r, r % 1 ? 1 : 0)} %. Hur många procent växer skulden på ett år om du inte betalar? Avrunda till en decimal.`, ans: Math.round(exact * 10) / 10, tol: 0.051, unit: '%', show: pc(Math.round(exact * 10) / 10), hint: 'Förändringsfaktorn upphöjt till 12.',
      steps: [`${dz(1 + r / 100, 3)}¹² ≈ ${dec((1 + r / 100) ** 12, 4)}`, `Ökning: ≈ ${pc(exact)}`, `Inte 12 · ${dz(r, 1)} = ${dz(12 * r, 1)} % – ränta på ränta gör det mer.`], traps: [{ v: 12 * r, msg: `12 · ${dz(r, 1)} % räknar inte med ränta på ränta. Använd ${dz(1 + r / 100, 3)}¹².` }] }; },
];

// ---------- Station 4: credit checks and the record of non-payment ----------
const CHAIN = [
  ['Förfallodagen passerar', 'Du har handlat på faktura men inte betalat i tid.'],
  ['Påminnelse', 'Företaget skickar en påminnelse. Avgiften får vara högst 60 kr, om den avtalats i förväg.'],
  ['Inkassokrav', 'Ett inkassobolag kräver pengarna. Avgiften får vara högst 180 kr. Dröjsmålsränta tillkommer.'],
  ['Ansökan till Kronofogden', 'Företaget ansöker om betalningsföreläggande. Du får veta det och kan betala eller säga emot.'],
  ['Kronofogden beslutar', 'Kronofogden beslutar att du ska betala (ett utslag).'],
  ['Betalningsanmärkning', 'Ett kreditupplysningsföretag kan registrera en betalningsanmärkning. För en privatperson finns den kvar i tre år.'],
];
const CLAIMS = [
  ['En enda faktura som är några dagar sen ger direkt en betalningsanmärkning.', false, 'För en privatperson kommer den först efter att Kronofogden beslutat att skulden ska betalas.'],
  ['Det är kreditupplysningsföretagen, inte Kronofogden, som registrerar betalningsanmärkningar.', true, 'Kronofogden lämnar uppgifterna, kreditupplysningsföretagen registrerar.'],
  ['En betalningsanmärkning för en privatperson finns kvar i tre år.', true, 'Tre år för en privatperson (fem år för ett aktiebolag).'],
  ['En betalningsanmärkning försvinner samma dag som du betalar skulden.', false, 'Den finns kvar även efter att skulden är betald – för en privatperson i tre år.'],
  ['En påminnelseavgift får vara högst 60 kr.', true, 'Och bara om avgiften avtalats i förväg.'],
  ['Ett inkassokrav får ha en avgift på högst 180 kr.', true, 'Det är lagens tak för ett inkassokrav.'],
  ['När du ansöker om ett lån tar långivaren en kreditupplysning på dig.', true, 'Långivaren måste pröva om du har råd – kreditupplysningen är en del av det.'],
  ['Du får veta när någon tar en kreditupplysning på dig.', true, 'Du får en kopia (omfrågekopia) som visar vem som frågat.'],
  ['En betalningsanmärkning kan göra det svårare att få ett mobilabonnemang eller hyra en lägenhet.', true, 'Telefonbolag och hyresvärdar tar ofta kreditupplysningar.'],
  ['Om inget annat avtalats är dröjsmålsräntan referensräntan plus 8 procentenheter.', true, 'Så säger räntelagen.'],
  ['Den som är under 18 kan ta lån och handla på kredit precis som en vuxen.', false, 'Den som är under 18 kan inte ta på sig skulder utan vårdnadshavarens samtycke. De flesta betaltjänster kräver 18 år.'],
  ['Den som fyllt 16 bestämmer själv över pengar hen tjänat genom eget arbete.', true, 'Så säger föräldrabalken – lön från ett sommarjobb är alltså din egen.'],
  ['För ett snabblån får räntor och avgifter sammanlagt aldrig bli mer än det du lånade.', true, 'Det kallas kostnadstaket och gäller högkostnadskrediter.'],
  ['Den effektiva räntan visar vad en kredit kostar per år med avgifterna inräknade.', true, 'Därför är den bra för att jämföra krediter.'],
  ['Att kolla sin egen kreditupplysning ger en betalningsanmärkning.', false, 'Nej – en betalningsanmärkning handlar om obetalda skulder, inte om vem som tittat.'],
  ['Bara banker tar kreditupplysningar.', false, 'Även telefonbolag, hyresvärdar och betaltjänster gör det.'],
  ['Betalar du när du fått veta att det finns en ansökan hos Kronofogden kan du ofta undvika en betalningsanmärkning.', true, 'För en privatperson kommer anmärkningen först när Kronofogden har beslutat.'],
  ['Om en skuld inte betalas kan Kronofogden ta en del av lönen.', true, 'Det kallas utmätning av lön. En del får man alltid behålla att leva på.'],
];
function startKredit() {
  const body = $('kredit-body'); let tries = 0; let point = 0; let over = false;
  $('kredit-tasks').hidden = true; $('kredit-tasks').innerHTML = ''; $('kredit-count').textContent = '';
  let order = shuffle(CHAIN.map((_, i) => i)); while (order.every((v, i) => v === i)) order = shuffle(order);
  body.innerHTML = `<p class="task">Sennu-fakturan för en hoodie blev aldrig betald. Vad händer sedan? Lägg stegen i den vanliga ordningen – <b>först överst</b>. Dra i ⠿ eller använd pilarna.</p>
    <ol class="chain" id="kredit-list"></ol><div class="row"><button class="primary" id="kredit-check" type="button">Kolla ordningen</button></div>
    <p class="feedback" id="kredit-cfb" aria-live="assertive"></p>`;
  const list = $('kredit-list');
  const render = (marks) => {
    list.innerHTML = '';
    order.forEach((k, pos) => {
      const li = document.createElement('li'); li.dataset.k = k; if (marks) li.className = marks[pos] ? 'ok' : 'no';
      li.innerHTML = `<span class="grip" aria-hidden="true">⠿</span><span class="body"><b>${marks ? (marks[pos] ? '✔ ' : '✘ ') : ''}${CHAIN[k][0]}</b><span>${CHAIN[k][1]}</span></span>
        <span class="arrows"><button type="button" aria-label="Flytta upp: ${CHAIN[k][0]}" ${pos === 0 ? 'disabled' : ''}>▲</button><button type="button" aria-label="Flytta ner: ${CHAIN[k][0]}" ${pos === order.length - 1 ? 'disabled' : ''}>▼</button></span>`;
      const [up, down] = li.querySelectorAll('.arrows button');
      const move = (d) => { if (over) return; const p = order.indexOf(k); const q = p + d; [order[p], order[q]] = [order[q], order[p]]; render(); list.querySelector(`li[data-k="${k}"] .arrows button:${d < 0 ? 'first-child' : 'last-child'}`)?.focus(); if (list.querySelector(`li[data-k="${k}"] .arrows button:${d < 0 ? 'first-child' : 'last-child'}`)?.disabled) list.querySelector(`li[data-k="${k}"] .arrows button:not(:disabled)`)?.focus(); };
      up.onclick = () => move(-1); down.onclick = () => move(1);
      dragGrip(li.querySelector('.grip'), li);
      list.append(li);
    });
  };
  function dragGrip(grip, li) {
    grip.addEventListener('pointerdown', (e) => {
      if (over) return; e.preventDefault(); li.classList.add('dragging');
      const mv = (ev) => {
        if (ev.pointerId !== e.pointerId) return; const items = [...list.children]; const me = items.indexOf(li);
        for (const [i, o] of items.entries()) { if (o === li) continue; const r = o.getBoundingClientRect(); const mid = r.top + r.height / 2;
          if ((i < me && ev.clientY < mid) || (i > me && ev.clientY > mid)) { list.insertBefore(li, i < me ? o : o.nextSibling); break; } }
      };
      // listen on the document: moving the item in the list releases pointer capture
      const upH = (ev) => { if (ev.pointerId !== e.pointerId) return; document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', upH); document.removeEventListener('pointercancel', upH);
        li.classList.remove('dragging'); order = [...list.children].map((x) => Number(x.dataset.k));
        setTimeout(() => render(), 0); }; // after the touch sequence ends: removing the touched node first swallows the next tap
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', upH); document.addEventListener('pointercancel', upH);
    });
  }
  render();
  $('kredit-check').onclick = () => {
    if (over) return;
    const marks = order.map((k, i) => k === i); const ok = marks.every(Boolean); tries++;
    if (ok) { if (tries === 1) point = 1; over = true; render(marks); feedback($('kredit-cfb'), true, `<b class="sym">✔ Rätt ordning!</b> Notera: en sen faktura ger inte direkt en betalningsanmärkning – det kommer först i sista steget. Och alla steg kommer inte alltid: ett inkassokrav kan komma utan påminnelse först.`); }
    else if (tries === 1) { G.sk('hint'); render(marks); feedback($('kredit-cfb'), false, `<b class="sym">✘</b> ${marks.filter(Boolean).length} av 6 står rätt (✔). Flytta de andra och kolla igen. Ledtråd: avgifterna kommer före Kronofogden, och anmärkningen kommer allra sist.`); return; }
    else { G.sk('hint'); over = true; order = CHAIN.map((_, i) => i); render(order.map(() => true)); feedback($('kredit-cfb'), false, '<b class="sym">✘</b> Inte riktigt. Så här är den vanliga ordningen – läs igenom stegen. Betalningsanmärkningen kommer först när Kronofogden har beslutat.'); }
    $('kredit-check').hidden = true;
    const go = document.createElement('button'); go.className = 'primary'; go.type = 'button'; go.textContent = 'Vidare: stämmer det? (5 påståenden)';
    $('kredit-check').after(go);
    go.onclick = () => { go.remove(); body.querySelector('.task').hidden = true; list.classList.add('small'); runTasks('kredit', MAKERS.kredit(), LEARNED.kredit, { got: point, max: 1 }); $('kredit-tasks').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  };
}
MAKERS.kredit = () => {
  const pool = shuffle(CLAIMS); let k = 0;
  const mk = () => { const [c, truth, why] = pool[k++ % pool.length];
    return { level: 'Stämmer det?', type: 'choice', keep: true, stepsTitle: 'Därför', q: c, choices: [{ t: 'Stämmer', ok: truth }, { t: 'Stämmer inte', ok: !truth }], why, steps: [why] }; };
  return [mk, mk, mk, mk, mk];
};

// ---------- Station 5: one purchase, three plans ----------
const PLAN_ITEMS = [{ id: 'mobil', name: '📱 Mobil', what: 'en mobil', price: 4800 }, { id: 'konsol', name: '🎮 Spelkonsol', what: 'en spelkonsol', price: 3600 }, { id: 'cykel', name: '🛴 Elsparkcykel', what: 'en elsparkcykel', price: 6000 }, { id: 'lurar', name: '🎧 Hörlurar', what: 'hörlurar', price: 1200 }];
function plans(P, s) {
  const mA = Math.ceil(P / s);
  const first = r2(P / 12 + 0.015 * P + 29); const interest = r2(0.015 * P * 13 / 2); const totB = r2(P + 348 + interest);
  const canC = s >= P;
  return { mA, first, interest, totB, canC, totC: canC ? P : P + 240 };
}
function startPlan() {
  let item = PLAN_ITEMS[0]; let s = 500;
  seg($('plan-items'), PLAN_ITEMS.map((i) => ({ id: i.id, label: `${i.name} <small>${kr(i.price)}</small>` })), item.id, (id) => { item = PLAN_ITEMS.find((i) => i.id === id); draw(); });
  const box = $('plan-sliders'); box.innerHTML = '';
  slider(box, { label: 'Det du kan lägga undan varje månad', min: 100, max: 2000, step: 50, value: s, show: (v) => `${v} kr/mån` }, (v) => { s = v; draw(); });
  const draw = () => {
    const P = item.price; const p = plans(P, s);
    const N = Math.min(30, Math.max(13, p.mA + 1)); const W = 600, H = 300, L = 150, R = 26, T = 22, B = 42; const px = (m) => L + (W - L - R) * Math.min(m, N) / N;
    const rows = [
      ['A Spara', [[0, p.mA, 'wait', 'sparar']], p.mA],
      ['B Delbetala', [[0, 12, 'pay', 'betalar av']], 0],
      ['C 30 dagar', p.canC ? [[0, 1, 'pay', '']] : [[0, 1, 'pay', ''], [1, 3, 'warn', 'skuld']], 0],
    ];
    const rh = (H - T - B) / 3;
    const xt = [0, 6, 12, 18, 24, 30].filter((v) => v <= N);
    $('plan-chart').innerHTML = `${xt.map((v) => `<line x1="${px(v)}" x2="${px(v)}" y1="${T - 6}" y2="${H - B}" class="grid"/><text x="${px(v)}" y="${H - 12}" text-anchor="middle" class="ax">${v === xt[xt.length - 1] ? v + ' mån' : v}</text>`).join('')}
      ${rows.map(([label, bars, got], i) => { const y = T + i * rh + rh * 0.22; const h = rh * 0.56;
        return `<text x="8" y="${y + h / 2 + 6}" class="rl">${label}</text>${bars.map(([a, b, cls, t]) => `<rect x="${px(a)}" y="${y}" width="${Math.max(2, px(b) - px(a))}" height="${h}" rx="8" class="b-${cls}"/>${!t ? '' : px(b) - px(a) > 110 ? `<text x="${(px(a) + px(b)) / 2}" y="${y + h / 2 + 7}" text-anchor="middle" class="bt-${cls}">${t}${b > N ? ' →' : ''}</text>` : `<text x="${px(b) + 8}" y="${y + h / 2 + 7}" class="bt-${cls}">${t}</text>`}`).join('')}
        <text x="${Math.min(px(got), W - 12)}" y="${y + h / 2 + 10}" text-anchor="middle" class="get">★</text>`; }).join('')}`;
    $('plan-cards').innerHTML = `
      <div class="pc"><b>A · Spara först</b><span>★ Din efter <b>${months(p.mA)}</b></span><span>Kostar: <b>${kr(P)}</b></span></div>
      <div class="pc"><b>B · Delbetala 12 mån</b><span>★ Din direkt</span><span>Första månaden: <b>${kr(p.first)}</b>${p.first > s ? ' <em>⚠ mer än du har över</em>' : ''}</span><span>Kostar: <b>${kr(p.totB)}</b> (+${pc((p.totB - P) / P * 100)})</span></div>
      <div class="pc"><b>C · Betala om 30 dagar</b><span>★ Din direkt</span>${p.canC ? `<span>Du har pengarna efter en månad. Kostar: <b>${kr(P)}</b></span>` : `<span>⚠ Efter 30 dagar har du bara ${kr(s)}. Påminnelse och inkassokrav: minst <b>${kr(P + 240)}</b> – och risk för betalningsanmärkning.</span>`}</div>`;
  };
  draw(); prepare('plan');
}
MAKERS.plan = () => [
  () => { const it = pick(PLAN_ITEMS); let s; do { s = pick([250, 300, 350, 400, 450, 700, 900]); } while (it.price % s === 0); const m = Math.ceil(it.price / s);
    return { level: 'Plan A', q: `Plan A: du sparar ${s} kr i månaden till ${it.what} för ${kr(it.price)}. Efter hur många månader kan du köpa?`, ans: m, unit: 'mån', show: `${m} månader`, hint: 'Avrunda uppåt – det sparade måste räcka.',
      steps: [`${it.price} / ${s} ≈ ${dec(it.price / s, 2)}`, `Efter ${m - 1} månader: ${kr((m - 1) * s)} – för lite.`, `Efter ${m} månader: ${kr(m * s)} – det räcker.`], traps: [{ v: m - 1, msg: `Efter ${m - 1} månader har du bara ${kr((m - 1) * s)}.` }] }; },
  () => { const P = pick([4800, 3600, 6000, 1200, 2400, 3000]);
    return { level: 'Plan B', q: `Plan B: du delbetalar ${kr(P)} på 12 månader med rak amortering – lika stor avbetalning varje månad. Hur mycket betalar du av på själva skulden varje månad?`, ans: P / 12, unit: 'kr', hint: 'Dela skulden på 12.', steps: [`${P} / 12 = ${kr(P / 12)}`] }; },
  () => { const P = pick([4800, 3600, 6000, 1200, 2400, 3000]); const ans = r2(P / 12 + 0.015 * P + 29);
    return { level: 'Plan B', q: `Första månaden betalar du avbetalningen (${kr(P)} / 12), räntan 1,5 % på hela skulden ${kr(P)} och aviavgiften 29 kr. Vad betalar du första månaden?`, ans, unit: 'kr', hint: 'Räkna de tre delarna var för sig och lägg ihop.',
      steps: [`Avbetalning: ${P} / 12 = ${kr(P / 12)}`, `Ränta: ${P} · 0,015 = ${kr(0.015 * P)}`, `Totalt: ${kr(P / 12)} + ${kr(0.015 * P)} + 29 kr = ${kr(ans)}`], traps: [{ v: r2(P / 12 + 29), msg: 'Du glömde räntan.' }, { v: r2(P / 12 + 0.015 * P), msg: 'Du glömde aviavgiften.' }] }; },
  () => { const P = pick([4800, 3600, 6000, 1200, 2400]); const restK = P - P / 12; const ans = r2(0.015 * restK);
    return { level: 'Kluring', q: `Efter första månaden har du betalat av ${kr(P / 12)} på skulden ${kr(P)}. Hur mycket ränta (1,5 %) blir det andra månaden?`, ans, unit: 'kr', hint: 'Räntan räknas bara på det som är kvar.',
      steps: [`Kvar: ${kr(P)} − ${kr(P / 12)} = ${kr(restK)}`, `Ränta: ${kr(restK)} · 0,015 = ${kr(ans)}`, 'Räntan blir lite mindre varje månad, eftersom skulden krymper.'], traps: [{ v: r2(0.015 * P), msg: 'Räntan räknas på det som är kvar – inte på hela den ursprungliga skulden.' }] }; },
  () => { const P = pick([4800, 3600, 6000, 1200, 2400]); const p = plans(P, 500); const extra = r2(p.totB - P); const exact = extra / P * 100;
    return { level: 'Nivå 3', q: `Plan B kostar totalt ${kr(p.totB)} (ränta ${kr(p.interest)} + aviavgifter 348 kr). Plan A kostar ${kr(P)}. Hur många procent dyrare är plan B? Avrunda till en decimal.`, ans: Math.round(exact * 10) / 10, tol: 0.051, unit: '%', show: pc(Math.round(exact * 10) / 10), hint: 'Skillnaden delat med priset för plan A.',
      steps: [`Skillnad: ${kr(p.interest)} + 348 kr = ${kr(extra)}`, `${nf(extra)} / ${P} ≈ ${dec(extra / P, 4)}`, `≈ ${pc(exact, 2)} ≈ ${pc(Math.round(exact * 10) / 10)}`], traps: [{ v: extra, msg: 'Det där är skillnaden i kronor. Dela med priset för plan A och gör om till procent.' }, { v: extra / p.totB * 100, tol: 0.06, msg: 'Du delade med plan B:s pris. ”Dyrare än A” jämför med A.' }] }; },
];
