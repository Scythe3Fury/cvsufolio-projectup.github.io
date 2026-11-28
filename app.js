(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function el(tag, attrs = {}, kids = []) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    (Array.isArray(kids) ? kids : [kids]).forEach(c => c != null && n.append(c));
    return n;
  }

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } }
  };
  const KEY = { users: 'folio_users', session: 'folio_session', data: id => 'folio_data_' + id };

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  const THEMES = [
    { id: 'classic', name: 'Classic', color: '#2e7d32' },
    { id: 'dark', name: 'Dark', color: '#12181c' },
    { id: 'warm', name: 'Warm', color: '#d9a05b' },
    { id: 'modern', name: 'Modern', color: '#5561d6' }
  ];

  const REPEATERS = {
    projects: { label: 'Projects', one: 'Project', fields: [
      { k: 'title', l: 'Project title', req: true },
      { k: 'tech', l: 'Technologies used' },
      { k: 'link', l: 'Link (optional)', type: 'url' },
      { k: 'description', l: 'Description', area: true }] },
    experience: { label: 'Experience', one: 'Experience', fields: [
      { k: 'role', l: 'Role / Position', req: true },
      { k: 'company', l: 'Company / Organization' },
      { k: 'period', l: 'Period (e.g. Jun–Aug 2026)' },
      { k: 'description', l: 'What you did', area: true }] },
    education: { label: 'Education', one: 'Education', fields: [
      { k: 'school', l: 'School', req: true },
      { k: 'degree', l: 'Degree / Level' },
      { k: 'period', l: 'Years (e.g. 2023–2027)' }] },
    certificates: { label: 'Certificates', one: 'Certificate', fields: [
      { k: 'name', l: 'Certificate name', req: true },
      { k: 'issuer', l: 'Issued by' },
      { k: 'year', l: 'Year' },
      { k: 'link', l: 'Link (optional)', type: 'url' }] },
    achievements: { label: 'Achievements', one: 'Achievement', fields: [
      { k: 'title', l: 'Achievement', req: true },
      { k: 'description', l: 'Details', area: true }] }
  };

  const emptyData = () => ({
    personal: { name: '', title: '', email: '', phone: '', location: '', link: '', summary: '' },
    skills: '', projects: [], experience: [], education: [], certificates: [], achievements: [],
    theme: 'classic', accent: '#2e7d32'
  });

  let session = store.get(KEY.session, null);
  const dataKey = () => KEY.data(session ? session.id : 'guest');
  const loadData = () => Object.assign(emptyData(), store.get(dataKey(), {}));
  const saveData = d => { const ok = store.set(dataKey(), d); if (ok) checkMilestones(d); return ok; };
  const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

  function randomSalt() {
    const a = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256);
    return toHex(a);
  }

  async function hashPw(pw, salt) {
    if (window.crypto && crypto.subtle) {
      return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pw)));
    }
    let h = 7; for (const c of salt + pw) h = (h * 31 + c.charCodeAt(0)) | 0; // fallback (non-secure contexts)
    return 'weak' + h;
  }

  const normEmail = e => e.trim().toLowerCase();
  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  async function register(name, email, pw) {
    const users = store.get(KEY.users, {});
    const key = normEmail(email);
    if (users[key]) throw new Error('An account with this email already exists.');
    const salt = randomSalt();
    users[key] = { id: 'u' + Date.now().toString(36) + salt.slice(0, 4), name: name.trim(), salt, hash: await hashPw(pw, salt) };
    if (!store.set(KEY.users, users)) throw new Error('Could not save account (browser storage unavailable).');
    // Carry guest work over to the new account so nothing is lost.
    const guest = store.get(KEY.data('guest'), null);
    if (guest) store.set(KEY.data(users[key].id), guest);
    session = { id: users[key].id, name: users[key].name };
    store.set(KEY.session, session);
  }

  async function login(email, pw) {
    const u = store.get(KEY.users, {})[normEmail(email)];
    if (!u || (await hashPw(pw, u.salt)) !== u.hash) throw new Error('Incorrect email or password.');
    session = { id: u.id, name: u.name };
    store.set(KEY.session, session);
  }

  function logout() {
    session = null; store.del(KEY.session);
    refreshAll(); toast('Logged out. You are now in guest mode.');
  }

  const TABS = ['home', 'build', 'portfolio', 'templates'];
  function showTab(name) {
    if (!TABS.includes(name)) name = 'home';
    if (name === 'templates' && !session) name = 'home';
    TABS.forEach(t => {
      $('#tab-' + t).hidden = t !== name;
      $(`.tab[data-tab="${t}"]`).setAttribute('aria-selected', String(t === name));
    });
    if (name === 'portfolio') renderPortfolio();
    if (name === 'templates') renderTemplates();
    window.scrollTo({ top: 0 });
    enterPanel($('#tab-' + name)); moveInk();
  }
  const go = name => { location.hash = name; };
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

  function renderAccount() {
    const box = $('#accountArea'); box.replaceChildren();
    if (session) {
      box.append(el('span', { text: 'Hi, ' + session.name.split(' ')[0] }));
    } else {
      box.append(el('button', { class: 'btn small primary', id: 'openAuth', type: 'button', text: 'Login / Register' }));
      $('#openAuth').addEventListener('click', () => openAuth('login'));
    }
    $('#guestBanner').hidden = !!session;
    // logged-in only: 3-line menu, points badge and the Templates tab
    $('#menuWrap').hidden = !session;
    $('#pointsPill').hidden = !session;
    $('#tabTemplates').hidden = !session;
    moveInk();
  }

  const dlg = $('#authDialog');
  let authMode = 'login';
  function setErr(input, msg) {
    input.classList.toggle('invalid', !!msg);
    const s = (input.closest('.field') || input.parentElement).querySelector('.error'); if (s) s.textContent = msg || '';
  }

  // ---- the login card is a fixed-size grid; it scales down (never scrolls) when the window is small
  function fitAuth() {
    const W = 500, H = 722;                                   // design size of the dialog incl. padding
    const k = Math.min(1, (window.innerHeight - 16) / H, (window.innerWidth - 16) / W);
    dlg.style.zoom = String(Math.max(.4, k));
  }
  window.addEventListener('resize', fitAuth);

  function openAuth(mode) {
    fitAuth();
    resetMorph();
    setAuthMode(mode);
    $$('#authDialog .eye').forEach(b => { b.previousElementSibling.type = 'password'; });
    ['#authName', '#authEmail', '#authPass', '#authPass2'].forEach(s => { $(s).value = ''; setErr($(s), ''); });
    $('#authError').textContent = '';
    dlg.showModal();
  }

  function playAuth(base = '0s') {            // replays the staggered entrance animation
    const c = $('#authForm'); c.style.setProperty('--base', base);
    c.classList.remove('play'); void c.offsetWidth; c.classList.add('play');
  }

  function setAuthMode(mode, base) {
    authMode = mode;
    const reg = mode === 'register';
    $('#authTitle').replaceChildren(reg ? 'Create ' : 'Welcome ', el('em', { text: reg ? 'Account' : 'Back' }));
    $('#authSub').textContent = reg ? 'Join us today to build your portfolio' : 'Enter your credentials to access your account';
    $('#authSubmitText').textContent = reg ? 'Create account' : 'Login';
    $('#authSwitchText').textContent = reg ? 'Already have an account?' : "Don't have an account?";
    $('#authSwitch').textContent = reg ? 'Login' : 'Sign Up';
    $('#authNameWrap').hidden = !reg; $('#authPass2Wrap').hidden = !reg;
    $('#authPass').autocomplete = reg ? 'new-password' : 'current-password';
    playAuth(base);
  }
  // ---- login <-> register: the card collapses into a glowing core, pulses, then re-opens (like the video)
  let morphBusy = false;
  const authShell = $('.auth-shell');
  function resetMorph() { authShell.classList.remove('morphing', 'body-hide'); morphBusy = false; }
  function switchAuth(next) {
    if (morphBusy) return; morphBusy = true;
    ['#authName', '#authEmail', '#authPass', '#authPass2'].forEach(s => setErr($(s), ''));
    $('#authError').textContent = '';
    const w = authShell.offsetWidth, h = authShell.offsetHeight, p = 37;      // 37 = corner plate size
    authShell.style.setProperty('--tx', (w / 2 - p / 2 - 1) + 'px');
    authShell.style.setProperty('--ty', (h / 2 - p / 2 - 1) + 'px');
    authShell.classList.add('morphing', 'body-hide');
    setTimeout(() => { if (morphBusy) setAuthMode(next, '.62s'); }, 300);   // swap text while hidden
    setTimeout(() => authShell.classList.remove('body-hide'), 900);
    setTimeout(() => { authShell.classList.remove('morphing'); morphBusy = false; }, 1600);
  }
  $('#authSwitch').addEventListener('click', () => switchAuth(authMode === 'login' ? 'register' : 'login'));

  // ---- social buttons.  NOTE: a plain HTML/JS site has no server, so these run in DEMO mode:
  // they create/sign in a local demo account. For real Google/Facebook/Discord login you need an
  // OAuth client ID from each provider plus a small backend (or Firebase/Supabase) - see the notes.
  const SOCIAL = { google: 'Google', facebook: 'Facebook', discord: 'Discord' };
  async function socialLogin(provider) {
    const label = SOCIAL[provider], users = store.get(KEY.users, {}), key = provider + '.user@social.local';
    if (!users[key]) {
      const salt = randomSalt();
      users[key] = { id: 'u' + Date.now().toString(36) + salt.slice(0, 4), name: label + ' User', salt, hash: await hashPw(randomSalt(), salt) };
      store.set(KEY.users, users);
      const guest = store.get(KEY.data('guest'), null);
      if (guest) store.set(KEY.data(users[key].id), guest);
    }
    session = { id: users[key].id, name: users[key].name };
    store.set(KEY.session, session);
    dlg.close(); refreshAll(); toast(`Signed in with ${label} (demo mode)`);
  }
  $$('.soc').forEach(b => b.addEventListener('click', () => socialLogin(b.dataset.provider)));
  $$('#authDialog .eye').forEach(b => b.addEventListener('click', () => {
    const i = b.previousElementSibling, show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.classList.toggle('on', show); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));
  $('#authClose').addEventListener('click', () => dlg.close());
  $('#authGuest').addEventListener('click', () => { dlg.close(); go('build'); toast('Continuing as guest.'); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#authName'), email = $('#authEmail'), pw = $('#authPass'), pw2 = $('#authPass2');
    [name, email, pw, pw2].forEach(i => setErr(i, ''));
    $('#authError').textContent = '';
    let ok = true;
    const reg = authMode === 'register';
    if (reg && name.value.trim().length < 2) { setErr(name, 'Enter your name.'); ok = false; }
    if (!isEmail(email.value.trim())) { setErr(email, 'Enter a valid email.'); ok = false; }
    if (reg ? pw.value.length < 8 : !pw.value) { setErr(pw, reg ? 'Use at least 8 characters.' : 'Enter your password.'); ok = false; }
    if (reg && pw2.value !== pw.value) { setErr(pw2, 'Passwords do not match.'); ok = false; }
    if (!ok) return;
    try {
      reg ? await register(name.value, email.value, pw.value) : await login(email.value, pw.value);
      dlg.close(); refreshAll(); toast(reg ? 'Account created. Welcome!' : 'Welcome back!');
    } catch (err) { $('#authError').textContent = err.message; }
  });
  $('#bannerRegister').addEventListener('click', () => openAuth('register'));

  function fieldNode(def, value, group) {
    const input = def.area
      ? el('textarea', { rows: 3, maxlength: 400 })
      : el('input', { type: def.type === 'url' ? 'url' : 'text', maxlength: 200 });
    input.dataset.k = def.k; input.value = value || '';
    if (def.req) input.dataset.req = '1';
    input.dataset.label = def.l;
    return el('label', { class: 'field' }, [el('span', { text: def.l + (def.req ? ' *' : '') }), input, el('small', { class: 'error' })]);
  }

  function addItem(group, values = {}) {
    const cfg = REPEATERS[group], list = $(`#rep-${group} .items`);
    const item = el('div', { class: 'item' });
    const head = el('div', { class: 'item-head' }, [
      el('span', { class: 'item-title', text: cfg.one }),
      el('button', { type: 'button', class: 'btn small danger', text: 'Remove' })]);
    head.lastChild.addEventListener('click', () => { item.remove(); renumber(group); queueSave(); });
    item.append(head, ...cfg.fields.map(f => fieldNode(f, values[f.k], group)));
    list.append(item); renumber(group);
  }
  const renumber = g => $$(`#rep-${g} .item`).forEach((it, i) => $('.item-title', it).textContent = `${REPEATERS[g].one} ${i + 1}`);

  function buildRepeaters() {
    const host = $('#repeaters'); host.replaceChildren();
    for (const [g, cfg] of Object.entries(REPEATERS)) {
      const add = el('button', { type: 'button', class: 'btn small', text: '+ Add ' + cfg.one.toLowerCase() });
      add.addEventListener('click', () => { addItem(g); queueSave(); });
      host.append(el('fieldset', { class: 'group', id: 'rep-' + g }, [el('legend', { text: cfg.label }), el('div', { class: 'items' }), add]));
    }
  }

  function buildThemePicker() {
    const box = $('#themePicker'); box.replaceChildren();
    THEMES.forEach(t => {
      const r = el('input', { type: 'radio', name: 'theme', value: t.id });
      r.addEventListener('change', queueSave);
      box.append(el('label', { class: 'theme-opt' }, [r, el('span', { class: 'swatch', style: `background:${t.color}` }), t.name]));
    });
  }

  function fillForm(d) {
    $$('[data-p]').forEach(i => { i.value = d.personal[i.dataset.p] || ''; });
    $('#skills').value = d.skills || '';
    for (const g of Object.keys(REPEATERS)) {
      $(`#rep-${g} .items`).replaceChildren();
      (d[g] || []).forEach(v => addItem(g, v));
    }
    const r = $(`input[name="theme"][value="${d.theme}"]`) || $('input[name="theme"]');
    r.checked = true; $('#accent').value = d.accent || '#2e7d32';
  }

  function collect() {
    const d = emptyData();
    $$('[data-p]').forEach(i => { d.personal[i.dataset.p] = i.value.trim(); });
    d.skills = $('#skills').value.trim();
    for (const g of Object.keys(REPEATERS)) {
      d[g] = $$(`#rep-${g} .item`).map(it => {
        const o = {}; $$('[data-k]', it).forEach(i => { o[i.dataset.k] = i.value.trim(); }); return o;
      }).filter(o => Object.values(o).some(Boolean));
    }
    const t = $('input[name="theme"]:checked'); d.theme = t ? t.value : 'classic';
    d.accent = $('#accent').value;
    return d;
  }

  const isUrl = v => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
  function validate() {
    let first = null, ok = true;
    const bad = (i, m) => { setErr(i, m); ok = false; first = first || i; };
    $$('#buildForm input, #buildForm textarea').forEach(i => { if (i.type !== 'radio' && i.type !== 'color') setErr(i, ''); });

    const P = k => $(`[data-p="${k}"]`);
    if (!P('name').value.trim()) bad(P('name'), 'Full name is required.');
    else if (P('name').value.trim().length < 2) bad(P('name'), 'Name is too short.');
    if (!P('email').value.trim()) bad(P('email'), 'Email is required.');
    else if (!isEmail(P('email').value.trim())) bad(P('email'), 'Enter a valid email address.');
    if (P('phone').value.trim() && !/^[0-9+()\-\s]{7,20}$/.test(P('phone').value.trim())) bad(P('phone'), 'Use digits, spaces, + ( ) - only (7–20 chars).');
    if (P('link').value.trim() && !isUrl(P('link').value.trim())) bad(P('link'), 'Enter a full link starting with http:// or https://');
    if (P('summary').value.length > 600) bad(P('summary'), 'Keep it under 600 characters.');

    $$('.item').forEach(it => {
      const fields = $$('[data-k]', it);
      if (!fields.some(f => f.value.trim())) return;
      fields.forEach(f => {
        const v = f.value.trim();
        if (f.dataset.req && !v) bad(f, `${f.dataset.label} is required.`);
        else if (f.type === 'url' && v && !isUrl(v)) bad(f, 'Enter a full link starting with http:// or https://');
      });
    });
    if (first) {
      const grp = first.closest('[id^="rep-"]');
      if (grp) showRepTab(grp.id.slice(4));      // open the tab that holds the invalid field
      first.focus();
    }
    return ok;
  }

  let saveTimer;
  function queueSave() {
    $('#saveStatus').textContent = 'Saving…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      $('#saveStatus').textContent = saveData(collect()) ? 'All changes saved' : 'Could not save (storage full or blocked)';
    }, 400);
  }
  $('#buildForm').addEventListener('input', queueSave);

  $('#buildForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { toast('Please fix the highlighted fields.'); return; }
    saveData(collect()); go('portfolio'); toast('Portfolio saved.');
  });

  $('#clearBtn').addEventListener('click', () => {
    if (!confirm('Clear all portfolio data for the current profile? This cannot be undone.')) return;
    store.del(dataKey()); fillForm(emptyData()); toast('Cleared.');
  });

  $('#exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(collect(), null, 2)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'cvsu-folio-backup.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#importFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const raw = JSON.parse(rd.result);
        if (typeof raw !== 'object' || !raw || !raw.personal) throw new Error('bad');
        const d = Object.assign(emptyData(), raw); d.personal = Object.assign(emptyData().personal, raw.personal);
        if (!THEMES.some(t => t.id === d.theme)) d.theme = 'classic';
        if (!/^#[0-9a-f]{6}$/i.test(d.accent)) d.accent = '#2e7d32';
        fillForm(d); saveData(collect()); toast('Backup loaded.');
      } catch { toast('That file is not a valid backup.'); }
      e.target.value = '';
    };
    rd.readAsText(f);
  });

  function renderPortfolio() {
    const d = loadData(), view = $('#portfolioView'), p = d.personal;
    view.replaceChildren();
    view.dataset.theme = THEMES.some(t => t.id === d.theme) ? d.theme : 'classic';
    view.dataset.tpl = session ? getPts().active : 'standard';
    view.style.setProperty('--p-accent', /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : '#2e7d32');

    if (!p.name) {
      view.append(el('div', { class: 'pf-empty' }, [
        el('h3', { text: 'Your portfolio is empty' }),
        el('p', { text: 'Fill out the form in the Build tab and it will appear here.' }),
        el('p', {}, el('button', { class: 'btn primary no-print', type: 'button', text: 'Go to Build', 'data-go': 'build' }))]));
      return;
    }

    const contact = el('div', { class: 'pf-contact' });
    if (p.email) contact.append(el('a', { href: 'mailto:' + p.email, text: p.email }));
    if (p.phone) contact.append(el('span', { text: p.phone }));
    if (p.location) contact.append(el('span', { text: p.location }));
    if (p.link && isUrl(p.link)) contact.append(el('a', { href: p.link, target: '_blank', rel: 'noopener noreferrer', text: p.link.replace(/^https?:\/\//, '') }));
    view.append(el('header', { class: 'pf-head' }, [el('h2', { text: p.name }), p.title ? el('p', { class: 'pf-title', text: p.title }) : null, contact]));

    const body = el('div', { class: 'pf-body' });
    const sec = (title, node) => body.append(el('section', { class: 'pf-sec' }, [el('h3', { text: title }), node]));
    const meta = parts => el('div', { class: 'pf-meta', text: parts.filter(Boolean).join(' · ') });
    const lnk = u => u && isUrl(u) ? el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https?:\/\//, '') }) : null;
    const list = (arr, fn) => el('div', {}, arr.map(fn));

    if (p.summary) sec('About me', el('p', { text: p.summary }));
    const skills = d.skills.split(',').map(s => s.trim()).filter(Boolean);
    if (skills.length) sec('Skills', el('div', { class: 'chips' }, skills.map(s => el('span', { class: 'chip', text: s }))));
    if (d.projects.length) sec('Projects', list(d.projects, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.title }), meta([x.tech]), x.description ? el('p', { text: x.description }) : null, lnk(x.link)])));
    if (d.experience.length) sec('Experience', list(d.experience, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.role }), meta([x.company, x.period]), x.description ? el('p', { text: x.description }) : null])));
    if (d.education.length) sec('Education', list(d.education, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.school }), meta([x.degree, x.period])])));
    if (d.certificates.length) sec('Certificates', list(d.certificates, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.name }), meta([x.issuer, x.year]), lnk(x.link)])));
    if (d.achievements.length) sec('Achievements', list(d.achievements, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.title }), x.description ? el('p', { text: x.description }) : null])));
    view.append(body);
  }

  $('#printBtn').addEventListener('click', () => window.print());

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go);
    const t = e.target.closest('.tab'); if (t) go(t.dataset.tab);
  });

  function refreshAll() {
    renderAccount(); fillForm(loadData());
    if (!session && !$('#tab-templates').hidden) go('home');   // guests cannot stay on Templates
    if (!$('#tab-portfolio').hidden) renderPortfolio();
    if (session) startPoints();
  }

  function showRepTab(key) {
    $$('.rep-tab').forEach(b => b.classList.toggle('is-active', b.dataset.rep === key));
    $('#repeaters').dataset.active = key;
  }
  $('#repTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-rep]'); if (b) showRepTab(b.dataset.rep);
  });

  const menuBtn = $('#menuBtn'), userMenu = $('#userMenu');
  const setMenu = open => { userMenu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); };
  menuBtn.addEventListener('click', () => setMenu(userMenu.hidden));
  document.addEventListener('click', e => { if (!e.target.closest('#menuWrap')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  userMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    setMenu(false);
    if (b.dataset.action === 'account') openAccount();
    else if (b.dataset.action === 'settings') openSettings();
    else logout();
  });

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  });
  ['#accountDialog', '#settingsDialog'].forEach(sel => {
    const d = $(sel);
    d.addEventListener('click', e => {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
  });

  function currentUser() {
    const users = store.get(KEY.users, {});
    const email = Object.keys(users).find(k => users[k].id === session.id);
    return email ? { users, email, u: users[email] } : null;
  }

  function openAccount() {
    const c = currentUser(); if (!c) return;
    const p = getPts();
    $('#accName').value = c.u.name; $('#accEmail').value = c.email;
    $('#accPass').value = ''; $('#accPass2').value = '';
    ['#accName', '#accPass', '#accPass2'].forEach(s => setErr($(s), ''));
    $('#accMeta').textContent = `${p.points} points · ${p.owned.length} of ${TEMPLATES.length} templates unlocked`;
    $('#accountDialog').showModal();
  }

  $('#accountForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#accName'), cur = $('#accPass'), nw = $('#accPass2');
    [name, cur, nw].forEach(i => setErr(i, ''));
    const changing = cur.value || nw.value;
    let ok = true;
    if (name.value.trim().length < 2) { setErr(name, 'Enter your name.'); ok = false; }
    if (changing && nw.value.length < 8) { setErr(nw, 'Use at least 8 characters.'); ok = false; }
    if (!ok) return;
    const c = currentUser(); if (!c) return;
    if (changing) {
      if ((await hashPw(cur.value, c.u.salt)) !== c.u.hash) { setErr(cur, 'Current password is incorrect.'); return; }
      c.u.salt = randomSalt(); c.u.hash = await hashPw(nw.value, c.u.salt);
    }
    c.u.name = name.value.trim();
    store.set(KEY.users, c.users);
    session.name = c.u.name; store.set(KEY.session, session);
    $('#accountDialog').close(); renderAccount(); toast('Account updated.');
  });

  const htmlEl = document.documentElement;
  function syncMode() {
    $$('.mode-btn').forEach(b => b.setAttribute('aria-pressed', String(htmlEl.dataset.mode === b.dataset.set)));
  }

  function openSettings() { syncMode(); $('#settingsDialog').showModal(); }
  $$('.mode-btn').forEach(b => b.addEventListener('click', () => {
    if (htmlEl.dataset.mode !== b.dataset.set) $('#themeToggle').click();   // reuses the code in theme.js
    syncMode();
  }));

  $('#deleteAccountBtn').addEventListener('click', () => {
    if (!confirm('Delete your account and all of its data from this browser? This cannot be undone.')) return;
    const c = currentUser();
    if (c) { delete c.users[c.email]; store.set(KEY.users, c.users); }
    store.del(KEY.data(session.id)); store.del(pointsKey(session.id));
    $('#settingsDialog').close();
    logout();
  });

  const pointsKey = id => 'folio_points_' + id;
  const WELCOME_PTS = 5, DAILY_PTS = 5;

  const TEMPLATES = [
    { id: 'standard',  name: 'Standard',   cost: 0,   desc: 'The clean default layout.' },
    { id: 'minimal',   name: 'Minimal',    cost: 10,  desc: 'Light header, serif text and lots of white space.' },
    { id: 'columns',   name: 'Two-Column', cost: 25,  desc: 'Sections flow into two columns to fit more on one page.' },
    { id: 'executive', name: 'Executive',  cost: 40,  desc: 'Centered header and a formal serif look.' },
    { id: 'bold',      name: 'Bold',       cost: 50, desc: 'Big gradient header and pill-style headings.' }
  ];

  // each milestone pays out once, the first time it is completed
  const MILESTONES = [
    { id: 'basics',  pts: 2, label: 'Add your name and email',            test: d => d.personal.name && d.personal.email },
    { id: 'about',   pts: 2, label: 'Write an About me (40+ characters)', test: d => d.personal.summary.length >= 40 },
    { id: 'skills',  pts: 2, label: 'List at least 3 skills',             test: d => d.skills.split(',').filter(s => s.trim()).length >= 3 },
    { id: 'project', pts: 2, label: 'Add a project',                      test: d => d.projects.some(x => x.title) },
    { id: 'exp',     pts: 2, label: 'Add experience',                     test: d => d.experience.some(x => x.role) },
    { id: 'edu',     pts: 2, label: 'Add education',                      test: d => d.education.some(x => x.school) },
    { id: 'cert',    pts: 2, label: 'Add a certificate',                  test: d => d.certificates.some(x => x.name) },
    { id: 'ach',     pts: 2, label: 'Add an achievement',                 test: d => d.achievements.some(x => x.title) }
  ];

  function getPts() {
    return Object.assign({ points: 0, owned: ['standard'], active: 'standard', claimed: [], lastDaily: '' },
      store.get(pointsKey(session.id), {}));
  }

  function setPts(p) { 
    store.set(pointsKey(session.id), p); 
    renderPoints(); 
  }

  function renderPoints() {
    if (!session) return;
    countTo($('#pointsVal'), getPts().points, true);
    if (!$('#tab-templates').hidden) renderTemplates();
  }

  function startPoints() {
    const p = getPts(), today = new Date().toLocaleDateString('en-CA');
    let msg = '';
    if (!p.claimed.includes('welcome')) {
      p.claimed.push('welcome'); p.points += WELCOME_PTS; p.lastDaily = today;
      msg = `+${WELCOME_PTS} points · Welcome bonus!`;
    } else if (p.lastDaily !== today) {
      p.lastDaily = today; p.points += DAILY_PTS;
      msg = `+${DAILY_PTS} points · Daily login bonus`;
    }
    if (msg) { setPts(p); setTimeout(() => toast(msg), 1500); } else renderPoints();
  }

  function checkMilestones(d) {
    if (!session) return;
    const p = getPts(), done = [];
    MILESTONES.forEach(m => {
      if (!p.claimed.includes(m.id) && m.test(d)) { p.claimed.push(m.id); p.points += m.pts; done.push(m); }
    });
    if (!done.length) return;
    setPts(p);
    const total = done.reduce((s, m) => s + m.pts, 0);
    toast(`+${total} points · ${done.length > 1 ? done.length + ' milestones reached' : 'Milestone: ' + done[0].label}`);
  }

  function renderEarnList() {
    const p = getPts();
    const rows = [['welcome', WELCOME_PTS, 'Create your account'], ...MILESTONES.map(m => [m.id, m.pts, m.label]), ['', DAILY_PTS, 'Log in on a new day (every day)']];
    $('#earnList').replaceChildren(...rows.map(([id, pts, label]) => {
      const done = id && p.claimed.includes(id);
      return el('li', { class: done ? 'done' : '' }, [el('span', { text: (id ? (done ? '✓ ' : '○ ') : '↻ ') + label }), el('b', { text: '+' + pts })]);
    }));
  }

  function renderTemplates() {
    const p = getPts();
    countTo($('#tplPoints'), p.points);
    $('#tplGrid').replaceChildren(...TEMPLATES.map(t => {
      const owned = p.owned.includes(t.id), active = p.active === t.id;
      let label = 'In use', cls = 'btn small', off = true;
      if (!active && owned) { label = 'Use template'; cls += ' primary'; off = false; }
      else if (!active && p.points >= t.cost) { label = `Unlock · ${t.cost} pts`; cls += ' primary'; off = false; }
      else if (!active) { label = `Need ${t.cost - p.points} more pts`; }
      return el('article', { class: 'card tpl-card' }, [
        el('div', { class: 'tpl-thumb t-' + t.id }, [el('i', { class: 'h' }), el('b'), el('b'), el('b'), el('b')]),
        el('h3', { text: t.name }),
        el('p', { text: t.desc }),
        el('button', { type: 'button', class: cls, disabled: off, 'data-tpl': t.id, text: label })
      ]);
    }));
    renderEarnList();
  }

  $('#tplGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-tpl]'); if (!b) return;
    const t = TEMPLATES.find(x => x.id === b.dataset.tpl), p = getPts();
    if (!p.owned.includes(t.id)) {
      if (p.points < t.cost || !confirm(`Unlock the ${t.name} template for ${t.cost} points?`)) return;
      p.points -= t.cost; p.owned.push(t.id);
    }
    p.active = t.id; setPts(p);
    toast(`${t.name} template applied. Open the Portfolio tab to see it.`);
  });

  // =====================  ANIMATIONS  =====================
  // sliding pill behind the active tab
  const tabsNav = $('.tabs'), ink = el('span', { class: 'tab-ink', 'aria-hidden': 'true' });
  tabsNav.prepend(ink);
  function moveInk() {
    const t = $('.tab[aria-selected="true"]');
    if (!t || t.hidden) { tabsNav.classList.remove('has-ink'); return; }
    ink.style.width = t.offsetWidth + 'px';
    ink.style.transform = `translateX(${t.offsetLeft}px)`;
    tabsNav.classList.add('has-ink');
  }
  window.addEventListener('resize', moveInk);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);

  // staggered reveal of whatever is on the tab that just opened
  const REVEAL = '.panel-head,.hero,.cards .card,#buildForm > *,.tpl-card,.earn,.pf-head,.pf-sec,.pf-empty';
  let enterTimer;
  function enterPanel(p) {
    if (!p) return;
    $$(REVEAL, p).forEach((n, i) => n.style.setProperty('--i', i));
    $$('.panel.enter').forEach(x => x.classList.remove('enter'));
    void p.offsetWidth; p.classList.add('enter');
    clearTimeout(enterTimer); enterTimer = setTimeout(() => p.classList.remove('enter'), 1500);
  }

  // numbers count up instead of jumping
  const counters = new WeakMap();
  function countTo(node, to, pill) {
    const from = parseInt(node.textContent, 10) || 0;
    cancelAnimationFrame(counters.get(node));
    if (from === to) { node.textContent = to; return; }
    const t0 = performance.now(), dur = 700;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      node.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) counters.set(node, requestAnimationFrame(step));
    };
    counters.set(node, requestAnimationFrame(step));
    if (pill && to > from) { const b = $('#pointsPill'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }

  // cursor spotlight on glass cards + 3D tilt of the hero preview
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card,.group,.rep-wrap,.hero');
    if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const hero = e.target.closest && e.target.closest('.hero'), mock = $('.mock');
    if (hero && mock) {
      const r = hero.getBoundingClientRect();
      mock.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 14) + 'deg');
      mock.style.setProperty('--rx', (((e.clientY - r.top) / r.height - .5) * -14) + 'deg');
    }
  });
  $('.hero').addEventListener('pointerleave', () => { const m = $('.mock'); m.style.setProperty('--rx', '0deg'); m.style.setProperty('--ry', '0deg'); });

  // click ripple on buttons
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn,.auth-submit,.auth-guest,.soc');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
    const rip = el('span', { class: 'ripple', style: `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px` });
    b.append(rip); setTimeout(() => rip.remove(), 650);
  });

  // smooth colour cross-fade when light/dark changes
  const fadeTheme = () => { htmlEl.classList.add('theming'); setTimeout(() => htmlEl.classList.remove('theming'), 600); };
  $('#themeToggle').addEventListener('click', fadeTheme);

  buildRepeaters(); buildThemePicker(); refreshAll();
  showTab(location.hash.slice(1) || 'home');
})();
