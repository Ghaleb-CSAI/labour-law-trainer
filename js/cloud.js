/* Accounts, synced progress and the owner's Members page (GitHub Pages version). Same Firebase project as the CDM app: one account works in both. */
(function () {
  const ON = /github\.io$/.test(location.hostname) || /[?&]cloud=1/.test(location.search);
  if (!ON) return;
  const CFG = { apiKey: "AIzaSyCVumvXW8KAp-saxd6nqkI3qRAxCIpCtHI", authDomain: "labour-law-trainer.firebaseapp.com", projectId: "labour-law-trainer", storageBucket: "labour-law-trainer.firebasestorage.app", messagingSenderId: "956281918372", appId: "1:956281918372:web:8d75d1ee2eb8d275ad6731" };
  const ADMIN = "eliasghaleb85@gmail.com";
  const A = window.__app, esc = A.esc, $ = id => document.getElementById(id);
  const gate = $('gate');
  const showGate = () => { gate.classList.remove('hide'); $('gwait').classList.add('hide'); $('gbody').classList.remove('hide'); document.body.style.overflow = 'hidden'; };
  const hideGate = () => { gate.classList.add('hide'); document.body.style.overflow = ''; };
  gate.classList.remove('hide'); document.body.style.overflow = 'hidden';
  if (/(?:^|; )(llt|cdm)_email=/.test(document.cookie)) $('gwait').textContent = 'Logging you back in…';
  const load = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  const VER = 'https://www.gstatic.com/firebasejs/10.12.2/';
  load(VER + 'firebase-app-compat.js').then(() => Promise.all([load(VER + 'firebase-auth-compat.js'), load(VER + 'firebase-firestore-compat.js')])).then(init).catch(() => { $('gwait').textContent = 'The login service could not load. Check your connection and reload the page.'; });

  function init() {
    firebase.initializeApp(CFG);
    const auth = firebase.auth(), fs = firebase.firestore(), ts = () => firebase.firestore.FieldValue.serverTimestamp();
    let mode = 'signup', pendingName = '', ref = null, me = null, syncT = null, curName = '', track = 'wait';
    const err = m => { $('gerr').textContent = m || ''; $('gok').textContent = ''; }, ok = m => { $('gok').textContent = m || ''; $('gerr').textContent = ''; };
    const getC = n => { try { const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } };
    const setC = (n, v, d) => { try { document.cookie = n + '=' + encodeURIComponent(v) + '; Max-Age=' + (d * 86400) + '; Path=/; SameSite=Lax; Secure'; } catch (e) { } };
    const remembered = () => getC('llt_email') || getC('cdm_email');
    function setMode(m) { mode = m; $('tab-signup').classList.toggle('on', m === 'signup'); $('tab-login').classList.toggle('on', m === 'login'); $('gname-l').classList.toggle('hide', m !== 'signup'); $('gforgot').classList.toggle('hide', m !== 'login'); $('gsubmit').textContent = m === 'signup' ? 'Create account' : 'Log in'; $('gpass').autocomplete = m === 'signup' ? 'new-password' : 'current-password'; err(''); }
    document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.g)));
    const rem = remembered(); if (rem) { $('gemail').value = rem; setMode('login'); }
    const storeCred = (id, password, name) => { try { if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) navigator.credentials.store(new PasswordCredential({ id, password, name: name || id })).catch(() => { }); } catch (e) { } };
    document.addEventListener('click', e => { const b = e.target.closest('[data-eye]'); if (!b) return; const i = $(b.dataset.eye), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
    const MSG = { 'auth/invalid-email': 'Please enter a valid email address.', 'auth/weak-password': 'Password must be at least 6 characters.', 'auth/user-not-found': 'No account with this email. Use Sign up first.', 'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.', 'auth/network-request-failed': 'No connection. Check your internet and try again.', 'auth/requires-recent-login': 'Log in again, then retry.', 'auth/missing-password': 'Enter your password.' };
    const fb = e => MSG[e && e.code] || 'Something went wrong. Please try again.';
    const BADPW = ['auth/invalid-credential', 'auth/wrong-password', 'auth/invalid-login-credentials'];

    $('gform').addEventListener('submit', async ev => {
      ev.preventDefault(); const email = $('gemail').value.trim(), pass = $('gpass').value, name = $('gname').value.trim();
      if (mode === 'signup' && !name) return err('Please enter your full name.'); if (!email) return err('Please enter your email.'); if (pass.length < 6) return err('Password must be at least 6 characters.');
      $('gsubmit').disabled = true; err('');
      try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
        setC('llt_email', email, 400);
        if (mode === 'signup') {
          pendingName = name;
          try { const c = await auth.createUserWithEmailAndPassword(email, pass); try { await c.user.updateProfile({ displayName: name }); } catch (e) { } try { await c.user.sendEmailVerification(); } catch (e) { } }
          catch (e) {
            if (!e || e.code !== 'auth/email-already-in-use') throw e;
            /* already registered (CDM app): same account, log straight in */
            try { await auth.signInWithEmailAndPassword(email, pass); }
            catch (e2) {
              if (!e2 || !BADPW.includes(e2.code)) throw e2;
              setMode('login'); $('gemail').value = email; $('gpass').value = ''; pendingName = '';
              err('This email is already registered on the CDM app: it is the same account. Enter the password you use there, or tap “Forgot your password?” to choose a new one.');
              $('gsubmit').disabled = false; $('gpass').focus(); return;
            }
          }
        } else await auth.signInWithEmailAndPassword(email, pass);
        storeCred(email, pass, name); $('gpass').value = '';
      } catch (e) { err(BADPW.includes(e && e.code) ? 'Wrong email or password. If you use the CDM app, it is the same password.' : fb(e)); }
      $('gsubmit').disabled = false;
    });
    $('gforgot').addEventListener('click', async () => { const email = $('gemail').value.trim(); if (!email) return err('Enter your email first, then tap “Forgot your password?”.'); try { await auth.sendPasswordResetEmail(email); ok('A reset link has been sent to ' + email + '.'); } catch (e) { err(fb(e)); } });

    /* ---------- account dialog ---------- */
    const isAdmin = u => !!(u && u.email && u.email.toLowerCase() === ADMIN);
    const acctm = $('acctm'), pe = m => { $('pwerr').textContent = m || ''; $('pwok').textContent = ''; }, pk = m => { $('pwok').textContent = m || ''; $('pwerr').textContent = ''; };
    const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
    function setAcct() {
      let b = $('acct'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'acct'; b.className = 'acct'; b.dataset.acct = 'open'; document.querySelector('.top').appendChild(b); }
      b.innerHTML = `<span class="av">${esc(initial(curName))}</span><span class="nm">${esc(curName)}</span>`; b.setAttribute('aria-label', 'My account: ' + curName);
    }
    const openAcct = () => { if (!me) return; $('acct-av').textContent = initial(curName); $('acct-who').innerHTML = `<b>${esc(curName)}</b><br>${esc(me.email)}`; $('pwuser').value = me.email; $('pwold').value = ''; $('pwnew').value = ''; pe(''); $('acct-mem').classList.toggle('hide', !isAdmin(me)); acctm.classList.remove('hide'); document.body.style.overflow = 'hidden'; setTimeout(() => $('pwold').focus(), 50); };
    const closeAcct = () => { acctm.classList.add('hide'); document.body.style.overflow = ''; };
    document.addEventListener('click', e => { const b = e.target.closest('[data-acct]'); if (b) { b.dataset.acct === 'open' ? openAcct() : closeAcct(); } else if (e.target === acctm || e.target.closest('#acct-mem')) closeAcct(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !acctm.classList.contains('hide')) closeAcct(); });
    $('pwform').addEventListener('submit', async ev => {
      ev.preventDefault(); const u = auth.currentUser, old = $('pwold').value, nw = $('pwnew').value;
      if (!u) return; if (!old) return pe('Enter your current password.'); if (nw.length < 6) return pe('New password: 6 characters minimum.'); if (nw === old) return pe('The new password is the same as the current one.');
      $('pwsubmit').disabled = true; pe('');
      try { await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, old)); await u.updatePassword(nw); storeCred(u.email, nw, curName); $('pwold').value = ''; $('pwnew').value = ''; pk('Password changed. It also applies to the CDM app.'); }
      catch (e) { pe(BADPW.includes(e && e.code) ? 'Current password is wrong.' : fb(e)); }
      $('pwsubmit').disabled = false;
    });
    $('pwforgot').addEventListener('click', async () => { if (!me) return; try { await auth.sendPasswordResetEmail(me.email); pk('Link sent to ' + me.email + ': open it to choose a new password.'); } catch (e) { pe(fb(e)); } });

    /* ---------- progress sync (same fields as before) ---------- */
    async function sync() { if (!ref) return; const L = A.S.last || {}, v = Object.values(L); try { await ref.update({ progress: L, answered: v.length, correct: v.filter(x => x === 1).length, lastSeen: ts() }); } catch (e) { console.warn('sync', e && e.code); } }
    window.__onSave = () => { clearTimeout(syncT); syncT = setTimeout(sync, 1500); };
    window.addEventListener('pagehide', () => { if (ref) sync(); });
    document.addEventListener('click', e => { if (e.target.closest('[data-logout]')) { closeAcct(); clearTimeout(syncT); sync().finally(() => auth.signOut()); } });

    /* ---------- members (owner only) ---------- */
    const fmtT = t => t && t.toDate ? t.toDate().toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
    const ms = t => (t && t.toMillis && t.toMillis()) || 0;
    let mf = 'all';
    async function members(box) {
      if (!isAdmin(me)) { box.innerHTML = '<div class="empty">This page is only for the app owner.</div>'; return; }
      box.innerHTML = '<div class="empty">Loading members…</div>';
      const tnote = track === 'ok' ? '<div class="note ok">Tracking works: your visit today was recorded, and every member’s is recorded the same way.</div>' : track === 'wait' ? '' : `<div class="note warn">Your visit could not be recorded (${esc(track)}): the Firestore rules refused it, so tracking will not work until that is fixed.</div>`;
      try {
        await auth.currentUser.getIdToken(true);
        const snap = await fs.collection('users').get();
        const seen = r => Math.max(ms(r.lastSeen), ms(r.cdm && r.cdm.lastSeen), ms(r.turbo && r.turbo.lastSeen));
        const rows = snap.docs.map(d => d.data()).sort((a, b) => seen(b) - seen(a));
        const week = Date.now() - 7 * 864e5, droit = rows.filter(r => +r.visits > 0), active = droit.filter(r => ms(r.lastSeen) > week).length, cdm = rows.filter(r => r.cdm && r.cdm.visits).length, turbo = rows.filter(r => r.turbo && r.turbo.visits).length, tot = rows.reduce((s, r) => s + (+r.answered || 0), 0);
        const shown = rows.filter(r => mf === 'all' ? true : mf === 'turbo' ? !!(r.turbo && r.turbo.visits) : mf === 'yes' ? +r.visits > 0 : !(+r.visits > 0));
        box.innerHTML = `<div class="ph"><h2>Members</h2><button class="btn" id="mref">Refresh</button></div>${tnote}
          <div class="kpis"><div class="kpi"><b>${rows.length}</b><span>accounts (Droit + CDM + Turbo)</span></div><div class="kpi"><b>${droit.length}</b><span>opened this app</span></div><div class="kpi"><b>${rows.length - droit.length}</b><span>not yet</span></div><div class="kpi"><b>${active}</b><span>active in the last 7 days</span></div><div class="kpi"><b>${tot}</b><span>answers in total</span></div><div class="kpi"><b>${cdm}</b><span>also opened CDM</span></div><div class="kpi"><b>${turbo}</b><span>opened Turbomachinery</span></div></div>
          <div class="chips">${[['all', 'Everyone'], ['yes', 'Opened this app'], ['no', 'Not yet'], ['turbo', 'Opened Turbo']].map(([k, l]) => `<button class="fchip" style="font-family:'Readex Pro'" data-mf="${k}" aria-pressed="${mf === k}">${l}</button>`).join('')}</div>
          <div class="sheet" style="padding:6px"><div class="scroll"><table class="mtable stack"><thead><tr><th>Name</th><th>Opened</th><th>Joined</th><th>Last seen</th><th class="n">Visits</th><th class="n">Answered</th><th class="n">Score</th><th>CDM app</th><th>Turbo app</th></tr></thead><tbody>
          ${shown.map(r => { const a = +r.answered || 0, c = +r.correct || 0, cd = r.cdm || {}, tb = r.turbo || {}, tm = Object.keys(tb.mods || {}).length; return `<tr><td><b>${esc(r.name || '')}</b><div class="em">${esc(r.email || '')}</div></td><td>${+r.visits > 0 ? '<span class="pill y">Yes</span>' : '<span class="pill no">No</span>'}</td><td>${esc(fmtT(r.createdAt))}</td><td>${+r.visits > 0 ? esc(fmtT(r.lastSeen)) : '–'}</td><td class="n">${+r.visits || 0}</td><td class="n">${a}</td><td class="n">${a ? Math.round(c / a * 100) + '%' : '–'}</td><td>${cd.visits ? `<span class="pill y">Yes · ${+cd.visits}</span>` : '<span class="pill no">No</span>'}</td><td>${tb.visits ? `<span class="pill y">Yes · ${+tb.visits}</span><div class="em">${esc(fmtT(tb.lastSeen))}${tm ? ` · ${tm} module${tm > 1 ? 's' : ''}` : ''}</div>` : '<span class="pill no">No</span>'}</td></tr>`; }).join('') || '<tr><td colspan="9">No members.</td></tr>'}</tbody></table></div></div>`;
        $('mref').onclick = () => members(box);
        box.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => { mf = b.dataset.mf; members(box); });
      } catch (e) {
        await auth.currentUser.reload().catch(() => { });
        if (e && e.code === 'permission-denied' && !auth.currentUser.emailVerified) {
          box.innerHTML = `${tnote}<div class="empty"><h3>Verify your email to unlock this page</h3><p>A verification link was sent to ${esc(me.email)}. Open it, then reload this page.</p><button class="btn pri" id="mresend">Send the link again</button></div>`;
          $('mresend').onclick = async () => { try { await auth.currentUser.sendEmailVerification(); $('mresend').textContent = 'Link sent'; } catch (er) { $('mresend').textContent = 'Try again later'; } };
        } else { box.innerHTML = `${tnote}<div class="empty">Could not load members (${esc(e && e.code || 'error')}). <button class="btn" id="mref">Try again</button></div>`; $('mref').onclick = () => members(box); }
      }
    }

    auth.onAuthStateChanged(async u => {
      me = u;
      if (!u) { ref = null; track = 'wait'; window.__foot = ''; A.removeTab('members'); const b = $('acct'); if (b) b.remove(); closeAcct(); const r = remembered(); if (r) $('gemail').value = r; showGate(); setMode(r ? 'login' : 'signup'); A.render(); return; }
      setC('llt_email', u.email, 400);
      if (A.S.uid && A.S.uid !== u.uid) { A.S.last = {}; A.S.xpb = 0; A.S.streak = 0; A.S.best = 0; A.S.day = null; }
      A.S.uid = u.uid;
      ref = fs.collection('users').doc(u.uid); let name = pendingName || u.displayName || u.email.split('@')[0];
      try {
        const snap = await ref.get();
        if (!snap.exists) await ref.set({ name, email: u.email, createdAt: ts(), lastSeen: ts(), visits: 1, answered: 0, correct: 0, progress: A.S.last });
        else { const d = snap.data(); name = d.name || name; A.S.last = Object.assign({}, d.progress || {}, A.S.last); await ref.update({ lastSeen: ts(), visits: firebase.firestore.FieldValue.increment(1) }); }
        track = 'ok';
      } catch (e) { track = (e && e.code) || 'error'; console.warn('profile', e && e.code); }
      pendingName = ''; curName = name; A.save(); setAcct();
      window.__foot = `Logged in as <b>${esc(name)}</b> (${esc(u.email)}) · progress synced across your devices · <button data-logout class="btn">Log out</button>`;
      if (isAdmin(u)) A.addTab('members', 'Members', members); else A.removeTab('members');
      hideGate(); A.stats(); A.render();
    });
  }
})();
