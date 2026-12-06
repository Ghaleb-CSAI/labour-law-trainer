/* Lebanese Labour Law Trainer: interface, practice engine, progress and rewards.
   Content lives in js/data.js (CH, DEFS, TF, LIST, MATCH, MCQ, CASES, NUMS, EX); accounts in js/cloud.js. */
{
  const $ = s => document.querySelector(s);
  const main = $('#main'), tabsEl = $('#tabs');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const idx = a => a.map((_, i) => i);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- state (same storage key and progress keys as before: "tf:12", "mcq:3", …) ---------- */
  const LS = 'droit-trainer-v1';
  const S = { ch: 'all', chs: [], last: {}, rev: {}, examOnly: false, xpb: 0, streak: 0, best: 0, day: null, lastMode: null };
  try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v && typeof v === 'object') Object.assign(S, v); } catch (e) { }
  if (!Array.isArray(S.chs)) S.chs = [];
  if (S.ch && S.ch !== 'all' && !S.chs.length) S.chs = [S.ch];
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { } if (window.__onSave) window.__onSave(); };

  /* ---------- course structure ---------- */
  const CHN = Object.fromEntries(CH.map(c => [c.id, c]));
  const SHORT = { c1: 'ماهية قانون العمل', c2: 'المصادر والنطاق', c3: 'عقد العمل', c4: 'الموجبات والعقوبات', c5: 'ساعات العمل والإجازات', c6: 'طوارئ العمل والقضاء', c7: 'التعليق والانتهاء والفسخ', c8: 'الإنذار', c9: 'الصرف التعسفي والتعويض', c10: 'العقد الجماعي والإضراب' };
  const SRC = { tf: TF, mcq: MCQ, list: LIST, def: DEFS, num: NUMS, match: MATCH };
  const CHKEYS = Object.fromEntries(CH.map(c => [c.id, []]));
  for (const t in SRC) SRC[t].forEach((x, i) => { if (CHKEYS[x.ch]) CHKEYS[x.ch].push(t + ':' + i); });
  const ALLKEYS = Object.values(CHKEYS).flat();
  const mastery = id => { const ks = CHKEYS[id]; return ks.length ? ks.filter(k => S.last[k] === 1).length / ks.length : 0; };
  const inCh = x => !S.chs.length || (Array.isArray(x.ch) ? x.ch.some(c => S.chs.includes(c)) : S.chs.includes(x.ch));
  const pool = (t) => idx(SRC[t]).filter(i => inCh(SRC[t][i]) && (t !== 'tf' || !S.examOnly || SRC[t][i].src));
  /* unseen first, then mistakes, then what you already know: each group shuffled */
  const smart = (t, ids) => { const g = [[], [], []]; ids.forEach(i => { const v = S.last[t + ':' + i]; g[v === undefined ? 0 : v === 0 ? 1 : 2].push(i); }); return [...shuf(g[0]), ...shuf(g[1]), ...shuf(g[2])]; };
  const chChip = x => typeof x.ch === 'string' && CHN[x.ch] ? `<span class="chip c">${SHORT[x.ch]}</span>` : '';
  const exChip = x => x.src ? `<span class="chip exam">${esc(EX)}</span>` : '';

  /* ---------- rewards: XP from what you know (so it follows your account), ranks, streak, daily goal ---------- */
  const xpOf = () => { let x = S.xpb || 0; for (const k in S.last) x += S.last[k] === 1 ? 10 : 2; return x; };
  const RANKS = [[0, 'Probationary employee', 'أجير تحت التجربة'], [100, 'Employee', 'أجير'], [300, 'Staff member', 'مستخدم'], [600, 'Union delegate', 'مندوب نقابي'], [1000, 'Labour inspector', 'مفتّش عمل'], [1600, 'Labour lawyer', 'محامٍ في قضايا العمل'], [2400, 'Arbitration council judge', 'قاضي مجلس العمل التحكيمي']];
  const rankOf = xp => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; return i; };
  const GOAL = 20;
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const todayN = () => S.day && S.day.d === today() ? S.day.n : 0;
  const masteredAll = () => ALLKEYS.filter(k => S.last[k] === 1).length;

  /* ---------- icons ---------- */
  const ICO = { definitions: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>', 'true-false': '<path d="M3.5 12.5l3 3 6-7"/><path d="M15 9l6 6M21 9l-6 6"/>', enumerate: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>', matching: '<circle cx="5" cy="6" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7.2 6.8l9.6 10.4M7.2 17.2l9.6-10.4"/>', cases: '<path d="M12 3v17M7 20h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>', mcq: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M11 7h9M11 17h9"/><circle cx="6" cy="7" r=".9" fill="currentColor"/>', numbers: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M8 14h3M13 14h3M8 17.5h3"/>', 'mock-exam': '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M9.5 2.5h5M12 2.5V6"/>', mistakes: '<path d="M6.5 3h11v18l-5.5-4-5.5 4z"/>' };
  const icon = (id, c = '') => `<span class="ico ${c}"><svg viewBox="0 0 24 24">${ICO[id]}</svg></span>`;
  const SV = { star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>', fire: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.5 2c.6 3.2-1.2 4.6-2.6 6.3C8.6 9.9 7.5 11.6 7.5 14a4.5 4.5 0 0 0 9 0c0-1.3-.4-2.4-1.1-3.4.1 1.2-.4 2.2-1.3 2.6.3-3.8-1.1-7.6-1.6-11.2zM12 22a7 7 0 0 1-7-7c0-3.6 2-5.9 3.6-7.8C10.4 5 11.7 3.6 11 0c4.4 2.4 8 7.6 8 14a7 7 0 0 1-7 8z" opacity=".0"/><path d="M12 22a6.5 6.5 0 0 1-6.5-6.5c0-3.4 1.9-5.6 3.4-7.4C10.5 6.3 11.8 4.8 11.3 1.5c3.9 2.1 7.2 6.8 7.2 12.8V15.5A6.5 6.5 0 0 1 12 22z"/></svg>', day: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>', leaf: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 5h-2l3 4h-2.5l3.5 5H13v6h-2v-6H6l3.5-5H7l3-4H8z"/></svg>' };
  const CK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>', XX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ring = (v, max, label, cls = '') => { const r = 36, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, max ? v / max : 0)); return `<svg class="ring ${cls}" viewBox="0 0 86 86" role="img" aria-label="${esc(label)}"><circle class="bg" cx="43" cy="43" r="${r}"/><circle class="fg" cx="43" cy="43" r="${r}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}" transform="rotate(-90 43 43)"/><text x="43" y="43">${esc(label)}</text></svg>`; };

  /* ---------- the cover cedar: one tier per chapter ---------- */
  const cedarEl = $('#cedar');
  function drawCedar() {
    /* the flag cedar: wide layered tiers on one trunk; tier 0 (bottom) = chapter 1 */
    let t = '';
    for (let i = 0; i < 10; i++) {
      const y = 176 - i * 15.2, w = 232 - i * 20.5, a = 15 + (9 - i) * 0.9, cx = 120, l = cx - w / 2, r = cx + w / 2;
      const top = `M${l.toFixed(1)} ${(y + 2).toFixed(1)}Q${(cx - w * 0.22).toFixed(1)} ${(y - a * 0.55).toFixed(1)} ${cx} ${(y - a).toFixed(1)}Q${(cx + w * 0.22).toFixed(1)} ${(y - a * 0.55).toFixed(1)} ${r.toFixed(1)} ${(y + 2).toFixed(1)}`;
      const d = `${top}Q${(cx + w * 0.25).toFixed(1)} ${(y - 1).toFixed(1)} ${cx} ${(y + 5).toFixed(1)}Q${(cx - w * 0.25).toFixed(1)} ${(y - 1).toFixed(1)} ${l.toFixed(1)} ${(y + 2).toFixed(1)}Z`;
      t += `<g class="tg"><title></title><path d="${d}" transform="translate(0 4)" fill="#032e19" opacity=".55"/><path class="tier" d="${d}"/><path class="snow" d="M${(cx - w * 0.36).toFixed(1)} ${(y - a * 0.42).toFixed(1)}Q${cx} ${(y - a * 1.32).toFixed(1)} ${(cx + w * 0.36).toFixed(1)} ${(y - a * 0.42).toFixed(1)}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0"/></g>`;
    }
    cedarEl.innerHTML = `<ellipse cx="120" cy="204" rx="78" ry="6" fill="#000" opacity=".2"/><g class="tree"><path d="M114 205 L117 24 H123 L126 205 Z" fill="#6b4a2b"/><path d="M120 24 H123 L126 205 H120 Z" fill="#4e341c"/>${t}<g class="sparks"></g></g>`;
    paintCedar();
  }
  const lerp = (a, b, m) => a.map((v, i) => Math.round(v + (b[i] - v) * m));
  function paintCedar() {
    const gs = cedarEl.querySelectorAll('.tg');
    CH.forEach((c, i) => {
      const g = gs[i]; if (!g) return; const m = mastery(c.id), col = lerp([58, 132, 92], [112, 236, 164], m);
      const p = g.querySelector('.tier'); p.setAttribute('fill', `rgb(${col})`); p.setAttribute('fill-opacity', (0.78 + 0.22 * m).toFixed(2));
      g.querySelector('.snow').setAttribute('opacity', m >= 0.8 ? '0.95' : '0');
      g.querySelector('title').textContent = `Chapter ${i + 1} · ${c.en}: ${Math.round(m * 100)}% mastered`;
    });
  }
  function cedarFx(ok) {
    if (reduced()) return;
    cedarEl.classList.remove('cgrow', 'cshake'); void cedarEl.getBBox(); cedarEl.classList.add(ok ? 'cgrow' : 'cshake');
    clearTimeout(cedarFx.t); cedarFx.t = setTimeout(() => cedarEl.classList.remove('cgrow', 'cshake'), 800);
    if (!ok) return;
    const sp = cedarEl.querySelector('.sparks'); let s = '';
    for (let i = 0; i < 7; i++) { const y = 40 + Math.random() * 130, x = 120 + (Math.random() - 0.5) * (220 - (176 - y) * 1.3); s += `<circle class="spark" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + Math.random() * 2.5).toFixed(1)}" fill="${i % 2 ? '#fff' : '#ffe08a'}" style="animation-delay:${(Math.random() * 0.25).toFixed(2)}s"/>`; }
    sp.innerHTML = s; setTimeout(() => { sp.innerHTML = ''; }, 1500);
  }

  /* ---------- header stats ---------- */
  function stats(pop) {
    const xp = xpOf(), r = rankOf(xp), m = masteredAll();
    $('#stats').innerHTML = `<span class="stat gold ${pop === 'xp' ? 'pop' : ''}" title="${esc(RANKS[r][1])}"><span class="ic">${SV.star}</span><b>${xp}</b> XP <span class="rk">${RANKS[r][2]}</span></span>
      <span class="stat fire ${pop === 'fire' ? 'pop' : ''}" title="Correct answers in a row (best ${S.best || 0})"><span class="ic">${SV.fire}</span><b>${S.streak || 0}</b> in a row</span>
      <span class="stat day" title="Answers today (goal ${GOAL})"><span class="ic">${SV.day}</span><b>${todayN()}</b>/${GOAL} today</span>
      <span class="stat" title="Items mastered across the ten chapters"><span class="ic">${SV.leaf}</span><b>${Math.round(m / ALLKEYS.length * 100)}%</b> mastered</span>`;
    paintCedar();
  }

  /* ---------- feedback effects ---------- */
  function floatXP(el, txt) {
    if (!el) return; const r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'xp'; f.textContent = txt; f.style.left = (r.left + r.width / 2 - 24) + 'px'; f.style.top = (r.top - 8) + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
  }
  function burst() {
    if (reduced()) return;
    const b = document.createElement('div'); b.className = 'burst'; const cx = innerWidth / 2, cy = innerHeight / 3, col = ['#c8102e', '#ffffff', '#0b6b3d', '#4cc286', '#f2c14e']; let s = '';
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 120 + Math.random() * 280; s += `<i style="left:${cx}px;top:${cy}px;background:${col[i % 5]};${i % 5 === 1 ? 'box-shadow:0 0 0 1px #ddd;' : ''}--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r + 200).toFixed(0)}px;animation-delay:${(Math.random() * 0.15).toFixed(2)}s"></i>`; }
    b.innerHTML = s; document.body.appendChild(b); setTimeout(() => b.remove(), 1900);
  }
  function toast(html) {
    let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:75;background:var(--band);color:#fff;border-radius:14px;padding:12px 18px;box-shadow:var(--sh2);max-width:92vw;text-align:center'; document.body.appendChild(t); }
    t.innerHTML = html; t.classList.remove('hide'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('hide'), 3800);
  }
  /* record an answer with all the rewards */
  function award(k, ok, el) {
    const r0 = rankOf(xpOf()); const was = S.last[k];
    S.last[k] = ok ? 1 : 0;
    if (ok) { S.streak = (S.streak || 0) + 1; S.best = Math.max(S.best || 0, S.streak); } else S.streak = 0;
    const t = today(); if (!S.day || S.day.d !== t) S.day = { d: t, n: 0 }; S.day.n++;
    save();
    const gain = (ok ? 10 : 2) - (was === 1 ? 10 : was === 0 ? 2 : 0);
    if (gain > 0) floatXP(el, '+' + gain + ' XP');
    cedarFx(ok); stats(ok ? (S.streak > 1 ? 'fire' : 'xp') : '');
    if (S.day.n === GOAL) toast(`<b>Daily goal reached!</b> ${GOAL} answers today.`);
    const r1 = rankOf(xpOf()); if (r1 > r0) { burst(); toast(`<b>New rank</b> · <span class="arh" style="font-size:20px">${RANKS[r1][2]}</span> · ${RANKS[r1][1]}`); }
  }

  /* ---------- modes ---------- */
  const MODES = [['home', 'Home', ''], ['definitions', 'Definitions', 'التعريفات'], ['true-false', 'True / False', 'أجب بصح أو خطأ وصحّح'], ['enumerate', 'Enumerate', 'عدّد'], ['matching', 'Matching', 'أربط'], ['cases', 'Case studies', 'المسائل'], ['mcq', 'Multiple choice', 'اختر الجواب الصحيح'], ['numbers', 'Numbers & deadlines', 'الأرقام والمهل'], ['mock-exam', 'Mock exam', 'امتحان تجريبي'], ['mistakes', 'My mistakes', 'أخطائي']];
  const MT = Object.fromEntries(MODES.map(m => [m[0], m]));
  const TILEAR = { 'true-false': 'صح أو خطأ وصحّح', mcq: 'اختر الجواب', numbers: 'أرقام ومهل' };
  const TYPE = { 'true-false': 'tf', mcq: 'mcq', enumerate: 'list', definitions: 'def', numbers: 'num', matching: 'match' };
  const COUNT = { definitions: DEFS.length, 'true-false': TF.length, enumerate: LIST.length, matching: MATCH.length, cases: CASES.length, mcq: MCQ.length, numbers: NUMS.length };
  const extraTabs = []; const XV = {};
  const mistakesN = () => Object.keys(S.last).filter(k => S.last[k] === 0).length;
  const PH = id => `<div class="ph"><h2>${MT[id][1]}</h2>${MT[id][2] ? `<div class="phar">${MT[id][2]}</div>` : ''}</div>`;
  function filt(extra = '') {
    const all = !S.chs.length;
    return `<div class="filt" role="group" aria-label="Chapters"><button class="fchip" data-fch="" aria-pressed="${all}">كل الفصول</button>${CH.map((c, i) => `<button class="fchip" data-fch="${c.id}" aria-pressed="${S.chs.includes(c.id)}" title="${esc(c.en)}"><i>${i + 1}</i>${SHORT[c.id]}</button>`).join('')}${extra}</div>`;
  }

  /* ---------- round engine (10 at a time) ---------- */
  const ROUND = 10, M = {};
  function newRound(t, ids) {
    const all = pool(t); const items = ids ? ids.slice(0, 40) : smart(t, all).slice(0, ROUND);
    return { t, items, i: 0, res: [], pick: null, fix: '', show: false, txt: '', total: all.length, xp0: xpOf(), flip: false, retry: !!ids };
  }
  const roundOf = t => M['r' + t] || (M['r' + t] = newRound(t));
  const trackHTML = R => `<div class="track" aria-hidden="true">${R.items.map((_, j) => `<b class="${R.res[j] === 1 ? 'ok' : R.res[j] === 0 ? 'no' : j === R.i ? 'cur' : ''}"></b>`).join('')}</div>`;
  const doneIn = t => pool(t).filter(i => S.last[t + ':' + i] === 1).length;
  function roundEnd(R, again) {
    const ok = R.res.filter(v => v === 1).length, n = R.items.length, gained = xpOf() - R.xp0;
    return `<div class="sheet" style="text-align:center;display:grid;gap:14px;justify-items:center">
      ${ring(ok, n, ok + '/' + n, ok === n ? 'gold' : '')}
      <h3 style="margin:0;font-size:26px">${ok === n ? 'Perfect round!' : ok / n >= 0.7 ? 'Well done!' : 'Keep going'}</h3>
      <p class="kbd" style="margin:0;font-size:15px">+${gained} XP this round${ok === n && !R.retry ? ' (including a 20 XP perfect-round bonus)' : ''} · ${doneIn(R.t)} of ${R.total} mastered in this selection</p>
      <div class="row" style="justify-content:center"><button class="btn pri big" data-act="${again}">Next round <kbd>Enter</kbd></button>${n - ok ? `<a class="btn" href="#mistakes">Review my mistakes</a>` : ''}</div></div>`;
  }
  function finishRound(R) {
    const ok = R.res.filter(v => v === 1).length;
    if (ok === R.items.length && !R.retry && R.items.length >= 5) { S.xpb = (S.xpb || 0) + 20; save(); stats('xp'); }
    if (ok / R.items.length >= 0.7) burst();
  }
  function stepRound(R) { R.i++; R.pick = null; R.fix = ''; R.show = false; R.txt = ''; R.flip = false; if (R.i >= R.items.length) finishRound(R); }

  /* ---------- views ---------- */
  const V = {};

  V.home = () => {
    const lm = S.lastMode && MT[S.lastMode] && S.lastMode !== 'home' ? S.lastMode : 'true-false';
    const t = TYPE[lm]; const tot = t ? SRC[t].length : 0, dn = t ? SRC[t].filter((_, i) => S.last[t + ':' + i] === 1).length : 0;
    const xp = xpOf(), r = rankOf(xp), nx = RANKS[r + 1];
    const tiles = MODES.slice(1).map(([id, en, ar]) => {
      const tt = TYPE[id]; let mt = '';
      if (tt) { const n = SRC[tt].length, d = SRC[tt].filter((_, i) => S.last[tt + ':' + i] === 1).length; mt = `<div class="mt"><div class="bar"><i style="width:${(d / n * 100).toFixed(0)}%"></i></div>${d}/${n}</div>`; }
      else if (id === 'cases') { const n = CASES.reduce((s, c) => s + c.qs.length, 0), d = CASES.reduce((s, c) => s + c.qs.filter((_, i) => S.last[`case:${c.id}:${i}`] === 1).length, 0); mt = `<div class="mt"><div class="bar"><i style="width:${(d / n * 100).toFixed(0)}%"></i></div>${d}/${n}</div>`; }
      else if (id === 'mock-exam') mt = '<div class="mt">90 minutes · like the real paper</div>';
      else if (id === 'mistakes') mt = `<div class="mt">${mistakesN()} to review</div>`;
      return `<a class="tile" href="#${id}">${icon(id, id === 'mistakes' || id === 'mock-exam' ? 'r' : '')}<b>${en}</b><span class="arh">${TILEAR[id] || ar}</span>${mt}</a>`;
    }).join('');
    const rows = CH.map((c, i) => { const m = mastery(c.id); return `<button class="mrow" data-act="chgo" data-v="${c.id}" title="Practise chapter ${i + 1}"><span class="n">${i + 1}</span><span class="arh">${c.ar}</span><span class="bar"><i style="width:${(m * 100).toFixed(0)}%"></i></span><em>${Math.round(m * 100)}%</em></button>`; }).join('');
    return `<div class="hero">
      <div class="go"><small>${S.lastMode ? 'Pick up where you left off' : 'Start here'}</small><h3>${MT[lm][1]}</h3><span class="arh">${MT[lm][2]}</span>${t ? `<div class="bar" style="background:rgba(255,255,255,.18)"><i style="width:${(dn / tot * 100).toFixed(0)}%;background:#ffe08a"></i></div><small>${dn} of ${tot} mastered</small>` : ''}<div class="row"><a class="btn pri big" href="#${lm}">Continue</a><a class="btn ghost" style="color:#fff" href="#mock-exam">Mock exam</a></div></div>
      <div class="sheet rankc"><div class="ringrow">${ring(todayN(), GOAL, todayN() + '/' + GOAL, 'gold')}<div><h3 style="margin:0 0 4px">Today's goal</h3><span class="kbd">${todayN() >= GOAL ? 'Done! Every extra answer still grows your cedar.' : `${GOAL - todayN()} more answers to reach ${GOAL} today.`}</span></div></div>
        <div><div class="row" style="margin-bottom:6px"><span class="chip gold">${RANKS[r][1]}</span><span class="arh" style="font-size:20px">${RANKS[r][2]}</span></div><div class="bar gold"><i style="width:${nx ? ((xp - RANKS[r][0]) / (nx[0] - RANKS[r][0]) * 100).toFixed(0) : 100}%"></i></div><span class="kbd">${nx ? `${nx[0] - xp} XP to <span class="arh" style="font-size:17px">${nx[2]}</span>` : 'Highest rank reached.'}</span></div>
        <div class="kpis" style="margin:0;grid-template-columns:repeat(3,minmax(0,1fr))"><div class="kpi"><b>${masteredAll()}</b><span>of ${ALLKEYS.length} mastered</span></div><div class="kpi"><b>${S.best || 0}</b><span>best streak</span></div><a class="kpi" href="#mistakes" style="text-decoration:none;color:inherit"><b style="color:var(--red)">${mistakesN()}</b><span>to review</span></a></div></div>
    </div>
    <div class="hgrid">${tiles}</div>
    <div class="h2col"><div class="sheet"><h3>Mastery by chapter</h3><p class="kbd" style="margin:-6px 0 10px">Each tier of the cedar above is one chapter: it brightens as you master it and catches snow at 80%. Tap a chapter to practise it.</p><div class="mast">${rows}</div></div>
      <div style="display:grid;gap:16px"><div class="sheet" id="quick"></div>
      <div class="paper"><h3>The exam paper</h3><div class="fmt"><a href="#cases"><span class="n">I</span><span class="arh">المسألة الإلزامية</span></a><a href="#true-false"><span class="n">II</span><span class="arh">أجب بصح أو خطأ وصحّح عند الاقتضاء</span></a><a href="#enumerate"><span class="n">III</span><span class="arh">عدّد اثنين</span></a></div><div class="acts"><span class="kbd">90 minutes · no documents allowed</span><span class="sp"></span><a class="btn pri" href="#mock-exam">Sit a mock exam</a></div></div></div></div>`;
  };
  function quick() {
    const el = $('#quick'); if (!el) return;
    if (!M.quick) M.quick = { i: Math.floor(Math.random() * TF.length), done: null };
    const q = M.quick, x = TF[q.i];
    el.innerHTML = `<div class="meta"><b style="color:var(--ink)">Quick question</b>${chChip(x)}${exChip(x)}</div><div class="ar q" style="font-size:20px;margin-bottom:8px">${x.s}</div>
      ${q.done === null ? `<div class="tf"><button class="btn t" data-act="qk" data-v="1">${CK} True · صح</button><button class="btn f" data-act="qk" data-v="0">${XX} False · خطأ</button></div>` :
        `<span class="stamp ${q.done ? 'ok' : 'no'}">${q.done ? 'Correct' : 'Wrong'}</span><div class="ans ${x.a ? 'ok' : 'no'}"><div class="lbl">Answer: ${x.a ? 'True' : 'False'}</div><div class="ar">${x.fix}</div></div><div class="acts"><span class="sp"></span><button class="btn" data-act="qnext">Another one</button></div>`}`;
  }

  V.definitions = () => {
    const d = M.defv || (M.defv = { view: 'cards', q: '' });
    const tog = `<div class="row" style="margin-bottom:14px"><button class="btn ${d.view === 'cards' ? 'pri' : ''}" data-act="dview" data-v="cards">Flashcards</button><button class="btn ${d.view === 'list' ? 'pri' : ''}" data-act="dview" data-v="list">Glossary</button>${d.view === 'list' ? `<input type="search" id="defq" placeholder="Search, e.g. التبعية" value="${esc(d.q)}" dir="auto" aria-label="Search the glossary">` : ''}</div>`;
    if (d.view === 'list') {
      const q = d.q.trim(); const items = pool('def').filter(i => !q || DEFS[i].t.includes(q) || DEFS[i].d.includes(q));
      return `${filt()}${tog}<div class="sheet">${items.map(i => `<div class="pt"><b>${DEFS[i].t}</b><div>${DEFS[i].d}</div></div>`).join('') || '<div class="empty">No match.</div>'}</div>`;
    }
    const R = roundOf('def'); if (!R.items.length) return filt() + tog + '<div class="empty">No definitions in this selection.</div>';
    if (R.i >= R.items.length) return filt() + tog + roundEnd(R, 'again-def');
    const n = R.items[R.i], x = DEFS[n];
    return `${filt()}${tog}${trackHTML(R)}<div class="meta"><span>Card ${R.i + 1} of ${R.items.length}</span>${chChip(x)}${S.last['def:' + n] === 0 ? '<span class="chip exam">To review</span>' : ''}<span class="sp"></span><span>${doneIn('def')}/${R.total} known</span></div>
      <div class="card3d"><div class="flip ${R.flip ? 'on' : ''}" data-act="dflip" role="button" tabindex="0" aria-label="Flip the card">
        <div class="face"><div class="term">${x.t}</div><div class="hint">Tap or press Space to see the definition</div></div>
        <div class="face back"><div class="ar def ${x.d.length > 230 ? 'long' : ''}" style="text-align:center">${x.d}</div><div class="hint arh" style="font-size:17px">${x.t}</div></div></div></div>
      <div class="row" style="margin-top:18px"><span class="kbd">Be honest: say it out loud, then flip.</span><span class="sp"></span><button class="btn red" data-act="dgrade" data-v="0">Review again <kbd>1</kbd></button><button class="btn pri" data-act="dgrade" data-v="1">I knew it <kbd>2</kbd></button></div>`;
  };

  V['true-false'] = () => {
    const ex = `<button class="fchip ex" data-act="exonly" aria-pressed="${!!S.examOnly}" style="font-family:'Readex Pro'">Real exam statements</button>`;
    const R = roundOf('tf'); if (!R.items.length) return filt(ex) + '<div class="empty">No statements in this selection.</div>';
    if (R.i >= R.items.length) return filt(ex) + roundEnd(R, 'again-tf');
    const n = R.items[R.i], x = TF[n], ans = R.pick !== null;
    return `${filt(ex)}<div class="sheet">${trackHTML(R)}<div class="meta"><span>Statement ${R.i + 1} of ${R.items.length}</span>${chChip(x)}${exChip(x)}<span class="sp"></span><span>${doneIn('tf')}/${R.total} mastered</span></div>
      <div class="ar q">${x.s}</div>
      ${!ans ? `<textarea id="tffix" placeholder="اكتب التصحيح هنا إذا كانت العبارة خاطئة (اختياري)" aria-label="Your correction (optional)">${esc(R.fix)}</textarea><div class="tf"><button class="btn t" data-act="tfpick" data-v="1">${CK} True · صح <kbd>1</kbd></button><button class="btn f" data-act="tfpick" data-v="0">${XX} False · خطأ <kbd>2</kbd></button></div>` :
        `<span class="stamp ${R.pick === x.a ? 'ok' : 'no'}">${R.pick === x.a ? 'Correct <span class="a">صح</span>' : 'Wrong <span class="a">خطأ</span>'}</span>${R.fix ? `<div class="ans"><div class="lbl">Your correction</div><div class="ar">${esc(R.fix)}</div></div>` : ''}<div class="ans ${x.a ? 'ok' : 'no'}"><div class="lbl">Model answer: ${x.a ? 'True' : 'False'}</div><div class="ar"><b>${x.a ? 'صح' : 'خطأ'}:</b> ${x.fix}</div></div><div class="acts"><span class="sp"></span><button class="btn pri" data-act="next" data-v="tf">Next <kbd>Enter</kbd></button></div>`}</div>`;
  };

  V.mcq = () => {
    const R = roundOf('mcq'); if (!R.items.length) return filt() + '<div class="empty">No questions in this selection.</div>';
    if (R.i >= R.items.length) return filt() + roundEnd(R, 'again-mcq');
    const n = R.items[R.i], x = MCQ[n], ans = R.pick !== null;
    return `${filt()}<div class="sheet">${trackHTML(R)}<div class="meta"><span>Question ${R.i + 1} of ${R.items.length}</span>${chChip(x)}<span class="sp"></span><span>${doneIn('mcq')}/${R.total} mastered</span></div>
      <div class="ar q">${x.q}</div><div class="opts">${x.o.map((o, j) => `<button class="opt ${ans ? (j === x.a ? 'ok' : j === R.pick ? 'no' : '') : ''}" data-act="mcqpick" data-v="${j}" data-l="${'أبجد'[j]}" ${ans ? 'disabled' : ''}>${o}</button>`).join('')}</div>
      ${ans ? `<div style="margin-top:16px"><span class="stamp ${R.pick === x.a ? 'ok' : 'no'}">${R.pick === x.a ? 'Correct' : 'Wrong'}</span></div><div class="ans ${R.pick === x.a ? 'ok' : 'no'}"><div class="lbl">Why</div><div class="ar">${x.why}</div></div><div class="acts"><span class="sp"></span><button class="btn pri" data-act="next" data-v="mcq">Next <kbd>Enter</kbd></button></div>` : '<p class="kbd" style="margin:14px 0 0">Keys 1 to 4 pick an answer.</p>'}</div>`;
  };

  V.enumerate = () => {
    const R = roundOf('list'); if (!R.items.length) return filt() + '<div class="empty">No questions in this selection.</div>';
    if (R.i >= R.items.length) return filt() + roundEnd(R, 'again-list');
    const n = R.items[R.i], x = LIST[n];
    return `${filt()}<div class="sheet">${trackHTML(R)}<div class="meta"><span>Question ${R.i + 1} of ${R.items.length}</span>${chChip(x)}${exChip(x)}<span class="sp"></span><span>${doneIn('list')}/${R.total} mastered</span></div>
      <div class="ar q">${x.q}</div><textarea id="listtxt" placeholder="اكتب جوابك هنا" aria-label="Your answer">${esc(R.txt)}</textarea>
      ${!R.show ? `<div class="acts"><button class="btn ghost" data-act="skip" data-v="list">Skip</button><span class="sp"></span><button class="btn pri" data-act="lshow">Reveal the model answer</button></div>` :
        `<div class="ans"><div class="lbl">Model answer (${x.a.length} items, the exam usually asks for two)</div><ol class="model ar">${x.a.map(a => `<li>${a}</li>`).join('')}</ol></div><div class="acts"><span class="kbd">Did you get it?</span><span class="sp"></span><button class="btn red" data-act="lgrade" data-v="0">Missed it <kbd>1</kbd></button><button class="btn pri" data-act="lgrade" data-v="1">Got it <kbd>2</kbd></button></div>`}</div>`;
  };

  const PAL = ['#0a6b3b', '#c8102e', '#1d5fbf', '#b06b00', '#7a3fb0', '#0f7f86', '#a23b72'];
  function newMatch(set) { return { set, pairs: {}, selA: 0, checked: false, orderB: shuf(idx(MATCH[set].p)) }; }
  V.matching = () => {
    const sets = pool('match'); if (!sets.length) return filt() + '<div class="empty">No matching sets in this selection.</div>';
    let m = M.match; if (!m || !sets.includes(m.set)) m = M.match = newMatch(smart('match', sets)[0]);
    const x = MATCH[m.set], keys = Object.keys(m.pairs);
    const colOf = a => PAL[keys.indexOf(String(a)) % PAL.length], numOf = a => keys.indexOf(String(a)) + 1;
    const bOwner = b => { for (const a in m.pairs) if (m.pairs[a] === b) return +a; return -1; };
    const A = x.p.map((p, a) => { const c = m.pairs[a] !== undefined, st = m.checked ? (m.pairs[a] === a ? 'good' : 'bad') : ''; return `<button class="mi ${m.selA === a && !m.checked ? 'sel' : ''} ${st}" data-act="ma" data-v="${a}">${p[0]}${c ? `<span class="n" style="background:${colOf(a)}">${numOf(a)}</span>` : ''}</button>`; }).join('');
    const B = m.orderB.map(b => { const o = bOwner(b), st = m.checked && o >= 0 ? (o === b ? 'good' : 'bad') : ''; return `<button class="mi ${st}" data-act="mb" data-v="${b}">${x.p[b][1]}${o >= 0 ? `<span class="n" style="background:${colOf(o)}">${numOf(o)}</span>` : ''}</button>`; }).join('');
    const ok = m.checked ? x.p.filter((_, a) => m.pairs[a] === a).length : 0;
    return `${filt()}<div class="sheet"><div class="meta"><span>Set ${sets.indexOf(m.set) + 1} of ${sets.length}</span>${chChip(x)}<span class="sp"></span>${m.checked ? `<span class="stamp ${ok === x.p.length ? 'ok' : 'no'}" style="font-size:14px">${ok}/${x.p.length}</span>` : `<span>${doneIn('match')}/${sets.length} sets mastered</span>`}</div>
      <h3 class="arh" style="text-align:right;font-size:24px;color:var(--cedar)">${x.en}</h3><p class="kbd" style="margin:-4px 0 14px">Pick an item on the right, then its match on the left. Numbers show your pairs.</p>
      <div class="match"><div class="col"><div class="hd">${x.l}</div>${A}</div><div class="col"><div class="hd">${x.r}</div>${B}</div></div>
      <div class="acts"><button class="btn" data-act="mreset">Reset</button><button class="btn ghost" data-act="msolve">Show the solution</button><span class="sp"></span>${!m.checked ? `<button class="btn pri" data-act="mcheck" ${keys.length < x.p.length ? 'disabled' : ''}>Check</button>` : `<button class="btn pri" data-act="mnext">Next set <kbd>Enter</kbd></button>`}</div></div>`;
  };

  const caseList = () => CASES.filter(c => c.official || !S.chs.length || (c.ch || []).some(h => S.chs.includes(h)));
  V.cases = () => {
    const C = M.cs;
    if (C) return caseRun(C);
    return `${filt()}<div class="case-list">${caseList().map(c => { const r = c.qs.map((_, i) => S.last[`case:${c.id}:${i}`]); return `<button class="ctile" data-act="copen" data-v="${c.id}"><span class="arh">${c.t}</span><span class="kbd" style="direction:ltr;text-align:left">${esc(c.en)}</span><div class="row">${c.official ? `<span class="chip exam">${esc(EX)}</span>` : ''}${(c.ch || []).map(h => `<span class="chip c">${SHORT[h]}</span>`).join('')}<span class="sp"></span><span class="dots">${r.map(v => `<b class="${v === 1 ? 'ok' : v === 0 ? 'no' : ''}"></b>`).join('')}</span></div></button>`; }).join('')}</div>`;
  };
  function caseRun(C) {
    const x = CASES.find(c => c.id === C.id); const story = `<div class="sheet"><div class="meta">${x.official ? `<span class="chip exam">${esc(EX)}</span>` : ''}${(x.ch || []).map(h => `<span class="chip c">${SHORT[h]}</span>`).join('')}</div><div class="story-t">${x.t}</div><div class="story">${x.story}</div></div>`;
    const steps = `<div class="steps">${x.qs.map((_, i) => `<button data-act="cjump" data-v="${i}" class="${i === C.i && !C.end ? 'cur' : C.res[i] === 1 ? 'ok' : C.res[i] === 0 ? 'no' : ''}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('')}</div>`;
    let card;
    if (C.end) {
      const ok = C.res.filter(v => v === 1).length;
      card = `<div class="sheet" style="text-align:center;display:grid;gap:14px;justify-items:center">${ring(ok, x.qs.length, ok + '/' + x.qs.length, ok === x.qs.length ? 'gold' : '')}<h3 style="margin:0;font-size:26px">${ok === x.qs.length ? 'Case solved!' : 'Case complete'}</h3><p class="kbd" style="margin:0">Questions you missed are saved in My mistakes.</p><div class="row" style="justify-content:center"><button class="btn" data-act="cretry">Do it again</button><button class="btn pri" data-act="cback">Next case</button></div></div>`;
    } else {
      const q = x.qs[C.i], k = `case:${x.id}:${C.i}`;
      card = `<div class="sheet"><div class="meta"><span>Question ${C.i + 1} of ${x.qs.length}</span>${S.last[k] === 1 ? '<span class="chip">Mastered before</span>' : S.last[k] === 0 ? '<span class="chip exam">Missed before</span>' : ''}</div>
        <div class="ar q" style="font-size:20px">${q.q}</div><textarea id="cstxt" placeholder="اكتب جوابك: المبدأ ثم التطبيق ثم النتيجة" aria-label="Your answer">${esc(C.txt[C.i] || '')}</textarea>
        ${!C.show ? `<div class="acts"><span class="kbd">Principle → application → conclusion, like the exam.</span><span class="sp"></span><button class="btn pri" data-act="cshow">Reveal the model answer</button></div>` :
          `<div class="ans"><div class="lbl">Model answer</div><div class="model-ans">${q.a}</div></div><div class="acts"><span class="kbd">Compare honestly: did you have the principle and the conclusion?</span><span class="sp"></span><button class="btn red" data-act="cgrade" data-v="0">Not yet <kbd>1</kbd></button><button class="btn pri" data-act="cgrade" data-v="1">I had it <kbd>2</kbd></button></div>`}</div>`;
    }
    return `<div class="run"><div class="stick deskst">${story}</div><div><div class="row" style="margin-bottom:10px"><button class="btn ghost" data-act="cback">← All cases</button><span class="sp"></span><span class="kbd">${esc(x.en)}</span></div><details class="mobst" ${C.i === 0 && !C.show ? 'open' : ''}><summary>The facts of the case</summary>${story}</details>${steps}${card}</div></div>`;
  }

  V.numbers = () => {
    const n = M.num || (M.num = { drill: false, yrs: 4, cap: false, q: '' });
    const tog = `<div class="row" style="margin-bottom:14px"><button class="btn ${!n.drill ? 'pri' : ''}" data-act="ndrill" data-v="0">Reference</button><button class="btn ${n.drill ? 'pri' : ''}" data-act="ndrill" data-v="1">Drill</button>${!n.drill ? `<input type="search" id="numq" placeholder="Search, e.g. الإنذار" value="${esc(n.q)}" dir="auto" aria-label="Search the figures">` : ''}</div>`;
    if (n.drill) {
      const R = roundOf('num'); if (!R.items.length) return filt() + tog + '<div class="empty">Nothing in this selection.</div>';
      if (R.i >= R.items.length) return filt() + tog + roundEnd(R, 'again-num');
      const x = NUMS[R.items[R.i]];
      return `${filt()}${tog}<div class="sheet">${trackHTML(R)}<div class="meta"><span>${R.i + 1} of ${R.items.length}</span>${chChip(x)}<span class="sp"></span><span>${doneIn('num')}/${R.total} known</span></div><div class="ar q">${x.r}</div>
        ${R.show ? `<div class="num" style="box-shadow:none;border:0;background:var(--okbg)"><div><div class="big">${x.n}</div><div class="u">${x.u}</div></div><div class="ar">${x.r}</div></div><div class="acts"><span class="sp"></span><button class="btn red" data-act="ngrade" data-v="0">I was wrong <kbd>1</kbd></button><button class="btn pri" data-act="ngrade" data-v="1">I knew it <kbd>2</kbd></button></div>` : `<div class="acts"><span class="kbd">Say the number first.</span><span class="sp"></span><button class="btn pri" data-act="nshow">Show the number <kbd>Enter</kbd></button></div>`}</div>`;
    }
    const q = n.q.trim(); const list = pool('num').filter(i => !q || NUMS[i].r.includes(q) || NUMS[i].n.includes(q) || NUMS[i].u.includes(q));
    return `${filt()}${tog}<div class="sheet" style="margin-bottom:20px"><h3>Service calculator</h3><div class="calc"><div><label for="yrs" class="arh" style="display:block;font-weight:700;font-size:20px;margin-bottom:6px;text-align:right">سنوات الخدمة</label><input type="number" id="yrs" min="0" max="45" step="0.5" value="${esc(n.yrs)}" style="width:100%"><label class="ar" style="display:flex;gap:8px;align-items:center;margin-top:10px;min-height:44px;font-size:15px"><input type="checkbox" id="cap" ${n.cap ? 'checked' : ''} style="width:20px;height:20px"> أجير لدى أصحاب المهن الحرة أو الحرف (سقف 10 أشهر)</label></div><div class="out ar" id="calcout"></div></div></div>
      <div class="nums">${list.map(i => { const x = NUMS[i]; return `<div class="num"><div><div class="big">${x.n}</div><div class="u">${x.u}</div></div><div class="ar" style="line-height:1.7;font-size:16px">${x.r}</div></div>`; }).join('') || '<div class="empty">No match.</div>'}</div>`;
  };
  function calcOut() {
    const el = $('#calcout'); if (!el) return;
    const y = Math.max(0, parseFloat(M.num.yrs) || 0), cap = M.num.cap;
    const notice = y <= 3 ? 'شهر واحد' : y < 6 ? 'شهران' : y < 12 ? 'ثلاثة أشهر' : 'أربعة أشهر';
    const sick = y < 0.25 ? 'لا تُستحق بعد (3 أشهر خدمة على الأقل)' : y <= 2 ? 'نصف شهر بأجر كامل + نصف شهر بنصف أجر' : y <= 4 ? 'شهر بأجر كامل + شهر بنصف أجر' : y <= 6 ? 'شهر ونصف بأجر كامل + شهر ونصف بنصف أجر' : 'شهران بأجر كامل + شهران بنصف أجر';
    let lab = y < 1 ? 0.5 : Math.floor(y); if (cap) lab = Math.min(lab, 10);
    const st = Math.ceil(y); let obl = Math.min(st, 5) + Math.max(st - 5, 0) * 0.5; if (cap) obl = Math.min(obl, 10);
    const f = v => v === 0.5 ? 'نصف شهر' : v === 1 ? 'شهر' : v === 2 ? 'شهران' : v <= 10 ? v + ' أشهر' : v + ' شهراً';
    el.innerHTML = `<div><span>مهلة الإنذار (م50)</span><b>${notice}</b></div><div><span>الإجازة المرضية في السنة</span><b>${sick}</b></div><div><span>الإجازة السنوية</span><b>${y >= 1 ? '15 يوماً بأجر كامل' : 'لا تُستحق بعد (سنة خدمة)'}</b></div><div><span>تعويض الصرف وفق قانون العمل (م54)</span><b>${f(lab)} من آخر راتب</b></div><div><span>تعويض الصرف وفق قانون الموجبات (م656)</span><b>${f(obl)} من آخر راتب</b></div>`;
  }

  const fmt = ms => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  V['mock-exam'] = () => {
    const e = M.exam;
    if (!e) return `<div class="sheet" style="display:grid;gap:14px"><h3 style="margin:0">A full paper, like on exam day</h3><div class="fmt"><a href="#cases"><span class="n">I</span><span class="arh">المسألة الإلزامية: مسألة كاملة مع أسئلتها</span></a><a href="#true-false"><span class="n">II</span><span class="arh">أجب بصح أو خطأ وصحّح: 10 عبارات</span></a><a href="#enumerate"><span class="n">III</span><span class="arh">عدّد اثنين: 6 أسئلة</span></a></div><p class="kbd" style="margin:0">90-minute timer. True/false is graded automatically; compare your case and list answers with the model answers at the end.</p><div class="row"><button class="btn pri big" data-act="exstart">Start the paper</button></div></div>`;
    const left = Math.max(0, e.end - Date.now()), cs = CASES.find(c => c.id === e.cs);
    let tfScore = 0;
    const tf = e.tf.map((i, n) => { const x = TF[i], p = e.tfp[n], g = e.done && p !== undefined && p === x.a; if (g) tfScore++; return `<div class="item"><div class="ar" style="font-size:17px">${n + 1}- ${x.s}</div><div class="tf" style="margin-top:12px"><button class="btn t ${p === true ? 'on' : ''}" data-act="extf" data-n="${n}" data-v="1" ${e.done ? 'disabled' : ''}>${CK} True · صح</button><button class="btn f ${p === false ? 'on' : ''}" data-act="extf" data-n="${n}" data-v="0" ${e.done ? 'disabled' : ''}>${XX} False · خطأ</button></div>${e.done ? `<div style="margin-top:12px"><span class="stamp ${g ? 'ok' : 'no'}">${g ? 'Correct' : p === undefined ? 'Blank' : 'Wrong'}</span></div>` : ''}${!e.done ? `<textarea id="exfix-${n}" placeholder="التصحيح عند الاقتضاء" style="margin-top:8px;min-height:60px">${esc(e.fix[n] || '')}</textarea>` : `${e.fix[n] ? `<div class="ans"><div class="lbl">Your correction</div><div class="ar">${esc(e.fix[n])}</div></div>` : ''}<div class="ans ${x.a ? 'ok' : 'no'}"><div class="lbl">Model answer: ${x.a ? 'True' : 'False'}</div><div class="ar">${x.fix}</div></div>`}</div>`; }).join('');
    const ls = e.ls.map((i, n) => { const x = LIST[i]; return `<div class="item"><div class="ar" style="font-size:17px">- ${x.q}</div>${!e.done ? `<textarea id="exls-${n}" placeholder="جوابك" style="margin-top:8px;min-height:60px">${esc(e.lst[n] || '')}</textarea>` : `${e.lst[n] ? `<div class="ans"><div class="lbl">Your answer</div><div class="ar">${esc(e.lst[n])}</div></div>` : ''}<div class="ans"><div class="lbl">Model answer</div><ul class="model ar">${x.a.map(a => `<li>${a}</li>`).join('')}</ul></div>`}</div>`; }).join('');
    const cq = cs.qs.map((q, i) => `<div class="item"><div class="ar" style="font-weight:600">- ${q.q}</div>${!e.done ? `<textarea id="excs-${i}" placeholder="جوابك" style="margin-top:8px">${esc(e.cs_a[i] || '')}</textarea>` : `${e.cs_a[i] ? `<div class="ans"><div class="lbl">Your answer</div><div class="ar">${esc(e.cs_a[i])}</div></div>` : ''}<div class="ans"><div class="lbl">Model answer</div><div class="model-ans">${q.a}</div></div>`}</div>`).join('');
    const head = `<div class="exhead"><div>LEBANESE UNIVERSITY<br>FACULTY OF ENGINEERING<br>BRANCH I</div><div class="c">${e.done ? '<b>Graded</b>' : `<span class="timer" id="timer">${fmt(left)}</span>`}</div><div style="text-align:right">Dept.: Mec / Elec / Civ<br>Prof.: Dr Rita Saydeh<br>Time: 90 minutes · No documents</div></div>`;
    return `${!e.done ? `<div class="exbar"><span>Mock exam in progress</span><span class="sp"></span><span class="timer" id="timer2">${fmt(left)}</span></div>` : `<div class="sheet" style="margin-bottom:16px;display:flex;gap:18px;align-items:center;flex-wrap:wrap">${ring(tfScore, e.tf.length, tfScore + '/' + e.tf.length, tfScore >= 8 ? 'gold' : '')}<div><h3 style="margin:0 0 4px">True / false: ${tfScore} out of ${e.tf.length}</h3><span class="kbd">Now compare your case and list answers with the model answers below.</span></div></div>`}
      <div class="sheet">${head}<div class="part">I- المسألة الإلزامية</div><div class="story" style="background:var(--paper);border-radius:12px;padding:16px 20px">${cs.story}</div><div class="ar" style="font-weight:700">حلّل وناقش مجيباً على الأسئلة التالية انطلاقاً من وقائع المسألة أعلاه:</div>${cq}
      <div class="part">II- أجب بصح أو خطأ وصحّح عند الاقتضاء</div>${tf}<div class="part">III- عدّد اثنين</div>${ls}
      <div class="acts"><span class="sp"></span>${!e.done ? '<button class="btn pri big" data-act="exsubmit">Hand in the paper</button>' : '<button class="btn pri" data-act="exstart">New paper</button>'}</div></div>`;
  };
  function examSync() { const e = M.exam; if (!e || e.done) return; const v = (id, d) => { const t = document.getElementById(id); return t ? t.value : d; }; e.cs_a = CASES.find(c => c.id === e.cs).qs.map((_, i) => v('excs-' + i, e.cs_a[i] || '')); e.fix = e.tf.map((_, n) => v('exfix-' + n, e.fix[n] || '')); e.lst = e.ls.map((_, n) => v('exls-' + n, e.lst[n] || '')); }

  V.mistakes = () => {
    const keys = Object.keys(S.last).filter(k => S.last[k] === 0);
    const item = k => {
      const [t, i, j] = k.split(':'), n = +i;
      if (t === 'tf') { const x = TF[n]; return x && ['True / False', x.s, `<b>${x.a ? 'صح' : 'خطأ'}.</b> ${x.fix}`]; }
      if (t === 'mcq') { const x = MCQ[n]; return x && ['Multiple choice', x.q, `<b>${x.o[x.a]}</b> · ${x.why}`]; }
      if (t === 'list') { const x = LIST[n]; return x && ['Enumerate', x.q, `<ul class="model">${x.a.map(a => `<li>${a}</li>`).join('')}</ul>`]; }
      if (t === 'def') { const x = DEFS[n]; return x && ['Definition', x.t, x.d]; }
      if (t === 'num') { const x = NUMS[n]; return x && ['Number', x.r, `<b>${x.n} ${x.u}</b>`]; }
      if (t === 'match') { const x = MATCH[n]; return x && ['Matching', x.en, `<ul class="model">${x.p.map(p => `<li>${p[0]} ← ${p[1]}</li>`).join('')}</ul>`]; }
      if (t === 'case') { const c = CASES.find(z => z.id === i), q = c && c.qs[+j]; return q && ['Case: ' + c.en, q.q, `<div class="model-ans">${q.a}</div>`]; }
      return null;
    };
    const rows = keys.map(k => [k, item(k)]).filter(r => r[1]);
    if (!rows.length) return '<div class="empty">No mistakes saved. Wrong answers from every mode land here, ready to retry.</div>';
    const by = t => rows.filter(r => r[0].startsWith(t + ':')).length;
    const retry = [['tf', 'true / false'], ['mcq', 'multiple choice'], ['list', 'enumerate'], ['def', 'definitions'], ['num', 'numbers']].filter(([t]) => by(t)).map(([t, l]) => `<button class="btn pri" data-act="retry" data-v="${t}">Retry ${by(t)} ${l}</button>`).join('');
    return `<div class="paper" style="margin-bottom:16px"><div class="row">${retry}<span class="sp"></span><button class="btn ghost" data-act="mclear">Clear all</button></div></div>
      <div style="display:grid;gap:12px">${rows.map(([k, r]) => `<div class="sheet" style="padding:16px 18px"><div class="meta"><span class="chip exam">${esc(r[0])}</span><span class="sp"></span><button class="btn ghost" data-act="mlearn" data-v="${esc(k)}">Mark as learned</button></div><div class="ar" style="font-weight:600">${r[1]}</div><div class="ans ok"><div class="ar">${r[2]}</div></div></div>`).join('')}</div>`;
  };

  /* ---------- router ---------- */
  const cur = () => { const h = location.hash.replace('#', ''); return V[h] || XV[h] ? h : 'home'; };
  function tabs(h) {
    const list = MODES.map(([id, en]) => [id, en, id === 'mistakes' ? mistakesN() : COUNT[id]]).concat(extraTabs);
    tabsEl.innerHTML = list.map(([id, en, n]) => `<a href="#${id}" ${id === h ? 'aria-current="page"' : ''}>${esc(en)}${n ? ` <span class="n ${id === 'mistakes' ? 'r' : ''}">${n}</span>` : ''}</a>`).join('');
    const on = tabsEl.querySelector('[aria-current]'); if (h === 'home') tabsEl.scrollLeft = 0; else if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  let tick = null;
  function render() {
    const h = cur(); tabs(h);
    if (MT[h] && h !== 'home' && h !== 'mistakes') S.lastMode = h;
    if (XV[h]) { main.innerHTML = '<div class="page wide" id="xv"></div>'; XV[h]($('#xv')); }
    else {
      const wide = h === 'home' || h === 'cases' || h === 'numbers' && !(M.num && M.num.drill);
      main.innerHTML = `<div class="page${wide ? ' wide' : ''}">${h !== 'home' ? PH(h) : ''}${V[h]()}</div>`;
    }
    if (h === 'home') quick();
    if (h === 'numbers') calcOut();
    $('#foot').innerHTML = window.__foot || 'Progress saved on this device.';
    clearInterval(tick);
    if (h === 'mock-exam' && M.exam && !M.exam.done) tick = setInterval(() => { const left = M.exam.end - Date.now(); ['timer', 'timer2'].forEach(id => { const el = document.getElementById(id); if (el) { el.textContent = fmt(Math.max(0, left)); el.classList.toggle('low', left < 10 * 60000); } }); if (left <= 0) { clearInterval(tick); A.exsubmit(); } }, 1000);
  }
  const keepFocus = id => { const n = document.getElementById(id); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } };

  /* ---------- actions ---------- */
  const A = {
    chgo: d => { S.chs = [d.v]; save(); resetRounds(); location.hash = '#true-false'; },
    qk: (d, el) => { const x = TF[M.quick.i]; M.quick.done = (d.v === '1') === x.a; award('tf:' + M.quick.i, M.quick.done, el); quick(); },
    qnext: () => { M.quick = { i: Math.floor(Math.random() * TF.length), done: null }; quick(); },
    exonly: () => { S.examOnly = !S.examOnly; save(); delete M.rtf; render(); },
    dview: d => { M.defv.view = d.v; render(); },
    dflip: () => { const R = roundOf('def'); R.flip = !R.flip; const f = main.querySelector('.flip'); if (f) f.classList.toggle('on', R.flip); },
    dgrade: (d, el) => { const R = roundOf('def'); const ok = d.v === '1'; R.res[R.i] = ok ? 1 : 0; award('def:' + R.items[R.i], ok, el); stepRound(R); render(); },
    tfpick: (d, el) => { const R = roundOf('tf'), x = TF[R.items[R.i]]; const ta = $('#tffix'); R.fix = ta ? ta.value.trim() : ''; R.pick = d.v === '1'; const ok = R.pick === x.a; R.res[R.i] = ok ? 1 : 0; award('tf:' + R.items[R.i], ok, el); render(); },
    mcqpick: (d, el) => { const R = roundOf('mcq'), x = MCQ[R.items[R.i]]; R.pick = +d.v; const ok = R.pick === x.a; R.res[R.i] = ok ? 1 : 0; award('mcq:' + R.items[R.i], ok, el); render(); },
    next: d => { stepRound(roundOf(d.v)); render(); },
    skip: d => { stepRound(roundOf(d.v)); render(); },
    lshow: () => { const R = roundOf('list'); const ta = $('#listtxt'); R.txt = ta ? ta.value : ''; R.show = true; render(); },
    lgrade: (d, el) => { const R = roundOf('list'); const ok = d.v === '1'; R.res[R.i] = ok ? 1 : 0; award('list:' + R.items[R.i], ok, el); stepRound(R); render(); },
    ndrill: d => { M.num.drill = d.v === '1'; render(); },
    nshow: () => { roundOf('num').show = true; render(); },
    ngrade: (d, el) => { const R = roundOf('num'); const ok = d.v === '1'; R.res[R.i] = ok ? 1 : 0; award('num:' + R.items[R.i], ok, el); stepRound(R); render(); },
    ma: d => { const m = M.match; if (m.checked) return; m.selA = +d.v; render(); },
    mb: d => { const m = M.match; if (m.checked || m.selA === null) return; const b = +d.v; for (const a in m.pairs) if (m.pairs[a] === b) delete m.pairs[a]; m.pairs[m.selA] = b; const x = MATCH[m.set]; const nx = x.p.findIndex((_, a) => m.pairs[a] === undefined); m.selA = nx < 0 ? null : nx; render(); },
    mreset: () => { M.match = newMatch(M.match.set); render(); },
    msolve: () => { const m = M.match; m.pairs = {}; MATCH[m.set].p.forEach((_, a) => { m.pairs[a] = a; }); m.checked = true; m.selA = null; render(); },
    mcheck: (d, el) => { const m = M.match; m.checked = true; const x = MATCH[m.set]; const all = x.p.every((_, a) => m.pairs[a] === a); award('match:' + m.set, all, el); if (all) burst(); render(); },
    mnext: () => { const sets = pool('match'); const j = (sets.indexOf(M.match.set) + 1) % sets.length; M.match = newMatch(sets[j]); render(); },
    copen: d => { M.cs = { id: d.v, i: 0, show: false, res: [], txt: {}, end: false }; render(); window.scrollTo(0, 0); },
    cback: () => { delete M.cs; render(); window.scrollTo(0, 0); },
    cretry: () => { const id = M.cs.id; A.copen({ v: id }); },
    cjump: d => { const C = M.cs; const t = $('#cstxt'); if (t) C.txt[C.i] = t.value; C.i = +d.v; C.end = false; C.show = false; render(); },
    cshow: () => { const C = M.cs; const t = $('#cstxt'); if (t) C.txt[C.i] = t.value; C.show = true; render(); },
    cgrade: (d, el) => { const C = M.cs, x = CASES.find(c => c.id === C.id); const ok = d.v === '1'; C.res[C.i] = ok ? 1 : 0; award(`case:${C.id}:${C.i}`, ok, el); C.show = false; const nx = x.qs.findIndex((_, i) => C.res[i] === undefined); if (nx < 0) { C.end = true; if (C.res.every(v => v === 1)) burst(); } else C.i = nx; render(); window.scrollTo({ top: 0 }); },
    exstart: () => { M.exam = { cs: shuf(CASES)[0].id, tf: shuf(idx(TF)).slice(0, 10), ls: shuf(idx(LIST)).slice(0, 6), tfp: {}, fix: [], lst: [], cs_a: [], end: Date.now() + 90 * 60 * 1000, done: false }; render(); window.scrollTo(0, 0); },
    extf: d => { examSync(); M.exam.tfp[+d.n] = d.v === '1'; render(); },
    exsubmit: () => { examSync(); const e = M.exam; let ok = 0; e.tf.forEach((i, n) => { if (e.tfp[n] !== undefined) { const g = e.tfp[n] === TF[i].a; S.last['tf:' + i] = g ? 1 : 0; if (g) ok++; } }); e.done = true; save(); stats('xp'); if (ok >= 7) burst(); render(); window.scrollTo(0, 0); },
    retry: d => { const ids = Object.keys(S.last).filter(k => S.last[k] === 0 && k.startsWith(d.v + ':')).map(k => +k.split(':')[1]); M['r' + d.v] = newRound(d.v, shuf(ids)); if (d.v === 'num') { M.num = M.num || { yrs: 4, cap: false, q: '' }; M.num.drill = true; } if (d.v === 'def') { M.defv = { view: 'cards', q: '' }; } location.hash = '#' + { tf: 'true-false', mcq: 'mcq', list: 'enumerate', def: 'definitions', num: 'numbers' }[d.v]; },
    mlearn: d => { delete S.last[d.v]; save(); stats(); render(); },
    mclear: () => { for (const k in S.last) if (S.last[k] === 0) delete S.last[k]; save(); stats(); render(); }
  };
  ['tf', 'mcq', 'list', 'def', 'num'].forEach(t => { A['again-' + t] = () => { M['r' + t] = newRound(t); render(); window.scrollTo({ top: 0 }); }; });
  function resetRounds() { for (const t of ['tf', 'mcq', 'list', 'def', 'num']) delete M['r' + t]; delete M.match; delete M.cs; }
  main.addEventListener('click', ev => {
    const f = ev.target.closest('[data-fch]');
    if (f) { const c = f.dataset.fch; S.chs = !c ? [] : S.chs.includes(c) ? S.chs.filter(x => x !== c) : [...S.chs, c]; if (S.chs.length === CH.length) S.chs = []; save(); resetRounds(); render(); return; }
    const b = ev.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return; const fn = A[b.dataset.act]; if (fn) fn(b.dataset, b);
  });
  main.addEventListener('change', ev => { const t = ev.target; if (t.id === 'cap') { M.num.cap = t.checked; calcOut(); } });
  main.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'yrs') { M.num.yrs = t.value; calcOut(); }
    else if (t.id === 'defq' || t.id === 'numq') { (t.id === 'defq' ? M.defv : M.num).q = t.value; clearTimeout(t._d); t._d = setTimeout(() => { render(); keepFocus(t.id); }, 250); }
  });
  document.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('.gate:not(.hide)')) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName), k = ev.key.toLowerCase(), h = cur();
    const click = sel => { const el = main.querySelector(sel); if (el && !el.disabled) { ev.preventDefault(); el.click(); return true; } return false; };
    if (k === 'enter' && !typing) { click('[data-act=next],[data-act^=again],[data-act=mnext],[data-act=nshow]'); return; }
    if (typing) return;
    if (h === 'definitions' && k === ' ' && click('[data-act=dflip]')) return;
    if (h === 'mcq' && '1234'.includes(k) && k) { click(`[data-act=mcqpick][data-v="${+k - 1}"]`); return; }
    if (k === '1' || k === '2') click(`[data-act=tfpick][data-v="${k === '1' ? 1 : 0}"],[data-act=lgrade][data-v="${+k - 1}"],[data-act=dgrade][data-v="${+k - 1}"],[data-act=ngrade][data-v="${+k - 1}"],[data-act=cgrade][data-v="${+k - 1}"]`);
  });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

  drawCedar(); stats(); render();
  window.__app = { S, save, render, esc, stats, award, addTab: (id, lab, view) => { if (!extraTabs.some(x => x[0] === id)) extraTabs.push([id, lab, '']); XV[id] = view; render(); }, removeTab: id => { const i = extraTabs.findIndex(x => x[0] === id); if (i < 0) return; extraTabs.splice(i, 1); delete XV[id]; if (location.hash === '#' + id) location.hash = '#home'; else render(); } };
}
