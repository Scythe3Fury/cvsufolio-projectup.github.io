(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FX = window.FolioFX || {};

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
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  const THEMES = [
    { id: 'classic', name: 'Classic', color: '#2e7d32' },
    { id: 'dark', name: 'Dark', color: '#12181c' },
    { id: 'warm', name: 'Warm', color: '#d9a05b' },
    { id: 'modern', name: 'Modern', color: '#5561d6' }
  ];

  const SKILL_SUGGESTIONS = [
    'HTML5', 'CSS3', 'JavaScript', 'Python', 'Java', 'PHP',
    'MySQL', 'React', 'Git', 'UI/UX Design', 'Figma', 'Teamwork'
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
    personal: { name: '', title: '', email: '', phone: '', location: '', link: '', availability: '', summary: '', avatar: '' },
    skills: '', projects: [], experience: [], education: [], certificates: [], achievements: [],
    theme: 'classic', accent: '#2e7d32'
  });

  const TEAM_DEMOS = [
    {
      name: 'Russell Denmark Campita',
      title: 'Bachelor of Science · Cavite State University',
      email: 'russell.campita@cvsu.edu.ph',
      phone: '+63 917 555 0148',
      location: 'Indang, Cavite, Philippines',
      link: 'https://github.com/Scythe3Fury',
      availability: 'Available for OJT / Internship',
      summary: '4th-year Bachelor of Science in Computer Science student at Cavite State University passionate about full-stack web development, clean UI/UX design, and accessible digital tools. Seeking an OJT / Internship role where I can contribute to real-world web applications.',
      skills: 'HTML5, CSS3, JavaScript, Python, PHP, MySQL, Git, UI/UX Design, Teamwork',
      projects: [
        {
          title: 'CvSU Smart Clearance Tracker',
          tech: 'HTML5, CSS3, JavaScript, PHP, MySQL',
          link: 'https://github.com/Scythe3Fury/clearance-tracker',
          description: 'Built an online student clearance status dashboard reducing manual queue inquiries across 5 campus departments.'
        },
        {
          title: 'Barangay Health Inventory App',
          tech: 'JavaScript, LocalStorage, Responsive CSS',
          link: '',
          description: 'Designed an offline-capable medicine inventory and expiry alert tracker for a local community clinic.'
        }
      ],
      experience: [
        {
          role: 'Web Development Committee Lead',
          company: 'CvSU IT Society',
          period: '2025 – 2026',
          description: 'Organized peer coding workshops on responsive CSS, JavaScript fundamentals, and Git workflows for 60+ junior students.'
        }
      ]
    },
    {
      name: 'Dan Patrick Aries Nava',
      title: 'Bachelor of Science in Computer Science · Cavite State University',
      email: 'dan.nava@cvsu.edu.ph',
      phone: '+63 918 555 0231',
      location: 'Trece Martires, Cavite, Philippines',
      link: 'https://github.com/Reysrick',
      availability: 'Open to Internship & Part-Time',
      summary: 'Bachelor of Science in Computer Science student focused on back-end systems, database architecture, and clean API integrations. Ready to bring reliable problem-solving and teamwork to an OJT engineering team.',
      skills: 'JavaScript, Node.js, Python, SQL, PHP, HTML5, CSS3, Git, Problem Solving',
      projects: [
        {
          title: 'Campus Shuttle Live-ETA Monitor',
          tech: 'JavaScript, Node.js, Leaflet, CSS3',
          link: 'https://github.com/danpatricknava/shuttle-eta',
          description: 'Created a real-time route and arrival estimator for CvSU commuters with mobile-first schedules.'
        },
        {
          title: 'Student Org Finance Ledger',
          tech: 'PHP, MySQL, Bootstrap',
          link: '',
          description: 'Automated semester budget tracking and receipt archiving for recognized campus student organizations.'
        }
      ],
      experience: [
        {
          role: 'Systems & Backend Contributor',
          company: 'CvSU Code Guild',
          period: '2025 – 2026',
          description: 'Maintained student portal utilities and led code reviews for freshman capstone teams.'
        }
      ]
    },
    {
      name: 'Arren Daelle De Guzman',
      title: 'Bachelor of Science in Computer Science · Cavite State University',
      email: 'arren.deguzman@cvsu.edu.ph',
      phone: '+63 919 555 0374',
      location: 'Dasmariñas, Cavite, Philippines',
      link: 'https://github.com/dzeuuu-boop',
      availability: 'Graduating Student · Open to Work',
      summary: 'Detail-oriented Bachelor of Science in Computer Science student specializing in front-end engineering, interactive animations, and design systems. Eager to build polished, user-friendly interfaces during OJT.',
      skills: 'HTML5, CSS3, JavaScript, React, Figma, UI/UX Design, Responsive Web, Git',
      projects: [
        {
          title: 'CvSU Interactive Event Hub',
          tech: 'HTML5, Modern CSS, JavaScript',
          link: 'https://github.com/dzeuuu-boop/cvsu-event-hub',
          description: 'Designed an animated campus event calendar with instant filtering, QR passes, and dark mode support.'
        },
        {
          title: 'OJT Resume & Portfolio Kit',
          tech: 'JavaScript, Canvas API, CSS Grid',
          link: '',
          description: 'Built interactive browser templates helping graduating seniors prepare print-ready technical portfolios.'
        }
      ],
      experience: [
        {
          role: 'UI/UX & Front-End Designer',
          company: 'CvSU Creative Dev Circle',
          period: '2025 – 2026',
          description: 'Crafted reusable interface components and accessibility checklists for student web projects.'
        }
      ]
    }
  ];

  let demoCursor = Math.floor(Math.random() * TEAM_DEMOS.length);
  function nextDemoProfile(advance = true) {
    const profile = TEAM_DEMOS[demoCursor % TEAM_DEMOS.length];
    if (advance) demoCursor = (demoCursor + 1) % TEAM_DEMOS.length;
    return profile;
  }

  const SAMPLE_DATA = (advance = true) => {
    const who = nextDemoProfile(advance);
    return {
      personal: {
        name: who.name,
        title: who.title,
        email: who.email,
        phone: who.phone,
        location: who.location,
        link: who.link,
        availability: who.availability,
        summary: who.summary,
        avatar: ''
      },
      skills: who.skills,
      projects: who.projects.map(p => Object.assign({}, p)),
      experience: who.experience.map(e => Object.assign({}, e)),
      education: [
        {
          school: 'Cavite State University – Main Campus',
          degree: 'BS in Computer Science',
          period: '2023 – 2027'
        }
      ],
      certificates: [
        { name: 'Responsive Web Design', issuer: 'freeCodeCamp', year: '2025', link: '' },
        { name: 'JavaScript Algorithms & Data Structures', issuer: 'freeCodeCamp', year: '2026', link: '' }
      ],
      achievements: [
        { title: 'Dean’s Lister (1st–3rd Year)', description: 'Maintained a GWA above 1.50 across six consecutive semesters.' },
        { title: '2nd Place – Campus Hackathon 2025', description: 'Collaborated on an interactive campus productivity prototype.' }
      ],
      theme: 'classic',
      accent: '#2e7d32'
    };
  };

  let session = store.get(KEY.session, null);
  const dataKey = () => KEY.data(session ? session.id : 'guest');
  function loadData() {
    const raw = store.get(dataKey(), {});
    const base = emptyData();
    const d = Object.assign(base, raw);
    d.personal = Object.assign(emptyData().personal, raw.personal || {});
    return d;
  }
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
    let h = 7; for (const c of salt + pw) h = (h * 31 + c.charCodeAt(0)) | 0;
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
    TABS.forEach(t => {
      $('#tab-' + t).hidden = t !== name;
      $(`.tab[data-tab="${t}"]`).setAttribute('aria-selected', String(t === name));
    });
    if (name === 'home') renderHeroMock();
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
    $('#menuWrap').hidden = !session;
    $('#guestSettingsBtn').hidden = !!session;
    $('#pointsPill').hidden = !session;
    $('#tabTemplates').hidden = false;
    moveInk();
  }

  const dlg = $('#authDialog');
  let authMode = 'login';
  let resetToken = null;
  function setErr(input, msg) {
    input.classList.toggle('invalid', !!msg);
    const s = (input.closest('.field') || input.parentElement).querySelector('.error'); if (s) s.textContent = msg || '';
  }

  function shakeEl(node) {
    if (!node) return;
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
  }

  function updatePwMeter(pwValue, meterEl, labelEl) {
    if (!meterEl || !labelEl) return;
    const bar = $('span', meterEl);
    if (!pwValue) { bar.style.width = '0%'; labelEl.textContent = 'Password strength'; return; }
    let score = 0;
    if (pwValue.length >= 8) score++;
    if (/[A-Z]/.test(pwValue) && /[a-z]/.test(pwValue)) score++;
    if (/[0-9]/.test(pwValue)) score++;
    if (/[^A-Za-z0-9]/.test(pwValue)) score++;
    const levels = [
      ['25%', '#ef5350', 'Weak'],
      ['50%', '#ffa726', 'Fair'],
      ['75%', '#66bb6a', 'Good'],
      ['100%', '#2e7d32', 'Strong']
    ];
    const [w, color, txt] = levels[Math.max(0, score - 1)];
    bar.style.width = w;
    bar.style.background = color;
    labelEl.textContent = txt;
  }

  function fitAuth() {
    const W = 500, H = 752;
    const k = Math.min(1, (window.innerHeight - 16) / H, (window.innerWidth - 16) / W);
    dlg.style.zoom = String(Math.max(.4, k));
  }
  window.addEventListener('resize', fitAuth);

  function openAuth(mode) {
    fitAuth();
    resetMorph();
    resetToken = null;
    setAuthMode(mode);
    $$('.eye').forEach(b => { b.previousElementSibling.type = 'password'; b.classList.remove('on'); });
    ['#authName', '#authEmail', '#authPass', '#authPass2', '#authResetCode'].forEach(s => { $(s).value = ''; setErr($(s), ''); });
    $('#demoResetHint').textContent = '';
    $('#authError').textContent = '';
    updatePwMeter('', $('#authPwMeter'), $('#authPwStrength'));
    dlg.showModal();
  }

  function playAuth(base = '0s') {
    const c = $('#authForm'); c.style.setProperty('--base', base);
    c.classList.remove('play'); void c.offsetWidth; c.classList.add('play');
  }

  function setAuthMode(mode, base) {
    authMode = mode;
    const reg = mode === 'register', rst = mode === 'reset', log = mode === 'login';
    if (reg) $('#authTitle').replaceChildren('Create ', el('em', { text: 'Account' }));
    else if (rst) $('#authTitle').replaceChildren('Reset ', el('em', { text: 'Password' }));
    else $('#authTitle').replaceChildren('Welcome ', el('em', { text: 'Back' }));

    $('#authSub').textContent = reg
      ? 'Join us today to build your portfolio'
      : (rst ? 'Verify your email and set a new password' : 'Enter your credentials to access your account');
    $('#authSubmitText').textContent = reg ? 'Create account' : (rst ? 'Reset password' : 'Login');
    $('#authSwitchText').textContent = reg ? 'Already have an account?' : (rst ? 'Remembered your password?' : "Don't have an account?");
    $('#authSwitch').textContent = (reg || rst) ? 'Login' : 'Sign Up';
    $('#authPassLabel').textContent = rst ? 'New Password' : 'Password';

    $('#authNameWrap').hidden = !reg;
    $('#authResetWrap').hidden = !rst;
    $('#authPass2Wrap').hidden = log;
    $('#authPwMeter').hidden = log;
    $('#authForgotRow').hidden = !log;

    $('#authForm').classList.toggle('is-login', log);
    $('#authForm').classList.toggle('is-reset', rst);
    $('#authPass').autocomplete = log ? 'current-password' : 'new-password';
    playAuth(base);
  }

  let morphBusy = false;
  const authShell = $('.auth-shell');
  function resetMorph() { authShell.classList.remove('morphing', 'body-hide'); morphBusy = false; }
  function switchAuth(next) {
    if (morphBusy) return; morphBusy = true;
    ['#authName', '#authEmail', '#authPass', '#authPass2', '#authResetCode'].forEach(s => setErr($(s), ''));
    $('#authError').textContent = '';
    const w = authShell.offsetWidth, h = authShell.offsetHeight, p = 37;
    authShell.style.setProperty('--tx', (w / 2 - p / 2 - 1) + 'px');
    authShell.style.setProperty('--ty', (h / 2 - p / 2 - 1) + 'px');
    authShell.classList.add('morphing', 'body-hide');
    setTimeout(() => { if (morphBusy) setAuthMode(next, '.62s'); }, 300);
    setTimeout(() => authShell.classList.remove('body-hide'), 900);
    setTimeout(() => { authShell.classList.remove('morphing'); morphBusy = false; }, 1600);
  }
  $('#authSwitch').addEventListener('click', () => switchAuth(authMode === 'login' ? 'register' : 'login'));
  $('#authForgotBtn').addEventListener('click', () => {
    resetToken = null;
    $('#demoResetHint').textContent = '';
    $('#authResetCode').value = '';
    switchAuth('reset');
  });

  $('#sendResetCodeBtn').addEventListener('click', () => {
    const emailEl = $('#authEmail');
    setErr(emailEl, '');
    const email = normEmail(emailEl.value);
    if (!isEmail(email)) { setErr(emailEl, 'Enter your registered email first.'); shakeEl(authShell); return; }
    const users = store.get(KEY.users, {});
    if (!users[email]) { setErr(emailEl, 'No local account found with that email.'); shakeEl(authShell); return; }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    resetToken = { email, code };
    $('#demoResetHint').textContent = `Demo code: ${code} (local verification)`;
    toast(`Demo reset code generated: ${code}`);
  });

  $('#authPass').addEventListener('input', e => {
    if (authMode !== 'login') updatePwMeter(e.target.value, $('#authPwMeter'), $('#authPwStrength'));
  });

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
  $$('.eye').forEach(b => b.addEventListener('click', () => {
    const i = b.previousElementSibling, show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    b.classList.toggle('on', show); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }));
  $('#authClose').addEventListener('click', () => dlg.close());
  $('#authGuest').addEventListener('click', () => { dlg.close(); go('build'); toast('Continuing as guest.'); });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#authName'), email = $('#authEmail'), pw = $('#authPass'), pw2 = $('#authPass2'), codeEl = $('#authResetCode');
    [name, email, pw, pw2, codeEl].forEach(i => setErr(i, ''));
    $('#authError').textContent = '';
    let ok = true;
    const reg = authMode === 'register', rst = authMode === 'reset';
    if (reg && name.value.trim().length < 2) { setErr(name, 'Enter your name.'); ok = false; }
    if (!isEmail(email.value.trim())) { setErr(email, 'Enter a valid email.'); ok = false; }
    if (rst) {
      if (!resetToken || resetToken.email !== normEmail(email.value)) {
        setErr(codeEl, 'Click "Send code" for this email first.'); ok = false;
      } else if (codeEl.value.trim() !== resetToken.code) {
        setErr(codeEl, 'Verification code does not match.'); ok = false;
      }
    }
    if (reg || rst ? pw.value.length < 8 : !pw.value) { setErr(pw, (reg || rst) ? 'Use at least 8 characters.' : 'Enter your password.'); ok = false; }
    if ((reg || rst) && pw2.value !== pw.value) { setErr(pw2, 'Passwords do not match.'); ok = false; }
    if (!ok) { shakeEl(authShell); return; }
    try {
      if (reg) {
        await register(name.value, email.value, pw.value);
        dlg.close(); refreshAll(); toast('Account created. Welcome!');
      } else if (rst) {
        const users = store.get(KEY.users, {}), key = normEmail(email.value);
        if (!users[key]) throw new Error('Account not found.');
        users[key].salt = randomSalt();
        users[key].hash = await hashPw(pw.value, users[key].salt);
        store.set(KEY.users, users);
        session = { id: users[key].id, name: users[key].name };
        store.set(KEY.session, session);
        resetToken = null;
        dlg.close(); refreshAll(); toast('Password reset! You are now signed in.');
      } else {
        await login(email.value, pw.value);
        dlg.close(); refreshAll(); toast('Welcome back!');
      }
    } catch (err) { $('#authError').textContent = err.message; shakeEl(authShell); }
  });
  $('#bannerRegister').addEventListener('click', () => openAuth('register'));
  $('#tplRegisterBtn').addEventListener('click', () => openAuth('register'));

  /* ==================== HOME INTERACTIVE HERO MOCKUP & SAMPLE LOADER ==================== */
  function getInitials(name) {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return ((parts[0][0] || '') + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function renderHeroMock(advance = true) {
    const d = loadData();
    const hasUser = Boolean(d.personal.name);
    const demo = hasUser ? null : nextDemoProfile(advance);
    const name = hasUser ? d.personal.name : demo.name;
    const role = hasUser ? (d.personal.title || 'Bachelor of Science in Computer Science · CvSU') : demo.title.replace('Cavite State University', 'CvSU');
    const chips = hasUser && d.skills
      ? d.skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4)
      : (demo ? demo.skills.split(',').map(s => s.trim()).slice(0, 4) : ['HTML5', 'CSS3', 'JavaScript', 'UI/UX']);
    const proj = (hasUser && d.projects && d.projects[0] && d.projects[0].title)
      ? d.projects[0].title
      : (demo ? demo.projects[0].title : 'CvSU Smart Clearance Portal');
    const status = hasUser ? (d.personal.availability || 'Available for OJT') : demo.availability;

    $('#mockAvatar').textContent = getInitials(name);
    $('#mockName').textContent = name;
    $('#mockRole').textContent = role;
    $('#mockProj').textContent = proj;
    const statusEl = $('.mock-status');
    if (statusEl) statusEl.textContent = status;
    $('#mockChips').replaceChildren(...chips.map(c => el('span', { text: c })));
  }

  setInterval(() => {
    const home = $('#tab-home');
    if (!home || home.hidden || document.hidden) return;
    if (!loadData().personal.name) renderHeroMock(true);
  }, 4500);

  $$('.mock-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.mock-pill').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      $('#heroMock').dataset.mockTheme = btn.dataset.mtheme;
    });
  });

  function loadSamplePortfolio(targetTab) {
    const cur = loadData();
    const hasContent = cur.personal.name || cur.projects.length || cur.skills;
    if (hasContent && !confirm('Replace your current form fields with a sample CvSU student portfolio?')) return;
    const sample = SAMPLE_DATA();
    fillForm(sample);
    saveData(collect());
    updateReadiness();
    renderHeroMock();
    if (FX.confetti) FX.confetti($('#trySampleBtn'), sample.accent);
    toast('Sample CvSU portfolio loaded!');
    if (targetTab) go(targetTab);
  }
  $('#trySampleBtn').addEventListener('click', () => loadSamplePortfolio('portfolio'));
  $('#sampleBtn').addEventListener('click', () => loadSamplePortfolio());

  /* ==================== BUILD TAB: AVATAR, SKILLS, REPEATERS, READINESS ==================== */
  let currentAvatar = '';

  function syncAvatarUI() {
    const img = $('#avatarImg');
    const initials = $('#avatarInitials');
    const clearBtn = $('#avatarClear');
    initials.textContent = getInitials($('[data-p="name"]').value);
    if (currentAvatar) {
      img.src = currentAvatar;
      img.hidden = false;
      initials.hidden = true;
      clearBtn.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
      initials.hidden = false;
      clearBtn.hidden = true;
    }
  }

  $('#avatarInput').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      currentAvatar = FX.compressAvatar ? await FX.compressAvatar(f, 256) : '';
      syncAvatarUI();
      queueSave();
      toast('Profile photo updated.');
    } catch (err) {
      toast(err.message || 'Could not process image.');
    }
    e.target.value = '';
  });

  $('#avatarClear').addEventListener('click', () => {
    currentAvatar = '';
    syncAvatarUI();
    queueSave();
    toast('Profile photo removed.');
  });

  function syncSummaryCount() {
    const ta = $('[data-p="summary"]');
    const len = ta.value.length;
    const badge = $('#summaryCount');
    badge.textContent = `${len} / 600`;
    badge.classList.toggle('is-near', len >= 540);
  }
  $('[data-p="summary"]').addEventListener('input', syncSummaryCount);
  $('[data-p="name"]').addEventListener('input', syncAvatarUI);

  function parseSkills(str) {
    const seen = new Set();
    return (str || '').split(',').map(s => s.trim()).filter(s => {
      if (!s) return false;
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  function renderSkillTags() {
    const list = parseSkills($('#skills').value);
    const box = $('#skillTags');
    box.replaceChildren(...list.map(sk => {
      const rm = el('button', { type: 'button', 'aria-label': `Remove ${sk}`, text: '×' });
      rm.addEventListener('click', () => {
        const next = list.filter(x => x.toLowerCase() !== sk.toLowerCase());
        $('#skills').value = next.join(', ');
        renderSkillTags();
        queueSave();
      });
      return el('span', { class: 'skill-chip' }, [el('span', { text: sk }), rm]);
    }));
  }

  function addSkillToken(raw) {
    const clean = (raw || '').trim().replace(/,/g, '');
    if (!clean) return;
    const list = parseSkills($('#skills').value);
    if (list.some(s => s.toLowerCase() === clean.toLowerCase())) {
      toast(`"${clean}" is already listed.`);
      return;
    }
    list.push(clean);
    $('#skills').value = list.join(', ');
    renderSkillTags();
    queueSave();
  }

  function buildSkillSuggestions() {
    const host = $('#skillSuggestions');
    host.replaceChildren(el('span', { class: 'hint', text: 'Quick add:' }), ...SKILL_SUGGESTIONS.map(sk => {
      const b = el('button', { type: 'button', class: 'skill-sugg-btn', text: '+ ' + sk });
      b.addEventListener('click', () => addSkillToken(sk));
      return b;
    }));
  }

  $('#skillAddBtn').addEventListener('click', () => {
    const inp = $('#skillTagInput');
    addSkillToken(inp.value);
    inp.value = '';
    inp.focus();
  });
  $('#skillTagInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkillToken(e.target.value);
      e.target.value = '';
    }
  });
  $('#skills').addEventListener('input', renderSkillTags);

  function fieldNode(def, value) {
    const input = def.area
      ? el('textarea', { rows: 3, maxlength: 400 })
      : el('input', { type: def.type === 'url' ? 'url' : 'text', maxlength: 200 });
    input.dataset.k = def.k; input.value = value || '';
    if (def.req) input.dataset.req = '1';
    input.dataset.label = def.l;
    return el('label', { class: 'field' }, [el('span', { text: def.l + (def.req ? ' *' : '') }), input, el('small', { class: 'error' })]);
  }

  function updateRepCounts() {
    for (const g of Object.keys(REPEATERS)) {
      const btn = $(`.rep-tab[data-rep="${g}"]`);
      if (!btn) continue;
      const count = $$(`#rep-${g} .item`).length;
      let badge = $('.rep-count', btn);
      if (count > 0) {
        if (!badge) { badge = el('span', { class: 'rep-count' }); btn.append(badge); }
        badge.textContent = count;
      } else if (badge) {
        badge.remove();
      }
    }
  }

  function addItem(group, values = {}) {
    const cfg = REPEATERS[group], list = $(`#rep-${group} .items`);
    const item = el('div', { class: 'item' });
    const up = el('button', { type: 'button', class: 'btn icon-mini', title: 'Move up', 'aria-label': 'Move item up', text: '↑' });
    const dn = el('button', { type: 'button', class: 'btn icon-mini', title: 'Move down', 'aria-label': 'Move item down', text: '↓' });
    const rm = el('button', { type: 'button', class: 'btn small danger', text: 'Remove' });
    up.addEventListener('click', () => {
      if (item.previousElementSibling) { item.previousElementSibling.before(item); renumber(group); queueSave(); }
    });
    dn.addEventListener('click', () => {
      if (item.nextElementSibling) { item.nextElementSibling.after(item); renumber(group); queueSave(); }
    });
    rm.addEventListener('click', () => { item.remove(); renumber(group); updateRepCounts(); queueSave(); });
    const head = el('div', { class: 'item-head' }, [
      el('span', { class: 'item-title', text: cfg.one }),
      el('div', { class: 'item-actions' }, [up, dn, rm])
    ]);
    item.append(head, ...cfg.fields.map(f => fieldNode(f, values[f.k])));
    list.append(item); renumber(group); updateRepCounts();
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
    currentAvatar = d.personal.avatar || '';
    syncAvatarUI();
    syncSummaryCount();
    $('#skills').value = d.skills || '';
    renderSkillTags();
    for (const g of Object.keys(REPEATERS)) {
      $(`#rep-${g} .items`).replaceChildren();
      (d[g] || []).forEach(v => addItem(g, v));
    }
    updateRepCounts();
    const r = $(`input[name="theme"][value="${d.theme}"]`) || $('input[name="theme"]');
    r.checked = true; $('#accent').value = d.accent || '#2e7d32';
    updateReadiness(d);
  }

  function collect() {
    const d = emptyData();
    $$('[data-p]').forEach(i => { d.personal[i.dataset.p] = i.value.trim(); });
    d.personal.avatar = currentAvatar;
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

  const READINESS_CHECKS = [
    { label: 'Name & Email', test: d => !!(d.personal.name && d.personal.email), focus: '[data-p="name"]' },
    { label: 'Course / Title', test: d => !!d.personal.title, focus: '[data-p="title"]' },
    { label: 'About Me (40+)', test: d => d.personal.summary.length >= 40, focus: '[data-p="summary"]' },
    { label: '3+ Skills', test: d => parseSkills(d.skills).length >= 3, focus: '#skillTagInput' },
    { label: 'Project', test: d => d.projects.some(x => x.title), rep: 'projects' },
    { label: 'Education', test: d => d.education.some(x => x.school), rep: 'education' },
    { label: 'OJT Status', test: d => !!d.personal.availability, focus: '#availabilitySelect' },
    { label: 'Photo or Link', test: d => !!(d.personal.avatar || d.personal.link), focus: '[data-p="link"]' }
  ];

  function updateReadiness(data) {
    const d = data || collect();
    let passed = 0;
    const chips = READINESS_CHECKS.map(chk => {
      const ok = chk.test(d);
      if (ok) passed++;
      const btn = el('button', { type: 'button', class: 'r-chip' + (ok ? ' is-done' : ''), text: (ok ? '✓ ' : '+ ') + chk.label });
      btn.addEventListener('click', () => {
        if (chk.rep) {
          showRepTab(chk.rep);
          const sec = $('#rep-' + chk.rep);
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (chk.focus) {
          const target = $(chk.focus);
          if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.focus(); }
        }
      });
      return btn;
    });
    const pct = Math.round((passed / READINESS_CHECKS.length) * 100);
    $('#readinessPct').textContent = pct + '%';
    $('#readinessFill').style.width = pct + '%';
    $('#readinessTrack').setAttribute('aria-valuenow', String(pct));
    $('#readinessHint').textContent = pct === 100
      ? 'OJT Ready! Your portfolio covers every key section.'
      : `${passed} of ${READINESS_CHECKS.length} recommended sections complete`;
    $('#readinessChips').replaceChildren(...chips);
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
      if (grp) showRepTab(grp.id.slice(4));
      first.focus();
    }
    return ok;
  }

  let saveTimer;
  function queueSave() {
    $('#saveStatus').textContent = 'Saving…';
    const snapshot = collect();
    updateReadiness(snapshot);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      $('#saveStatus').textContent = saveData(collect()) ? 'All changes saved' : 'Could not save (storage full or blocked)';
    }, 350);
  }
  $('#buildForm').addEventListener('input', queueSave);
  $('#buildForm').addEventListener('change', queueSave);

  $('#buildForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { toast('Please fix the highlighted fields.'); return; }
    const d = collect();
    saveData(d);
    if (FX.confetti) FX.confetti($('button[type="submit"]', $('#buildForm')), d.accent);
    go('portfolio'); toast('Portfolio saved.');
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !$('#tab-build').hidden) {
      e.preventDefault();
      saveData(collect());
      $('#saveStatus').textContent = 'All changes saved';
      toast('Draft saved.');
    }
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

  /* ==================== PORTFOLIO RENDERING, LIVE STYLE BAR & EXPORTS ==================== */
  function renderPortfolioInto(view, d, tplId, allowEmptyPlaceholder = true) {
    const p = d.personal;
    view.replaceChildren();
    view.dataset.theme = THEMES.some(t => t.id === d.theme) ? d.theme : 'classic';
    view.dataset.tpl = tplId || 'standard';
    view.style.setProperty('--p-accent', /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : '#2e7d32');

    if (!p.name) {
      if (!allowEmptyPlaceholder) return false;
      view.append(el('div', { class: 'pf-empty' }, [
        el('h3', { text: 'Your portfolio is empty' }),
        el('p', { text: 'Fill out the form in the Build tab—or try our sample student portfolio to preview right away.' }),
        el('div', { class: 'row', style: 'justify-content:center;margin-top:12px' }, [
          el('button', { class: 'btn primary no-print', type: 'button', text: 'Go to Build', 'data-go': 'build' }),
          el('button', { class: 'btn no-print', type: 'button', text: 'Try sample portfolio', id: 'emptySampleBtn' })
        ])]));
      const sb = $('#emptySampleBtn', view);
      if (sb) sb.addEventListener('click', () => loadSamplePortfolio('portfolio'));
      return false;
    }

    const contact = el('div', { class: 'pf-contact' });
    if (p.email) contact.append(el('a', { href: 'mailto:' + p.email, text: p.email }));
    if (p.phone) contact.append(el('span', { text: p.phone }));
    if (p.location) contact.append(el('span', { text: p.location }));
    if (p.link && isUrl(p.link)) contact.append(el('a', { href: p.link, target: '_blank', rel: 'noopener noreferrer', text: p.link.replace(/^https?:\/\//, '') }));

    const headInfo = el('div', { class: 'pf-head-info' }, [
      p.availability ? el('span', { class: 'pf-badge', text: p.availability }) : null,
      el('h2', { text: p.name }),
      p.title ? el('p', { class: 'pf-title', text: p.title }) : null,
      contact
    ]);
    const headKids = [];
    if (p.avatar) headKids.push(el('img', { class: 'pf-avatar', src: p.avatar, alt: p.name }));
    headKids.push(headInfo);
    view.append(el('header', { class: 'pf-head' }, headKids));

    const body = el('div', { class: 'pf-body' });
    const sec = (title, node, wide = false) => {
      const s = el('section', { class: 'pf-sec' + (wide ? ' is-wide' : '') }, [el('h3', { text: title }), node]);
      body.append(s);
    };
    const meta = parts => el('div', { class: 'pf-meta', text: parts.filter(Boolean).join(' · ') });
    const lnk = u => u && isUrl(u) ? el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u.replace(/^https?:\/\//, '') }) : null;
    const list = (arr, fn) => el('div', {}, arr.map(fn));

    if (p.summary) sec('About me', el('p', { text: p.summary }), true);
    const skills = parseSkills(d.skills);
    if (skills.length) sec('Skills', el('div', { class: 'chips' }, skills.map(s => el('span', { class: 'chip', text: s }))), true);
    if (d.projects.length) sec('Projects', list(d.projects, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.title }), meta([x.tech]), x.description ? el('p', { text: x.description }) : null, lnk(x.link)])));
    if (d.experience.length) sec('Experience', list(d.experience, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.role }), meta([x.company, x.period]), x.description ? el('p', { text: x.description }) : null])));
    if (d.education.length) sec('Education', list(d.education, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.school }), meta([x.degree, x.period])])));
    if (d.certificates.length) sec('Certificates', list(d.certificates, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.name }), meta([x.issuer, x.year]), lnk(x.link)])));
    if (d.achievements.length) sec('Achievements', list(d.achievements, x => el('div', { class: 'pf-item' }, [el('h4', { text: x.title }), x.description ? el('p', { text: x.description }) : null])));
    view.append(body);
    return true;
  }

  function renderPortfolioStyleBar(d) {
    const pills = $('#pfThemePills');
    pills.replaceChildren(...THEMES.map(t => {
      const btn = el('button', {
        type: 'button',
        class: 'pf-pill' + (d.theme === t.id ? ' is-active' : ''),
        'data-pftheme': t.id
      }, [el('i', { style: `background:${t.color}` }), el('span', { text: t.name })]);
      btn.addEventListener('click', () => {
        const cur = loadData();
        cur.theme = t.id;
        saveData(cur);
        fillForm(cur);
        renderPortfolio();
      });
      return btn;
    }));

    const sel = $('#pfTplSelect');
    const pts = session ? getPts() : { owned: ['standard'], active: 'standard' };
    sel.replaceChildren(...TEMPLATES.map(t => {
      const owned = pts.owned.includes(t.id);
      return el('option', {
        value: t.id,
        selected: pts.active === t.id,
        disabled: !owned,
        text: owned ? t.name : `${t.name} (Locked · ${t.cost} pts)`
      });
    }));

    $('#pfAccentInput').value = /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : '#2e7d32';
  }

  $('#pfTplSelect').addEventListener('change', e => {
    if (!session) return;
    const p = getPts();
    if (!p.owned.includes(e.target.value)) return;
    p.active = e.target.value;
    setPts(p);
    renderPortfolio();
    toast('Template switched.');
  });

  $('#pfAccentInput').addEventListener('input', e => {
    const d = loadData();
    d.accent = e.target.value;
    saveData(d);
    $('#accent').value = d.accent;
    $('#portfolioView').style.setProperty('--p-accent', d.accent);
  });

  function renderPortfolio() {
    const d = loadData(), view = $('#portfolioView');
    const tpl = session ? getPts().active : 'standard';
    renderPortfolioStyleBar(d);
    renderPortfolioInto(view, d, tpl, true);
  }

  function portfolioToPlainText(d) {
    const p = d.personal;
    const lines = [p.name, p.title, p.availability, [p.email, p.phone, p.location, p.link].filter(Boolean).join(' | ')].filter(Boolean);
    if (p.summary) lines.push('', 'ABOUT ME', p.summary);
    const sk = parseSkills(d.skills);
    if (sk.length) lines.push('', 'SKILLS', sk.join(', '));
    if (d.projects.length) lines.push('', 'PROJECTS', ...d.projects.map(x => `• ${x.title}${x.tech ? ' (' + x.tech + ')' : ''}${x.description ? ': ' + x.description : ''}${x.link ? ' — ' + x.link : ''}`));
    if (d.experience.length) lines.push('', 'EXPERIENCE', ...d.experience.map(x => `• ${x.role}${x.company ? ' at ' + x.company : ''}${x.period ? ' [' + x.period + ']' : ''}${x.description ? ': ' + x.description : ''}`));
    if (d.education.length) lines.push('', 'EDUCATION', ...d.education.map(x => `• ${x.school}${x.degree ? ' — ' + x.degree : ''}${x.period ? ' (' + x.period + ')' : ''}`));
    if (d.certificates.length) lines.push('', 'CERTIFICATES', ...d.certificates.map(x => `• ${x.name}${x.issuer ? ' — ' + x.issuer : ''}${x.year ? ' (' + x.year + ')' : ''}`));
    if (d.achievements.length) lines.push('', 'ACHIEVEMENTS', ...d.achievements.map(x => `• ${x.title}${x.description ? ': ' + x.description : ''}`));
    return lines.join('\n');
  }

  async function copyResumeText() {
    const d = loadData();
    if (!d.personal.name) { toast('Add your name in Build first.'); return; }
    const txt = portfolioToPlainText(d);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(txt);
      else throw new Error('fallback');
    } catch {
      const ta = el('textarea', { style: 'position:fixed;opacity:0' });
      ta.value = txt; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    if (session) claimBonusMilestone('copy_resume');
    toast('Plain-text resume copied to clipboard!');
  }

  function exportStandaloneHtml() {
    const d = loadData();
    if (!d.personal.name) { toast('Add your details in Build before exporting.'); return; }
    const view = $('#portfolioView');
    const tpl = session ? getPts().active : 'standard';
    renderPortfolioInto(view, d, tpl, false);
    const html = FX.buildStandaloneHtml ? FX.buildStandaloneHtml(d, tpl, view.innerHTML) : '';
    if (!html) return;
    const slug = d.personal.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cvsu';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `${slug}-portfolio.html` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1200);
    if (session) claimBonusMilestone('export');
    toast('Standalone HTML portfolio downloaded!');
  }

  function buildVCard(p) {
    const parts = (p.name || 'CvSU Student').trim().split(/\s+/);
    const fn = p.name.trim();
    const last = parts.length > 1 ? parts[parts.length - 1] : '';
    const first = parts.slice(0, Math.max(1, parts.length - 1)).join(' ');
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${last};${first};;;`,
      `FN:${fn}`
    ];
    if (p.title) lines.push(`TITLE:${p.title}`);
    if (p.phone) lines.push(`TEL;TYPE=CELL:${p.phone}`);
    if (p.email) lines.push(`EMAIL:${p.email}`);
    if (p.location) lines.push(`ADR;TYPE=HOME:;;${p.location};;;;`);
    if (p.link && isUrl(p.link)) lines.push(`URL:${p.link}`);
    lines.push('END:VCARD');
    return lines.join('\n');
  }

  function openShareDialog() {
    const d = loadData();
    if (!d.personal.name) { toast('Add your name & email in Build first to generate a contact QR.'); return; }
    const vcard = buildVCard(d.personal);
    if (FX.QR && FX.QR.toCanvas) {
      FX.QR.toCanvas($('#qrCanvas'), vcard, { scale: 6, margin: 4, dark: '#112217', light: '#ffffff' });
    }
    if (session) claimBonusMilestone('share_qr');
    $('#shareDialog').showModal();
  }

  $('#printBtn').addEventListener('click', () => window.print());
  $('#exportHtmlBtn').addEventListener('click', exportStandaloneHtml);
  $('#shareHtmlBtn').addEventListener('click', exportStandaloneHtml);
  $('#copyTextBtn').addEventListener('click', copyResumeText);
  $('#shareCopyBtn').addEventListener('click', copyResumeText);
  $('#shareBtn').addEventListener('click', openShareDialog);
  $('#qrDownloadBtn').addEventListener('click', () => {
    const canvas = $('#qrCanvas');
    const a = el('a', { href: canvas.toDataURL('image/png'), download: 'cvsu-contact-qr.png' });
    document.body.append(a); a.click(); a.remove();
    toast('QR code downloaded as PNG.');
  });

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go);
    const t = e.target.closest('.tab'); if (t) go(t.dataset.tab);
  });

  function refreshAll() {
    renderAccount(); fillForm(loadData()); renderHeroMock();
    if (!$('#tab-portfolio').hidden) renderPortfolio();
    if (!$('#tab-templates').hidden) renderTemplates();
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
    else if (b.dataset.action === 'topup') openTopup();
    else logout();
  });
  $('#guestSettingsBtn').addEventListener('click', openSettings);

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  });
  ['#accountDialog', '#settingsDialog', '#topupDialog', '#shareDialog', '#tplPreviewDialog'].forEach(sel => {
    const d = $(sel);
    d.addEventListener('click', e => {
      if (e.target !== d) return;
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
    $('#accPass').value = ''; $('#accPass2').value = ''; $('#accPass3').value = '';
    ['#accName', '#accPass', '#accPass2', '#accPass3'].forEach(s => setErr($(s), ''));
    $$('#accountDialog .eye').forEach(b => { b.previousElementSibling.type = 'password'; b.classList.remove('on'); });
    $('#accPwMeter').hidden = true;
    updatePwMeter('', $('#accPwMeter'), $('#accPwStrength'));
    $('#accMeta').textContent = `${p.points} points · ${p.owned.length} of ${TEMPLATES.length} templates unlocked`;
    $('#accountDialog').showModal();
  }

  $('#accPass2').addEventListener('input', e => {
    const v = e.target.value;
    $('#accPwMeter').hidden = !v;
    updatePwMeter(v, $('#accPwMeter'), $('#accPwStrength'));
  });

  $('#accountForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#accName'), cur = $('#accPass'), nw = $('#accPass2'), nw2 = $('#accPass3');
    [name, cur, nw, nw2].forEach(i => setErr(i, ''));
    const changing = cur.value || nw.value || nw2.value;
    let ok = true;
    if (name.value.trim().length < 2) { setErr(name, 'Enter your name.'); ok = false; }
    if (changing) {
      if (!cur.value) { setErr(cur, 'Enter your current password.'); ok = false; }
      if (nw.value.length < 8) { setErr(nw, 'Use at least 8 characters.'); ok = false; }
      if (nw2.value !== nw.value) { setErr(nw2, 'New passwords do not match.'); ok = false; }
    }
    if (!ok) { shakeEl($('#accountDialog')); return; }
    const c = currentUser(); if (!c) return;
    if (changing) {
      if ((await hashPw(cur.value, c.u.salt)) !== c.u.hash) { setErr(cur, 'Current password is incorrect.'); shakeEl($('#accountDialog')); return; }
      c.u.salt = randomSalt(); c.u.hash = await hashPw(nw.value, c.u.salt);
    }
    c.u.name = name.value.trim();
    store.set(KEY.users, c.users);
    session.name = c.u.name; store.set(KEY.session, session);
    $('#accountDialog').close(); renderAccount(); toast('Account updated.');
  });

  const htmlEl = document.documentElement;
  let refreshParticles = () => {};

  function syncMode() {
    $$('.mode-btn[data-set]').forEach(b => b.setAttribute('aria-pressed', String(htmlEl.dataset.mode === b.dataset.set)));
    const prefs = FX.getPrefs ? FX.getPrefs() : { particles: true, motion: 'full' };
    $$('.pref-btn').forEach(b => {
      const val = b.dataset.pref === 'particles' ? (prefs.particles ? 'on' : 'off') : prefs.motion;
      b.setAttribute('aria-pressed', String(val === b.dataset.val));
    });
    $('#settingsDangerZone').hidden = !session;
  }

  function openSettings() {
    syncMode();
    $('#settingsDialog').showModal();
  }

  function openTopup() {
    renderWallet();
    $('#topupDialog').showModal();
  }
  $$('.mode-btn[data-set]').forEach(b => b.addEventListener('click', () => {
    if (htmlEl.dataset.mode !== b.dataset.set) $('#themeToggle').click();
    syncMode();
  }));
  $$('.pref-btn').forEach(b => b.addEventListener('click', () => {
    if (!FX.setPrefs) return;
    if (b.dataset.pref === 'particles') FX.setPrefs({ particles: b.dataset.val === 'on' });
    else FX.setPrefs({ motion: b.dataset.val });
    refreshParticles();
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

  /* ==================== TEMPLATES, GAMIFICATION, SPIN & TOP-UP ==================== */
  const pointsKey = id => 'folio_points_' + id;
  const WELCOME_PTS = 5, DAILY_PTS = 5;
  const SPIN_PRIZES = [3, 8, 5, 15, 4, 10];
  const PROMO_CODES = { CVSU2026: 10, OJTREADY: 8, FOLIO10: 10, HORNETS: 15 };

  const TEMPLATES = [
    { id: 'standard',  name: 'Standard',      cost: 0,  desc: 'The clean, crisp default layout.' },
    { id: 'minimal',   name: 'Minimal',       cost: 10, desc: 'Light header, serif text, and generous white space.' },
    { id: 'columns',   name: 'Two-Column',    cost: 25, desc: 'Sections flow into two balanced columns to fit more on one page.' },
    { id: 'bento',     name: 'Bento Grid',    cost: 35, desc: 'Modern modular card grid with clean surface tiles.' },
    { id: 'executive', name: 'Executive',     cost: 40, desc: 'Centered dark header and a formal serif presentation.' },
    { id: 'bold',      name: 'Bold',          cost: 50, desc: 'High-impact gradient header and pill-style section headings.' },
    { id: 'terminal',  name: 'Tech Terminal', cost: 60, desc: 'Developer-inspired monospace aesthetic with code accents.' }
  ];

  const MILESTONES = [
    { id: 'basics',     pts: 2, label: 'Add your name and email',            test: d => d.personal.name && d.personal.email },
    { id: 'about',      pts: 2, label: 'Write an About me (40+ characters)', test: d => d.personal.summary.length >= 40 },
    { id: 'skills',     pts: 2, label: 'List at least 3 skills',             test: d => parseSkills(d.skills).length >= 3 },
    { id: 'project',    pts: 2, label: 'Add a project',                      test: d => d.projects.some(x => x.title) },
    { id: 'multi_proj', pts: 3, label: 'Add 2 or more projects',             test: d => d.projects.filter(x => x.title).length >= 2 },
    { id: 'exp',        pts: 2, label: 'Add experience',                     test: d => d.experience.some(x => x.role) },
    { id: 'edu',        pts: 2, label: 'Add education',                      test: d => d.education.some(x => x.school) },
    { id: 'cert',       pts: 2, label: 'Add a certificate',                  test: d => d.certificates.some(x => x.name) },
    { id: 'ach',        pts: 2, label: 'Add an achievement',                 test: d => d.achievements.some(x => x.title) },
    { id: 'photo',      pts: 2, label: 'Upload a profile photo',             test: d => !!d.personal.avatar },
    { id: 'ojt',        pts: 2, label: 'Set your OJT availability status',   test: d => !!d.personal.availability }
  ];
  const ACTION_MILESTONES = [
    { id: 'export',      pts: 3, label: 'Export your portfolio as standalone HTML' },
    { id: 'share_qr',    pts: 3, label: 'Generate your contact vCard QR code' },
    { id: 'copy_resume', pts: 2, label: 'Copy plain-text resume to clipboard' }
  ];

  function getPts() {
    if (!session) return { points: 0, owned: ['standard'], active: 'standard', claimed: [], lastDaily: '', lastSpin: '', promos: [], history: [] };
    return Object.assign({ points: 0, owned: ['standard'], active: 'standard', claimed: [], lastDaily: '', lastSpin: '', promos: [], history: [] },
      store.get(pointsKey(session.id), {}));
  }

  function setPts(p) {
    if (!session) return;
    store.set(pointsKey(session.id), p);
    renderPoints();
  }

  function renderPoints() {
    if (!session) return;
    countTo($('#pointsVal'), getPts().points, true);
    if (!$('#tab-templates').hidden) renderTemplates();
    if ($('#topupDialog').open) renderWallet();
  }

  let selectedTopupPts = 20;
  let selectedPayMethod = 'GCash';
  let wheelDeg = 0;
  let spinBusy = false;

  function renderWallet() {
    $('#walletGuestMsg').hidden = !!session;
    $('#walletBody').hidden = !session;
    if (!session) return;

    const p = getPts();
    const today = new Date().toLocaleDateString('en-CA');
    $('#walletPtsVal').textContent = p.points;

    const spunToday = p.lastSpin === today;
    $('#spinBtn').disabled = spunToday || spinBusy;
    $('#spinBtn').textContent = spunToday ? 'Come back tomorrow' : 'Spin Now ★';
    $('#spinStatus').textContent = spunToday ? 'Already done today' : '1 free spin available today!';

    const hist = p.history || [];
    $('#topupHistory').replaceChildren(
      hist.length
        ? el('div', {}, [
            el('strong', { text: 'Recent Wallet Activity' }),
            el('ul', {}, hist.slice(0, 5).map(h => el('li', {}, [el('span', { text: h.label }), el('b', { text: `+${h.pts} pts` })])))
          ])
        : el('span', { class: 'hint', text: 'No top-up or bonus history yet.' })
    );
  }

  function redeemPromo(rawCode, anchorEl) {
    if (!session) { openAuth('register'); return false; }
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) { toast('Enter a promo code first.'); return false; }
    const reward = PROMO_CODES[code];
    if (!reward) { toast('Invalid promo code. Try CVSU2026, OJTREADY, or FOLIO10.'); return false; }
    const p = getPts();
    if (p.promos.includes(code)) { toast(`Code ${code} was already redeemed on this account.`); return false; }
    p.promos.push(code);
    p.points += reward;
    p.history.unshift({ label: `Promo: ${code}`, pts: reward, date: new Date().toLocaleDateString('en-CA') });
    setPts(p);
    if (FX.confetti) FX.confetti(anchorEl);
    toast(`+${reward} points · Promo code ${code} redeemed!`);
    return true;
  }

  $('#settingsPromoBtn').addEventListener('click', () => {
    if (redeemPromo($('#settingsPromoInput').value, $('#settingsPromoBtn'))) $('#settingsPromoInput').value = '';
  });
  $('#tplPromoBtn').addEventListener('click', () => {
    if (redeemPromo($('#tplPromoInput').value, $('#tplPromoBtn'))) $('#tplPromoInput').value = '';
  });
  $('#openTopupFromTpl').addEventListener('click', openTopup);
  $('#tplSpinShortcut').addEventListener('click', openTopup);
  $('#walletLoginBtn').addEventListener('click', () => { $('#topupDialog').close(); openAuth('login'); });
  $('#walletGoTemplates').addEventListener('click', () => { $('#topupDialog').close(); go('templates'); });

  $('#spinBtn').addEventListener('click', () => {
    if (!session || spinBusy) return;
    const p = getPts(), today = new Date().toLocaleDateString('en-CA');
    if (p.lastSpin === today) { toast('You already used today’s spin!'); return; }
    spinBusy = true;
    $('#spinBtn').disabled = true;
    const idx = Math.floor(Math.random() * SPIN_PRIZES.length);
    const prize = SPIN_PRIZES[idx];
    const targetMod = (360 - (idx * 60 + 30)) % 360;
    const delta = ((targetMod - (wheelDeg % 360)) + 360) % 360;
    wheelDeg += 1440 + delta;
    $('#spinWheel').style.transform = `rotate(${wheelDeg}deg)`;

    setTimeout(() => {
      spinBusy = false;
      const cur = getPts();
      cur.lastSpin = today;
      cur.points += prize;
      cur.history.unshift({ label: 'Daily Lucky Spin', pts: prize, date: today });
      setPts(cur);
      if (FX.confetti) FX.confetti($('#spinWheel'));
      toast(`🎉 Won +${prize} points from Daily Spin!`);
    }, 3250);
  });

  function updateTopupButton() {
    $('#topupSubmitBtn').textContent = `Recharge +${selectedTopupPts} pts via ${selectedPayMethod} (Demo)`;
  }

  $$('.pack-card').forEach(card => card.addEventListener('click', () => {
    $$('.pack-card').forEach(c => c.classList.remove('is-selected'));
    card.classList.add('is-selected');
    $('#customTopupPts').value = '';
    selectedTopupPts = parseInt(card.dataset.pts, 10) || 20;
    updateTopupButton();
  }));

  $('#customTopupPts').addEventListener('input', e => {
    const v = parseInt(e.target.value, 10);
    if (v >= 5 && v <= 500) {
      $$('.pack-card').forEach(c => c.classList.remove('is-selected'));
      selectedTopupPts = v;
      updateTopupButton();
    }
  });

  $$('.pay-pill').forEach(pill => pill.addEventListener('click', () => {
    $$('.pay-pill').forEach(x => x.classList.remove('is-active'));
    pill.classList.add('is-active');
    selectedPayMethod = pill.dataset.method;
    updateTopupButton();
  }));

  $('#topupSubmitBtn').addEventListener('click', () => {
    if (!session) { openAuth('login'); return; }
    const customVal = $('#customTopupPts').value.trim();
    if (customVal) {
      const n = parseInt(customVal, 10);
      if (isNaN(n) || n < 5 || n > 500) { toast('Custom top-up must be between 5 and 500 points.'); return; }
      selectedTopupPts = n;
    }
    const btn = $('#topupSubmitBtn');
    btn.disabled = true;
    btn.textContent = `Processing ${selectedPayMethod} recharge…`;
    setTimeout(() => {
      const p = getPts();
      p.points += selectedTopupPts;
      p.history.unshift({ label: `Top-up (${selectedPayMethod})`, pts: selectedTopupPts, date: new Date().toLocaleDateString('en-CA') });
      setPts(p);
      btn.disabled = false;
      updateTopupButton();
      if (FX.confetti) FX.confetti(btn);
      toast(`+${selectedTopupPts} points recharged via ${selectedPayMethod} (Demo)!`);
    }, 650);
  });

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
    if (msg) { setPts(p); setTimeout(() => toast(msg), 1200); } else renderPoints();
  }

  function claimBonusMilestone(id) {
    if (!session) return;
    const m = ACTION_MILESTONES.find(x => x.id === id);
    if (!m) return;
    const p = getPts();
    if (p.claimed.includes(id)) return;
    p.claimed.push(id); p.points += m.pts;
    setPts(p);
    toast(`+${m.pts} points · ${m.label}!`);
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
    if (FX.confetti) FX.confetti($('#pointsPill'));
    toast(`+${total} points · ${done.length > 1 ? done.length + ' milestones reached' : 'Milestone: ' + done[0].label}`);
  }

  function renderEarnList() {
    const p = getPts();
    const rows = [
      ['welcome', WELCOME_PTS, 'Create your account'],
      ...MILESTONES.map(m => [m.id, m.pts, m.label]),
      ...ACTION_MILESTONES.map(m => [m.id, m.pts, m.label]),
      ['', DAILY_PTS, 'Log in on a new day (every day)']
    ];
    $('#earnList').replaceChildren(...rows.map(([id, pts, label]) => {
      const done = !!(session && id && p.claimed.includes(id));
      return el('li', { class: done ? 'done' : '' }, [el('span', { text: (id ? (done ? '✓ ' : '○ ') : '↻ ') + label }), el('b', { text: '+' + pts })]);
    }));
  }

  let previewingTplId = 'standard';
  function openTplPreview(tplId) {
    const t = TEMPLATES.find(x => x.id === tplId);
    if (!t) return;
    previewingTplId = tplId;
    const d = loadData();
    const usingSample = !d.personal.name;
    const previewData = usingSample ? SAMPLE_DATA() : d;
    $('#tplPreviewTitle').textContent = `${t.name} Template`;
    $('#tplPreviewSub').textContent = usingSample
      ? 'Previewing with sample student data (fill Build to preview your own)'
      : 'Previewing with your current portfolio details';
    renderPortfolioInto($('#tplPreviewView'), previewData, t.id, false);

    const p = getPts(), owned = p.owned.includes(t.id), active = p.active === t.id;
    const applyBtn = $('#tplPreviewApplyBtn');
    applyBtn.disabled = false;
    if (!session) {
      applyBtn.textContent = t.cost === 0 ? 'Default for guests' : `Sign up to unlock (${t.cost} pts)`;
      applyBtn.disabled = t.cost === 0;
    } else if (active) {
      applyBtn.textContent = 'Currently active';
      applyBtn.disabled = true;
    } else if (owned) {
      applyBtn.textContent = 'Use template';
    } else if (p.points >= t.cost) {
      applyBtn.textContent = `Unlock for ${t.cost} pts`;
    } else {
      applyBtn.textContent = `Need ${t.cost - p.points} more pts`;
      applyBtn.disabled = true;
    }
    $('#tplPreviewDialog').showModal();
  }

  function applyOrUnlockTemplate(tplId, anchorEl) {
    const t = TEMPLATES.find(x => x.id === tplId);
    if (!t) return;
    if (!session) { openAuth('register'); return; }
    const p = getPts();
    if (!p.owned.includes(t.id)) {
      if (p.points < t.cost || !confirm(`Unlock the ${t.name} template for ${t.cost} points?`)) return;
      p.points -= t.cost; p.owned.push(t.id);
      if (FX.confetti) FX.confetti(anchorEl);
    }
    p.active = t.id; setPts(p);
    toast(`${t.name} template applied! Open Portfolio to view it.`);
  }

  $('#tplPreviewApplyBtn').addEventListener('click', () => {
    $('#tplPreviewDialog').close();
    applyOrUnlockTemplate(previewingTplId, $('#tplGrid'));
  });

  function renderTemplates() {
    const p = getPts();
    $('#tplGuestCallout').hidden = !!session;
    $('#tplPointsWrap').hidden = !session;
    if (session) countTo($('#tplPoints'), p.points);

    $('#tplGrid').replaceChildren(...TEMPLATES.map(t => {
      const owned = p.owned.includes(t.id), active = p.active === t.id;
      let label = 'In use', cls = 'btn small', off = true;
      if (!session) {
        if (t.cost === 0) { label = 'Default'; off = true; }
        else { label = `Sign up · ${t.cost} pts`; cls += ' primary'; off = false; }
      } else if (!active && owned) { label = 'Use'; cls += ' primary'; off = false; }
      else if (!active && p.points >= t.cost) { label = `Unlock · ${t.cost} pts`; cls += ' primary'; off = false; }
      else if (!active) { label = `Need ${t.cost - p.points} pts`; }

      const previewBtn = el('button', { type: 'button', class: 'btn small', 'data-preview-tpl': t.id, text: 'Preview' });
      const actionBtn = el('button', { type: 'button', class: cls, disabled: off, 'data-tpl': t.id, text: label });

      return el('article', { class: 'card tpl-card' + (active ? ' is-active' : '') }, [
        el('div', { class: 'tpl-thumb t-' + t.id }, [el('i', { class: 'h' }), el('b'), el('b'), el('b'), el('b')]),
        el('div', { class: 'tpl-head-row' }, [
          el('h3', { text: t.name }),
          el('span', { class: 'tpl-cost-tag', text: active ? 'Active' : (owned ? 'Owned' : `${t.cost} pts`) })
        ]),
        el('p', { text: t.desc }),
        el('div', { class: 'tpl-actions' }, [previewBtn, actionBtn])
      ]);
    }));
    renderEarnList();
  }

  $('#tplGrid').addEventListener('click', e => {
    const prev = e.target.closest('[data-preview-tpl]');
    if (prev) { openTplPreview(prev.dataset.previewTpl); return; }
    const b = e.target.closest('[data-tpl]');
    if (b && !b.disabled) applyOrUnlockTemplate(b.dataset.tpl, b);
  });

  // =====================  ANIMATIONS  =====================
  const tabsNav = $('.tabs');
  const hoverInk = el('span', { class: 'tab-hover-ink', 'aria-hidden': 'true' });
  const ink = el('span', { class: 'tab-ink', 'aria-hidden': 'true' });
  tabsNav.prepend(hoverInk, ink);
  function moveInk() {
    const t = $('.tab[aria-selected="true"]');
    if (!t || t.hidden) { tabsNav.classList.remove('has-ink'); return; }
    ink.style.width = t.offsetWidth + 'px';
    ink.style.transform = `translateX(${t.offsetLeft}px)`;
    tabsNav.classList.add('has-ink');
  }
  function moveHoverInk(t) {
    if (!t || t.hidden) { tabsNav.classList.remove('has-hover'); return; }
    hoverInk.style.width = t.offsetWidth + 'px';
    hoverInk.style.transform = `translateX(${t.offsetLeft}px)`;
    tabsNav.classList.add('has-hover');
  }
  $$('.tab').forEach(t => {
    t.addEventListener('pointerenter', () => moveHoverInk(t));
    t.addEventListener('focus', () => moveHoverInk(t));
  });
  tabsNav.addEventListener('pointerleave', () => tabsNav.classList.remove('has-hover'));
  tabsNav.addEventListener('focusout', e => { if (!tabsNav.contains(e.relatedTarget)) tabsNav.classList.remove('has-hover'); });
  window.addEventListener('resize', moveInk);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);

  const REVEAL = '.panel-head,.readiness-card,.workflow-strip,.hero,.cards .card,#buildForm > *,.pf-stylebar,.tpl-card,.earn,.pf-head,.pf-sec,.pf-empty';
  let enterTimer;
  function enterPanel(p) {
    if (!p) return;
    $$(REVEAL, p).forEach((n, i) => n.style.setProperty('--i', i));
    $$('.panel.enter').forEach(x => x.classList.remove('enter'));
    void p.offsetWidth; p.classList.add('enter');
    clearTimeout(enterTimer); enterTimer = setTimeout(() => p.classList.remove('enter'), 1500);
  }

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

  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.card,.group,.rep-wrap,.hero,.readiness-card,.workflow-strip');
    if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const hero = e.target.closest && e.target.closest('.hero'), mock = $('.mock');
    if (hero && mock) {
      const r = hero.getBoundingClientRect();
      mock.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 14) + 'deg');
      mock.style.setProperty('--rx', (((e.clientY - r.top) / r.height - .5) * -14) + 'deg');
    }
  });
  $('.hero').addEventListener('pointerleave', () => { const m = $('.mock'); m.style.setProperty('--rx', '0deg'); m.style.setProperty('--ry', '0deg'); });

  document.addEventListener('click', e => {
    const b = e.target.closest('.btn,.auth-submit,.auth-guest,.soc');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2;
    const rip = el('span', { class: 'ripple', style: `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px` });
    b.append(rip); setTimeout(() => rip.remove(), 650);
  });

  const fadeTheme = () => { htmlEl.classList.add('theming'); setTimeout(() => htmlEl.classList.remove('theming'), 600); };
  $('#themeToggle').addEventListener('click', fadeTheme);

  if (FX.initParticles) refreshParticles = FX.initParticles($('#bgCanvas'));

  buildSkillSuggestions();
  buildRepeaters();
  buildThemePicker();
  refreshAll();
  showTab(location.hash.slice(1) || 'home');
})();
