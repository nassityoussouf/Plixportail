const state = {
  token: null, // conservé uniquement en mémoire JS
  bootstrap: null,
  authMode: 'login',
  data: null,
  view: 'dashboard',
  search: '',
  selectedStudentId: null,
  selectedSubject: null,
  gradebookSubject: null,
  gradebookMode: 'per-test', // 'per-test' | 'matrix'
  editingTestId: null,
  confirmDeleteTestId: null,
  editingEvalId: null,
  taskLayout: 'list',
  taskFilter: 'all',
  resourceFilter: 'all',
  msgFolder: 'inbox',
  msgCategory: 'all',
  msgStatusFilter: 'all',
  selectedMsgId: null,
  showNewMsgForm: false,
  pwModalTarget: null // { mode: 'self' } ou { mode: 'reset', userId, name, email, role }
};

const SUBJECT_OPTIONS = [
  'Mathématiques SN',
  'Français',
  'Sciences & Tech.',
  'Histoire du Québec',
  'Anglais enrichi'
];

const MSG_STATUS_LABEL = {
  open: 'Ouvert',
  pending: 'En attente de réponse',
  resolved: 'Résolu'
};

const STATUS_LABEL = {
  todo: 'À faire',
  in_progress: 'En cours',
  submitted: 'Remis'
};

const NAV_ICONS = {
  dashboard: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
  students: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  gradebook: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
  grades: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
  messages: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  assignments: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  resources: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  schedule: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>',
  notes: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  attendance: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  announcements: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>'
};

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

function initialsFrom(name = '') {
  const clean = String(name).replace(/^(M\.|Mme|Dr\.?)\s+/i, '').trim();
  return clean.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || 'HA';
}

function avatarTone(name = '', role = '') {
  if (/directeur|direction/i.test(role)) return 'tone-dir';
  if (/enseignant/i.test(role)) return 'tone-teal';
  const tones = ['tone-blue', 'tone-teal', 'tone-amber'];
  let sum = 0;
  for (let i = 0; i < String(name).length; i++) sum += name.charCodeAt(i);
  return tones[sum % tones.length];
}

function avatarHtml(name = '', role = '') {
  return `<span class="avatar-sm ${avatarTone(name, role)}" aria-hidden="true">${esc(initialsFrom(name))}</span>`;
}

function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.background = isError ? '#A62626' : '#17202E';
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2800);
}

async function api(url, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(url, { ...opts, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || 'Erreur réseau');
    err.status = res.status;
    err.data = body;
    if (res.status === 401 && state.token && !url.startsWith('/api/auth/login')) {
      state.token = null;
      state.data = null;
      showAuthScreen('Votre session a expiré. Veuillez vous reconnecter.');
    }
    throw err;
  }
  return body;
}

function isDirector() {
  return Boolean(state.data && state.data.user && state.data.user.role === 'directeur');
}

function isTeacher() {
  return Boolean(state.data && state.data.user && state.data.user.role === 'enseignant');
}

function isStaff() {
  return isDirector() || isTeacher();
}

function canEditGradeSubject(subjectName) {
  if (isDirector()) return true;
  if (isTeacher()) {
    const mine = state.data.user.subject || '';
    return Boolean(mine) && mine.toLowerCase() === String(subjectName || '').toLowerCase();
  }
  return false;
}

function activeStudentProfile() {
  if (!state.data) return null;
  if (!isStaff()) {
    return {
      user: state.data.user,
      grades: state.data.grades || [],
      reportMeta: state.data.reportMeta || {},
      attendance: state.data.attendance || []
    };
  }
  const list = state.data.students || [];
  const chosen = list.find(s => s.id === state.selectedStudentId) || list[0];
  if (!chosen) return null;
  state.selectedStudentId = chosen.id;
  const sd = (state.data.studentData && state.data.studentData[chosen.id]) || { grades: [], reportMeta: {}, attendance: [] };
  return {
    user: chosen,
    grades: sd.grades || [],
    reportMeta: sd.reportMeta || {},
    attendance: sd.attendance || []
  };
}

function matchQuery(text) {
  const q = state.search.trim().toLowerCase();
  if (!q) return true;
  return String(text || '').toLowerCase().includes(q);
}

function hasNum(val) {
  return val !== null && val !== undefined && val !== '' && Number.isFinite(Number(val));
}

function fmtAvg(val) {
  return hasNum(val) ? `${val}%` : '—';
}

function avgStatusClass(val) {
  if (!hasNum(val)) return 'status-muted';
  const n = Number(val);
  if (n >= 85) return 'status-ok';
  if (n >= 75) return 'status-muted';
  return 'status-warn';
}

function pctToneClass(val) {
  if (!hasNum(val)) return 'is-empty';
  const n = Number(val);
  if (n >= 75) return 'is-ok';
  if (n >= 60) return 'is-warn';
  return 'is-bad';
}

function meanOfNums(list) {
  const nums = list.filter(hasNum).map(Number);
  if (!nums.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

function levelLabel(score) {
  if (!hasNum(score)) return 'En attente de notes';
  const n = Number(score);
  if (n >= 90) return 'Dépasse les attentes';
  if (n >= 80) return 'Maîtrise solide';
  if (n >= 70) return 'Satisfaisant';
  if (n >= 60) return 'En consolidation';
  return 'Soutien requis';
}

function formatDateFr(str = '') {
  if (!str) return '';
  if (str.includes(' ')) {
    const [d, t] = str.split(' ');
    return `${d} · ${t}`;
  }
  return str;
}

function shortDateFr(str = '') {
  if (!str) return '';
  const parts = str.split(' ')[0].split('-');
  if (parts.length !== 3) return str;
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const m = months[Number(parts[1]) - 1] || parts[1];
  return `${Number(parts[2])} ${m}`;
}

/* =========================================================
   AUTHENTIFICATION
   ========================================================= */

function setAuthAlert(msg = '') {
  const el = document.getElementById('auth-alert');
  if (!msg) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.textContent = msg;
  el.hidden = false;
}

function setAuthMode(mode) {
  state.authMode = mode;
  setAuthAlert('');
  document.querySelectorAll('.auth-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.authMode === mode);
  });

  document.getElementById('login-form').hidden = mode !== 'login';
  document.getElementById('register-form').hidden = mode !== 'register';
  document.getElementById('setup-director-form').hidden = mode !== 'setup-director';
  document.getElementById('setup-student-form').hidden = mode !== 'setup-student';

  const heading = document.getElementById('auth-heading');
  const subtitle = document.getElementById('auth-subtitle');
  if (mode === 'login') {
    heading.textContent = 'Se connecter';
    subtitle.textContent = 'Portail de l’École HA';
  } else if (mode === 'register') {
    heading.textContent = 'Nouvel élève';
    subtitle.textContent = 'Créer un compte pour accéder à votre espace';
  } else if (mode === 'setup-director') {
    heading.textContent = 'Compte direction';
    subtitle.textContent = 'Définir le mot de passe initial';
  } else if (mode === 'setup-student') {
    heading.textContent = 'Activer le compte';
    subtitle.textContent = 'Choisissez votre mot de passe personnel';
  }
}

async function loadBootstrapStatus() {
  try {
    const info = await api('/api/auth/bootstrap-status');
    state.bootstrap = info;
    const dirTab = document.getElementById('tab-setup-director');
    dirTab.hidden = !info.directorNeedsSetup;
    document.getElementById('setup-dir-email').textContent = info.directorEmail;

    const listEl = document.getElementById('auth-quick-list');
    const dirStatus = info.directorEnvConfigured
      ? 'Configuré'
      : info.directorNeedsSetup
        ? 'À activer'
        : 'Actif';
    const dirAction = info.directorNeedsSetup ? 'Définir mot de passe →' : 'Remplir →';

    const sampleTeachers = (info.teachers || []).slice(0, 2);
    const sampleStudents = (info.demoStudents || []).slice(0, 1);

    const rows = [
      `
        <button type="button" class="auth-quick-row" data-quick-type="director">
          <div class="auth-quick-left">
            <span class="auth-quick-avatar is-dir" aria-hidden="true">MP</span>
            <div style="min-width:0;">
              <div class="auth-quick-name">Directeur — École HA</div>
              <div class="auth-quick-meta">${esc(info.directorEmail)} · ${dirStatus}</div>
            </div>
          </div>
          <span class="auth-quick-action">${dirAction}</span>
        </button>
      `,
      ...sampleTeachers.map(t => `
        <button type="button" class="auth-quick-row" data-quick-type="account" data-email="${esc(t.email)}" data-name="${esc(t.name)}" data-needs="${t.needsSetup ? '1' : '0'}">
          <div class="auth-quick-left">
            <span class="auth-quick-avatar is-teacher" aria-hidden="true">${esc(initialsFrom(t.name))}</span>
            <div style="min-width:0;">
              <div class="auth-quick-name">${esc(t.name)}</div>
              <div class="auth-quick-meta">Enseignant · ${esc(t.subject)} · ${t.needsSetup ? 'À activer' : 'Actif'}</div>
            </div>
          </div>
          <span class="auth-quick-action">${t.needsSetup ? 'Activer →' : 'Remplir →'}</span>
        </button>
      `),
      ...sampleStudents.map(s => `
        <button type="button" class="auth-quick-row" data-quick-type="account" data-email="${esc(s.email)}" data-name="${esc(s.name)}" data-needs="${s.needsSetup ? '1' : '0'}">
          <div class="auth-quick-left">
            <span class="auth-quick-avatar" aria-hidden="true">${esc(initialsFrom(s.name))}</span>
            <div style="min-width:0;">
              <div class="auth-quick-name">${esc(s.name)}</div>
              <div class="auth-quick-meta">Élève · ${esc(s.email)} · ${s.needsSetup ? 'À activer' : 'Actif'}</div>
            </div>
          </div>
          <span class="auth-quick-action">${s.needsSetup ? 'Activer →' : 'Remplir →'}</span>
        </button>
      `)
    ];
    listEl.innerHTML = rows.join('');

    listEl.querySelectorAll('.auth-quick-row').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.quickType === 'director') {
          if (info.directorNeedsSetup) {
            setAuthMode('setup-director');
            document.getElementById('dir-pw').focus();
          } else {
            setAuthMode('login');
            document.getElementById('login-email').value = info.directorEmail;
            document.getElementById('login-password').focus();
          }
        } else {
          if (btn.dataset.needs === '1') {
            document.getElementById('setup-stu-name').textContent = btn.dataset.name;
            document.getElementById('setup-stu-email').textContent = btn.dataset.email;
            document.getElementById('setup-stu-email-input').value = btn.dataset.email;
            setAuthMode('setup-student');
            document.getElementById('stu-pw').focus();
          } else {
            setAuthMode('login');
            document.getElementById('login-email').value = btn.dataset.email;
            document.getElementById('login-password').focus();
          }
        }
      });
    });
  } catch {
    setAuthAlert('Impossible de contacter le serveur. Vérifiez qu’il est démarré.');
  }
}

function showAuthScreen(message = '') {
  document.getElementById('app-shell').hidden = true;
  document.getElementById('auth-screen').hidden = false;
  setAuthMode('login');
  if (message) setAuthAlert(message);
  loadBootstrapStatus();
}

async function playMascotTransition(user) {
  const splash = document.getElementById('mascot-splash');
  const greeting = document.getElementById('mascot-greeting');
  const sub = document.getElementById('mascot-sub');
  const firstName = user && user.name ? user.name.split(' ')[0] : '';
  if (greeting) {
    greeting.textContent = firstName ? `Bonjour, ${firstName}` : 'Bienvenue sur Plix';
  }
  if (sub) {
    sub.textContent = user && user.role === 'directeur'
      ? 'École HA · Ouverture de l’espace direction'
      : user && user.role === 'enseignant'
        ? 'École HA · Ouverture de l’espace enseignant'
        : 'École HA · Ouverture de votre espace élève';
  }
  splash.classList.remove('is-leaving');
  splash.hidden = false;
  splash.classList.add('is-dancing');
  await new Promise(resolve => setTimeout(resolve, 1150));
  splash.classList.add('is-leaving');
  await new Promise(resolve => setTimeout(resolve, 280));
  splash.classList.remove('is-dancing', 'is-leaving');
  splash.hidden = true;
}

async function completeSignIn(token, user = null) {
  state.token = token;
  state.view = 'dashboard';
  state.selectedSubject = null;
  state.gradebookSubject = null;
  state.editingTestId = null;
  state.confirmDeleteTestId = null;
  state.selectedMsgId = null;
  state.editingEvalId = null;
  state.showNewMsgForm = false;
  state.search = '';
  document.getElementById('global-search').value = '';
  document.getElementById('auth-screen').hidden = true;

  const dataPromise = loadData();
  try {
    await Promise.all([dataPromise, playMascotTransition(user)]);
    document.getElementById('app-shell').hidden = false;
  } catch (err) {
    const splash = document.getElementById('mascot-splash');
    splash.classList.remove('is-dancing', 'is-leaving');
    splash.hidden = true;
    showAuthScreen(err.message || 'Impossible de charger votre espace.');
  }
}

/* =========================================================
   CHARGEMENT & NAVIGATION
   ========================================================= */

function navConfig() {
  if (isDirector()) {
    return [
      { id: 'dashboard', label: 'Tableau de direction' },
      { id: 'gradebook', label: 'Carnet de notes', count: (state.data.tests || []).length },
      { id: 'students', label: 'Élèves & Équipe', count: (state.data.students || []).length },
      { id: 'grades', label: 'Bulletins & Notes' },
      { id: 'messages', label: 'Messagerie', count: unreadCount() },
      { id: 'assignments', label: 'Devoirs & Travaux' },
      { id: 'resources', label: 'Contenus de cours' },
      { id: 'schedule', label: 'Agenda & Horaire' },
      { id: 'attendance', label: 'Assiduité' },
      { id: 'announcements', label: 'Communiqués' }
    ];
  }
  if (isTeacher()) {
    const mine = state.data.user.subject || '';
    const myTestsCount = (state.data.tests || []).filter(t => t.subject === mine).length;
    return [
      { id: 'dashboard', label: 'Tableau enseignant' },
      { id: 'gradebook', label: 'Carnet de notes', count: myTestsCount },
      { id: 'students', label: 'Mes élèves', count: (state.data.students || []).length },
      { id: 'grades', label: 'Bulletins' },
      { id: 'messages', label: 'Messagerie', count: unreadCount() },
      { id: 'assignments', label: 'Devoirs & Travaux' },
      { id: 'resources', label: 'Contenus de cours' },
      { id: 'schedule', label: 'Agenda & Horaire' },
      { id: 'attendance', label: 'Assiduité' },
      { id: 'announcements', label: 'Communiqués' }
    ];
  }
  const todo = (state.data.assignments || []).filter(a => a.status !== 'submitted').length;
  return [
    { id: 'dashboard', label: 'Vue d’ensemble' },
    { id: 'schedule', label: 'Agenda & Horaire' },
    { id: 'assignments', label: 'Devoirs & Travaux', count: todo },
    { id: 'resources', label: 'Contenus de cours' },
    { id: 'grades', label: 'Résultats & Bulletin' },
    { id: 'messages', label: 'Messagerie', count: unreadCount() },
    { id: 'notes', label: 'Notes personnelles' },
    { id: 'attendance', label: 'Assiduité' },
    { id: 'announcements', label: 'Communiqués' }
  ];
}

function unreadCount() {
  if (!state.data) return 0;
  return (state.data.messages || []).filter(m => m.unread && !m.archived).length;
}

function pageTitleOf(view) {
  const match = navConfig().find(n => n.id === view);
  return match ? match.label : 'Plix Portail';
}

async function loadData() {
  state.data = await api('/api/data');
  const { user, school, students } = state.data;

  document.getElementById('school-name').textContent = school.name;
  document.getElementById('term-label').textContent = school.term;
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-initials').textContent = user.initials;
  const initialsEl = document.getElementById('user-initials');
  initialsEl.classList.toggle('is-director', user.role === 'directeur');
  initialsEl.classList.toggle('is-teacher', user.role === 'enseignant');

  document.getElementById('user-meta').textContent = user.role === 'directeur'
    ? 'Directeur · Accès complet'
    : user.role === 'enseignant'
      ? `Enseignant · ${user.subject || 'École HA'}`
      : `${user.grade || 'Élève'} · Lecture`;
  document.getElementById('nav-group-label').textContent = user.role === 'directeur'
    ? 'Espace direction'
    : user.role === 'enseignant'
      ? 'Espace enseignant'
      : 'Espace élève';

  const pickerWrap = document.getElementById('director-student-picker');
  const picker = document.getElementById('global-student-select');
  if ((user.role === 'directeur' || user.role === 'enseignant') && students.length) {
    if (!state.selectedStudentId || !students.some(s => s.id === state.selectedStudentId)) {
      state.selectedStudentId = students[0].id;
    }
    pickerWrap.hidden = !['grades', 'attendance'].includes(state.view);
    picker.innerHTML = students.map(s => `
      <option value="${esc(s.id)}" ${s.id === state.selectedStudentId ? 'selected' : ''}>
        ${esc(s.name)} — ${esc(s.code || s.grade)}
      </option>
    `).join('');
  } else {
    pickerWrap.hidden = true;
  }

  renderNav();
  render();
}

function renderNav() {
  const nav = document.getElementById('main-nav');
  nav.innerHTML = navConfig().map(item => `
    <button type="button" class="nav-item ${state.view === item.id ? 'active' : ''}" data-view="${item.id}">
      <span class="nav-item-label">${NAV_ICONS[item.id] || ''}<span>${esc(item.label)}</span></span>
      ${item.count ? `<span class="nav-count">${item.count}</span>` : ''}
    </button>
  `).join('');

  nav.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      state.editingEvalId = null;
      const pickerWrap = document.getElementById('director-student-picker');
      pickerWrap.hidden = !(isStaff() && ['grades', 'attendance'].includes(state.view));
      renderNav();
      render();
    });
  });
}

/* =========================================================
   VUE : TABLEAU DE BORD (ÉLÈVE & DIRECTEUR)
   ========================================================= */

function viewDirectorDashboard() {
  const { students, messages, assignments, announcements, tests } = state.data;
  const schoolAvg = meanOfNums(students.map(st => st.avg));
  const totalUnjustified = students.reduce((s, st) => s + st.unjustifiedCount, 0);
  const unread = unreadCount();
  const honorCount = students.filter(st => hasNum(st.avg) && Number(st.avg) >= 85).length;
  const testCount = (tests || []).length;

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Élèves inscrits</div>
        <div class="kpi-value">${students.length}</div>
        <div class="kpi-foot">${honorCount ? `${honorCount} au tableau d’honneur ou plus` : 'Groupe 401 prêt pour saisie'}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne de l’école</div>
        <div class="kpi-value">${fmtAvg(schoolAvg)}</div>
        <div class="kpi-foot">${testCount} évaluation(s) créée(s)</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Messages en attente</div>
        <div class="kpi-value">${unread}</div>
        <div class="kpi-foot">Sur ${messages.length} conversations</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Assiduité à vérifier</div>
        <div class="kpi-value ${totalUnjustified ? 'status-bad' : 'status-ok'}">${totalUnjustified}</div>
        <div class="kpi-foot">${totalUnjustified ? 'Mention(s) non justifiée(s)' : 'Tout est justifié'}</div>
      </div>
    </div>

    <div class="grid-main-side">
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Suivi des élèves (${students.length})</h2>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn-ghost" onclick="go('gradebook')">Carnet de notes →</button>
              <button type="button" class="btn-ghost" onclick="go('students')">Gérer les dossiers →</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Groupe</th>
                  <th class="num">Moyenne</th>
                  <th>Mention</th>
                  <th class="num">Action</th>
                </tr>
              </thead>
              <tbody>
                ${students.filter(s => matchQuery(s.name + ' ' + s.grade)).map(s => `
                  <tr>
                    <td>
                      <div class="list-title">${esc(s.name)}</div>
                      <div class="list-meta">${esc(s.email)}</div>
                    </td>
                    <td>${esc(s.grade)}</td>
                    <td class="num"><strong>${fmtAvg(s.avg)}</strong></td>
                    <td><span class="status-text ${avgStatusClass(s.avg)}">${esc(s.mention)}</span></td>
                    <td class="num">
                      <button type="button" class="btn btn-outline" onclick="openStudentGrades('${esc(s.id)}')">Bulletin</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Travaux officiels en cours</h2>
            <button type="button" class="btn-ghost" onclick="go('assignments')">Voir tout →</button>
          </div>
          ${assignments.filter(a => a.isSchool).slice(0, 4).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="meta-inline">
                  <span>${esc(a.subject)}</span><span>·</span>
                  <span>Échéance ${esc(a.due)}</span><span>·</span>
                  <span>Pondération ${esc(a.weight)}</span>
                </div>
              </div>
              <span class="status-text ${a.priority === 'Haute' ? 'status-bad' : 'status-muted'}">${esc(a.priority)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Messages récents</h2>
            <button type="button" class="btn-ghost" onclick="go('messages')">Ouvrir →</button>
          </div>
          ${messages.slice(0, 4).map(m => `
            <div class="list-row" style="cursor:pointer;" onclick="openMessage(${m.id})">
              <div style="min-width:0;">
                <div class="list-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(m.subject)}</div>
                <div class="meta-inline">
                  <span>${esc(m.from)}</span><span>·</span>
                  <span>${esc(shortDateFr(m.date))}</span>
                </div>
              </div>
              ${m.unread ? '<span class="status-text status-accent">Non lu</span>' : '<span class="status-text status-muted">Lu</span>'}
            </div>
          `).join('') || '<div class="empty">Aucun message récent.</div>'}
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Derniers communiqués</h2>
            <button type="button" class="btn-ghost" onclick="go('announcements')">Publier →</button>
          </div>
          ${announcements.slice(0, 3).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="list-meta">${esc(a.category)} · ${esc(a.date)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function viewStudentDashboard() {
  const { schedule, assignments, grades, reportMeta, messages, events, attendance } = state.data;
  const todo = assignments.filter(a => a.status !== 'submitted');
  const avg = meanOfNums(grades.map(g => g.avg));
  const classAvg = meanOfNums(grades.map(g => g.classAvg));
  const unread = unreadCount();
  const monday = schedule.filter(s => s.day === 'Lun');
  const deltaClass = hasNum(avg) && hasNum(classAvg) ? avg - classAvg : null;

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value">${fmtAvg(avg)}</div>
        <div class="kpi-foot">${deltaClass !== null ? `${deltaClass >= 0 ? '+' : ''}${deltaClass} pts vs groupe (${classAvg}%)` : 'Aucune évaluation notée'}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Travaux actifs</div>
        <div class="kpi-value">${todo.length}</div>
        <div class="kpi-foot">${assignments.filter(a => a.status === 'submitted').length} remis cette étape</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Messages non lus</div>
        <div class="kpi-value">${unread}</div>
        <div class="kpi-foot">${esc(reportMeta && reportMeta.mention ? reportMeta.mention : 'Boîte de réception')}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Assiduité</div>
        <div class="kpi-value">${attendance.length}</div>
        <div class="kpi-foot">${attendance.filter(a => !a.justified).length} non justifié</div>
      </div>
    </div>

    <div class="grid-main-side">
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Horaire de la journée (Lundi)</h2>
            <button type="button" class="btn-ghost" onclick="go('schedule')">Semaine complète →</button>
          </div>
          ${monday.map(s => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(s.period)} · ${esc(s.subject)}</div>
                <div class="list-meta">${esc(s.teacher)} · Local ${esc(s.room)}</div>
              </div>
              <span class="mono" style="color:var(--muted);">${esc(s.time)}</span>
            </div>
          `).join('')}
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Échéances à venir</h2>
            <button type="button" class="btn-ghost" onclick="go('assignments')">Voir tout →</button>
          </div>
          ${todo.filter(a => matchQuery(a.title + ' ' + a.subject)).slice(0, 4).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="meta-inline">
                  <span>${esc(a.subject)}</span><span>·</span>
                  <span>${esc(a.weight)}</span><span>·</span>
                  <span class="tabular">${esc(a.due)}</span>
                </div>
              </div>
              <span class="status-text ${a.status === 'in_progress' ? 'status-accent' : 'status-warn'}">${STATUS_LABEL[a.status]}</span>
            </div>
          `).join('') || '<div class="empty">Aucun travail en attente.</div>'}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Aperçu des matières</h2>
            <button type="button" class="btn-ghost" onclick="go('grades')">Bulletin complet →</button>
          </div>
          <div class="panel-body">
            <div class="chart-legend" style="margin-bottom:14px;">
              <span class="legend-item"><span class="legend-swatch" style="background:var(--accent);"></span>Élève</span>
              <span class="legend-item"><span class="legend-swatch" style="background:var(--brick); width:3px; border-radius:2px;"></span>Moyenne groupe</span>
            </div>
            <div class="bar-chart">
              ${grades.map(g => {
                const hasScore = hasNum(g.avg);
                const hasClass = hasNum(g.classAvg);
                const delta = hasScore && hasNum(g.prevAvg) ? g.avg - g.prevAvg : null;
                return `
                  <div class="bar-row" data-open-subject="${esc(g.subject)}">
                    <div class="bar-row-top">
                      <span style="font-weight:600; color:var(--ink);">${esc(g.subject)}</span>
                      <span class="tabular" style="font-size:12.5px;">
                        <strong>${fmtAvg(g.avg)}</strong>
                        ${hasClass ? `<span style="color:var(--muted);">/ ${g.classAvg}%</span>` : '<span style="color:var(--muted);"> · En attente</span>'}
                        ${delta !== null ? `<span class="${delta >= 0 ? 'status-ok' : 'status-bad'}" style="margin-left:5px; font-weight:600;">${delta >= 0 ? '↑+' : '↓'}${delta}</span>` : ''}
                      </span>
                    </div>
                    <div class="bar-track">
                      ${hasScore ? `<div class="bar-fill" style="width:${g.avg}%"></div>` : ''}
                      ${hasClass ? `<div class="bar-marker" style="left:${g.classAvg}%" title="Moyenne du groupe : ${g.classAvg}%"></div>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h2>Prochains événements</h2></div>
          ${events.slice(0, 4).map(e => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(e.title)}</div>
                <div class="list-meta">${esc(e.date)} · ${esc(e.time)} · ${esc(e.place)}</div>
              </div>
              <span class="status-text status-muted">${esc(e.category)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function viewTeacherDashboard() {
  const { user, students, messages, assignments, tests } = state.data;
  const mySubject = user.subject || '';
  const myClassAvg = meanOfNums(students.map(s => s.subjectAvg));
  const myTests = (tests || []).filter(t => t.subject === mySubject);
  const myAssignments = assignments.filter(a => a.subject === mySubject || a.ownerId === user.id);
  const unread = unreadCount();

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Ma matière</div>
        <div class="kpi-value" style="font-size:20px; padding-top:6px;">${esc(mySubject || '—')}</div>
        <div class="kpi-foot">${esc(user.homeroom || 'École HA')}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne du groupe</div>
        <div class="kpi-value">${fmtAvg(myClassAvg)}</div>
        <div class="kpi-foot">${myTests.length} test(s) · ${students.length} élèves</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Travaux publiés</div>
        <div class="kpi-value">${myAssignments.length}</div>
        <div class="kpi-foot">Dans ${esc(mySubject)}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Messages non lus</div>
        <div class="kpi-value">${unread}</div>
        <div class="kpi-foot">Sur ${messages.length} conversations</div>
      </div>
    </div>

    <div class="grid-main-side">
      <div class="panel">
        <div class="panel-head">
          <h2>Résultats de mes élèves — ${esc(mySubject)}</h2>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-ghost" onclick="go('gradebook')">Carnet de notes →</button>
            <button type="button" class="btn-ghost" onclick="go('students')">Voir la liste →</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Élève</th>
                <th>Groupe</th>
                <th class="num">${esc(mySubject)}</th>
                <th class="num">Moyenne gén.</th>
                <th class="num">Action</th>
              </tr>
            </thead>
            <tbody>
              ${students.filter(s => matchQuery(s.name + ' ' + s.grade)).map(s => `
                <tr>
                  <td>
                    <div class="list-title">${esc(s.name)}</div>
                    <div class="list-meta">${esc(s.email)}</div>
                  </td>
                  <td>${esc(s.grade)}</td>
                  <td class="num"><strong>${fmtAvg(s.subjectAvg)}</strong></td>
                  <td class="num" style="color:var(--muted);">${fmtAvg(s.avg)}</td>
                  <td class="num">
                    <button type="button" class="btn btn-outline" onclick="openGradebookFor('${esc(mySubject)}')">Carnet</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Messages récents</h2>
          <button type="button" class="btn-ghost" onclick="go('messages')">Messagerie →</button>
        </div>
        ${messages.slice(0, 5).map(m => `
          <div class="list-row" style="cursor:pointer;" onclick="openMessage(${m.id})">
            <div style="min-width:0;">
              <div class="list-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(m.subject)}</div>
              <div class="meta-inline">
                <span>${esc(m.from)}</span><span>·</span>
                <span>${esc(shortDateFr(m.date))}</span>
              </div>
            </div>
            ${m.unread ? '<span class="status-text status-accent">Non lu</span>' : '<span class="status-text status-muted">Lu</span>'}
          </div>
        `).join('') || '<div class="empty">Aucun message récent.</div>'}
      </div>
    </div>
  `;
}

/* =========================================================
   VUE : ÉLÈVES & ÉQUIPE ENSEIGNANTE (DIRECTEUR / ENSEIGNANT)
   ========================================================= */

function viewStudents() {
  if (!isStaff()) return '<div class="empty">Accès réservé au personnel de l’école.</div>';
  const dir = isDirector();
  const students = (state.data.students || []).filter(s => matchQuery(s.name + ' ' + s.email + ' ' + s.grade));
  const teachers = (state.data.teachers || []).filter(t => matchQuery(t.name + ' ' + t.email + ' ' + t.subject));

  return `
    ${dir ? `
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-head"><h2>Inscrire un nouvel élève</h2></div>
        <form id="create-student-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="name" placeholder="Nom complet de l’élève" required />
            <input name="email" type="email" placeholder="Courriel scolaire" required />
            <select name="grade">
              <option>Secondaire 4 — Groupe 401</option>
              <option>Secondaire 4 — Groupe 402</option>
              <option>Secondaire 5 — Groupe 501</option>
              <option>Secondaire 3 — Groupe 302</option>
            </select>
            <input name="password" type="password" placeholder="Mot de passe initial (optionnel)" minlength="6" />
          </div>
          <button type="submit" class="btn">Ajouter l’élève</button>
        </form>
      </div>
    ` : `
      <div class="notice-bar">
        <span><strong>Espace enseignant (${esc(state.data.user.subject)})</strong> — Vous pouvez modifier les notes et appréciations de votre matière uniquement.</span>
      </div>
    `}

    <div class="panel" style="margin-bottom:20px;">
      <div class="panel-head">
        <h2>Répertoire des élèves (${students.length})</h2>
        <span class="list-meta">${dir ? 'Réinitialisation de mot de passe disponible par élève' : 'Consultation globale + édition dans votre matière'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Élève</th>
              <th>Groupe</th>
              <th class="num">${isTeacher() ? esc(state.data.user.subject) : 'Moyenne'}</th>
              <th>Mention</th>
              <th class="num">Non justifiés</th>
              <th class="num">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(s => `
              <tr>
                <td class="mono">${esc(s.code)}</td>
                <td>
                  <div class="list-title">${esc(s.name)}</div>
                  <div class="list-meta">${esc(s.email)}${dir ? ` · ${s.hasPassword ? 'Mot de passe actif' : 'À activer'}` : ''}</div>
                </td>
                <td>${esc(s.grade)}</td>
                <td class="num"><strong>${isTeacher() ? fmtAvg(s.subjectAvg) : fmtAvg(s.avg)}</strong></td>
                <td><span class="status-text ${avgStatusClass(s.avg)}">${esc(s.mention)}</span></td>
                <td class="num">${s.unjustifiedCount ? `<span class="status-bad" style="font-weight:700;">${s.unjustifiedCount}</span>` : '0'}</td>
                <td class="num">
                  <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                    <button type="button" class="btn btn-outline" data-open-student-subj="${esc(s.id)}">Bulletin</button>
                    ${dir ? `<button type="button" class="btn btn-ghost" data-reset-pw-id="${esc(s.id)}" data-reset-pw-name="${esc(s.name)}" data-reset-pw-email="${esc(s.email)}" data-reset-pw-role="eleve">Mot de passe</button>` : ''}
                    <button type="button" class="btn btn-ghost" onclick="openStudentAttendance('${esc(s.id)}')">Assiduité</button>
                    <button type="button" class="btn btn-ghost" onclick="composeTo('${esc(s.id)}')">Écrire</button>
                  </div>
                </td>
              </tr>
            `).join('') || '<tr><td colspan="7" class="empty">Aucun élève trouvé.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>

    ${dir ? `
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-head"><h2>Ajouter un compte enseignant</h2></div>
        <form id="create-teacher-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="name" placeholder="Nom (ex. M. Antoine Côté)" required />
            <input name="email" type="email" placeholder="Courriel scolaire" required />
            <select name="subject" required>
              <option>Mathématiques SN</option>
              <option>Français</option>
              <option>Sciences & Tech.</option>
              <option>Histoire du Québec</option>
              <option>Anglais enrichi</option>
            </select>
            <input name="homeroom" placeholder="Local (ex. Local 210)" />
            <input name="password" type="password" placeholder="Mot de passe initial (optionnel)" minlength="6" />
          </div>
          <button type="submit" class="btn">Créer le compte enseignant</button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Équipe enseignante (${teachers.length})</h2>
          <span class="list-meta">Chaque enseignant modifie uniquement sa matière</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Enseignant</th>
                <th>Matière enseignée</th>
                <th>Local</th>
                <th>Statut</th>
                <th class="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${teachers.map(t => `
                <tr>
                  <td class="mono">${esc(t.code || 'ENS')}</td>
                  <td>
                    <div class="list-title">${esc(t.name)}</div>
                    <div class="list-meta">${esc(t.email)}</div>
                  </td>
                  <td>${esc(t.subject || '—')}</td>
                  <td>${esc(t.homeroom || '—')}</td>
                  <td><span class="status-text ${t.hasPassword ? 'status-ok' : 'status-warn'}">${t.hasPassword ? 'Actif' : 'À activer'}</span></td>
                  <td class="num">
                    <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                      <button type="button" class="btn btn-outline" data-reset-pw-id="${esc(t.id)}" data-reset-pw-name="${esc(t.name)}" data-reset-pw-email="${esc(t.email)}" data-reset-pw-role="enseignant">Mot de passe</button>
                      <button type="button" class="btn btn-ghost" onclick="composeTo('${esc(t.id)}')">Écrire</button>
                    </div>
                  </td>
                </tr>
              `).join('') || '<tr><td colspan="6" class="empty">Aucun enseignant trouvé.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}

/* =========================================================
   VUE : BULLETIN CONTEXTUALISÉ (LECTURE ÉLÈVE / ÉDITION DIRECTEUR)
   ========================================================= */

function buildPrintableReportHtml(profile) {
  const { user, grades, reportMeta, attendance } = profile;
  const school = state.data.school || { name: 'École HA', term: 'Étape 2 · 2026–2027', city: 'Montréal, Québec' };
  const overall = meanOfNums(grades.map(g => g.avg));
  const overallClass = meanOfNums(grades.map(g => g.classAvg));
  const overallPrev = meanOfNums(grades.map(g => hasNum(g.prevAvg) ? g.prevAvg : g.avg));
  const overallCum = hasNum(overall) && hasNum(overallPrev) ? Math.round((overallPrev + overall) / 2) : overall;
  const issueDate = new Date().toISOString().slice(0, 10);
  const justified = attendance.filter(a => a.justified).length;
  const unjustified = attendance.length - justified;

  return `
    <div class="print-report-sheet">
      <div class="print-seal-row">
        <div class="print-school-id">
          <svg width="48" height="48" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="29" fill="#EFF3F8" stroke="#1B365D" stroke-width="2.5"/>
            <polygon points="32,14 50,21 32,28 14,21" fill="#1B365D"/>
            <rect x="21" y="29" width="22" height="17" rx="3" fill="#132743"/>
            <rect x="25" y="33" width="14" height="9" rx="1.5" fill="#FFFFFF"/>
            <rect x="28" y="45" width="8" height="3" rx="1" fill="#C84B31"/>
          </svg>
          <div>
            <div class="print-school-name">${esc(school.name)}</div>
            <div class="print-school-sub">Bulletin scolaire officiel · ${esc(school.city || 'Montréal, Québec')}</div>
          </div>
        </div>
        <div class="print-doc-meta">
          <div><strong>${esc(reportMeta.term || school.term)}</strong></div>
          <div>Émis le : ${esc(issueDate)}</div>
          <div>Réf. dossier : <span class="mono">${esc(user.code || '—')}</span></div>
        </div>
      </div>

      <div class="print-student-box">
        <div>Élève<strong>${esc(user.name)}</strong></div>
        <div>Groupe<strong>${esc(user.grade || '—')}</strong></div>
        <div>Moyenne générale<strong>${hasNum(overall) ? `${overall}%${hasNum(overallClass) ? ` (gr. ${overallClass}%)` : ''}` : 'En attente'}</strong></div>
        <div>Mention<strong>${esc(reportMeta.mention || 'En attente de notes')}</strong></div>
      </div>

      <div class="print-section-title">1. Résumé des résultats par matière</div>
      <table class="print-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Matière & Enseignant</th>
            <th class="num">Étape 1 (20%)</th>
            <th class="num">Étape 2 (20%)</th>
            <th class="num">Cumulatif est.</th>
            <th class="num">Moy. groupe</th>
            <th class="num">Rang</th>
          </tr>
        </thead>
        <tbody>
          ${grades.map(g => {
            const prev = hasNum(g.prevAvg) ? g.prevAvg : g.avg;
            const cum = hasNum(prev) && hasNum(g.avg) ? Math.round((prev + g.avg) / 2) : g.avg;
            return `
              <tr>
                <td class="mono">${esc(g.code || '')}</td>
                <td><strong>${esc(g.subject)}</strong><br/><span style="color:#4B5565;">${esc(g.teacher)} · ${esc(g.credits || '')}</span></td>
                <td class="num">${fmtAvg(prev)}</td>
                <td class="num"><strong>${fmtAvg(g.avg)}</strong></td>
                <td class="num">${fmtAvg(cum)}</td>
                <td class="num">${fmtAvg(g.classAvg)}</td>
                <td class="num">${esc(g.rankLabel || '—')}</td>
              </tr>
            `;
          }).join('')}
          <tr style="background:#F9FAFB; font-weight:700;">
            <td colspan="2">Moyenne globale</td>
            <td class="num">${fmtAvg(overallPrev)}</td>
            <td class="num">${fmtAvg(overall)}</td>
            <td class="num">${fmtAvg(overallCum)}</td>
            <td class="num">${fmtAvg(overallClass)}</td>
            <td class="num">—</td>
          </tr>
        </tbody>
      </table>
      <div class="print-legend">
        Pondération ministérielle indicative : Étape 1 (20 %), Étape 2 (20 %), Étape 3 et épreuves finales (60 %). Le cumulatif estimé correspond à la moyenne pondérée des étapes complétées.
      </div>

      <div class="print-section-title">2. Détail des évaluations, compétences et commentaires</div>
      ${grades.map(g => `
        <div class="print-subject-block">
          <div class="print-subject-head">
            <div><strong>${esc(g.subject)}</strong> — ${esc(g.teacher)}</div>
            <div class="tabular"><strong>${fmtAvg(g.avg)}</strong>${hasNum(g.classAvg) ? ` · Groupe : ${g.classAvg}%` : ''} · ${esc(g.rankLabel || '—')}</div>
          </div>
          ${(g.competencies || []).length ? `
            <div style="font-size:11px; margin-bottom:5px;">
              <strong>Compétences :</strong>
              ${g.competencies.map(c => `${esc(c.name)} (${esc(c.weight)}) : <strong>${fmtAvg(c.score)}</strong>`).join(' · ')}
            </div>
          ` : ''}
          ${(g.items || []).length ? `
            <div style="font-size:11px; color:#374151; margin-bottom:5px;">
              <strong>Évaluations :</strong>
              ${g.items.map(it => {
                const rawTxt = hasNum(it.rawScore) && hasNum(it.maxScore) ? `${it.rawScore}/${it.maxScore} (${fmtAvg(it.score)})` : fmtAvg(it.score);
                return `${esc(it.title)} (${esc(it.date)}, ${esc(it.weight)}) : ${rawTxt}`;
              }).join(' | ')}
            </div>
          ` : '<div style="font-size:11px; color:#6C7686; margin-bottom:4px;">Aucune évaluation enregistrée pour le moment.</div>'}
          <div style="font-size:11px; color:#4B5565; font-style:italic;">
            ${esc(g.comment || 'Aucun commentaire.')}
          </div>
        </div>
      `).join('')}

      <div class="print-section-title">3. Assiduité et appréciation de la direction</div>
      <div class="print-subject-block">
        <div style="font-size:11.5px; margin-bottom:6px;">
          <strong>Assiduité :</strong> ${attendance.length} mention(s) enregistrée(s) — ${justified} justifiée(s), ${unjustified} non justifiée(s).
        </div>
        <div style="font-size:11.5px; margin-bottom:4px;">
          <strong>Mot de la direction :</strong> ${esc(reportMeta.directorComment || '—')}
        </div>
        <div style="font-size:11px; color:#4B5565;">
          <strong>Cheminement :</strong> ${esc(reportMeta.promotionNote || 'Parcours régulier.')}
        </div>
      </div>

      <div class="print-signatures">
        <div>
          <div class="print-sig-line">Signature de la direction<br/>Marc-Antoine Pelletier</div>
        </div>
        <div>
          <div class="print-sig-line">Signature du parent / répondant</div>
        </div>
        <div>
          <div class="print-sig-line">Signature de l’élève<br/>${esc(user.name)}</div>
        </div>
      </div>
    </div>
  `;
}

function viewGradebook() {
  if (!isStaff()) return '<div class="panel"><div class="empty">Le carnet de notes est réservé à la direction et aux enseignants.</div></div>';

  const students = (state.data.students || []).filter(s => matchQuery(`${s.code || ''} ${s.name} ${s.grade || ''}`));
  const allStudents = state.data.students || [];
  const allTests = state.data.tests || [];
  const dir = isDirector();
  const teacher = isTeacher();
  const studentData = state.data.studentData || {};

  const defaultSubj = teacher && state.data.user.subject ? state.data.user.subject : SUBJECT_OPTIONS[0];
  if (!state.gradebookSubject || !SUBJECT_OPTIONS.includes(state.gradebookSubject)) {
    state.gradebookSubject = defaultSubj;
  }
  const activeSubject = state.gradebookSubject;
  const canEdit = canEditGradeSubject(activeSubject);
  const subjectTests = allTests.filter(t => t.subject === activeSubject);

  const getItem = (studentId, subjectName, testId) => {
    const sd = studentData[studentId];
    if (!sd || !Array.isArray(sd.grades)) return null;
    const subj = sd.grades.find(g => g.subject === subjectName);
    if (!subj || !Array.isArray(subj.items)) return null;
    return subj.items.find(it => Number(it.testId ?? it.id) === Number(testId)) || null;
  };

  const getSubjectRecord = (studentId, subjectName) => {
    const sd = studentData[studentId];
    if (!sd || !Array.isArray(sd.grades)) return null;
    return sd.grades.find(g => g.subject === subjectName) || null;
  };

  const testStats = t => {
    const scores = [];
    for (const s of allStudents) {
      const it = getItem(s.id, activeSubject, t.id);
      if (it && hasNum(it.score)) scores.push(Number(it.score));
    }
    const mean = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
    return { graded: scores.length, total: allStudents.length, mean };
  };

  const createPanelHtml = canEdit ? `
    <div class="panel gb-create-panel">
      <div class="panel-head">
        <h2>Nouveau test ou examen — ${esc(activeSubject)}</h2>
        <span class="list-meta">Crée automatiquement un tableau vierge pour les ${allStudents.length} élèves du groupe</span>
      </div>
      <form id="gb-create-test-form" class="panel-body">
        <div class="gb-create-grid">
          <div class="field">
            <label>Nom de l’évaluation</label>
            <input name="title" placeholder="Ex. Test 1 — Fonctions quadratiques" required />
          </div>
          <div class="field">
            <label>Type</label>
            <select name="type">
              <option>Test</option>
              <option>Examen</option>
              <option>Quiz</option>
              <option>Devoir noté</option>
              <option>Laboratoire</option>
              <option>Production écrite</option>
              <option>Oral</option>
            </select>
          </div>
          <div class="field">
            <label>Date</label>
            <input name="date" type="date" value="2026-12-21" required />
          </div>
          <div class="field">
            <label>Sur combien</label>
            <input name="maxScore" type="number" min="1" max="1000" step="1" value="20" required />
          </div>
          <div class="field">
            <label>Pondération</label>
            <input name="weight" value="15%" placeholder="15%" required />
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:12px; flex-wrap:wrap;">
          <span class="list-meta">Vous pourrez saisir les notes brutes (ex. 17.5 / 20) et le % se calcule automatiquement.</span>
          <button type="submit" class="btn">Créer le tableau d’évaluation</button>
        </div>
      </form>
    </div>
  ` : '';

  const emptyHtml = `
    <div class="panel">
      <div class="gb-empty-state">
        <h3>Aucune évaluation pour ${esc(activeSubject)}</h3>
        <p>
          Les ${allStudents.length} élèves de <strong>Secondaire 4 — Groupe 401</strong> sont prêts et vierges de toute note.
          ${canEdit
            ? 'Créez votre premier test ou examen ci-dessus : il ouvrira automatiquement son propre tableau de saisie des notes brutes.'
            : `Votre compte enseignant permet de créer et modifier uniquement les évaluations en « ${esc(state.data.user.subject)} ».`}
        </p>
      </div>
    </div>
  `;

  const perTestHtml = subjectTests.map(t => {
    const stats = testStats(t);
    const isEditingMeta = canEdit && state.editingTestId === Number(t.id);
    const isConfirmDelete = canEdit && state.confirmDeleteTestId === Number(t.id);

    return `
      <section class="gb-card" data-gb-test-card="${t.id}" data-max-score="${t.maxScore}">
        <div class="gb-card-head">
          <div>
            <div class="gb-card-title">${esc(t.title)}</div>
            <div class="gb-card-meta">
              <span>${esc(t.type || 'Test')}</span>
              <span>·</span>
              <span class="tabular">${esc(t.date || '—')}</span>
              <span>·</span>
              <span class="mono">Sur ${t.maxScore} pts</span>
              <span>·</span>
              <span>Pondération ${esc(t.weight || '—')}</span>
            </div>
          </div>
          <div class="gb-card-stats">
            <span class="gb-stat-pill" data-stat-avg="${t.id}">Moyenne : <strong>${fmtAvg(stats.mean)}</strong></span>
            <span class="gb-stat-pill" data-stat-count="${t.id}">Saisis : <strong>${stats.graded}/${stats.total}</strong></span>
            ${canEdit ? `
              <button type="button" class="btn btn-outline" data-toggle-edit-test="${t.id}">${isEditingMeta ? 'Fermer' : 'Paramètres'}</button>
              ${isConfirmDelete ? `
                <button type="button" class="btn" style="background:var(--bad);" data-confirm-delete-test="${t.id}">Confirmer suppression</button>
                <button type="button" class="btn-ghost" data-cancel-delete-test="${t.id}">Annuler</button>
              ` : `
                <button type="button" class="btn-ghost btn-danger-text" data-ask-delete-test="${t.id}">Supprimer</button>
              `}
            ` : ''}
          </div>
        </div>

        ${isEditingMeta ? `
          <form class="gb-edit-meta" data-gb-meta-form="${t.id}">
            <div class="gb-create-grid">
              <div class="field">
                <label>Nom</label>
                <input name="title" value="${esc(t.title)}" required />
              </div>
              <div class="field">
                <label>Type</label>
                <input name="type" value="${esc(t.type || 'Test')}" required />
              </div>
              <div class="field">
                <label>Date</label>
                <input name="date" type="date" value="${esc(t.date || '2026-12-21')}" required />
              </div>
              <div class="field">
                <label>Sur combien</label>
                <input name="maxScore" type="number" min="1" max="1000" step="1" value="${t.maxScore}" required />
              </div>
              <div class="field">
                <label>Pondération</label>
                <input name="weight" value="${esc(t.weight || '15%')}" required />
              </div>
            </div>
            <div style="display:flex; gap:8px; margin-top:10px;">
              <button type="submit" class="btn">Enregistrer les paramètres</button>
              <button type="button" class="btn btn-outline" data-toggle-edit-test="${t.id}">Annuler</button>
            </div>
          </form>
        ` : ''}

        <div class="gb-table-wrap">
          <table class="gb-table">
            <thead>
              <tr>
                <th style="width:92px;">Code</th>
                <th style="min-width:210px;">Élève</th>
                <th class="num" style="width:170px;">Note brute / ${t.maxScore}</th>
                <th class="num" style="width:88px;">%</th>
                <th>Commentaire enseignant</th>
              </tr>
            </thead>
            <tbody>
              ${students.map(s => {
                const it = getItem(s.id, activeSubject, t.id);
                const rawVal = it && hasNum(it.rawScore) ? it.rawScore : '';
                const pctVal = it && hasNum(it.score) ? it.score : null;
                const noteVal = it && it.teacherNote ? it.teacherNote : '';
                return `
                  <tr data-gb-row="${esc(s.id)}">
                    <td class="mono" style="color:var(--muted);">${esc(s.code || '—')}</td>
                    <td>
                      <div class="gb-student-name">${esc(s.name)}</div>
                    </td>
                    <td class="num">
                      <div class="gb-raw-wrap">
                        <input
                          type="number"
                          class="gb-raw-input"
                          step="0.5"
                          min="0"
                          max="${t.maxScore}"
                          value="${esc(rawVal)}"
                          placeholder="—"
                          aria-label="Note brute pour ${esc(s.name)}"
                          data-gb-input="raw"
                          data-test-id="${t.id}"
                          data-student-id="${esc(s.id)}"
                          data-max="${t.maxScore}"
                          data-orig="${esc(rawVal)}"
                          ${canEdit ? '' : 'disabled'}
                        />
                        <span class="gb-max-suffix">/ ${t.maxScore}</span>
                      </div>
                    </td>
                    <td class="num">
                      <span class="gb-pct-cell ${pctToneClass(pctVal)}" data-pct-cell="${t.id}-${esc(s.id)}">${fmtAvg(pctVal)}</span>
                    </td>
                    <td>
                      <input
                        type="text"
                        class="gb-note-input"
                        value="${esc(noteVal)}"
                        placeholder="${canEdit ? 'Remarque optionnelle…' : '—'}"
                        aria-label="Commentaire pour ${esc(s.name)}"
                        data-gb-input="note"
                        data-test-id="${t.id}"
                        data-student-id="${esc(s.id)}"
                        data-orig="${esc(noteVal)}"
                        ${canEdit ? '' : 'disabled'}
                      />
                    </td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="5" class="empty">Aucun élève ne correspond à votre recherche.</td></tr>'}
            </tbody>
          </table>
        </div>

        <div class="gb-footer-bar">
          <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
            <span class="list-meta" data-footer-summary="${t.id}">
              Moyenne actuelle : <strong>${fmtAvg(stats.mean)}</strong> · ${stats.graded}/${stats.total} note(s) saisie(s)
            </span>
            <span class="gb-dirty-badge" data-dirty-badge="${t.id}" hidden>Modifications non enregistrées</span>
          </div>
          ${canEdit ? `
            <button type="button" class="btn" data-save-test="${t.id}">Enregistrer ce tableau</button>
          ` : '<span class="list-meta">Lecture seule pour cette matière</span>'}
        </div>
      </section>
    `;
  }).join('');

  const matrixHtml = `
    <section class="gb-card" id="gb-matrix-card">
      <div class="gb-card-head">
        <div>
          <div class="gb-card-title">Grand tableau global — ${esc(activeSubject)}</div>
          <div class="gb-card-meta">
            <span>${allStudents.length} élèves</span>
            <span>·</span>
            <span>${subjectTests.length} évaluation(s)</span>
            <span>·</span>
            <span>Notes brutes avec calcul automatique du % et de la moyenne pondérée</span>
          </div>
        </div>
        ${canEdit ? '<button type="button" class="btn" id="gb-save-all-matrix">Enregistrer tout le tableau</button>' : ''}
      </div>
      <div class="gb-table-wrap">
        <table class="gb-table">
          <thead>
            <tr>
              <th class="sticky-col" style="min-width:220px;">Élève</th>
              ${subjectTests.map(t => `
                <th class="num" style="min-width:128px;">
                  ${esc(t.title)}
                  <span class="gb-matrix-head-sub">Sur ${t.maxScore} · ${esc(t.weight)}</span>
                </th>
              `).join('')}
              <th class="num" style="min-width:110px;">Moyenne %</th>
              <th class="num" style="min-width:86px;">Rang</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(s => {
              const subjRec = getSubjectRecord(s.id, activeSubject);
              return `
                <tr>
                  <td class="sticky-col">
                    <div class="gb-student-name">${esc(s.name)}</div>
                    <div class="mono" style="color:var(--muted); font-size:11px;">${esc(s.code || '')}</div>
                  </td>
                  ${subjectTests.map(t => {
                    const it = getItem(s.id, activeSubject, t.id);
                    const rawVal = it && hasNum(it.rawScore) ? it.rawScore : '';
                    const pctVal = it && hasNum(it.score) ? it.score : null;
                    return `
                      <td class="num">
                        <div class="gb-matrix-cell">
                          <div class="gb-raw-wrap">
                            <input
                              type="number"
                              class="gb-raw-input"
                              step="0.5"
                              min="0"
                              max="${t.maxScore}"
                              value="${esc(rawVal)}"
                              placeholder="—"
                              data-gb-input="raw"
                              data-test-id="${t.id}"
                              data-student-id="${esc(s.id)}"
                              data-max="${t.maxScore}"
                              data-orig="${esc(rawVal)}"
                              ${canEdit ? '' : 'disabled'}
                            />
                          </div>
                          <span class="gb-matrix-pct" data-pct-cell="${t.id}-${esc(s.id)}">${hasNum(pctVal) ? `${pctVal}%` : `/ ${t.maxScore}`}</span>
                        </div>
                      </td>
                    `;
                  }).join('')}
                  <td class="num"><strong>${fmtAvg(subjRec ? subjRec.avg : null)}</strong></td>
                  <td class="num" style="color:var(--ink-soft); font-size:12px;">${esc(subjRec && subjRec.rankLabel ? subjRec.rankLabel : '—')}</td>
                </tr>
              `;
            }).join('') || '<tr><td colspan="' + (subjectTests.length + 3) + '" class="empty">Aucun élève trouvé.</td></tr>'}
          </tbody>
        </table>
      </div>
      <div class="gb-footer-bar">
        <span class="list-meta">Cliquez sur « Enregistrer tout le tableau » pour sauvegarder l’ensemble des notes modifiées et recalculer les rangs.</span>
        ${canEdit ? '<button type="button" class="btn" id="gb-save-all-matrix-foot">Enregistrer tout le tableau</button>' : ''}
      </div>
    </section>
  `;

  return `
    <div class="notice-bar">
      <span>
        ${dir
          ? `<strong>Carnet de notes direction</strong> — Secondaire 4, Groupe 401 (${allStudents.length} élèves). Chaque test possède son propre tableau de notes brutes.`
          : canEdit
            ? `<strong>Carnet de notes (${esc(activeSubject)})</strong> — Créez un tableau par test ou examen et saisissez les notes brutes directement.`
            : `<strong>Lecture seule sur ${esc(activeSubject)}</strong> — Vous pouvez modifier uniquement « ${esc(state.data.user.subject)} ».`}
      </span>
      <button type="button" class="btn btn-outline" onclick="exportGradebookCsv()">Exporter CSV (classe)</button>
    </div>

    <div class="toolbar">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <select id="gb-subject-select" class="gb-subject-select" aria-label="Matière du carnet">
          ${SUBJECT_OPTIONS.map(s => `
            <option value="${esc(s)}" ${s === activeSubject ? 'selected' : ''}>${esc(s)}${teacher && canEditGradeSubject(s) ? ' (Ma matière)' : ''}</option>
          `).join('')}
        </select>
        <span class="list-meta">${subjectTests.length} tableau(x) d’évaluation</span>
      </div>
      <div class="segmented">
        <button type="button" class="${state.gradebookMode === 'per-test' ? 'active' : ''}" data-gb-mode="per-test">Tableaux par test</button>
        <button type="button" class="${state.gradebookMode === 'matrix' ? 'active' : ''}" data-gb-mode="matrix">Grand tableau global</button>
      </div>
    </div>

    ${createPanelHtml}
    ${subjectTests.length ? (state.gradebookMode === 'matrix' ? matrixHtml : perTestHtml) : emptyHtml}
  `;
}

function viewGrades() {
  const profile = activeStudentProfile();
  if (!profile || !profile.grades.length) {
    return '<div class="panel"><div class="empty">Aucune note disponible pour ce dossier.</div></div>';
  }
  const { user, grades, reportMeta, attendance } = profile;
  const dir = isDirector();
  const teacher = isTeacher();
  const preferredSubject = teacher && state.data.user.subject && !state.selectedSubject
    ? state.data.user.subject
    : state.selectedSubject;
  const active = grades.find(g => g.subject === preferredSubject) || grades[0];
  state.selectedSubject = active.subject;
  const canEditActive = canEditGradeSubject(active.subject);

  const overall = meanOfNums(grades.map(g => g.avg));
  const overallClass = meanOfNums(grades.map(g => g.classAvg));
  const overallPrev = meanOfNums(grades.map(g => hasNum(g.prevAvg) ? g.prevAvg : g.avg));
  const diffClass = hasNum(overall) && hasNum(overallClass) ? overall - overallClass : null;
  const diffPrev = hasNum(overall) && hasNum(overallPrev) ? overall - overallPrev : null;
  const totalAbs = attendance.length;
  const unjustifiedAbs = attendance.filter(a => !a.justified).length;

  const hasActiveStats = hasNum(active.classMin) && hasNum(active.classMax) && hasNum(active.classAvg);
  const spanLeft = hasActiveStats ? Math.max(0, Math.min(100, Number(active.classMin))) : 0;
  const spanWidth = hasActiveStats ? Math.max(3, Math.min(100 - spanLeft, Number(active.classMax) - spanLeft)) : 0;

  const roleBannerText = dir
    ? `<strong>Mode direction actif</strong> — Toutes les matières et la mention globale sont modifiables pour ${esc(user.name)}.`
    : teacher
      ? canEditActive
        ? `<strong>Mode enseignant (${esc(active.subject)})</strong> — Vous pouvez ajouter, modifier ou supprimer les évaluations de votre matière.`
        : `<strong>Lecture seule sur ${esc(active.subject)}</strong> — Votre compte permet de modifier uniquement « ${esc(state.data.user.subject)} ».`
      : `<strong>Mode consultation élève</strong> — Les notes, appréciations et mentions sont gérées par la direction et les enseignants.`;

  return `
    ${buildPrintableReportHtml(profile)}

    <div class="screen-report-view">
      <div class="notice-bar no-print">
        <span>${roleBannerText}</span>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${isStaff() ? `<button type="button" class="btn btn-outline" onclick="openGradebookFor('${esc(active.subject)}')">Ouvrir le carnet</button>` : ''}
          <button type="button" class="btn btn-outline" onclick="exportGradesCsv()">Exporter CSV</button>
          <button type="button" class="btn" onclick="printFullReport()">Imprimer le bulletin</button>
        </div>
      </div>

      <div class="report-header-card">
        <div>
          <div class="report-student-title">${esc(user.name)}</div>
          <div class="report-meta-grid">
            <span><strong>Dossier :</strong> <span class="mono">${esc(user.code || '—')}</span></span>
            <span><strong>Groupe :</strong> ${esc(user.grade || '—')}</span>
            <span><strong>Local :</strong> ${esc(user.homeroom || '—')}</span>
            <span><strong>Tuteur :</strong> ${esc(user.tutor || '—')}</span>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px; color:var(--muted);">Mention actuelle</div>
          <div style="font-size:15px; font-weight:700; color:var(--ink);">${esc(reportMeta.mention || 'En attente de notes')}</div>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">Mis à jour le ${esc(reportMeta.updatedAt || '—')}</div>
        </div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-cell">
          <div class="kpi-label">Moyenne générale</div>
          <div class="kpi-value">${fmtAvg(overall)}</div>
          <div class="kpi-foot">${levelLabel(overall)}</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Position vs groupe</div>
          <div class="kpi-value">${diffClass !== null ? `${diffClass >= 0 ? '+' : ''}${diffClass} pts` : '—'}</div>
          <div class="kpi-foot">${hasNum(overallClass) ? `Moyenne groupe : ${overallClass}%` : 'En attente de notes'}</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Évolution (Étape 1 → 2)</div>
          <div class="kpi-value ${diffPrev === null ? '' : diffPrev >= 0 ? 'status-ok' : 'status-bad'}">${diffPrev !== null ? `${diffPrev >= 0 ? '↑ +' : '↓ '}${diffPrev} pts` : '—'}</div>
          <div class="kpi-foot">${hasNum(overallPrev) ? `Étape 1 : ${overallPrev}%` : 'Première étape vierge'}</div>
        </div>
        <div class="kpi-cell">
          <div class="kpi-label">Assiduité liée</div>
          <div class="kpi-value">${totalAbs}</div>
          <div class="kpi-foot">${unjustifiedAbs} non justifié(s)</div>
        </div>
      </div>

      <div class="grid-main-side" style="margin-bottom:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Synthèse par matière</h2>
            <span class="list-meta">Cliquez une matière pour voir le contexte</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Matière</th>
                  <th class="num">Élève</th>
                  <th class="num">Groupe</th>
                  <th class="num">Étape 1</th>
                  <th class="num">Rang</th>
                </tr>
              </thead>
              <tbody>
                ${grades.map(g => {
                  const delta = hasNum(g.avg) && hasNum(g.prevAvg) ? g.avg - g.prevAvg : null;
                  return `
                    <tr class="is-selectable ${active.subject === g.subject ? 'is-selected' : ''}" data-select-subject="${esc(g.subject)}">
                      <td>
                        <div class="list-title">${esc(g.subject)}${teacher && canEditGradeSubject(g.subject) ? ' <span class="status-text status-ok" style="font-size:11px;">(Ma matière)</span>' : ''}</div>
                        <div class="meta-inline">
                          <span class="mono">${esc(g.code || '')}</span>
                          <span>·</span><span>${esc(g.teacher)}</span>
                          <span>·</span><span>${esc(g.credits || '')}</span>
                        </div>
                      </td>
                      <td class="num"><strong>${fmtAvg(g.avg)}</strong></td>
                      <td class="num" style="color:var(--muted);">${fmtAvg(g.classAvg)}</td>
                      <td class="num">
                        ${delta !== null
                          ? `<span class="${delta >= 0 ? 'status-ok' : 'status-bad'}" style="font-weight:600;">${delta >= 0 ? '↑+' : '↓'}${delta}</span>`
                          : '<span style="color:var(--muted);">—</span>'}
                      </td>
                      <td class="num" style="color:var(--ink-soft); font-size:12.5px;">${esc(g.rankLabel || '—')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2>${esc(active.subject)}</h2>
                <div class="list-meta">${esc(active.code || '')} · ${esc(active.teacher)} · Pondération étape ${esc(active.weightTerm || '20%')}</div>
              </div>
              <strong class="tabular" style="font-size:20px;">${fmtAvg(active.avg)}</strong>
            </div>
            <div class="panel-body">
              <div style="font-size:12.5px; font-weight:600; margin-bottom:2px;">Distribution dans le groupe (${esc(active.rankLabel || '—')})</div>
              ${hasActiveStats ? `
                <div class="range-bar" title="Plage min-max du groupe avec repère élève">
                  <div class="range-span" style="left:${spanLeft}%; width:${spanWidth}%;"></div>
                  <div class="range-avg" style="left:${active.classAvg}%;" title="Moyenne du groupe : ${active.classAvg}%"></div>
                  ${hasNum(active.avg) ? `<div class="range-student" style="left:${active.avg}%;" title="Élève : ${active.avg}%"></div>` : ''}
                </div>
                <div class="range-legend">
                  <span>Min ${active.classMin}%</span>
                  <span>Moy. groupe ${active.classAvg}%</span>
                  <span>Max ${active.classMax}%</span>
                </div>
              ` : '<div class="list-meta" style="margin-top:6px;">Aucune note enregistrée dans le groupe pour le moment.</div>'}

              <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--line);">
                <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">Compétences évaluées</div>
                ${(active.competencies || []).map(c => `
                  <div class="competency-row">
                    <div>
                      <div style="font-weight:600; color:var(--ink);">${esc(c.name)}</div>
                      <div class="mini-meter">${hasNum(c.score) ? `<div class="mini-meter-fill" style="width:${c.score}%;"></div>` : ''}</div>
                      <div class="list-meta" style="margin-top:4px;">${levelLabel(c.score)}</div>
                    </div>
                    <span style="text-align:right; color:var(--muted); font-size:12px;">Poids ${esc(c.weight)}</span>
                    <strong class="tabular" style="text-align:right;">${fmtAvg(c.score)}</strong>
                  </div>
                `).join('') || '<div class="list-meta">Aucune compétence détaillée.</div>'}
              </div>

              <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--line);">
                <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">Appréciation de l’enseignant</div>
                ${canEditActive ? `
                  <form id="subject-comment-form" style="display:flex; flex-direction:column; gap:8px;">
                    <textarea name="comment" rows="3">${esc(active.comment || '')}</textarea>
                    <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
                      ${dir ? `<input name="rankLabel" value="${esc(active.rankLabel || '')}" placeholder="Rang (ex. 5 / 20)" style="max-width:160px;" />` : `<span class="list-meta">Rang calculé automatiquement</span>`}
                      <button type="submit" class="btn btn-outline">Enregistrer l’appréciation</button>
                    </div>
                  </form>
                ` : `
                  <p class="comment-block">${esc(active.comment || 'Aucun commentaire saisi pour le moment.')}</p>
                `}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-head">
          <h2>Détail des évaluations — ${esc(active.subject)}</h2>
          <span class="list-meta">${(active.items || []).length} évaluation(s) pondérée(s)</span>
        </div>
        ${(active.items || []).map(it => {
          const isEditing = canEditActive && state.editingEvalId === it.id;
          if (isEditing) {
            return `
              <div class="eval-row" style="background:var(--surface-subtle);">
                <form class="eval-edit-form" data-item-id="${it.id}">
                  <div class="form-grid">
                    <input name="title" value="${esc(it.title)}" required />
                    <input name="type" value="${esc(it.type || 'Évaluation')}" placeholder="Type" />
                    <input name="date" type="date" value="${esc(it.date)}" />
                    <input name="rawScore" type="number" min="0" max="${it.maxScore || 100}" step="0.5" value="${hasNum(it.rawScore) ? it.rawScore : ''}" placeholder="Note brute" />
                    <input name="maxScore" type="number" min="1" max="1000" step="1" value="${it.maxScore || 100}" placeholder="Sur" />
                    <input name="weight" value="${esc(it.weight)}" placeholder="Poids (ex. 20%)" required />
                  </div>
                  <textarea name="teacherNote" rows="2" style="margin-top:8px;" placeholder="Commentaire précis sur cette évaluation">${esc(it.teacherNote || '')}</textarea>
                  <div style="display:flex; gap:8px; margin-top:8px;">
                    <button type="submit" class="btn">Sauvegarder</button>
                    <button type="button" class="btn btn-outline" onclick="cancelEditEval()">Annuler</button>
                  </div>
                </form>
              </div>
            `;
          }
          const rawDisplay = hasNum(it.rawScore) && hasNum(it.maxScore) ? `${it.rawScore} / ${it.maxScore}` : null;
          return `
            <div class="eval-row">
              <div class="eval-top">
                <div>
                  <div class="list-title">${esc(it.title)}</div>
                  <div class="meta-inline">
                    <span>${esc(it.type || 'Évaluation')}</span><span>·</span>
                    <span class="tabular">${esc(it.date)}</span><span>·</span>
                    <span>Pondération ${esc(it.weight)}</span>
                    ${rawDisplay ? `<span>·</span><span class="mono">${esc(rawDisplay)}</span>` : ''}
                  </div>
                  ${it.teacherNote ? `<div class="eval-note">${esc(it.teacherNote)}</div>` : ''}
                </div>
                <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
                  <strong class="tabular" style="font-size:16px;">${fmtAvg(it.score)}</strong>
                  ${canEditActive ? `
                    <button type="button" class="btn-ghost no-print" onclick="startEditEval(${it.id})">Modifier</button>
                    <button type="button" class="btn-ghost btn-danger-text no-print" onclick="deleteEvalItem(${it.id})">Suppr.</button>
                  ` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('') || '<div class="empty">Aucune évaluation enregistrée pour le moment. Utilisez le Carnet de notes pour créer un test pour toute la classe.</div>'}

        ${canEditActive ? `
          <div class="panel-body no-print" style="border-top:1px solid var(--line); background:var(--surface-subtle);">
            <div style="font-size:12.5px; font-weight:700; margin-bottom:10px;">Ajouter une note individuelle à ${esc(user.name)} (${esc(active.subject)})</div>
            <form id="add-eval-form">
              <div class="form-grid" style="margin-bottom:8px;">
                <input name="title" placeholder="Titre (ex. Rattrapage)" required />
                <select name="type">
                  <option>Test</option>
                  <option>Examen</option>
                  <option>Devoir noté</option>
                  <option>Laboratoire</option>
                  <option>Production écrite</option>
                  <option>Oral</option>
                </select>
                <input name="date" type="date" value="2026-12-21" required />
                <input name="rawScore" type="number" min="0" max="1000" step="0.5" placeholder="Note brute (ex. 17)" />
                <input name="maxScore" type="number" min="1" max="1000" step="1" placeholder="Sur (ex. 20)" value="20" />
                <input name="weight" placeholder="Poids (ex. 15%)" value="15%" required />
              </div>
              <div style="display:flex; gap:10px; align-items:center;">
                <input name="teacherNote" placeholder="Commentaire ou rétroaction pour l’élève (optionnel)" />
                <button type="submit" class="btn">Ajouter la note</button>
              </div>
            </form>
          </div>
        ` : ''}
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Appréciation globale de la direction</h2>
          <span class="list-meta">Marc-Antoine Pelletier, Directeur</span>
        </div>
        <div class="panel-body">
          ${dir ? `
            <form id="report-meta-form" style="display:flex; flex-direction:column; gap:10px;">
              <div class="form-grid">
                <div class="field">
                  <label>Mention du bulletin</label>
                  <select name="mention">
                    ${['En attente de notes', 'Félicitations du conseil', 'Tableau d’honneur', 'Mention très bien', 'En progression', 'Suivi pédagogique recommandé'].map(m => `
                      <option ${reportMeta.mention === m ? 'selected' : ''}>${m}</option>
                    `).join('')}
                  </select>
                </div>
                <div class="field">
                  <label>Note de cheminement</label>
                  <input name="promotionNote" value="${esc(reportMeta.promotionNote || '')}" />
                </div>
              </div>
              <div class="field">
                <label>Mot de la direction</label>
                <textarea name="directorComment" rows="3">${esc(reportMeta.directorComment || '')}</textarea>
              </div>
              <button type="submit" class="btn" style="align-self:flex-start;">Mettre à jour le bulletin</button>
            </form>
          ` : `
            <p class="comment-block">${esc(reportMeta.directorComment || '')}</p>
            <div class="list-meta" style="margin-top:12px; padding-top:10px; border-top:1px solid var(--line);">
              <strong>Cheminement :</strong> ${esc(reportMeta.promotionNote || 'Parcours régulier.')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

/* =========================================================
   VUE : MESSAGERIE ENRICHIE (MASTER-DETAIL + FILS)
   ========================================================= */

function filteredMessages() {
  const all = state.data.messages || [];
  return all.filter(m => {
    if (state.msgFolder === 'inbox' && (m.folder !== 'inbox' || m.archived)) return false;
    if (state.msgFolder === 'sent' && (m.folder !== 'sent' || m.archived)) return false;
    if (state.msgFolder === 'starred' && (!m.starred || m.archived)) return false;
    if (state.msgFolder === 'archived' && !m.archived) return false;
    if (state.msgCategory !== 'all' && m.category !== state.msgCategory) return false;
    if (state.msgStatusFilter === 'unread' && !m.unread) return false;
    if (state.msgStatusFilter === 'urgent' && m.priority !== 'Haute') return false;
    if (['open', 'pending', 'resolved'].includes(state.msgStatusFilter) && (m.status || 'open') !== state.msgStatusFilter) return false;
    const blob = [m.subject, m.from, m.to, m.body, m.category, ...(m.replies || []).map(r => r.body)].join(' ');
    return matchQuery(blob);
  });
}

function buildGroupedDirectoryOptions(directory) {
  const groups = ['Diffusion', 'Direction', 'Enseignants', 'Élèves'];
  const present = groups.filter(g => directory.some(d => d.group === g));
  if (!present.length) {
    return directory.map(d => `<option value="${esc(d.id)}" ${state.composeToId === d.id ? 'selected' : ''}>${esc(d.name)} — ${esc(d.role)}</option>`).join('');
  }
  return present.map(g => `
    <optgroup label="${esc(g)}">
      ${directory.filter(d => d.group === g).map(d => `
        <option value="${esc(d.id)}" ${state.composeToId === d.id ? 'selected' : ''}>${esc(d.name)} — ${esc(d.role)}</option>
      `).join('')}
    </optgroup>
  `).join('');
}

function viewMessages() {
  const list = filteredMessages();
  const directory = state.data.directory || [];
  const selected = !state.showNewMsgForm
    ? (list.find(m => m.id === state.selectedMsgId) || list[0] || null)
    : null;
  if (selected) state.selectedMsgId = selected.id;

  const categories = ['all', 'Académique', 'Administratif', 'Suivi', 'Rappel', 'Général'];
  const quickReplies = [
    'Bien reçu, merci.',
    'Je m’en occupe aujourd’hui.',
    'Pouvez-vous préciser ce point ?',
    'C’est noté pour le suivi.'
  ];

  const detailHtml = state.showNewMsgForm
    ? `
      <div class="msg-detail-head">
        <div class="msg-detail-subject">Nouveau message</div>
        <div class="list-meta">${isDirector() ? 'Diffusion générale, élèves et équipe enseignante.' : isTeacher() ? 'Écrivez à vos élèves, collègues ou à la direction.' : 'Votre message sera transmis à la direction ou à l’enseignant choisi.'}</div>
      </div>
      <form id="msg-form" class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid">
          <div class="field">
            <label>Destinataire</label>
            <select name="toId" id="msg-to-select" required>
              ${buildGroupedDirectoryOptions(directory)}
            </select>
          </div>
          <div class="field">
            <label>Catégorie</label>
            <select name="category">
              <option>Académique</option>
              <option>Suivi</option>
              <option>Administratif</option>
              <option>Rappel</option>
              <option>Général</option>
            </select>
          </div>
          <div class="field">
            <label>Priorité</label>
            <select name="priority">
              <option value="Normale">Normale</option>
              <option value="Haute">Haute</option>
              <option value="Basse">Basse</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>Objet</label>
          <input name="subject" placeholder="Objet précis de votre message" required />
        </div>
        <div class="field">
          <label>Référence liée (optionnel)</label>
          <input name="referenceLabel" placeholder="Ex. Devoir : Analyse littéraire — ch. 4 ou Bulletin Étape 2" />
        </div>
        <div class="composer-attach-row">
          <div class="field">
            <label>Pièce jointe (référence / nom de fichier, optionnel)</label>
            <input name="attachmentName" placeholder="Ex. plan_dissertation.pdf" />
          </div>
          <div class="field">
            <label>Taille (optionnel)</label>
            <input name="attachmentSize" placeholder="Ex. 320 Ko" />
          </div>
        </div>
        <div class="field">
          <label>Message</label>
          <textarea name="body" rows="6" placeholder="Rédigez votre message avec tous les détails utiles..." required></textarea>
        </div>
        <div style="display:flex; gap:10px;">
          <button type="submit" class="btn">Envoyer le message</button>
          <button type="button" class="btn btn-outline" onclick="cancelCompose()">Annuler</button>
        </div>
      </form>
    `
    : selected
      ? `
        <div class="msg-detail-head">
          <div class="meta-inline" style="margin-bottom:6px;">
            <span>${esc(selected.category || 'Général')}</span>
            <span>·</span>
            <span class="status-text ${selected.priority === 'Haute' ? 'status-bad' : 'status-muted'}">Priorité ${esc((selected.priority || 'Normale').toLowerCase())}</span>
            <span>·</span>
            <span class="msg-status-${esc(selected.status || 'open')}">${esc(MSG_STATUS_LABEL[selected.status || 'open'] || 'Ouvert')}</span>
            <span>·</span>
            <span class="tabular">${esc(formatDateFr(selected.date))}</span>
          </div>
          <div class="msg-detail-subject">${esc(selected.subject)}</div>
          <div class="list-meta">
            <strong>De :</strong> ${esc(selected.from)} (${esc(selected.fromRole || selected.fromEmail || '')})
            <br />
            <strong>À :</strong> ${esc(selected.to)} ${selected.toRole ? `(${esc(selected.toRole)})` : ''}
          </div>
          <div class="msg-thread-stats">
            <span>${selected.participantCount || 2} participant(s)</span>
            <span>·</span>
            <span>${(selected.replies || []).length} réponse(s)</span>
            <span>·</span>
            <span>${selected.readCount || 1} lecture(s)</span>
          </div>
          ${selected.reference ? `<div class="msg-ref-box"><strong>Contexte lié :</strong> ${esc(selected.reference.label)}</div>` : ''}
          ${(selected.attachments || []).length ? `
            <div class="msg-attachments">
              ${selected.attachments.map(a => `
                <span class="msg-attachment-chip">
                  <span>${esc(a.kind || 'DOC')}</span>
                  <strong>${esc(a.name)}</strong>
                  <span class="msg-attachment-size">${esc(a.size || '')}</span>
                </span>
              `).join('')}
            </div>
          ` : ''}
          <div class="msg-receipt-bar">
            <span><strong>Lu par :</strong> ${esc((selected.readByNames && selected.readByNames.length ? selected.readByNames : [selected.from]).join(', '))}</span>
            <select class="msg-status-select no-print" onchange="setMsgStatus(${selected.id}, this.value)" aria-label="Statut de suivi">
              <option value="open" ${(selected.status || 'open') === 'open' ? 'selected' : ''}>Suivi : Ouvert</option>
              <option value="pending" ${selected.status === 'pending' ? 'selected' : ''}>Suivi : En attente</option>
              <option value="resolved" ${selected.status === 'resolved' ? 'selected' : ''}>Suivi : Résolu</option>
            </select>
          </div>
          <div class="msg-detail-actions no-print">
            <button type="button" class="btn btn-outline" onclick="toggleStarMsg(${selected.id})">${selected.starred ? '★ Retirer favori' : '☆ Favori'}</button>
            <button type="button" class="btn btn-outline" onclick="toggleRead(${selected.id})">${selected.unread ? 'Marquer lu' : 'Marquer non lu'}</button>
            <button type="button" class="btn btn-outline" onclick="toggleArchiveMsg(${selected.id})">${selected.archived ? 'Restaurer' : 'Archiver'}</button>
            <button type="button" class="btn btn-outline" onclick="printMessageThread()">Imprimer le fil</button>
          </div>
        </div>

        <div class="msg-thread-body">
          <div class="msg-bubble ${selected.fromId === state.data.user.id ? 'is-mine' : ''}">
            <div class="msg-bubble-head">
              <div class="msg-bubble-sender">
                ${avatarHtml(selected.from, selected.fromRole)}
                <div>
                  <div class="msg-bubble-author">${esc(selected.from)}</div>
                  <div class="msg-bubble-role">${esc(selected.fromRole || '')}</div>
                </div>
              </div>
              <span class="list-meta tabular">${esc(formatDateFr(selected.date))}</span>
            </div>
            <div class="msg-bubble-text">${esc(selected.body)}</div>
          </div>

          ${(selected.replies || []).map(r => `
            <div class="msg-bubble ${r.fromId === state.data.user.id ? 'is-mine' : ''}">
              <div class="msg-bubble-head">
                <div class="msg-bubble-sender">
                  ${avatarHtml(r.from, r.fromRole)}
                  <div>
                    <div class="msg-bubble-author">${esc(r.from)}</div>
                    <div class="msg-bubble-role">${esc(r.fromRole || '')}</div>
                  </div>
                </div>
                <span class="list-meta tabular">${esc(formatDateFr(r.date))}</span>
              </div>
              <div class="msg-bubble-text">${esc(r.body)}</div>
            </div>
          `).join('')}
        </div>

        <form id="reply-form" data-msg-id="${selected.id}" class="msg-reply-box no-print">
          <div class="msg-quick-replies">
            ${quickReplies.map(txt => `<button type="button" class="msg-quick-reply-btn" data-quick-reply="${esc(txt)}">${esc(txt)}</button>`).join('')}
          </div>
          <textarea name="body" id="reply-textarea" rows="3" placeholder="Répondre dans cette conversation..." required></textarea>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <span class="list-meta">La réponse est enregistrée dans l’historique du fil.</span>
            <button type="submit" class="btn">Envoyer la réponse</button>
          </div>
        </form>
      `
      : `
        <div class="empty" style="margin:auto;">
          Sélectionnez une conversation à gauche pour lire son détail et y répondre,<br />
          ou cliquez sur « Nouveau message » pour démarrer un échange.
        </div>
      `;

  return `
    <div class="toolbar no-print">
      <div class="segmented">
        <button type="button" class="${state.msgFolder === 'inbox' ? 'active' : ''}" onclick="setMsgFolder('inbox')">Réception</button>
        <button type="button" class="${state.msgFolder === 'sent' ? 'active' : ''}" onclick="setMsgFolder('sent')">Envoyés</button>
        <button type="button" class="${state.msgFolder === 'starred' ? 'active' : ''}" onclick="setMsgFolder('starred')">Favoris</button>
        <button type="button" class="${state.msgFolder === 'archived' ? 'active' : ''}" onclick="setMsgFolder('archived')">Archives</button>
      </div>
      <div class="msg-toolbar-filters">
        <select class="msg-filter-select" onchange="setMsgCategory(this.value)">
          ${categories.map(c => `<option value="${c}" ${state.msgCategory === c ? 'selected' : ''}>${c === 'all' ? 'Toutes catégories' : c}</option>`).join('')}
        </select>
        <select class="msg-filter-select" onchange="setMsgStatusFilter(this.value)">
          <option value="all" ${state.msgStatusFilter === 'all' ? 'selected' : ''}>Tous statuts</option>
          <option value="unread" ${state.msgStatusFilter === 'unread' ? 'selected' : ''}>Non lus</option>
          <option value="urgent" ${state.msgStatusFilter === 'urgent' ? 'selected' : ''}>Urgents</option>
          <option value="open" ${state.msgStatusFilter === 'open' ? 'selected' : ''}>Ouverts</option>
          <option value="pending" ${state.msgStatusFilter === 'pending' ? 'selected' : ''}>En attente</option>
          <option value="resolved" ${state.msgStatusFilter === 'resolved' ? 'selected' : ''}>Résolus</option>
        </select>
        <button type="button" class="btn" onclick="openCompose()">Nouveau message</button>
      </div>
    </div>

    <div class="msg-shell">
      <div class="msg-list-pane no-print">
        <div class="msg-list-head">
          <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:600; color:var(--muted);">
            <span>${list.length} conversation(s)</span>
            <span>${list.filter(m => m.unread).length} non lu(s)</span>
          </div>
        </div>
        <div class="msg-items">
          ${list.map(m => {
            const partner = state.msgFolder === 'sent' ? m.to : m.from;
            const partnerRole = state.msgFolder === 'sent' ? m.toRole : m.fromRole;
            const st = m.status || 'open';
            return `
              <button type="button" class="msg-item ${selected && selected.id === m.id ? 'active' : ''} ${m.unread ? 'unread' : ''}" onclick="selectMessage(${m.id})">
                ${avatarHtml(partner, partnerRole)}
                <div class="msg-item-body">
                  <div class="msg-item-top">
                    <span style="font-weight:600; color:${m.unread ? 'var(--ink)' : 'var(--ink-soft)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(state.msgFolder === 'sent' ? 'À : ' + m.to : m.from)}</span>
                    <span class="tabular" style="flex-shrink:0;">${esc(shortDateFr(m.date))}</span>
                  </div>
                  <div class="msg-item-subject">${m.starred ? '★ ' : ''}${esc(m.subject)}</div>
                  <div class="msg-item-snippet">${esc(m.body)}</div>
                  <div class="msg-item-meta">
                    <span>${esc(m.category || 'Général')}${m.priority === 'Haute' ? ' · Urgent' : ''}${(m.replies || []).length ? ` · ${m.replies.length} rép.` : ''}${(m.attachments || []).length ? ` · ${m.attachments.length} PJ` : ''}</span>
                    ${m.unread ? '<span class="status-text status-accent">Non lu</span>' : `<span class="msg-status-${esc(st)}" style="font-size:11px;">${esc(MSG_STATUS_LABEL[st] || 'Ouvert')}</span>`}
                  </div>
                </div>
              </button>
            `;
          }).join('') || '<div class="empty">Aucun message dans ce dossier.</div>'}
        </div>
      </div>

      <div class="msg-detail-pane">
        ${detailHtml}
      </div>
    </div>
  `;
}

/* =========================================================
   AUTRES VUES : HORAIRE, DEVOIRS, RESSOURCES, NOTES, ASSIDUITÉ, COMMUNIQUÉS
   ========================================================= */

function viewSchedule() {
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];
  const { schedule, events } = state.data;
  const canManage = isDirector();

  return `
    <div class="week-grid" style="margin-bottom:22px;">
      ${days.map(day => {
        const slots = schedule.filter(s => s.day === day);
        return `
          <div class="day-col">
            <div class="day-head">${day}</div>
            ${slots.map(s => `
              <div class="slot">
                <div class="slot-time">${esc(s.period)} · ${esc(s.time)}</div>
                <div class="slot-sub">${esc(s.subject)}</div>
                <div class="slot-meta">Local ${esc(s.room)} · ${esc(s.teacher)}</div>
              </div>
            `).join('')}
          </div>
        `;
      }).join('')}
    </div>

    <div class="grid-main-side">
      <div class="panel">
        <div class="panel-head"><h2>Événements et échéances</h2></div>
        ${events.filter(e => matchQuery(e.title + ' ' + e.category)).map(e => `
          <div class="list-row">
            <div>
              <div class="list-title">${esc(e.title)}</div>
              <div class="list-meta">${esc(e.date)} · ${esc(e.time)} · ${esc(e.place)} · ${e.isSchool ? 'École' : 'Personnel'}</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="status-text status-muted">${esc(e.category)}</span>
              ${(canManage || (!e.isSchool && e.ownerId === state.data.user.id)) ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteEvent(${e.id})">Suppr.</button>` : ''}
            </div>
          </div>
        `).join('') || '<div class="empty">Aucun événement.</div>'}
      </div>

      <div class="panel" style="align-self:start;">
        <div class="panel-head"><h2>${canManage ? 'Ajouter un événement scolaire' : 'Ajouter un rappel personnel'}</h2></div>
        <form id="event-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
          <input name="title" placeholder="Titre (ex. Étude groupe maths)" required />
          <div class="form-grid">
            <input name="date" type="date" required />
            <input name="time" placeholder="Heure (ex. 12:15)" />
          </div>
          <div class="form-grid">
            <input name="place" placeholder="Local / Lieu" />
            <select name="category">
              <option>${canManage ? 'Examen' : 'Personnel'}</option>
              <option>Soutien</option>
              <option>Échéance</option>
              <option>Parascolaire</option>
            </select>
          </div>
          <button class="btn" type="submit" style="align-self:flex-start;">Ajouter à l’agenda</button>
        </form>
      </div>
    </div>
  `;
}

function viewAssignments() {
  const canManageSchool = isStaff();
  const all = state.data.assignments.filter(a => {
    const okFilter = state.taskFilter === 'all' || a.status === state.taskFilter;
    return okFilter && matchQuery(a.title + ' ' + a.subject + ' ' + a.details);
  });

  const listHtml = `
    <div class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Travail</th>
              <th>Matière</th>
              <th>Échéance</th>
              <th>Priorité</th>
              <th>Statut</th>
              <th class="num">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${all.map(a => `
              <tr>
                <td>
                  <div class="list-title">${esc(a.title)}</div>
                  <div class="meta-inline">
                    <span>${a.isSchool ? 'Officiel' : 'Personnel'}</span>
                    <span>·</span><span>${esc(a.weight)}</span>
                    ${a.details ? `<span>·</span><span>${esc(a.details)}</span>` : ''}
                  </div>
                </td>
                <td>${esc(a.subject)}</td>
                <td class="tabular">${esc(a.due)}</td>
                <td><span class="status-text ${a.priority === 'Haute' ? 'status-bad' : 'status-muted'}">${esc(a.priority)}</span></td>
                <td>
                  <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:5px 8px;">
                    <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                    <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                    <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                  </select>
                </td>
                <td class="num">
                  ${a.canDelete ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteTask(${a.id})">Suppr.</button>` : '<span class="list-meta">Officiel</span>'}
                </td>
              </tr>
            `).join('') || '<tr><td colspan="6" class="empty">Aucun travail trouvé.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  const kanbanHtml = `
    <div class="kanban">
      ${['todo', 'in_progress', 'submitted'].map(col => {
        const items = all.filter(a => a.status === col);
        return `
          <div class="kanban-col">
            <div class="kanban-col-head">
              <span>${STATUS_LABEL[col]}</span>
              <span class="tabular" style="color:var(--muted);">${items.length}</span>
            </div>
            ${items.map(a => `
              <div class="kanban-card">
                <div class="list-meta">${esc(a.subject)} · ${esc(a.due)}</div>
                <div class="list-title" style="margin:4px 0 8px;">${esc(a.title)}</div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:4px 6px; font-size:12px;">
                    <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                    <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                    <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                  </select>
                  ${a.canDelete ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteTask(${a.id})">Suppr.</button>` : ''}
                </div>
              </div>
            `).join('') || '<div class="empty">Vide</div>'}
          </div>
        `;
      }).join('')}
    </div>
  `;

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head"><h2>${canManageSchool ? 'Publier un devoir officiel' : 'Ajouter une tâche personnelle'}</h2></div>
      <form id="task-form" class="panel-body">
        <div class="form-grid" style="margin-bottom:10px;">
          <input name="title" placeholder="Titre du travail" required />
          <input name="subject" placeholder="Matière" required />
          <input name="due" type="date" required />
          <select name="priority">
            <option value="Normale">Priorité normale</option>
            <option value="Haute">Priorité haute</option>
            <option value="Basse">Priorité basse</option>
          </select>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <input name="details" placeholder="Consignes ou notes rapides (optionnel)" />
          ${canManageSchool ? '<input name="weight" placeholder="Poids (ex. 10%)" style="max-width:120px;" />' : ''}
          <button class="btn" type="submit">Ajouter</button>
        </div>
      </form>
    </div>

    <div class="toolbar">
      <div class="segmented">
        <button type="button" class="${state.taskFilter === 'all' ? 'active' : ''}" onclick="setTaskFilter('all')">Tous</button>
        <button type="button" class="${state.taskFilter === 'todo' ? 'active' : ''}" onclick="setTaskFilter('todo')">À faire</button>
        <button type="button" class="${state.taskFilter === 'in_progress' ? 'active' : ''}" onclick="setTaskFilter('in_progress')">En cours</button>
        <button type="button" class="${state.taskFilter === 'submitted' ? 'active' : ''}" onclick="setTaskFilter('submitted')">Remis</button>
      </div>
      <div class="segmented">
        <button type="button" class="${state.taskLayout === 'list' ? 'active' : ''}" onclick="setTaskLayout('list')">Liste</button>
        <button type="button" class="${state.taskLayout === 'kanban' ? 'active' : ''}" onclick="setTaskLayout('kanban')">Kanban</button>
      </div>
    </div>

    ${state.taskLayout === 'list' ? listHtml : kanbanHtml}
  `;
}

function viewResources() {
  const canManage = isStaff();
  const teacherSubject = isTeacher() ? state.data.user.subject : '';
  const subjects = [...new Set(state.data.resources.map(r => r.subject))];
  const items = state.data.resources.filter(r =>
    (state.resourceFilter === 'all' || r.subject === state.resourceFilter) &&
    matchQuery(r.title + ' ' + r.subject + ' ' + r.teacher + ' ' + (r.description || ''))
  );

  return `
    ${canManage ? `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Publier une ressource pédagogique</h2></div>
        <form id="resource-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="title" placeholder="Titre du document ou lien" required />
            <input name="subject" placeholder="Matière" value="${esc(teacherSubject)}" ${teacherSubject ? 'readonly' : ''} required />
            <select name="type">
              <option>PDF</option>
              <option>Vidéo</option>
              <option>Guide</option>
              <option>Lien</option>
            </select>
            <input name="size" placeholder="Taille / Durée (ex. 1.2 Mo)" />
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <input name="description" placeholder="Courte description du contenu (optionnel)" />
            <button type="submit" class="btn">Publier</button>
          </div>
        </form>
      </div>
    ` : ''}

    <div class="toolbar">
      <div class="segmented">
        <button type="button" class="${state.resourceFilter === 'all' ? 'active' : ''}" onclick="setResourceFilter('all')">Toutes</button>
        ${subjects.map(s => `<button type="button" class="${state.resourceFilter === s ? 'active' : ''}" data-resource-filter="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
    </div>

    <div class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Document / Lien</th>
              <th>Matière</th>
              <th>Enseignant</th>
              <th>Type</th>
              <th class="num">Taille</th>
              <th class="num">Publié le</th>
              ${canManage ? '<th class="num">Action</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${items.map(r => `
              <tr>
                <td>
                  <div class="list-title">${esc(r.title)}</div>
                  ${r.description ? `<div class="list-meta">${esc(r.description)}</div>` : ''}
                </td>
                <td>${esc(r.subject)}</td>
                <td>${esc(r.teacher)}</td>
                <td>${esc(r.type)}</td>
                <td class="num">${esc(r.size)}</td>
                <td class="num">${esc(r.updatedAt)}</td>
                ${canManage ? `<td class="num"><button type="button" class="btn-ghost btn-danger-text" onclick="deleteResource(${r.id})">Suppr.</button></td>` : ''}
              </tr>
            `).join('') || `<tr><td colspan="${canManage ? 7 : 6}" class="empty">Aucune ressource trouvée.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function viewNotes() {
  const notes = [...state.data.notes]
    .filter(n => matchQuery(n.title + ' ' + n.content + ' ' + n.tag))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head"><h2>Nouvelle note personnelle</h2></div>
      <form id="note-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
        <div class="form-grid">
          <input name="title" placeholder="Titre" required />
          <select name="tag">
            <option>Général</option>
            <option>Examen</option>
            <option>Projet</option>
            <option>Rappel</option>
          </select>
        </div>
        <textarea name="content" rows="2" placeholder="Contenu de ta note..." required></textarea>
        <button class="btn" type="submit" style="align-self:flex-start;">Enregistrer</button>
      </form>
    </div>

    <div class="grid-3">
      ${notes.map(n => `
        <div class="panel">
          <div class="panel-head">
            <span class="status-text ${n.pinned ? 'status-accent' : 'status-muted'}">${n.pinned ? '★ Épinglée · ' : ''}${esc(n.tag)}</span>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn-ghost" onclick="togglePin(${n.id})">${n.pinned ? 'Détacher' : 'Épingler'}</button>
              <button type="button" class="btn-ghost btn-danger-text" onclick="deleteNote(${n.id})">Suppr.</button>
            </div>
          </div>
          <div class="panel-body">
            <div class="list-title" style="margin-bottom:6px;">${esc(n.title)}</div>
            <p style="font-size:13px; color:var(--ink-soft);">${esc(n.content)}</p>
            <div class="list-meta" style="margin-top:10px;">Mis à jour le ${esc(n.updatedAt)}</div>
          </div>
        </div>
      `).join('') || '<div class="empty">Aucune note enregistrée.</div>'}
    </div>
  `;
}

function viewAttendance() {
  const profile = activeStudentProfile();
  if (!profile) return '<div class="panel"><div class="empty">Aucun dossier sélectionné.</div></div>';
  const { user, attendance } = profile;
  const canAdd = isStaff();
  const canEdit = isDirector();
  const teacherSubject = isTeacher() ? state.data.user.subject : 'Mathématiques SN';
  const justified = attendance.filter(a => a.justified).length;

  return `
    ${!canAdd ? `
      <div class="notice-bar">
        <span><strong>Consultation seule</strong> — Pour justifier une absence ou un retard, contactez la direction via la messagerie.</span>
        <button type="button" class="btn btn-outline" onclick="go('messages')">Écrire à la direction</button>
      </div>
    ` : `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>${canEdit ? 'Ajouter une mention d’assiduité' : 'Signaler une absence / un retard'} — ${esc(user.name)}</h2></div>
        <form id="attendance-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="date" type="date" value="2026-12-21" required />
            <input name="period" placeholder="Période (ex. P1, Journée)" value="P1" />
            <input name="subject" placeholder="Matière" value="${esc(teacherSubject)}" ${isTeacher() ? 'readonly' : ''} />
            <input name="type" placeholder="Type (ex. Retard 5 min)" required />
          </div>
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
            <input name="note" placeholder="Motif ou note de suivi" style="flex:1; min-width:200px;" />
            ${canEdit ? `
              <label style="display:inline-flex; align-items:center; gap:6px; font-size:13px; white-space:nowrap;">
                <input type="checkbox" name="justified" style="width:auto;" /> Déjà justifié
              </label>
            ` : ''}
            <button type="submit" class="btn">Enregistrer</button>
          </div>
        </form>
      </div>
    `}

    <div class="kpi-strip kpi-3">
      <div class="kpi-cell">
        <div class="kpi-label">Total des mentions</div>
        <div class="kpi-value">${attendance.length}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Justifiées</div>
        <div class="kpi-value status-ok">${justified}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">En attente</div>
        <div class="kpi-value status-bad">${attendance.length - justified}</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><h2>Historique complet — ${esc(user.name)}</h2></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Période</th>
              <th>Matière</th>
              <th>Mention</th>
              <th>Note</th>
              <th>Statut</th>
              ${canEdit ? '<th class="num">Actions</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${attendance.map(a => `
              <tr>
                <td class="tabular">${esc(a.date)}</td>
                <td>${esc(a.period)}</td>
                <td>${esc(a.subject)}</td>
                <td class="list-title">${esc(a.type)}</td>
                <td style="color:var(--muted);">${esc(a.note)}</td>
                <td><span class="status-text ${a.justified ? 'status-ok' : 'status-bad'}">${a.justified ? 'Justifié' : 'Non justifié'}</span></td>
                ${canEdit ? `
                  <td class="num">
                    <button type="button" class="btn-ghost" onclick="toggleJustified(${a.id}, ${!a.justified})">${a.justified ? 'Marquer non justifié' : 'Justifier'}</button>
                    <button type="button" class="btn-ghost btn-danger-text" onclick="deleteAttendance(${a.id})">Suppr.</button>
                  </td>
                ` : ''}
              </tr>
            `).join('') || `<tr><td colspan="${canEdit ? 7 : 6}" class="empty">Aucune mention d’assiduité enregistrée.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function viewAnnouncements() {
  const canManage = isDirector();
  return `
    ${canManage ? `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Publier un communiqué officiel</h2></div>
        <form id="announcement-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
          <div class="form-grid">
            <input name="title" placeholder="Titre du communiqué" required />
            <select name="category">
              <option>Vie scolaire</option>
              <option>Ressources</option>
              <option>Examens</option>
              <option>Parents & Élèves</option>
            </select>
            <select name="priority">
              <option>Normale</option>
              <option>Importante</option>
            </select>
          </div>
          <textarea name="body" rows="3" placeholder="Contenu du communiqué..." required></textarea>
          <button type="submit" class="btn" style="align-self:flex-start;">Publier le communiqué</button>
        </form>
      </div>
    ` : ''}

    <div style="display:flex; flex-direction:column; gap:14px;">
      ${state.data.announcements.filter(a => matchQuery(a.title + ' ' + a.body)).map(a => `
        <article class="panel">
          <div class="panel-head">
            <div>
              <h2>${esc(a.title)}</h2>
              <div class="meta-inline">
                <span>${esc(a.category)}</span><span>·</span>
                <span class="tabular">${esc(a.date)}</span>
                ${a.priority === 'Importante' ? '<span>·</span><span class="status-text status-bad">Importante</span>' : ''}
              </div>
            </div>
            ${canManage ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteAnnouncement(${a.id})">Suppr.</button>` : ''}
          </div>
          <div class="panel-body">
            <p style="font-size:13.5px; color:var(--ink-soft); margin-bottom:8px; line-height:1.6;">${esc(a.body)}</p>
            <div class="list-meta">Publié par ${esc(a.author)}</div>
          </div>
        </article>
      `).join('') || '<div class="panel"><div class="empty">Aucun communiqué publié.</div></div>'}
    </div>
  `;
}

/* =========================================================
   RENDU & LIAISON DES FORMULAIRES
   ========================================================= */

function render() {
  if (!state.data) return;
  document.getElementById('page-title').textContent = pageTitleOf(state.view);

  const map = {
    dashboard: isDirector() ? viewDirectorDashboard : isTeacher() ? viewTeacherDashboard : viewStudentDashboard,
    gradebook: viewGradebook,
    students: viewStudents,
    schedule: viewSchedule,
    assignments: viewAssignments,
    resources: viewResources,
    grades: viewGrades,
    messages: viewMessages,
    notes: viewNotes,
    attendance: viewAttendance,
    announcements: viewAnnouncements
  };

  const fn = map[state.view] || map.dashboard;
  document.getElementById('view-root').innerHTML = fn();
  bindForms();
}

function bindForms() {
  const bind = (id, handler) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.onsubmit = async e => {
      e.preventDefault();
      try {
        await handler(el);
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    };
  };

  bind('task-form', async f => {
    const body = Object.fromEntries(new FormData(f));
    await api('/api/assignments', { method: 'POST', body: JSON.stringify(body) });
    toast(isDirector() ? 'Devoir officiel publié' : 'Tâche personnelle ajoutée');
    await loadData();
  });

  bind('event-form', async f => {
    const body = Object.fromEntries(new FormData(f));
    await api('/api/events', { method: 'POST', body: JSON.stringify(body) });
    toast('Événement ajouté à l’agenda');
    await loadData();
  });

  bind('msg-form', async f => {
    const raw = Object.fromEntries(new FormData(f));
    const attachments = [];
    if (raw.attachmentName && String(raw.attachmentName).trim()) {
      const name = String(raw.attachmentName).trim();
      const ext = name.includes('.') ? name.split('.').pop().toUpperCase().slice(0, 6) : 'DOC';
      attachments.push({ name, size: String(raw.attachmentSize || '').trim() || 'Document', kind: ext });
    }
    const created = await api('/api/messages', {
      method: 'POST',
      body: JSON.stringify({
        toId: raw.toId,
        category: raw.category,
        priority: raw.priority,
        subject: raw.subject,
        referenceLabel: raw.referenceLabel,
        body: raw.body,
        attachments
      })
    });
    state.showNewMsgForm = false;
    state.composeToId = null;
    state.msgFolder = 'sent';
    state.selectedMsgId = created.id;
    toast('Message envoyé');
    await loadData();
  });

  bind('reply-form', async f => {
    const msgId = Number(f.dataset.msgId);
    const body = Object.fromEntries(new FormData(f));
    await api(`/api/messages/${msgId}/reply`, { method: 'POST', body: JSON.stringify(body) });
    toast('Réponse envoyée');
    await loadData();
  });

  bind('note-form', async f => {
    await api('/api/notes', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    toast('Note enregistrée');
    await loadData();
  });

  bind('resource-form', async f => {
    await api('/api/resources', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    toast('Ressource publiée');
    await loadData();
  });

  bind('announcement-form', async f => {
    await api('/api/announcements', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    toast('Communiqué publié');
    await loadData();
  });

  bind('create-student-form', async f => {
    await api('/api/students', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    toast('Nouvel élève inscrit');
    await loadData();
  });

  bind('create-teacher-form', async f => {
    await api('/api/teachers', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
    toast('Compte enseignant créé');
    await loadData();
  });

  bind('add-eval-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    payload.subject = state.selectedSubject;
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/items`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    toast('Évaluation ajoutée et moyenne recalculée');
    await loadData();
  });

  bind('subject-comment-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/${encodeURIComponent(state.selectedSubject)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    toast('Appréciation enregistrée');
    await loadData();
  });

  bind('report-meta-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/report`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    toast('Bulletin mis à jour');
    await loadData();
  });

  bind('attendance-form', async f => {
    const fd = new FormData(f);
    const payload = {
      date: fd.get('date'),
      period: fd.get('period'),
      subject: fd.get('subject'),
      type: fd.get('type'),
      note: fd.get('note'),
      justified: fd.get('justified') === 'on'
    };
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/attendance`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    toast('Mention d’assiduité enregistrée');
    await loadData();
  });

  document.querySelectorAll('[data-open-subject]').forEach(el => {
    el.addEventListener('click', () => {
      state.selectedSubject = el.dataset.openSubject;
      state.editingEvalId = null;
      window.go('grades');
    });
  });

  document.querySelectorAll('[data-select-subject]').forEach(el => {
    el.addEventListener('click', () => {
      state.selectedSubject = el.dataset.selectSubject;
      state.editingEvalId = null;
      render();
    });
  });

  document.querySelectorAll('[data-resource-filter]').forEach(el => {
    el.addEventListener('click', () => {
      state.resourceFilter = el.dataset.resourceFilter;
      render();
    });
  });

  document.querySelectorAll('[data-open-student-subj]').forEach(el => {
    el.addEventListener('click', () => {
      state.selectedStudentId = el.dataset.openStudentSubj;
      state.selectedSubject = isTeacher() ? (state.data.user.subject || null) : null;
      state.editingEvalId = null;
      window.go('grades');
    });
  });

  document.querySelectorAll('[data-reset-pw-id]').forEach(el => {
    el.addEventListener('click', () => {
      openPasswordModal({
        mode: 'reset',
        userId: el.dataset.resetPwId,
        name: el.dataset.resetPwName,
        email: el.dataset.resetPwEmail,
        role: el.dataset.resetPwRole
      });
    });
  });

  document.querySelectorAll('[data-quick-reply]').forEach(el => {
    el.addEventListener('click', () => {
      const box = document.getElementById('reply-textarea');
      if (box) {
        box.value = box.value ? `${box.value.trim()} ${el.dataset.quickReply}` : el.dataset.quickReply;
        box.focus();
      }
    });
  });

  document.querySelectorAll('.eval-edit-form').forEach(f => {
    f.onsubmit = async e => {
      e.preventDefault();
      try {
        const itemId = f.dataset.itemId;
        const payload = Object.fromEntries(new FormData(f));
        await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        state.editingEvalId = null;
        toast('Note modifiée et moyenne recalculée');
        await loadData();
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    };
  });

  // --- Carnet de notes (tableaux par test + grand tableau global) ---

  const gbSubjSelect = document.getElementById('gb-subject-select');
  if (gbSubjSelect) {
    gbSubjSelect.addEventListener('change', () => {
      state.gradebookSubject = gbSubjSelect.value;
      state.editingTestId = null;
      state.confirmDeleteTestId = null;
      render();
    });
  }

  document.querySelectorAll('[data-gb-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.gradebookMode = btn.dataset.gbMode;
      state.editingTestId = null;
      state.confirmDeleteTestId = null;
      render();
    });
  });

  bind('gb-create-test-form', async f => {
    const raw = Object.fromEntries(new FormData(f));
    const created = await api('/api/gradebook/tests', {
      method: 'POST',
      body: JSON.stringify({
        subject: state.gradebookSubject,
        title: raw.title,
        type: raw.type,
        date: raw.date,
        maxScore: Number(raw.maxScore),
        weight: raw.weight
      })
    });
    state.editingTestId = null;
    state.confirmDeleteTestId = null;
    toast(`Tableau créé : ${created.title}`);
    await loadData();
  });

  document.querySelectorAll('[data-toggle-edit-test]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.toggleEditTest);
      state.editingTestId = state.editingTestId === id ? null : id;
      state.confirmDeleteTestId = null;
      render();
    });
  });

  document.querySelectorAll('[data-ask-delete-test]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.confirmDeleteTestId = Number(btn.dataset.askDeleteTest);
      render();
    });
  });

  document.querySelectorAll('[data-cancel-delete-test]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.confirmDeleteTestId = null;
      render();
    });
  });

  document.querySelectorAll('[data-confirm-delete-test]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.confirmDeleteTest);
      try {
        await api(`/api/gradebook/tests/${id}`, { method: 'DELETE' });
        state.confirmDeleteTestId = null;
        state.editingTestId = null;
        toast('Évaluation supprimée de toute la classe');
        await loadData();
      } catch (err) {
        toast(err.message || 'Suppression impossible', true);
      }
    });
  });

  document.querySelectorAll('[data-gb-meta-form]').forEach(f => {
    f.onsubmit = async e => {
      e.preventDefault();
      try {
        const id = Number(f.dataset.gbMetaForm);
        const raw = Object.fromEntries(new FormData(f));
        await api(`/api/gradebook/tests/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: raw.title,
            type: raw.type,
            date: raw.date,
            maxScore: Number(raw.maxScore),
            weight: raw.weight
          })
        });
        state.editingTestId = null;
        toast('Paramètres mis à jour et pourcentages recalculés');
        await loadData();
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    };
  });

  // Calcul live du % et détection des modifications sans re-render
  const refreshTestLiveStats = testId => {
    const rawInputs = [...document.querySelectorAll(`[data-gb-input="raw"][data-test-id="${testId}"]`)];
    const noteInputs = [...document.querySelectorAll(`[data-gb-input="note"][data-test-id="${testId}"]`)];
    let dirty = false;
    const pcts = [];

    for (const inp of rawInputs) {
      const max = Number(inp.dataset.max) || 100;
      const valStr = String(inp.value).trim();
      const orig = String(inp.dataset.orig ?? '');
      const isDirty = valStr !== orig;
      inp.classList.toggle('is-dirty', isDirty);
      if (isDirty) dirty = true;

      const pctEl = document.querySelector(`[data-pct-cell="${testId}-${CSS.escape(inp.dataset.studentId)}"]`);
      if (valStr === '') {
        inp.classList.remove('is-invalid');
        if (pctEl) {
          if (pctEl.classList.contains('gb-matrix-pct')) {
            pctEl.textContent = `/ ${max}`;
          } else {
            pctEl.textContent = '—';
            pctEl.className = 'gb-pct-cell is-empty';
          }
        }
      } else {
        const num = Number(valStr.replace(',', '.'));
        if (!Number.isFinite(num) || num < 0 || num > max) {
          inp.classList.add('is-invalid');
          if (pctEl) {
            pctEl.textContent = 'Invalide';
            if (!pctEl.classList.contains('gb-matrix-pct')) pctEl.className = 'gb-pct-cell is-bad';
          }
        } else {
          inp.classList.remove('is-invalid');
          const pct = Math.round((num / max) * 1000) / 10;
          pcts.push(pct);
          if (pctEl) {
            pctEl.textContent = `${pct}%`;
            if (!pctEl.classList.contains('gb-matrix-pct')) pctEl.className = `gb-pct-cell ${pctToneClass(pct)}`;
          }
        }
      }
    }

    for (const inp of noteInputs) {
      if (String(inp.value) !== String(inp.dataset.orig ?? '')) dirty = true;
    }

    const mean = pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10 : null;
    const avgPill = document.querySelector(`[data-stat-avg="${testId}"]`);
    if (avgPill) avgPill.innerHTML = `Moyenne : <strong>${fmtAvg(mean)}</strong>`;
    const countPill = document.querySelector(`[data-stat-count="${testId}"]`);
    if (countPill) countPill.innerHTML = `Saisis : <strong>${pcts.length}/${rawInputs.length}</strong>`;
    const footSum = document.querySelector(`[data-footer-summary="${testId}"]`);
    if (footSum) footSum.innerHTML = `Moyenne actuelle : <strong>${fmtAvg(mean)}</strong> · ${pcts.length}/${rawInputs.length} note(s) saisie(s)`;
    const dirtyBadge = document.querySelector(`[data-dirty-badge="${testId}"]`);
    if (dirtyBadge) dirtyBadge.hidden = !dirty;
  };

  document.querySelectorAll('[data-gb-input]').forEach(inp => {
    inp.addEventListener('input', () => {
      refreshTestLiveStats(inp.dataset.testId);
    });
  });

  const saveSingleTestScores = async testId => {
    const rawInputs = [...document.querySelectorAll(`[data-gb-input="raw"][data-test-id="${testId}"]`)];
    const invalid = rawInputs.find(inp => inp.classList.contains('is-invalid'));
    if (invalid) {
      invalid.focus();
      throw new Error(`Note brute hors limite (0 à ${invalid.dataset.max}).`);
    }
    const noteMap = new Map();
    document.querySelectorAll(`[data-gb-input="note"][data-test-id="${testId}"]`).forEach(inp => {
      noteMap.set(inp.dataset.studentId, inp.value);
    });
    const entries = rawInputs.map(inp => {
      const entry = {
        studentId: inp.dataset.studentId,
        rawScore: String(inp.value).trim() === '' ? null : Number(String(inp.value).replace(',', '.'))
      };
      if (noteMap.has(inp.dataset.studentId)) {
        entry.teacherNote = noteMap.get(inp.dataset.studentId);
      }
      return entry;
    });
    await api(`/api/gradebook/tests/${testId}/scores`, {
      method: 'PUT',
      body: JSON.stringify({ entries })
    });
  };

  document.querySelectorAll('[data-save-test]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const testId = Number(btn.dataset.saveTest);
      btn.disabled = true;
      try {
        await saveSingleTestScores(testId);
        toast('Notes brutes enregistrées et moyennes recalculées');
        await loadData();
      } catch (err) {
        btn.disabled = false;
        toast(err.message || 'Erreur lors de la sauvegarde', true);
      }
    });
  });

  const saveMatrixAll = async btn => {
    const testIds = [...new Set([...document.querySelectorAll('#gb-matrix-card [data-gb-input="raw"]')].map(el => Number(el.dataset.testId)))];
    if (!testIds.length) return;
    btn.disabled = true;
    try {
      for (const tid of testIds) {
        await saveSingleTestScores(tid);
      }
      toast('Tout le grand tableau a été enregistré');
      await loadData();
    } catch (err) {
      btn.disabled = false;
      toast(err.message || 'Erreur lors de la sauvegarde', true);
    }
  };
  const matrixBtnTop = document.getElementById('gb-save-all-matrix');
  if (matrixBtnTop) matrixBtnTop.addEventListener('click', () => saveMatrixAll(matrixBtnTop));
  const matrixBtnFoot = document.getElementById('gb-save-all-matrix-foot');
  if (matrixBtnFoot) matrixBtnFoot.addEventListener('click', () => saveMatrixAll(matrixBtnFoot));
}

/* =========================================================
   ACTIONS GLOBALES EXPOSÉES
   ========================================================= */

window.go = v => {
  state.view = v;
  state.editingEvalId = null;
  document.getElementById('director-student-picker').hidden = !(isStaff() && ['grades', 'attendance'].includes(v));
  renderNav();
  render();
};

window.openStudentGrades = id => {
  state.selectedStudentId = id;
  state.selectedSubject = null;
  state.editingEvalId = null;
  window.go('grades');
};

window.openGradebookFor = subject => {
  if (subject) state.gradebookSubject = subject;
  state.editingTestId = null;
  state.confirmDeleteTestId = null;
  window.go('gradebook');
};

window.openStudentAttendance = id => {
  state.selectedStudentId = id;
  window.go('attendance');
};

window.composeTo = id => {
  state.composeToId = id;
  state.showNewMsgForm = true;
  window.go('messages');
};

window.openCompose = () => {
  state.showNewMsgForm = true;
  render();
};

window.cancelCompose = () => {
  state.showNewMsgForm = false;
  state.composeToId = null;
  render();
};

window.selectMessage = async id => {
  state.showNewMsgForm = false;
  state.selectedMsgId = id;
  const msg = (state.data.messages || []).find(m => m.id === id);
  if (msg && msg.unread) {
    try {
      await api(`/api/messages/${id}/read`, { method: 'PATCH', body: JSON.stringify({ read: true }) });
      await loadData();
      return;
    } catch { /* conserve affichage */ }
  }
  render();
};

window.openMessage = id => {
  state.view = 'messages';
  state.msgFolder = 'inbox';
  window.selectMessage(id);
  renderNav();
};

window.setTaskLayout = l => { state.taskLayout = l; render(); };
window.setTaskFilter = f => { state.taskFilter = f; render(); };
window.setResourceFilter = f => { state.resourceFilter = f; render(); };
window.setMsgFolder = f => { state.msgFolder = f; state.showNewMsgForm = false; render(); };
window.setMsgCategory = c => { state.msgCategory = c; render(); };
window.setMsgStatusFilter = s => { state.msgStatusFilter = s; render(); };
window.selectSubject = s => { state.selectedSubject = s; state.editingEvalId = null; render(); };
window.startEditEval = id => { state.editingEvalId = id; render(); };
window.cancelEditEval = () => { state.editingEvalId = null; render(); };

window.setMsgStatus = async (id, status) => {
  try {
    await api(`/api/messages/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast(`Statut mis à jour : ${MSG_STATUS_LABEL[status] || status}`);
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.printFullReport = () => {
  document.body.classList.remove('print-message-mode');
  document.body.classList.add('print-report-mode');
  const cleanup = () => {
    document.body.classList.remove('print-report-mode');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1200);
};

window.printMessageThread = () => {
  document.body.classList.remove('print-report-mode');
  document.body.classList.add('print-message-mode');
  const cleanup = () => {
    document.body.classList.remove('print-message-mode');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 1200);
};

window.exportGradesCsv = () => {
  const profile = activeStudentProfile();
  if (!profile || !profile.grades.length) return;
  const { user, grades, reportMeta } = profile;
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Élève', 'Dossier', 'Groupe', 'Étape', 'Mention', 'Code', 'Matière', 'Enseignant', 'Évaluation', 'Type', 'Date', 'Note brute', 'Note max', 'Note (%)', 'Pondération', 'Moyenne matière (%)', 'Moyenne groupe (%)', 'Étape 1 (%)', 'Rang', 'Commentaire']
      .map(csvCell).join(';')
  ];
  for (const g of grades) {
    const items = Array.isArray(g.items) && g.items.length
      ? g.items
      : [{ title: 'Aucune évaluation', type: '—', date: reportMeta.updatedAt || '', rawScore: '', maxScore: '', score: g.avg ?? '', weight: '—' }];
    for (const it of items) {
      lines.push([
        user.name, user.code || '', user.grade || '', reportMeta.term || '', reportMeta.mention || '',
        g.code || '', g.subject, g.teacher, it.title, it.type || '', it.date || '',
        it.rawScore ?? '', it.maxScore ?? '', it.score ?? '', it.weight || '',
        g.avg ?? '', g.classAvg ?? '', g.prevAvg ?? '', g.rankLabel || '', it.teacherNote || g.comment || ''
      ].map(csvCell).join(';'));
    }
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (user.name || 'bulletin').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `bulletin-${safeName}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Export CSV téléchargé');
};

window.exportGradebookCsv = () => {
  if (!isStaff()) return;
  const subject = state.gradebookSubject || SUBJECT_OPTIONS[0];
  const tests = (state.data.tests || []).filter(t => t.subject === subject);
  const students = state.data.students || [];
  const studentData = state.data.studentData || {};
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const headers = ['Code', 'Élève', 'Groupe'];
  tests.forEach(t => {
    headers.push(`${t.title} (/${t.maxScore})`);
    headers.push(`${t.title} (%)`);
  });
  headers.push(`Moyenne ${subject} (%)`, 'Rang');

  const lines = [headers.map(csvCell).join(';')];
  for (const s of students) {
    const sd = studentData[s.id];
    const subjRec = sd && Array.isArray(sd.grades) ? sd.grades.find(g => g.subject === subject) : null;
    const row = [s.code || '', s.name, s.grade || ''];
    for (const t of tests) {
      const it = subjRec && Array.isArray(subjRec.items)
        ? subjRec.items.find(x => Number(x.testId ?? x.id) === Number(t.id))
        : null;
      row.push(it && hasNum(it.rawScore) ? it.rawScore : '');
      row.push(it && hasNum(it.score) ? it.score : '');
    }
    row.push(subjRec && hasNum(subjRec.avg) ? subjRec.avg : '');
    row.push(subjRec && subjRec.rankLabel ? subjRec.rankLabel : '—');
    lines.push(row.map(csvCell).join(';'));
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeSubj = subject.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `carnet-401-${safeSubj}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Export CSV du carnet téléchargé');
};

function openPasswordModal(target) {
  state.pwModalTarget = target;
  const modal = document.getElementById('password-modal');
  const alertEl = document.getElementById('pw-modal-alert');
  const currentWrap = document.getElementById('pw-current-wrap');
  const currentInput = document.getElementById('pw-current-input');
  const form = document.getElementById('pw-modal-form');
  form.reset();
  alertEl.hidden = true;
  alertEl.textContent = '';

  if (target.mode === 'reset') {
    document.getElementById('pw-modal-eyebrow').textContent = 'Gestion direction';
    document.getElementById('pw-modal-title').textContent = `Mot de passe — ${target.name}`;
    document.getElementById('pw-modal-desc').textContent = `Définissez un nouveau mot de passe pour ${target.email}. Les autres sessions actives de ce compte seront fermées.`;
    currentWrap.hidden = true;
    currentInput.required = false;
  } else {
    document.getElementById('pw-modal-eyebrow').textContent = 'Sécurité du compte';
    document.getElementById('pw-modal-title').textContent = 'Changer mon mot de passe';
    document.getElementById('pw-modal-desc').textContent = 'Saisissez votre mot de passe actuel puis choisissez un nouveau mot de passe (6 caractères minimum).';
    currentWrap.hidden = false;
    currentInput.required = true;
  }
  modal.hidden = false;
  (target.mode === 'reset' ? document.getElementById('pw-new-input') : currentInput).focus();
}

function closePasswordModal() {
  state.pwModalTarget = null;
  document.getElementById('password-modal').hidden = true;
}

window.deleteEvalItem = async id => {
  try {
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/items/${id}`, { method: 'DELETE' });
    toast('Évaluation supprimée');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.toggleJustified = async (id, justified) => {
  try {
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/attendance/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ justified })
    });
    toast(justified ? 'Marqué comme justifié' : 'Marqué comme non justifié');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteAttendance = async id => {
  try {
    await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/attendance/${id}`, { method: 'DELETE' });
    toast('Mention supprimée');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.updateTask = async (id, status) => {
  try {
    await api(`/api/assignments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast('Statut mis à jour');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteTask = async id => {
  try {
    await api(`/api/assignments/${id}`, { method: 'DELETE' });
    toast('Travail supprimé');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteEvent = async id => {
  try {
    await api(`/api/events/${id}`, { method: 'DELETE' });
    toast('Événement supprimé');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteResource = async id => {
  try {
    await api(`/api/resources/${id}`, { method: 'DELETE' });
    toast('Ressource supprimée');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteAnnouncement = async id => {
  try {
    await api(`/api/announcements/${id}`, { method: 'DELETE' });
    toast('Communiqué supprimé');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.toggleRead = async id => {
  try {
    await api(`/api/messages/${id}/read`, { method: 'PATCH' });
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.toggleStarMsg = async id => {
  try {
    await api(`/api/messages/${id}/star`, { method: 'PATCH' });
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.toggleArchiveMsg = async id => {
  try {
    await api(`/api/messages/${id}/archive`, { method: 'PATCH' });
    state.selectedMsgId = null;
    toast('Statut d’archivage mis à jour');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.togglePin = async id => {
  try {
    await api(`/api/notes/${id}/pin`, { method: 'PATCH' });
    await loadData();
  } catch (err) { toast(err.message, true); }
};

window.deleteNote = async id => {
  try {
    await api(`/api/notes/${id}`, { method: 'DELETE' });
    toast('Note supprimée');
    await loadData();
  } catch (err) { toast(err.message, true); }
};

/* =========================================================
   ÉCOUTEURS INITIAUX
   ========================================================= */

document.querySelectorAll('.auth-tab').forEach(btn => {
  btn.addEventListener('click', () => setAuthMode(btn.dataset.authMode));
});

document.getElementById('toggle-login-pw').addEventListener('click', () => {
  const input = document.getElementById('login-password');
  const btn = document.getElementById('toggle-login-pw');
  const isPw = input.type === 'password';
  input.type = isPw ? 'text' : 'password';
  btn.textContent = isPw ? 'Masquer' : 'Afficher';
});

document.getElementById('cancel-setup-student').addEventListener('click', () => setAuthMode('login'));

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const fd = new FormData(e.target);
  try {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
    });
    await completeSignIn(res.token, res.user);
  } catch (err) {
    if (err.data && err.data.needsSetup) {
      if (err.data.role === 'directeur') {
        setAuthMode('setup-director');
      } else {
        document.getElementById('setup-stu-name').textContent = err.data.email;
        document.getElementById('setup-stu-email').textContent = err.data.email;
        document.getElementById('setup-stu-email-input').value = err.data.email;
        setAuthMode('setup-student');
      }
      setAuthAlert(err.message);
      return;
    }
    setAuthAlert(err.message || 'Échec de connexion.');
  }
});

document.getElementById('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const payload = Object.fromEntries(new FormData(e.target));
  try {
    const res = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    await completeSignIn(res.token, res.user);
    toast('Bienvenue sur Plix Portail');
  } catch (err) {
    setAuthAlert(err.message || 'Impossible de créer le compte.');
  }
});

document.getElementById('setup-director-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const fd = new FormData(e.target);
  const pw = String(fd.get('password') || '');
  const confirm = String(fd.get('confirm') || '');
  if (pw !== confirm) {
    setAuthAlert('Les deux mots de passe ne correspondent pas.');
    return;
  }
  try {
    const res = await api('/api/auth/setup-director', {
      method: 'POST',
      body: JSON.stringify({ password: pw })
    });
    await completeSignIn(res.token, res.user);
    toast('Compte direction activé');
  } catch (err) {
    setAuthAlert(err.message || 'Activation impossible.');
  }
});

document.getElementById('setup-student-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const fd = new FormData(e.target);
  try {
    const res = await api('/api/auth/setup-account', {
      method: 'POST',
      body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
    });
    await completeSignIn(res.token, res.user);
    toast(res.user && res.user.role === 'enseignant' ? 'Espace enseignant activé' : 'Espace élève activé');
  } catch (err) {
    setAuthAlert(err.message || 'Activation impossible.');
  }
});

document.getElementById('change-own-pw-btn').addEventListener('click', () => {
  openPasswordModal({ mode: 'self' });
});

document.getElementById('pw-modal-close').addEventListener('click', closePasswordModal);
document.getElementById('pw-modal-cancel').addEventListener('click', closePasswordModal);
document.getElementById('password-modal').addEventListener('click', e => {
  if (e.target.id === 'password-modal') closePasswordModal();
});

document.getElementById('pw-modal-form').addEventListener('submit', async e => {
  e.preventDefault();
  const alertEl = document.getElementById('pw-modal-alert');
  alertEl.hidden = true;
  const fd = new FormData(e.target);
  const newPassword = String(fd.get('newPassword') || '');
  const confirmPassword = String(fd.get('confirmPassword') || '');
  if (newPassword.length < 6) {
    alertEl.textContent = 'Le nouveau mot de passe doit contenir au moins 6 caractères.';
    alertEl.hidden = false;
    return;
  }
  if (newPassword !== confirmPassword) {
    alertEl.textContent = 'Les deux nouveaux mots de passe ne correspondent pas.';
    alertEl.hidden = false;
    return;
  }

  try {
    const target = state.pwModalTarget;
    if (target && target.mode === 'reset') {
      const res = await api(`/api/users/${encodeURIComponent(target.userId)}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ newPassword })
      });
      closePasswordModal();
      toast(res.message || `Mot de passe mis à jour pour ${target.name}`);
      await loadData();
    } else {
      const currentPassword = String(fd.get('currentPassword') || '');
      const res = await api('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      closePasswordModal();
      toast(res.message || 'Votre mot de passe a été mis à jour');
    }
  } catch (err) {
    alertEl.textContent = err.message || 'Impossible de mettre à jour le mot de passe.';
    alertEl.hidden = false;
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch { /* ignore */ }
  state.token = null;
  state.data = null;
  state.selectedStudentId = null;
  state.selectedSubject = null;
  state.gradebookSubject = null;
  state.editingTestId = null;
  state.confirmDeleteTestId = null;
  state.selectedMsgId = null;
  state.showNewMsgForm = false;
  showAuthScreen();
});

document.getElementById('preview-mascot-btn').addEventListener('click', () => {
  playMascotTransition({ name: 'Plix', role: 'eleve' });
});

document.getElementById('global-search').addEventListener('input', e => {
  state.search = e.target.value;
  render();
});

document.getElementById('global-student-select').addEventListener('change', e => {
  state.selectedStudentId = e.target.value;
  state.selectedSubject = null;
  state.editingEvalId = null;
  render();
});

showAuthScreen();