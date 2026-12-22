const state = {
  token: null, // conservé uniquement en mémoire JS
  bootstrap: null,
  authMode: 'login',
  data: null,
  view: 'dashboard',
  search: '',
  selectedStudentId: null,
  selectedSubject: null,
  editingEvalId: null,
  taskLayout: 'list',
  taskFilter: 'all',
  resourceFilter: 'all',
  msgFolder: 'inbox',
  msgCategory: 'all',
  selectedMsgId: null,
  showNewMsgForm: false
};

const STATUS_LABEL = {
  todo: 'À faire',
  in_progress: 'En cours',
  submitted: 'Remis'
};

const NAV_ICONS = {
  dashboard: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
  students: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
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

function activeStudentProfile() {
  if (!state.data) return null;
  if (!isDirector()) {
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

function levelLabel(score) {
  if (score >= 90) return 'Dépasse les attentes';
  if (score >= 80) return 'Maîtrise solide';
  if (score >= 70) return 'Satisfaisant';
  if (score >= 60) return 'En consolidation';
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
      ...(info.demoStudents || []).slice(0, 2).map(s => `
        <button type="button" class="auth-quick-row" data-quick-type="student" data-email="${esc(s.email)}" data-name="${esc(s.name)}" data-needs="${s.needsSetup ? '1' : '0'}">
          <div class="auth-quick-left">
            <span class="auth-quick-avatar" aria-hidden="true">${esc(initialsFrom(s.name))}</span>
            <div style="min-width:0;">
              <div class="auth-quick-name">${esc(s.name)}</div>
              <div class="auth-quick-meta">${esc(s.email)} · ${s.needsSetup ? 'À activer' : 'Élève'}</div>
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
      { id: 'students', label: 'Élèves & Dossiers', count: (state.data.students || []).length },
      { id: 'grades', label: 'Bulletins & Notes' },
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
  document.getElementById('user-initials').classList.toggle('is-director', user.role === 'directeur');
  document.getElementById('user-meta').textContent = user.role === 'directeur'
    ? 'Directeur · Accès complet'
    : `${user.grade || 'Élève'} · Lecture`;
  document.getElementById('nav-group-label').textContent = user.role === 'directeur'
    ? 'Espace direction'
    : 'Espace élève';

  const pickerWrap = document.getElementById('director-student-picker');
  const picker = document.getElementById('global-student-select');
  if (user.role === 'directeur' && students.length) {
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
      pickerWrap.hidden = !(isDirector() && ['grades', 'attendance'].includes(state.view));
      renderNav();
      render();
    });
  });
}

/* =========================================================
   VUE : TABLEAU DE BORD (ÉLÈVE & DIRECTEUR)
   ========================================================= */

function viewDirectorDashboard() {
  const { students, messages, assignments, announcements } = state.data;
  const schoolAvg = students.length
    ? Math.round(students.reduce((s, st) => s + st.avg, 0) / students.length)
    : 0;
  const totalUnjustified = students.reduce((s, st) => s + st.unjustifiedCount, 0);
  const unread = unreadCount();
  const honorCount = students.filter(st => st.avg >= 85).length;

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Élèves inscrits</div>
        <div class="kpi-value">${students.length}</div>
        <div class="kpi-foot">${honorCount} au tableau d’honneur ou plus</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne de l’école</div>
        <div class="kpi-value">${schoolAvg}%</div>
        <div class="kpi-foot">Étape 2 · Toutes matières</div>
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
            <h2>Suivi des élèves</h2>
            <button type="button" class="btn-ghost" onclick="go('students')">Gérer les dossiers →</button>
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
                    <td class="num"><strong>${s.avg}%</strong></td>
                    <td><span class="status-text ${s.avg >= 85 ? 'status-ok' : s.avg >= 75 ? 'status-muted' : 'status-warn'}">${esc(s.mention)}</span></td>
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
  const avg = grades.length ? Math.round(grades.reduce((s, g) => s + g.avg, 0) / grades.length) : 0;
  const classAvg = grades.length ? Math.round(grades.reduce((s, g) => s + g.classAvg, 0) / grades.length) : 0;
  const unread = unreadCount();
  const monday = schedule.filter(s => s.day === 'Lun');

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value">${avg}%</div>
        <div class="kpi-foot">${avg - classAvg >= 0 ? '+' : ''}${avg - classAvg} pts vs groupe (${classAvg}%)</div>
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
                const delta = g.avg - (g.prevAvg ?? g.avg);
                return `
                  <div class="bar-row" data-open-subject="${esc(g.subject)}">
                    <div class="bar-row-top">
                      <span style="font-weight:600; color:var(--ink);">${esc(g.subject)}</span>
                      <span class="tabular" style="font-size:12.5px;">
                        <strong>${g.avg}%</strong>
                        <span style="color:var(--muted);">/ ${g.classAvg}%</span>
                        <span class="${delta >= 0 ? 'status-ok' : 'status-bad'}" style="margin-left:5px; font-weight:600;">${delta >= 0 ? '↑+' : '↓'}${delta}</span>
                      </span>
                    </div>
                    <div class="bar-track">
                      <div class="bar-fill" style="width:${g.avg}%"></div>
                      <div class="bar-marker" style="left:${g.classAvg}%" title="Moyenne du groupe : ${g.classAvg}%"></div>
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

/* =========================================================
   VUE : ÉLÈVES & DOSSIERS (DIRECTEUR)
   ========================================================= */

function viewStudents() {
  if (!isDirector()) return '<div class="empty">Accès réservé à la direction.</div>';
  const students = (state.data.students || []).filter(s => matchQuery(s.name + ' ' + s.email + ' ' + s.grade));

  return `
    <div class="panel" style="margin-bottom:20px;">
      <div class="panel-head"><h2>Inscrire un nouvel élève</h2></div>
      <form id="create-student-form" class="panel-body">
        <div class="form-grid" style="margin-bottom:10px;">
          <input name="name" placeholder="Nom complet de l’élève" required />
          <input name="email" type="email" placeholder="Courriel scolaire" required />
          <select name="grade">
            <option>Secondaire 4 — Groupe 402</option>
            <option>Secondaire 4 — Groupe 401</option>
            <option>Secondaire 5 — Groupe 501</option>
            <option>Secondaire 3 — Groupe 302</option>
          </select>
          <input name="password" type="password" placeholder="Mot de passe initial (optionnel)" minlength="6" />
        </div>
        <button type="submit" class="btn">Ajouter l’élève</button>
      </form>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>Répertoire des élèves (${students.length})</h2>
        <span class="list-meta">Droits élèves : consultation seule des notes</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Élève</th>
              <th>Groupe</th>
              <th class="num">Moyenne</th>
              <th>Mention</th>
              <th class="num">Non justifiés</th>
              <th class="num">Accès rapides</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(s => `
              <tr>
                <td class="mono">${esc(s.code)}</td>
                <td>
                  <div class="list-title">${esc(s.name)}</div>
                  <div class="list-meta">${esc(s.email)}</div>
                </td>
                <td>${esc(s.grade)}</td>
                <td class="num"><strong>${s.avg}%</strong></td>
                <td><span class="status-text ${s.avg >= 85 ? 'status-ok' : s.avg >= 75 ? 'status-muted' : 'status-warn'}">${esc(s.mention)}</span></td>
                <td class="num">${s.unjustifiedCount ? `<span class="status-bad" style="font-weight:700;">${s.unjustifiedCount}</span>` : '0'}</td>
                <td class="num">
                  <div style="display:inline-flex; gap:4px;">
                    <button type="button" class="btn btn-outline" onclick="openStudentGrades('${esc(s.id)}')">Bulletin</button>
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
  `;
}

/* =========================================================
   VUE : BULLETIN CONTEXTUALISÉ (LECTURE ÉLÈVE / ÉDITION DIRECTEUR)
   ========================================================= */

function viewGrades() {
  const profile = activeStudentProfile();
  if (!profile || !profile.grades.length) {
    return '<div class="panel"><div class="empty">Aucune note disponible pour ce dossier.</div></div>';
  }
  const { user, grades, reportMeta, attendance } = profile;
  const canEdit = isDirector();
  const active = grades.find(g => g.subject === state.selectedSubject) || grades[0];
  state.selectedSubject = active.subject;

  const overall = Math.round(grades.reduce((s, g) => s + g.avg, 0) / grades.length);
  const overallClass = Math.round(grades.reduce((s, g) => s + g.classAvg, 0) / grades.length);
  const overallPrev = Math.round(grades.reduce((s, g) => s + (g.prevAvg ?? g.avg), 0) / grades.length);
  const diffClass = overall - overallClass;
  const diffPrev = overall - overallPrev;
  const totalAbs = attendance.length;
  const unjustifiedAbs = attendance.filter(a => !a.justified).length;

  const spanLeft = Math.max(0, Math.min(100, active.classMin ?? 55));
  const spanWidth = Math.max(4, Math.min(100 - spanLeft, (active.classMax ?? 95) - spanLeft));

  return `
    ${!canEdit ? `
      <div class="notice-bar no-print">
        <span><strong>Mode consultation élève</strong> — Les notes, appréciations et mentions sont gérées exclusivement par la direction.</span>
        <button type="button" class="btn btn-outline" onclick="window.print()">Imprimer le bulletin</button>
      </div>
    ` : `
      <div class="notice-bar no-print">
        <span><strong>Mode direction actif</strong> — Toute modification recalculera automatiquement la moyenne pondérée de ${esc(user.name)}.</span>
        <button type="button" class="btn btn-outline" onclick="window.print()">Imprimer le bulletin</button>
      </div>
    `}

    <div class="report-header-card">
      <div>
        <div class="eyebrow print-only">École HA · Bulletin scolaire officiel · ${esc(reportMeta.term || state.data.school.term)}</div>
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
        <div style="font-size:15px; font-weight:700; color:var(--ink);">${esc(reportMeta.mention || 'En progression')}</div>
        <div style="font-size:12px; color:var(--muted); margin-top:2px;">Mis à jour le ${esc(reportMeta.updatedAt || '—')}</div>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value">${overall}%</div>
        <div class="kpi-foot">${levelLabel(overall)}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Position vs groupe</div>
        <div class="kpi-value">${diffClass >= 0 ? '+' : ''}${diffClass} pts</div>
        <div class="kpi-foot">Moyenne groupe : ${overallClass}%</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Évolution (Étape 1 → 2)</div>
        <div class="kpi-value ${diffPrev >= 0 ? 'status-ok' : 'status-bad'}">${diffPrev >= 0 ? '↑ +' : '↓ '}${diffPrev} pts</div>
        <div class="kpi-foot">Étape 1 : ${overallPrev}%</div>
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
                const delta = g.avg - (g.prevAvg ?? g.avg);
                return `
                  <tr class="is-selectable ${active.subject === g.subject ? 'is-selected' : ''}" data-select-subject="${esc(g.subject)}">
                    <td>
                      <div class="list-title">${esc(g.subject)}</div>
                      <div class="meta-inline">
                        <span class="mono">${esc(g.code || '')}</span>
                        <span>·</span><span>${esc(g.teacher)}</span>
                        <span>·</span><span>${esc(g.credits || '')}</span>
                      </div>
                    </td>
                    <td class="num"><strong>${g.avg}%</strong></td>
                    <td class="num" style="color:var(--muted);">${g.classAvg}%</td>
                    <td class="num">
                      <span class="${delta >= 0 ? 'status-ok' : 'status-bad'}" style="font-weight:600;">
                        ${delta >= 0 ? '↑+' : '↓'}${delta}
                      </span>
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
            <strong class="tabular" style="font-size:20px;">${active.avg}%</strong>
          </div>
          <div class="panel-body">
            <div style="font-size:12.5px; font-weight:600; margin-bottom:2px;">Distribution dans le groupe (${esc(active.rankLabel || '—')})</div>
            <div class="range-bar" title="Plage min-max du groupe avec repère élève">
              <div class="range-span" style="left:${spanLeft}%; width:${spanWidth}%;"></div>
              <div class="range-avg" style="left:${active.classAvg}%;" title="Moyenne du groupe : ${active.classAvg}%"></div>
              <div class="range-student" style="left:${active.avg}%;" title="Élève : ${active.avg}%"></div>
            </div>
            <div class="range-legend">
              <span>Min ${active.classMin ?? 55}%</span>
              <span>Moy. groupe ${active.classAvg}%</span>
              <span>Max ${active.classMax ?? 95}%</span>
            </div>

            <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--line);">
              <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">Compétences évaluées</div>
              ${(active.competencies || []).map(c => `
                <div class="competency-row">
                  <div>
                    <div style="font-weight:600; color:var(--ink);">${esc(c.name)}</div>
                    <div class="mini-meter"><div class="mini-meter-fill" style="width:${c.score}%;"></div></div>
                    <div class="list-meta" style="margin-top:4px;">${levelLabel(c.score)}</div>
                  </div>
                  <span style="text-align:right; color:var(--muted); font-size:12px;">Poids ${esc(c.weight)}</span>
                  <strong class="tabular" style="text-align:right;">${c.score}%</strong>
                </div>
              `).join('') || '<div class="list-meta">Aucune compétence détaillée.</div>'}
            </div>

            <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--line);">
              <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">Appréciation de l’enseignant</div>
              ${canEdit ? `
                <form id="subject-comment-form" style="display:flex; flex-direction:column; gap:8px;">
                  <textarea name="comment" rows="3">${esc(active.comment || '')}</textarea>
                  <div style="display:flex; justify-content:space-between; gap:8px; align-items:center;">
                    <input name="rankLabel" value="${esc(active.rankLabel || '')}" placeholder="Rang (ex. 5 / 28)" style="max-width:160px;" />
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
        const isEditing = canEdit && state.editingEvalId === it.id;
        if (isEditing) {
          return `
            <div class="eval-row" style="background:var(--surface-subtle);">
              <form class="eval-edit-form" data-item-id="${it.id}">
                <div class="form-grid">
                  <input name="title" value="${esc(it.title)}" required />
                  <input name="type" value="${esc(it.type || 'Évaluation')}" placeholder="Type" />
                  <input name="date" type="date" value="${esc(it.date)}" />
                  <input name="score" type="number" min="0" max="100" step="0.5" value="${it.score}" required />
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
        return `
          <div class="eval-row">
            <div class="eval-top">
              <div>
                <div class="list-title">${esc(it.title)}</div>
                <div class="meta-inline">
                  <span>${esc(it.type || 'Évaluation')}</span><span>·</span>
                  <span class="tabular">${esc(it.date)}</span><span>·</span>
                  <span>Pondération ${esc(it.weight)}</span>
                </div>
                ${it.teacherNote ? `<div class="eval-note">${esc(it.teacherNote)}</div>` : ''}
              </div>
              <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
                <strong class="tabular" style="font-size:16px;">${it.score}%</strong>
                ${canEdit ? `
                  <button type="button" class="btn-ghost no-print" onclick="startEditEval(${it.id})">Modifier</button>
                  <button type="button" class="btn-ghost btn-danger-text no-print" onclick="deleteEvalItem(${it.id})">Suppr.</button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('') || '<div class="empty">Aucune évaluation enregistrée.</div>'}

      ${canEdit ? `
        <div class="panel-body no-print" style="border-top:1px solid var(--line); background:var(--surface-subtle);">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:10px;">Ajouter une évaluation à ${esc(active.subject)}</div>
          <form id="add-eval-form">
            <div class="form-grid" style="margin-bottom:8px;">
              <input name="title" placeholder="Titre (ex. Examen synthèse)" required />
              <select name="type">
                <option>Examen</option>
                <option>Devoir noté</option>
                <option>Laboratoire</option>
                <option>Production écrite</option>
                <option>Oral</option>
                <option>Évaluation formative</option>
              </select>
              <input name="date" type="date" value="2026-12-21" required />
              <input name="score" type="number" min="0" max="100" step="0.5" placeholder="Note / 100" required />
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
        ${canEdit ? `
          <form id="report-meta-form" style="display:flex; flex-direction:column; gap:10px;">
            <div class="form-grid">
              <div class="field">
                <label>Mention du bulletin</label>
                <select name="mention">
                  ${['Félicitations du conseil', 'Tableau d’honneur', 'Mention très bien', 'En progression', 'Suivi pédagogique recommandé'].map(m => `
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
    const blob = [m.subject, m.from, m.to, m.body, m.category, ...(m.replies || []).map(r => r.body)].join(' ');
    return matchQuery(blob);
  });
}

function viewMessages() {
  const list = filteredMessages();
  const directory = state.data.directory || [];
  const selected = !state.showNewMsgForm
    ? (list.find(m => m.id === state.selectedMsgId) || list[0] || null)
    : null;
  if (selected) state.selectedMsgId = selected.id;

  const categories = ['all', 'Académique', 'Administratif', 'Suivi', 'Rappel', 'Général'];

  const detailHtml = state.showNewMsgForm
    ? `
      <div class="msg-detail-head">
        <div class="msg-detail-subject">Nouveau message</div>
        <div class="list-meta">${isDirector() ? 'Vous pouvez écrire à un élève précis ou diffuser à toute l’école.' : 'Votre message sera transmis directement au destinataire sélectionné.'}</div>
      </div>
      <form id="msg-form" class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
        <div class="form-grid">
          <div class="field">
            <label>Destinataire</label>
            <select name="toId" id="msg-to-select" required>
              ${directory.map(d => `<option value="${esc(d.id)}" ${state.composeToId === d.id ? 'selected' : ''}>${esc(d.name)} — ${esc(d.role)}</option>`).join('')}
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
        <div class="field">
          <label>Message</label>
          <textarea name="body" rows="7" placeholder="Rédigez votre message avec tous les détails utiles..." required></textarea>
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
            <span class="tabular">${esc(formatDateFr(selected.date))}</span>
            <span>·</span>
            <span>${selected.readCount || 1} lecture(s)</span>
          </div>
          <div class="msg-detail-subject">${esc(selected.subject)}</div>
          <div class="list-meta">
            <strong>De :</strong> ${esc(selected.from)} (${esc(selected.fromRole || selected.fromEmail || '')})
            <br />
            <strong>À :</strong> ${esc(selected.to)} ${selected.toRole ? `(${esc(selected.toRole)})` : ''}
          </div>
          ${selected.reference ? `<div class="msg-ref-box"><strong>Contexte lié :</strong> ${esc(selected.reference.label)}</div>` : ''}
          <div class="msg-detail-actions">
            <button type="button" class="btn btn-outline" onclick="toggleStarMsg(${selected.id})">${selected.starred ? '★ Retirer favori' : '☆ Marquer favori'}</button>
            <button type="button" class="btn btn-outline" onclick="toggleRead(${selected.id})">${selected.unread ? 'Marquer lu' : 'Marquer non lu'}</button>
            <button type="button" class="btn btn-outline" onclick="toggleArchiveMsg(${selected.id})">${selected.archived ? 'Restaurer' : 'Archiver'}</button>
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

        <form id="reply-form" data-msg-id="${selected.id}" class="msg-reply-box">
          <textarea name="body" rows="3" placeholder="Répondre dans cette conversation..." required></textarea>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
            <span class="list-meta">La réponse sera ajoutée à l’historique du fil.</span>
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
    <div class="toolbar">
      <div class="segmented">
        <button type="button" class="${state.msgFolder === 'inbox' ? 'active' : ''}" onclick="setMsgFolder('inbox')">Réception</button>
        <button type="button" class="${state.msgFolder === 'sent' ? 'active' : ''}" onclick="setMsgFolder('sent')">Envoyés</button>
        <button type="button" class="${state.msgFolder === 'starred' ? 'active' : ''}" onclick="setMsgFolder('starred')">Favoris</button>
        <button type="button" class="${state.msgFolder === 'archived' ? 'active' : ''}" onclick="setMsgFolder('archived')">Archives</button>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
        <select onchange="setMsgCategory(this.value)" style="width:auto; padding:7px 10px;">
          ${categories.map(c => `<option value="${c}" ${state.msgCategory === c ? 'selected' : ''}>${c === 'all' ? 'Toutes catégories' : c}</option>`).join('')}
        </select>
        <button type="button" class="btn" onclick="openCompose()">Nouveau message</button>
      </div>
    </div>

    <div class="msg-shell">
      <div class="msg-list-pane">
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
                    <span>${esc(m.category || 'Général')}${m.priority === 'Haute' ? ' · Urgent' : ''}${(m.replies || []).length ? ` · ${m.replies.length} rép.` : ''}</span>
                    ${m.unread ? '<span class="status-text status-accent">Non lu</span>' : ''}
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
  const canManageSchool = isDirector();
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
  const canManage = isDirector();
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
            <input name="subject" placeholder="Matière" required />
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
  const canEdit = isDirector();
  const justified = attendance.filter(a => a.justified).length;

  return `
    ${!canEdit ? `
      <div class="notice-bar">
        <span><strong>Consultation seule</strong> — Pour justifier une absence ou un retard, contactez la direction via la messagerie.</span>
        <button type="button" class="btn btn-outline" onclick="go('messages')">Écrire à la direction</button>
      </div>
    ` : `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Ajouter une mention d’assiduité — ${esc(user.name)}</h2></div>
        <form id="attendance-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="date" type="date" value="2026-12-21" required />
            <input name="period" placeholder="Période (ex. P1, Journée)" value="P1" />
            <input name="subject" placeholder="Matière" value="Mathématiques SN" />
            <input name="type" placeholder="Type (ex. Retard 5 min)" required />
          </div>
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
            <input name="note" placeholder="Motif ou note de suivi" style="flex:1; min-width:200px;" />
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:13px; white-space:nowrap;">
              <input type="checkbox" name="justified" style="width:auto;" /> Déjà justifié
            </label>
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
    dashboard: isDirector() ? viewDirectorDashboard : viewStudentDashboard,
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
    const body = Object.fromEntries(new FormData(f));
    const created = await api('/api/messages', { method: 'POST', body: JSON.stringify(body) });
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
}

/* =========================================================
   ACTIONS GLOBALES EXPOSÉES
   ========================================================= */

window.go = v => {
  state.view = v;
  state.editingEvalId = null;
  document.getElementById('director-student-picker').hidden = !(isDirector() && ['grades', 'attendance'].includes(v));
  renderNav();
  render();
};

window.openStudentGrades = id => {
  state.selectedStudentId = id;
  state.selectedSubject = null;
  state.editingEvalId = null;
  window.go('grades');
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
window.selectSubject = s => { state.selectedSubject = s; state.editingEvalId = null; render(); };
window.startEditEval = id => { state.editingEvalId = id; render(); };
window.cancelEditEval = () => { state.editingEvalId = null; render(); };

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
    const res = await api('/api/auth/setup-student', {
      method: 'POST',
      body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
    });
    await completeSignIn(res.token, res.user);
    toast('Espace élève activé');
  } catch (err) {
    setAuthAlert(err.message || 'Activation impossible.');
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