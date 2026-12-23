const state = {
  token: null, // conservé uniquement en mémoire JS
  bootstrap: null,
  authMode: 'login',
  data: null,
  view: 'dashboard',
  viewHistory: [],
  search: '',
  selectedStudentId: null,
  selectedSubject: null,
  gradebookSubject: null,
  gradebookMode: 'per-test', // 'per-test' | 'matrix'
  editingTestId: null,
  confirmDeleteTestId: null,
  editingEvalId: null,
  assignmentFormId: null, // null = nouveau devoir, number = édition
  taskLayout: 'list',
  taskFilter: 'all',
  resourceFilter: 'all',
  msgFolder: 'inbox',
  msgCategory: 'all',
  msgStatusFilter: 'all',
  selectedMsgId: null,
  showNewMsgForm: false,
  pwModalTarget: null, // { mode: 'self' } ou { mode: 'reset', userId, name, email, role }
  gbDrafts: {}, // { `${testId}:${studentId}`: { rawScore?, teacherNote? } }
  formDrafts: {}, // { [draftKey]: { [fieldName]: value | boolean } }
  attendanceTab: 'behavior', // 'behavior' | 'classic' | 'rules'
  behSelectedRuleId: null,
  behFilter: 'all', // 'all' | 'positive' | 'negative'
  gradesTab: 'report', // 'report' | 'first-comm' | 'meq'
  studentDay: 'Lun',
  studentStatusFilter: 'all', // 'all' | 'active' | 'pending' | 'risk'
  confirmDeleteUserId: null,
  assignSubjectFilter: 'all',
  assignPriorityFilter: 'all',
  resourceTypeFilter: 'all',
  editingResourceId: null,
  noteTagFilter: 'all',
  editingNoteId: null,
  annCategoryFilter: 'all',
  editingAnnId: null,
  qaSubjectFilter: 'all',
  qaStatusFilter: 'all',
  answeringQuestionId: null,
  isLoadingOverlay: false,
  annPendingFiles: [],
  annEditKeepIds: null,
  annEditPendingFiles: [],
  msgPendingFiles: [],
  replyPendingFiles: [],
  resPendingFile: null,
  resEditPendingFile: undefined,
  assignPendingFile: undefined,
  previewBlobUrl: null,
  previewFileMeta: null,
  schoolSettingsTab: 'identity', // 'identity' | 'structure' | 'subjects' | 'calendar' | 'evaluation' | 'policies'
  schoolSettingsDraft: null,
  schoolSettingsDirty: false
};

const SUBJECT_OPTIONS = [
  'Mathématiques SN',
  'Français',
  'Sciences & Tech.',
  'Histoire du Québec',
  'Anglais enrichi'
];

function schoolSubjectsList() {
  const cfg = state.data && state.data.school && state.data.school.subjectsConfig;
  if (Array.isArray(cfg) && cfg.length) {
    const names = cfg.map(s => String(s.name || '').trim()).filter(Boolean);
    if (names.length) return names;
  }
  return SUBJECT_OPTIONS;
}

function schoolGroupsList() {
  const cfg = state.data && state.data.school && state.data.school.levelsConfig;
  if (Array.isArray(cfg) && cfg.length) {
    const labels = [];
    cfg.forEach(lvl => {
      (lvl.classes || []).forEach(c => {
        if (c.label) labels.push(String(c.label));
      });
    });
    if (labels.length) return labels;
  }
  return ['Secondaire 4 — Groupe 401', 'Secondaire 4 — Groupe 402', 'Secondaire 5 — Groupe 501', 'Secondaire 3 — Groupe 302'];
}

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
  announcements: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  questions: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  profile: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
  'school-settings': '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
};

function safeAvatarSrc(dataUrl) {
  const s = String(dataUrl || '').trim();
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return s;
  return '';
}

function findUserByName(name = '') {
  if (!state.data || !name) return null;
  const target = String(name).trim().toLowerCase();
  if (state.data.user && String(state.data.user.name || '').toLowerCase() === target) return state.data.user;
  const fromStu = (state.data.students || []).find(s => String(s.name || '').toLowerCase() === target);
  if (fromStu) return fromStu;
  const fromTch = (state.data.teachers || []).find(t => String(t.name || '').toLowerCase() === target);
  return fromTch || null;
}

function avatarHtml(userOrName, sizeOrRole = '') {
  if (userOrName && typeof userOrName === 'object') {
    const cls = sizeOrRole ? `avatar-chip ${sizeOrRole}` : 'avatar-chip';
    const src = safeAvatarSrc(userOrName.avatarData);
    if (src) {
      return `<span class="${cls}"><img src="${src}" alt="${esc(userOrName.name || 'Avatar')}" /></span>`;
    }
    const init = userOrName.initials || initialsFrom(userOrName.name || 'HA');
    return `<span class="${cls}">${esc(init)}</span>`;
  }
  const name = String(userOrName || '');
  const role = String(sizeOrRole || '');
  const match = findUserByName(name);
  const src = match ? safeAvatarSrc(match.avatarData) : '';
  if (src) {
    return `<span class="avatar-chip is-sm" aria-hidden="true"><img src="${src}" alt="${esc(name)}" /></span>`;
  }
  return `<span class="avatar-sm ${avatarTone(name, role)}" aria-hidden="true">${esc(initialsFrom(name))}</span>`;
}

function openQuestionsCount() {
  if (!state.data) return 0;
  return (state.data.questions || []).filter(q => q.status === 'ouverte').length;
}

function meqTimelineHtml(school) {
  const s = school || {};
  const step = Number(s.currentStep || 2);
  const cards = [
    { k: 'Avant le 15 oct.', t: '1re communication', m: `Sans note chiffrée · ${s.firstCommDeadline || '2026-10-15'}`, st: 'is-done' },
    { k: 'Étape 1 · 20 %', t: 'Premier bulletin', m: `Échéance MEQ · ${s.step1Deadline || '2026-11-20'}`, st: step > 1 ? 'is-done' : step === 1 ? 'is-current' : '' },
    { k: 'Étape 2 · 20 %', t: 'Deuxième bulletin', m: `Échéance MEQ · ${s.step2Deadline || '2027-03-15'}`, st: step > 2 ? 'is-done' : step === 2 ? 'is-current' : '' },
    { k: 'Étape 3 · 60 %', t: 'Bulletin final', m: `Échéance MEQ · ${s.step3Deadline || '2027-07-10'}`, st: step === 3 ? 'is-current' : '' }
  ];
  return `
    <div class="meq-timeline">
      ${cards.map(c => `
        <div class="meq-step-card ${c.st}">
          <div class="meq-step-kicker">${esc(c.k)}</div>
          <div class="meq-step-title">${esc(c.t)}</div>
          <div class="meq-step-meta tabular">${esc(c.m)}</div>
        </div>
      `).join('')}
    </div>
  `;
}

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



function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.background = isError ? '#A62626' : '#17202E';
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2800);
}

function safeHref(url = '') {
  const s = String(url || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

const MAX_CLIENT_UPLOAD_BYTES = 5 * 1024 * 1024;
const ACCEPTED_FILE_EXTS = '.pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.pptx,.txt,.csv';
const PREVIEWABLE_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);

function isPreviewableMime(mime = '', name = '') {
  const m = String(mime || '').toLowerCase();
  if (PREVIEWABLE_MIMES.has(m)) return true;
  const low = String(name || '').toLowerCase();
  return low.endsWith('.pdf') || low.endsWith('.png') || low.endsWith('.jpg') || low.endsWith('.jpeg') || low.endsWith('.webp');
}

function guessMimeFromFile(file) {
  if (file.type && file.type.trim()) return file.type.toLowerCase();
  const n = String(file.name || '').toLowerCase();
  if (n.endsWith('.pdf')) return 'application/pdf';
  if (n.endsWith('.png')) return 'image/png';
  if (n.endsWith('.jpg') || n.endsWith('.jpeg')) return 'image/jpeg';
  if (n.endsWith('.webp')) return 'image/webp';
  if (n.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (n.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (n.endsWith('.pptx')) return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (n.endsWith('.csv')) return 'text/csv';
  if (n.endsWith('.txt')) return 'text/plain';
  return '';
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier sélectionné.'));
    reader.readAsDataURL(file);
  });
}

async function uploadRealFile(file) {
  if (!file) throw new Error('Aucun fichier sélectionné.');
  if (file.size === 0) throw new Error(`Le fichier « ${file.name} » est vide.`);
  if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error(`Le fichier « ${file.name} » dépasse la limite maximale de 5 Mo.`);
  }
  const mimeType = guessMimeFromFile(file);
  if (!mimeType) {
    throw new Error(`Format non pris en charge pour « ${file.name} ». Utilisez PDF, image, Office, TXT ou CSV.`);
  }
  const contentBase64 = await readFileAsBase64(file);
  return api('/api/files', {
    method: 'POST',
    body: JSON.stringify({
      fileName: file.name,
      mimeType,
      contentBase64
    })
  });
}

async function fetchAuthenticatedFileBlob(fileId, inline = false) {
  const qs = inline ? '?inline=1' : '';
  const headers = {};
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`/api/files/${Number(fileId)}/download${qs}`, {
    method: 'GET',
    headers,
    cache: 'no-store',
    credentials: 'same-origin'
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || 'Impossible de récupérer le fichier.');
  }
  const blob = await res.blob();
  const mime = res.headers.get('Content-Type') || blob.type || 'application/octet-stream';
  return { blob, mime };
}

async function downloadRealFile(fileId, fileName = 'document') {
  try {
    const { blob } = await fetchAuthenticatedFileBlob(fileId, false);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message || 'Échec du téléchargement.', true);
  }
}

function closeFilePreviewModal() {
  const modal = document.getElementById('file-preview-modal');
  const body = document.getElementById('file-preview-body');
  if (state.previewBlobUrl) {
    URL.revokeObjectURL(state.previewBlobUrl);
    state.previewBlobUrl = null;
  }
  state.previewFileMeta = null;
  if (body) body.innerHTML = '';
  if (modal) modal.hidden = true;
}

async function previewRealFile(fileId, fileName = 'document', mimeType = '', size = '') {
  if (!isPreviewableMime(mimeType, fileName)) {
    return downloadRealFile(fileId, fileName);
  }
  const modal = document.getElementById('file-preview-modal');
  const body = document.getElementById('file-preview-body');
  const titleEl = document.getElementById('file-preview-title');
  const metaEl = document.getElementById('file-preview-meta');
  if (!modal || !body) return downloadRealFile(fileId, fileName);

  if (state.previewBlobUrl) {
    URL.revokeObjectURL(state.previewBlobUrl);
    state.previewBlobUrl = null;
  }
  state.previewFileMeta = { fileId: Number(fileId), fileName, mimeType, size };
  if (titleEl) titleEl.textContent = fileName || 'Document';
  if (metaEl) metaEl.textContent = [mimeType.split('/')[1]?.toUpperCase() || '', size || ''].filter(Boolean).join(' · ');
  body.innerHTML = '<div class="empty">Chargement de l’aperçu sécurisé…</div>';
  modal.hidden = false;

  try {
    const { blob, mime } = await fetchAuthenticatedFileBlob(fileId, true);
    const blobUrl = URL.createObjectURL(blob);
    state.previewBlobUrl = blobUrl;
    if (String(mime).startsWith('image/')) {
      body.innerHTML = `<img class="file-preview-img" src="${blobUrl}" alt="${esc(fileName)}" />`;
    } else {
      body.innerHTML = `<iframe class="file-preview-iframe" src="${blobUrl}" title="${esc(fileName)}"></iframe>`;
    }
  } catch (err) {
    closeFilePreviewModal();
    toast(err.message || 'Impossible d’ouvrir l’aperçu.', true);
  }
}

function renderAttachmentChipsHtml(attachments, opts = {}) {
  const list = Array.isArray(attachments) ? attachments : [];
  if (!list.length) return '';
  const pendingKey = opts.pendingKey || '';
  const keepBucket = Boolean(opts.keepBucket);
  return `
    <div class="file-chip-list">
      ${list.map((a, idx) => {
        const fid = Number(a.fileId || 0);
        const name = a.name || a.fileName || 'Document';
        const mime = a.mimeType || '';
        const size = a.size || '';
        const kind = a.kind || (name.includes('.') ? name.split('.').pop().toUpperCase().slice(0, 6) : 'DOC');
        const canPreview = fid > 0 && isPreviewableMime(mime, name);
        return `
          <span class="file-chip ${pendingKey ? 'is-pending' : ''}">
            <span class="file-chip-kind">${esc(kind)}</span>
            <span class="file-chip-name" title="${esc(name)}">${esc(name)}</span>
            ${size ? `<span class="file-chip-size">${esc(size)}</span>` : ''}
            ${fid > 0 && canPreview ? `<button type="button" class="file-chip-btn" data-file-preview="${fid}" data-file-name="${esc(name)}" data-file-mime="${esc(mime)}" data-file-size="${esc(size)}">Aperçu</button>` : ''}
            ${fid > 0 ? `<button type="button" class="file-chip-btn" data-file-dl="${fid}" data-file-name="${esc(name)}">Télécharger</button>` : ''}
            ${pendingKey ? `<button type="button" class="file-chip-rm" data-rm-pending="${esc(pendingKey)}" data-rm-idx="${idx}" aria-label="Retirer">×</button>` : ''}
            ${keepBucket ? `<button type="button" class="file-chip-rm" data-rm-ann-keep="${fid}" aria-label="Retirer ce fichier">×</button>` : ''}
          </span>
        `;
      }).join('')}
    </div>
  `;
}

function resetPendingUploads() {
  state.annPendingFiles = [];
  state.annEditKeepIds = null;
  state.annEditPendingFiles = [];
  state.msgPendingFiles = [];
  state.replyPendingFiles = [];
  state.resPendingFile = null;
  state.resEditPendingFile = undefined;
  state.assignPendingFile = undefined;
  closeFilePreviewModal();
}

async function handleBatchFileUpload(fileList, onEach) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  let uploadedCount = 0;
  await withLoader(
    files.length > 1 ? `Téléversement de ${files.length} fichiers…` : 'Téléversement du fichier…',
    'École HA · Stockage sécurisé',
    async () => {
      for (const f of files) {
        const meta = await uploadRealFile(f);
        onEach(meta);
        uploadedCount++;
      }
    },
    180
  );
  if (uploadedCount > 0) {
    toast(uploadedCount > 1 ? `${uploadedCount} fichiers joints prêts à l’envoi` : 'Fichier joint prêt à l’envoi');
    render();
  }
}

function gbDraftKey(testId, studentId) {
  return `${Number(testId)}:${String(studentId)}`;
}

function getGbDraft(testId, studentId) {
  return state.gbDrafts[gbDraftKey(testId, studentId)] || null;
}

function setGbDraft(testId, studentId, patch) {
  const key = gbDraftKey(testId, studentId);
  const current = { ...(state.gbDrafts[key] || {}), ...patch };
  state.gbDrafts[key] = current;
}

function clearGbTestDrafts(testId) {
  const prefix = `${Number(testId)}:`;
  for (const k of Object.keys(state.gbDrafts)) {
    if (k.startsWith(prefix)) delete state.gbDrafts[k];
  }
}

function hasGbTestDrafts(testId) {
  const prefix = `${Number(testId)}:`;
  return Object.keys(state.gbDrafts).some(k => k.startsWith(prefix));
}

function formDraftKey(formEl) {
  if (!formEl) return '';
  return formEl.dataset.draftKey || formEl.id || '';
}

function hasFormDraft(key) {
  if (!key) return false;
  const d = state.formDrafts[key];
  return Boolean(d && Object.keys(d).length);
}

function updateDraftBadge(key) {
  if (!key) return;
  document.querySelectorAll(`[data-draft-badge="${CSS.escape(key)}"]`).forEach(el => {
    el.hidden = !hasFormDraft(key);
  });
}

function saveFormDraft(formEl) {
  const key = formDraftKey(formEl);
  if (!key) return;
  const data = {};
  for (const el of formEl.elements) {
    if (!el.name || el.disabled) continue;
    const type = String(el.type || '').toLowerCase();
    if (type === 'password' || type === 'submit' || type === 'button' || type === 'file') continue;
    if (type === 'checkbox') {
      data[el.name] = Boolean(el.checked);
    } else if (type === 'radio') {
      if (el.checked) data[el.name] = el.value;
    } else {
      data[el.name] = el.value;
    }
  }
  state.formDrafts[key] = data;
  updateDraftBadge(key);
}

function restoreFormDrafts() {
  document.querySelectorAll('form[data-draft-key]').forEach(formEl => {
    const key = formEl.dataset.draftKey;
    const draft = state.formDrafts[key];
    if (!draft) {
      updateDraftBadge(key);
      return;
    }
    for (const el of formEl.elements) {
      if (!el.name || el.disabled) continue;
      const type = String(el.type || '').toLowerCase();
      if (type === 'password' || type === 'submit' || type === 'button' || type === 'file') continue;
      if (!Object.prototype.hasOwnProperty.call(draft, el.name)) continue;
      if (type === 'checkbox') {
        el.checked = Boolean(draft[el.name]);
      } else if (type === 'radio') {
        el.checked = String(el.value) === String(draft[el.name]);
      } else {
        el.value = draft[el.name];
      }
    }
    updateDraftBadge(key);
  });
}

function clearFormDraft(key) {
  if (!key) return;
  delete state.formDrafts[key];
  updateDraftBadge(key);
}

async function api(url, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const fetchOpts = {
    cache: 'no-store',
    credentials: 'same-origin',
    ...opts,
    headers
  };

  let res;
  try {
    res = await fetch(url, fetchOpts);
  } catch (err) {
    if (err && err.name === 'TypeError') {
      await new Promise(r => setTimeout(r, 350));
      try {
        res = await fetch(url, fetchOpts);
      } catch {
        throw new Error('Connexion au serveur momentanément interrompue. Veuillez réessayer dans un instant.');
      }
    } else {
      throw new Error('Connexion au serveur momentanément interrompue. Veuillez réessayer dans un instant.');
    }
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || 'Erreur serveur');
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

function emptyBehaviorSummary() {
  return {
    goodPoints: 0,
    badPoints: 0,
    netPoints: 0,
    goodCount: 0,
    badCount: 0,
    justifiedBadCount: 0,
    totalEntries: 0,
    standingLabel: 'Aucun point enregistré',
    byRule: []
  };
}

function activeStudentProfile() {
  if (!state.data) return null;
  if (!isStaff()) {
    return {
      user: state.data.user,
      grades: state.data.grades || [],
      reportMeta: state.data.reportMeta || {},
      attendance: state.data.attendance || [],
      behaviorEntries: state.data.behaviorEntries || [],
      behaviorSummary: state.data.behaviorSummary || emptyBehaviorSummary()
    };
  }
  const list = state.data.students || [];
  const chosen = list.find(s => s.id === state.selectedStudentId) || list[0];
  if (!chosen) return null;
  state.selectedStudentId = chosen.id;
  const sd = (state.data.studentData && state.data.studentData[chosen.id]) || {
    grades: [],
    reportMeta: {},
    attendance: [],
    behaviorEntries: [],
    behaviorSummary: emptyBehaviorSummary()
  };
  return {
    user: chosen,
    grades: sd.grades || [],
    reportMeta: sd.reportMeta || {},
    attendance: sd.attendance || [],
    behaviorEntries: sd.behaviorEntries || [],
    behaviorSummary: sd.behaviorSummary || emptyBehaviorSummary()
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

function showLandingScreen() {
  const landing = document.getElementById('landing-screen');
  if (landing) landing.hidden = false;
  document.getElementById('app-shell').hidden = true;
  document.getElementById('auth-screen').hidden = true;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function showAuthScreen(message = '') {
  const landing = document.getElementById('landing-screen');
  if (landing) landing.hidden = true;
  document.getElementById('app-shell').hidden = true;
  document.getElementById('auth-screen').hidden = false;
  setAuthMode('login');
  if (message) setAuthAlert(message);
  window.scrollTo({ top: 0, behavior: 'auto' });
  loadBootstrapStatus();
}

let _loaderDepth = 0;

function showLoader(title = 'Chargement…', subtitle = 'École HA · Préparation de votre espace') {
  const splash = document.getElementById('mascot-splash');
  if (!splash) return;
  const greeting = document.getElementById('mascot-greeting');
  const sub = document.getElementById('mascot-sub');
  if (greeting) greeting.textContent = title;
  if (sub) sub.textContent = subtitle;
  _loaderDepth += 1;
  state.isLoadingOverlay = true;
  splash.classList.remove('is-leaving');
  splash.hidden = false;
  splash.classList.add('is-dancing');
}

async function hideLoader(force = false) {
  const splash = document.getElementById('mascot-splash');
  if (!splash) return;
  if (force) {
    _loaderDepth = 0;
  } else {
    _loaderDepth = Math.max(0, _loaderDepth - 1);
  }
  if (_loaderDepth > 0) return;
  state.isLoadingOverlay = false;
  splash.classList.add('is-leaving');
  await new Promise(resolve => setTimeout(resolve, 260));
  if (_loaderDepth === 0) {
    splash.classList.remove('is-dancing', 'is-leaving');
    splash.hidden = true;
  }
}

async function withLoader(title, subtitle, fn, minMs = 450) {
  showLoader(title, subtitle);
  const start = Date.now();
  try {
    return await fn();
  } finally {
    const elapsed = Date.now() - start;
    if (elapsed < minMs) {
      await new Promise(r => setTimeout(r, minMs - elapsed));
    }
    await hideLoader();
  }
}

async function playMascotTransition(user) {
  const firstName = user && user.name ? user.name.split(' ')[0] : '';
  const title = firstName ? `Bonjour, ${firstName}` : 'Bienvenue sur Plix';
  const sub = user && user.role === 'directeur'
    ? 'École HA · Ouverture de l’espace direction'
    : user && user.role === 'enseignant'
      ? 'École HA · Ouverture de l’espace enseignant'
      : 'École HA · Ouverture de votre espace élève';
  showLoader(title, sub);
  await new Promise(resolve => setTimeout(resolve, 1100));
  await hideLoader();
}

async function completeSignIn(token, user = null) {
  state.token = token;
  state.view = 'dashboard';
  state.viewHistory = [];
  state.selectedSubject = null;
  state.gradebookSubject = null;
  state.editingTestId = null;
  state.confirmDeleteTestId = null;
  state.selectedMsgId = null;
  state.editingEvalId = null;
  state.assignmentFormId = null;
  state.showNewMsgForm = false;
  state.gbDrafts = {};
  state.formDrafts = {};
  state.attendanceTab = 'behavior';
  state.behSelectedRuleId = null;
  state.behFilter = 'all';
  state.gradesTab = 'report';
  state.studentDay = null;
  state.studentStatusFilter = 'all';
  state.confirmDeleteUserId = null;
  state.assignSubjectFilter = 'all';
  state.assignPriorityFilter = 'all';
  state.resourceTypeFilter = 'all';
  state.editingResourceId = null;
  state.noteTagFilter = 'all';
  state.editingNoteId = null;
  state.annCategoryFilter = 'all';
  state.editingAnnId = null;
  state.qaSubjectFilter = 'all';
  state.qaStatusFilter = 'all';
  state.answeringQuestionId = null;
  resetPendingUploads();
  state.search = '';
  document.getElementById('global-search').value = '';
  const landing = document.getElementById('landing-screen');
  if (landing) landing.hidden = true;
  document.getElementById('auth-screen').hidden = true;

  const firstName = user && user.name ? user.name.split(' ')[0] : '';
  const title = firstName ? `Bonjour, ${firstName}` : 'Bienvenue sur Plix';
  const sub = user && user.role === 'directeur'
    ? 'École HA · Chargement de l’espace direction'
    : user && user.role === 'enseignant'
      ? 'École HA · Chargement de l’espace enseignant'
      : 'École HA · Chargement de votre espace élève';

  try {
    await withLoader(title, sub, () => loadData(), 1050);
    document.getElementById('app-shell').hidden = false;
  } catch (err) {
    await hideLoader(true);
    showAuthScreen(err.message || 'Impossible de charger votre espace.');
  }
}

/* =========================================================
   CHARGEMENT & NAVIGATION
   ========================================================= */

function navConfig() {
  const qCount = openQuestionsCount();
  if (isDirector()) {
    return [
      { id: 'dashboard', label: 'Tableau de direction' },
      { id: 'gradebook', label: 'Carnet de notes', count: (state.data.tests || []).length },
      { id: 'students', label: 'Élèves & Équipe', count: (state.data.students || []).length },
      { id: 'grades', label: 'Bulletins & MEQ' },
      { id: 'questions', label: 'Questions & Remarques', count: qCount },
      { id: 'messages', label: 'Messagerie', count: unreadCount() },
      { id: 'assignments', label: 'Devoirs & Travaux' },
      { id: 'resources', label: 'Contenus de cours' },
      { id: 'schedule', label: 'Agenda & Horaire' },
      { id: 'attendance', label: 'Assiduité & Pointage' },
      { id: 'announcements', label: 'Communiqués' },
      { id: 'profile', label: 'Mon profil & École' },
      { id: 'school-settings', label: 'Paramètres de l’école', isSub: true }
    ];
  }
  if (isTeacher()) {
    const mine = state.data.user.subject || '';
    const myTestsCount = (state.data.tests || []).filter(t => t.subject === mine).length;
    return [
      { id: 'dashboard', label: 'Tableau enseignant' },
      { id: 'gradebook', label: 'Carnet de notes', count: myTestsCount },
      { id: 'students', label: 'Mes élèves', count: (state.data.students || []).length },
      { id: 'grades', label: 'Bulletins & MEQ' },
      { id: 'questions', label: 'Questions & Remarques', count: qCount },
      { id: 'messages', label: 'Messagerie', count: unreadCount() },
      { id: 'assignments', label: 'Devoirs & Travaux' },
      { id: 'resources', label: 'Contenus de cours' },
      { id: 'schedule', label: 'Agenda & Horaire' },
      { id: 'attendance', label: 'Assiduité & Pointage' },
      { id: 'announcements', label: 'Communiqués' },
      { id: 'profile', label: 'Mon profil' }
    ];
  }
  const todo = (state.data.assignments || []).filter(a => a.status !== 'submitted').length;
  return [
    { id: 'dashboard', label: 'Vue d’ensemble' },
    { id: 'schedule', label: 'Agenda & Horaire' },
    { id: 'assignments', label: 'Devoirs & Travaux', count: todo },
    { id: 'resources', label: 'Contenus de cours' },
    { id: 'grades', label: 'Résultats & Bulletin' },
    { id: 'questions', label: 'Questions & Remarques', count: qCount },
    { id: 'messages', label: 'Messagerie', count: unreadCount() },
    { id: 'notes', label: 'Notes personnelles' },
    { id: 'attendance', label: 'Assiduité & Pointage' },
    { id: 'announcements', label: 'Communiqués' },
    { id: 'profile', label: 'Mon profil' }
  ];
}

function unreadCount() {
  if (!state.data) return 0;
  return (state.data.messages || []).filter(m => m.unread && !m.archived).length;
}

function pageTitleOf(view) {
  if (view === 'assignment-form') {
    if (state.assignmentFormId) return 'Modifier le devoir';
    return isStaff() ? 'Nouveau devoir' : 'Nouvelle tâche';
  }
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
  const avatarImgEl = document.getElementById('user-avatar-img');
  const avatarSrc = safeAvatarSrc(user.avatarData);
  if (avatarImgEl && avatarSrc) {
    avatarImgEl.src = avatarSrc;
    avatarImgEl.hidden = false;
    initialsEl.hidden = true;
  } else {
    if (avatarImgEl) avatarImgEl.hidden = true;
    initialsEl.hidden = false;
  }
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
  const activeNav = state.view === 'assignment-form' ? 'assignments' : state.view;
  nav.innerHTML = navConfig().map(item => `
    <button type="button" class="nav-item ${item.isSub ? 'is-sub' : ''} ${activeNav === item.id ? 'active' : ''}" data-view="${item.id}">
      <span class="nav-item-label">${NAV_ICONS[item.id] || ''}<span>${esc(item.label)}</span></span>
      ${item.count ? `<span class="nav-count">${item.count}</span>` : ''}
    </button>
  `).join('');

  nav.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      window.go(btn.dataset.view);
    });
  });
}

/* =========================================================
   VUE : TABLEAU DE BORD (ÉLÈVE & DIRECTEUR)
   ========================================================= */

function distributionBarsHtml(values, passingMark = 60) {
  const scored = values.filter(hasNum).map(Number);
  const total = values.length || 1;
  const buckets = [
    { label: 'Excellence (90–100)', count: scored.filter(v => v >= 90).length, cls: 'is-ok' },
    { label: 'Très bien (75–89)', count: scored.filter(v => v >= 75 && v < 90).length, cls: '' },
    { label: `Réussite (${passingMark}–74)`, count: scored.filter(v => v >= passingMark && v < 75).length, cls: 'is-warn' },
    { label: `En difficulté (<${passingMark})`, count: scored.filter(v => v < passingMark).length, cls: 'is-bad' },
    { label: 'En attente', count: values.length - scored.length, cls: 'is-muted' }
  ];
  return `
    <div class="dist-bar-list">
      ${buckets.map(b => {
        const pct = Math.round((b.count / total) * 100);
        return `
          <div class="dist-bar-row">
            <span style="color:var(--ink-soft);">${esc(b.label)}</span>
            <div class="dist-bar-track"><div class="dist-bar-fill ${b.cls}" style="width:${b.count ? Math.max(4, pct) : 0}%;"></div></div>
            <strong class="tabular" style="text-align:right;">${b.count}</strong>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function viewDirectorDashboard() {
  const { students, messages, assignments, announcements, tests, school, questions } = state.data;
  const passMark = Number((school && school.passingMark) || 60);
  const schoolAvg = meanOfNums(students.map(st => st.avg));
  const totalUnjustified = students.reduce((s, st) => s + st.unjustifiedCount, 0);
  const activeCount = students.filter(st => st.hasPassword).length;
  const totalGood = students.reduce((s, st) => s + Number(st.goodPoints || 0), 0);
  const totalBad = students.reduce((s, st) => s + Number(st.badPoints || 0), 0);
  const openQ = (questions || []).filter(q => q.status === 'ouverte');
  const unread = unreadCount();
  const honorCount = students.filter(st => hasNum(st.avg) && Number(st.avg) >= 85).length;
  const testCount = (tests || []).length;

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Élèves inscrits</div>
        <div class="kpi-value">${students.length}</div>
        <div class="kpi-foot">${activeCount} compte(s) actif(s) · ${students.length - activeCount} à activer</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value">${fmtAvg(schoolAvg)}</div>
        <div class="kpi-foot">Seuil MEQ : ${passMark}% · ${testCount} éval. · ${honorCount} honneur</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Conduite (Pointage)</div>
        <div class="kpi-value ${totalGood - totalBad >= 0 ? 'beh-kpi-good' : 'beh-kpi-bad'} tabular">${totalGood - totalBad >= 0 ? '+' : ''}${totalGood - totalBad}</div>
        <div class="kpi-foot">+${totalGood} bons · −${totalBad} mauvais · ${totalUnjustified} abs. n/j</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Suivis ouverts</div>
        <div class="kpi-value">${unread + openQ.length}</div>
        <div class="kpi-foot">${unread} message(s) non lu(s) · ${openQ.length} question(s)</div>
      </div>
    </div>

    <div class="dash-quick-grid">
      <button type="button" class="dash-action-card" onclick="go('gradebook')">
        <strong>Carnet de notes</strong>
        <span>Créer un test ou saisir des notes</span>
      </button>
      <button type="button" class="dash-action-card" onclick="openAssignmentForm(null)">
        <strong>+ Nouveau devoir</strong>
        <span>Publier une consigne au groupe</span>
      </button>
      <button type="button" class="dash-action-card" onclick="go('attendance')">
        <strong>Pointage & Barème</strong>
        <span>Bons/mauvais points pondérés</span>
      </button>
      <button type="button" class="dash-action-card" onclick="go('profile')">
        <strong>Profil & Normes MEQ</strong>
        <span>Photo, code école et échéances</span>
      </button>
    </div>

    <div class="panel" style="margin-bottom:20px;">
      <div class="panel-head">
        <h2>Calendrier réglementaire du MEQ (20 % / 20 % / 60 %)</h2>
        <button type="button" class="btn-ghost" onclick="go('profile')">Paramètres école →</button>
      </div>
      <div class="panel-body">${meqTimelineHtml(school)}</div>
    </div>

    <div class="grid-main-side">
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Suivi des élèves (${students.length})</h2>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn-ghost" onclick="go('gradebook')">Carnet →</button>
              <button type="button" class="btn-ghost" onclick="go('students')">Dossiers →</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Statut</th>
                  <th class="num">Moyenne</th>
                  <th class="num">Solde pts</th>
                  <th class="num">Action</th>
                </tr>
              </thead>
              <tbody>
                ${students.filter(s => matchQuery(s.name + ' ' + s.grade)).slice(0, 12).map(s => {
                  const net = Number(s.netPoints || 0);
                  const pill = net > 0 ? 'beh-pill-pos' : net < 0 ? 'beh-pill-neg' : 'beh-pill-neutral';
                  return `
                    <tr>
                      <td>
                        <div class="user-cell-inline">
                          ${avatarHtml(s, 'is-sm')}
                          <div>
                            <div class="list-title">${esc(s.name)}</div>
                            <div class="list-meta">${esc(s.permanentCode || s.code || s.email)}</div>
                          </div>
                        </div>
                      </td>
                      <td><span class="status-text ${s.hasPassword ? 'status-ok' : 'status-warn'}">${s.hasPassword ? 'Actif' : 'À activer'}</span></td>
                      <td class="num"><strong>${fmtAvg(s.avg)}</strong></td>
                      <td class="num"><span class="${pill}">${net > 0 ? `+${net}` : net}</span></td>
                      <td class="num">
                        <button type="button" class="btn btn-outline" onclick="openStudentGrades('${esc(s.id)}')">Bulletin</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Travaux officiels en cours</h2>
            <button type="button" class="btn-ghost" onclick="go('assignments')">Voir tout →</button>
          </div>
          ${assignments.filter(a => a.isSchool).slice(0, 5).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="meta-inline">
                  <span>${esc(a.subject)}</span><span>·</span>
                  <span>Échéance ${esc(a.due)}</span><span>·</span>
                  <span>Pondération ${esc(a.weight)}</span>
                </div>
              </div>
              <span class="status-text ${a.priority === 'Haute' || a.priority === 'Urgente' ? 'status-bad' : 'status-muted'}">${esc(a.priority)}</span>
            </div>
          `).join('') || '<div class="empty">Aucun travail officiel en cours.</div>'}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Répartition des résultats</h2>
            <span class="list-meta">Seuil ${passMark}%</span>
          </div>
          <div class="panel-body">${distributionBarsHtml(students.map(s => s.avg), passMark)}</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Questions & remarques ouvertes</h2>
            <button type="button" class="btn-ghost" onclick="go('questions')">Ouvrir →</button>
          </div>
          ${openQ.slice(0, 3).map(q => `
            <div class="list-row" style="cursor:pointer;" onclick="go('questions')">
              <div style="min-width:0;">
                <div class="list-title">${esc(q.title)}</div>
                <div class="list-meta">${esc(q.subject)} · ${esc(q.authorName)}</div>
              </div>
              <span class="status-text status-warn">Ouverte</span>
            </div>
          `).join('') || '<div class="empty" style="padding:18px;">Aucune question en attente.</div>'}
        </div>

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
            <button type="button" class="btn-ghost" onclick="go('announcements')">Gérer →</button>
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
  const { schedule, assignments, grades, reportMeta, messages, events, attendance, behaviorSummary, school, announcements, questions } = state.data;
  const passMark = Number((school && school.passingMark) || 60);
  const todo = assignments.filter(a => a.status !== 'submitted');
  const avg = meanOfNums(grades.map(g => g.avg));
  const classAvg = meanOfNums(grades.map(g => g.classAvg));
  const unread = unreadCount();
  const bs = behaviorSummary || emptyBehaviorSummary();
  const net = Number(bs.netPoints || 0);
  const openQ = (questions || []).filter(q => q.status === 'ouverte').length;
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];
  const activeDay = days.includes(state.studentDay) ? state.studentDay : 'Lun';
  const daySlots = schedule.filter(s => s.day === activeDay);
  const deltaClass = hasNum(avg) && hasNum(classAvg) ? avg - classAvg : null;

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value ${hasNum(avg) && avg < passMark ? 'status-bad' : ''}">${fmtAvg(avg)}</div>
        <div class="kpi-foot">${deltaClass !== null ? `${deltaClass >= 0 ? '+' : ''}${deltaClass} pts vs groupe (${classAvg}%)` : `Seuil de réussite MEQ : ${passMark}%`}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Solde de conduite</div>
        <div class="kpi-value ${net > 0 ? 'beh-kpi-good' : net < 0 ? 'beh-kpi-bad' : 'beh-kpi-net'} tabular">${net > 0 ? `+${net}` : net}</div>
        <div class="kpi-foot">+${bs.goodPoints || 0} bons · −${bs.badPoints || 0} mauvais</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Travaux actifs</div>
        <div class="kpi-value">${todo.length}</div>
        <div class="kpi-foot">${assignments.filter(a => a.status === 'submitted').length} remis cette étape</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Messages & Questions</div>
        <div class="kpi-value">${unread + openQ}</div>
        <div class="kpi-foot">${unread} non lu(s) · ${attendance.length} abs./retard</div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:20px;">
      <div class="panel-head">
        <h2>Avancement de mon année scolaire (MEQ)</h2>
        <span class="list-meta">${esc(reportMeta && reportMeta.mention ? reportMeta.mention : 'En cours')}</span>
      </div>
      <div class="panel-body">${meqTimelineHtml(school)}</div>
    </div>

    <div class="grid-main-side">
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head" style="flex-wrap:wrap; gap:8px;">
            <h2>Horaire (${activeDay})</h2>
            <div class="day-switch-row">
              ${days.map(d => `<button type="button" class="beh-filter-btn ${activeDay === d ? 'active' : ''}" data-student-day="${d}">${d}</button>`).join('')}
            </div>
          </div>
          ${daySlots.map(s => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(s.period)} · ${esc(s.subject)}</div>
                <div class="list-meta">${esc(s.teacher)} · Local ${esc(s.room)}</div>
              </div>
              <span class="mono" style="color:var(--muted);">${esc(s.time)}</span>
            </div>
          `).join('') || '<div class="empty">Aucun cours prévu ce jour.</div>'}
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Échéances à venir</h2>
            <button type="button" class="btn-ghost" onclick="go('assignments')">Voir tout →</button>
          </div>
          ${todo.filter(a => matchQuery(a.title + ' ' + a.subject)).slice(0, 5).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="meta-inline">
                  <span>${esc(a.subject)}</span><span>·</span>
                  <span>${esc(a.weight)}</span><span>·</span>
                  <span class="tabular">${esc(a.due)}${a.dueTime ? ` à ${esc(a.dueTime)}` : ''}</span>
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
              <span class="legend-item"><span class="legend-swatch" style="background:var(--brick); width:3px; border-radius:2px;"></span>Groupe</span>
              <span class="legend-item"><span class="legend-swatch" style="background:rgba(166,38,38,0.55); width:2px;"></span>Seuil ${passMark}%</span>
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
                    <div class="bar-track" style="position:relative;">
                      <div class="bar-pass-marker" style="left:${passMark}%;" title="Note de passage MEQ : ${passMark}%"></div>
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
          <div class="panel-head">
            <h2>Prochains événements</h2>
            <button type="button" class="btn-ghost" onclick="go('schedule')">Agenda →</button>
          </div>
          ${events.slice(0, 4).map(e => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(e.title)}</div>
                <div class="list-meta">${esc(e.date)} · ${esc(e.time)} · ${esc(e.place)}</div>
              </div>
              <span class="status-text status-muted">${esc(e.category)}</span>
            </div>
          `).join('') || '<div class="empty">Aucun événement à venir.</div>'}
        </div>

        ${announcements.length ? `
          <div class="panel">
            <div class="panel-head">
              <h2>Communiqué récent</h2>
              <button type="button" class="btn-ghost" onclick="go('announcements')">Tout voir →</button>
            </div>
            <div class="list-row">
              <div>
                <div class="list-title">${esc(announcements[0].title)}</div>
                <div class="list-meta">${esc(announcements[0].date)} · ${esc(announcements[0].category)}</div>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function viewTeacherDashboard() {
  const { user, students, messages, assignments, tests, questions, school } = state.data;
  const passMark = Number((school && school.passingMark) || 60);
  const mySubject = user.subject || '';
  const myClassAvg = meanOfNums(students.map(s => s.subjectAvg));
  const myTests = (tests || []).filter(t => t.subject === mySubject);
  const myAssignments = assignments.filter(a => a.subject === mySubject || a.ownerId === user.id);
  const myOpenQ = (questions || []).filter(q => q.subject === mySubject && q.status === 'ouverte');
  const unread = unreadCount();

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Ma matière</div>
        <div class="kpi-value" style="font-size:20px; padding-top:6px;">${esc(mySubject || '—')}</div>
        <div class="kpi-foot">${esc(user.homeroom || 'École HA')} · Seuil ${passMark}%</div>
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
        <div class="kpi-label">Questions & Messages</div>
        <div class="kpi-value">${myOpenQ.length + unread}</div>
        <div class="kpi-foot">${myOpenQ.length} question(s) · ${unread} non lu(s)</div>
      </div>
    </div>

    <div class="dash-quick-grid">
      <button type="button" class="dash-action-card" onclick="openGradebookFor('${esc(mySubject)}')">
        <strong>Carnet de notes</strong>
        <span>Gérer mes tableaux d’examens</span>
      </button>
      <button type="button" class="dash-action-card" onclick="openAssignmentForm(null)">
        <strong>+ Nouveau devoir</strong>
        <span>Publier pour ${esc(mySubject)}</span>
      </button>
      <button type="button" class="dash-action-card" onclick="go('attendance')">
        <strong>Pointage conduite</strong>
        <span>Bons & mauvais points</span>
      </button>
      <button type="button" class="dash-action-card" onclick="go('questions')">
        <strong>Questions du cours</strong>
        <span>${myOpenQ.length} en attente de réponse</span>
      </button>
    </div>

    <div class="grid-main-side">
      <div class="panel">
        <div class="panel-head">
          <h2>Résultats de mes élèves — ${esc(mySubject)}</h2>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-ghost" onclick="go('gradebook')">Carnet →</button>
            <button type="button" class="btn-ghost" onclick="go('students')">Liste complète →</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Élève</th>
                <th class="num">${esc(mySubject)}</th>
                <th class="num">Moy. gén.</th>
                <th class="num">Solde pts</th>
                <th class="num">Action</th>
              </tr>
            </thead>
            <tbody>
              ${students.filter(s => matchQuery(s.name + ' ' + s.grade)).map(s => {
                const net = Number(s.netPoints || 0);
                const pill = net > 0 ? 'beh-pill-pos' : net < 0 ? 'beh-pill-neg' : 'beh-pill-neutral';
                return `
                  <tr>
                    <td>
                      <div class="user-cell-inline">
                        ${avatarHtml(s, 'is-sm')}
                        <div>
                          <div class="list-title">${esc(s.name)}</div>
                          <div class="list-meta">${esc(s.grade)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="num"><strong>${fmtAvg(s.subjectAvg)}</strong></td>
                    <td class="num" style="color:var(--muted);">${fmtAvg(s.avg)}</td>
                    <td class="num"><span class="${pill}">${net > 0 ? `+${net}` : net}</span></td>
                    <td class="num">
                      <button type="button" class="btn btn-outline" onclick="openGradebookFor('${esc(mySubject)}')">Carnet</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Répartition (${esc(mySubject)})</h2>
            <span class="list-meta">Seuil ${passMark}%</span>
          </div>
          <div class="panel-body">${distributionBarsHtml(students.map(s => s.subjectAvg), passMark)}</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Questions de mes élèves</h2>
            <button type="button" class="btn-ghost" onclick="go('questions')">Répondre →</button>
          </div>
          ${myOpenQ.slice(0, 4).map(q => `
            <div class="list-row" style="cursor:pointer;" onclick="go('questions')">
              <div>
                <div class="list-title">${esc(q.title)}</div>
                <div class="list-meta">${esc(q.authorName)} · ${esc(q.createdAt)}</div>
              </div>
              <span class="status-text status-warn">Ouverte</span>
            </div>
          `).join('') || '<div class="empty" style="padding:18px;">Aucune question en attente.</div>'}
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
    </div>
  `;
}

/* =========================================================
   VUE : ÉLÈVES & ÉQUIPE ENSEIGNANTE (DIRECTEUR / ENSEIGNANT)
   ========================================================= */

function viewStudents() {
  if (!isStaff()) return '<div class="empty">Accès réservé au personnel de l’école.</div>';
  const dir = isDirector();
  const passMark = Number((state.data.school && state.data.school.passingMark) || 60);
  const allStudents = state.data.students || [];
  const students = allStudents.filter(s => {
    const qOk = matchQuery(`${s.name} ${s.email} ${s.grade} ${s.code || ''} ${s.permanentCode || ''}`);
    if (!qOk) return false;
    if (state.studentStatusFilter === 'active') return s.hasPassword;
    if (state.studentStatusFilter === 'pending') return !s.hasPassword;
    if (state.studentStatusFilter === 'risk') return (hasNum(s.avg) && Number(s.avg) < passMark) || Number(s.netPoints || 0) < 0;
    return true;
  });
  const teachers = (state.data.teachers || []).filter(t => matchQuery(`${t.name} ${t.email} ${t.subject}`));

  return `
    ${dir ? `
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-head"><h2>Inscrire un nouvel élève</h2></div>
        <form id="create-student-form" data-draft-key="create-student-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="name" placeholder="Nom complet de l’élève" required />
            <input name="email" type="email" placeholder="Courriel scolaire" required />
            <select name="grade">
              ${schoolGroupsList().map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}
            </select>
            <input name="password" type="password" placeholder="Mot de passe initial (optionnel)" minlength="6" />
          </div>
          <button type="submit" class="btn">Ajouter l’élève</button>
        </form>
      </div>
    ` : `
      <div class="notice-bar">
        <span><strong>Espace enseignant (${esc(state.data.user.subject)})</strong> — Vous pouvez modifier les notes, appréciations et pointages de votre matière.</span>
      </div>
    `}

    <div class="toolbar">
      <div class="segmented">
        <button type="button" class="${state.studentStatusFilter === 'all' ? 'active' : ''}" data-stu-filter="all">Tous (${allStudents.length})</button>
        <button type="button" class="${state.studentStatusFilter === 'active' ? 'active' : ''}" data-stu-filter="active">Actifs (${allStudents.filter(s => s.hasPassword).length})</button>
        <button type="button" class="${state.studentStatusFilter === 'pending' ? 'active' : ''}" data-stu-filter="pending">À activer (${allStudents.filter(s => !s.hasPassword).length})</button>
        <button type="button" class="${state.studentStatusFilter === 'risk' ? 'active' : ''}" data-stu-filter="risk">Suivi prioritaire</button>
      </div>
    </div>

    <div class="panel" style="margin-bottom:20px;">
      <div class="panel-head">
        <h2>Répertoire des élèves (${students.length})</h2>
        <span class="list-meta">${dir ? 'Édition du dossier MEQ (code permanent) et mots de passe' : 'Consultation globale + édition dans votre matière'}</span>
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
              <th class="num">Solde pts</th>
              <th class="num">Non justifiés</th>
              <th class="num">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${students.map(s => {
              const net = Number(s.netPoints || 0);
              const good = Number(s.goodPoints || 0);
              const bad = Number(s.badPoints || 0);
              const pillCls = net > 0 ? 'beh-pill-pos' : net < 0 ? 'beh-pill-neg' : 'beh-pill-neutral';
              const netTxt = net > 0 ? `+${net}` : `${net}`;
              const confirmingDel = state.confirmDeleteUserId === s.id;
              return `
              <tr>
                <td class="mono">
                  <div>${esc(s.code)}</div>
                  ${s.permanentCode ? `<div class="list-meta">${esc(s.permanentCode)}</div>` : ''}
                </td>
                <td>
                  <div class="user-cell-inline">
                    ${avatarHtml(s)}
                    <div>
                      <div class="list-title">${esc(s.name)}</div>
                      <div class="list-meta">${esc(s.email)}${dir ? ` · ${s.hasPassword ? 'Compte actif' : 'À activer'}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td>${esc(s.grade)}</td>
                <td class="num"><strong>${isTeacher() ? fmtAvg(s.subjectAvg) : fmtAvg(s.avg)}</strong></td>
                <td><span class="status-text ${avgStatusClass(s.avg)}">${esc(s.mention)}</span></td>
                <td class="num" title="+${good} bons / -${bad} mauvais">
                  <span class="${pillCls}">${netTxt}</span>
                </td>
                <td class="num">${s.unjustifiedCount ? `<span class="status-bad" style="font-weight:700;">${s.unjustifiedCount}</span>` : '0'}</td>
                <td class="num">
                  <div style="display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                    <button type="button" class="btn btn-outline" data-open-student-subj="${esc(s.id)}">Bulletin</button>
                    ${dir ? `<button type="button" class="btn btn-ghost" data-edit-dossier="${esc(s.id)}">Dossier</button>` : ''}
                    ${dir ? `<button type="button" class="btn btn-ghost" data-reset-pw-id="${esc(s.id)}" data-reset-pw-name="${esc(s.name)}" data-reset-pw-email="${esc(s.email)}" data-reset-pw-role="eleve">Mot de passe</button>` : ''}
                    <button type="button" class="btn btn-ghost" onclick="openStudentAttendance('${esc(s.id)}')">Pointage</button>
                    <button type="button" class="btn btn-ghost" onclick="composeTo('${esc(s.id)}')">Écrire</button>
                    ${dir ? (confirmingDel
                      ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteUserAccount('${esc(s.id)}')">Confirmer</button><button type="button" class="btn-ghost" onclick="cancelDeleteUser()">Annuler</button>`
                      : `<button type="button" class="btn-ghost btn-danger-text" onclick="askDeleteUser('${esc(s.id)}')">Suppr.</button>`) : ''}
                  </div>
                </td>
              </tr>`;
            }).join('') || '<tr><td colspan="8" class="empty">Aucun élève ne correspond au filtre.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>

    ${dir ? `
      <div class="panel" style="margin-bottom:20px;">
        <div class="panel-head"><h2>Ajouter un compte enseignant</h2></div>
        <form id="create-teacher-form" data-draft-key="create-teacher-form" class="panel-body">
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
                    <div class="user-cell-inline">
                      ${avatarHtml(t)}
                      <div>
                        <div class="list-title">${esc(t.name)}</div>
                        <div class="list-meta">${esc(t.email)}</div>
                      </div>
                    </div>
                  </td>
                  <td>${esc(t.subject || '—')}</td>
                  <td>${esc(t.homeroom || '—')}</td>
                  <td><span class="status-text ${t.hasPassword ? 'status-ok' : 'status-warn'}">${t.hasPassword ? 'Actif' : 'À activer'}</span></td>
                  <td class="num">
                    <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                      <button type="button" class="btn btn-outline" data-edit-dossier="${esc(t.id)}">Dossier</button>
                      <button type="button" class="btn btn-ghost" data-reset-pw-id="${esc(t.id)}" data-reset-pw-name="${esc(t.name)}" data-reset-pw-email="${esc(t.email)}" data-reset-pw-role="enseignant">Mot de passe</button>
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

function computeMeqWeightedFinal(g) {
  const s1 = hasNum(g.prevAvg) ? Number(g.prevAvg) : null;
  const s2 = hasNum(g.avg) ? Number(g.avg) : null;
  const s3 = hasNum(g.step3Avg) ? Number(g.step3Avg) : null;
  let num = 0;
  let den = 0;
  if (s1 !== null) { num += s1 * 0.2; den += 0.2; }
  if (s2 !== null) { num += s2 * 0.2; den += 0.2; }
  if (s3 !== null) { num += s3 * 0.6; den += 0.6; }
  if (!den) return null;
  return Math.round(num / den);
}

function buildPrintableReportHtml(profile) {
  const { user, grades, reportMeta, attendance } = profile;
  const school = state.data.school || {
    name: 'École HA',
    term: 'Étape 2 · 2026–2027',
    city: 'Montréal, Québec',
    schoolBoard: 'Centre de services scolaire de Montréal — Réseau secondaire',
    schoolCode: '660-401',
    educationLevel: 'Secondaire — 2e cycle (4e secondaire)',
    passingMark: 60,
    termSchoolDays: 60,
  };
  const passMark = Number(school.passingMark || 60);
  const schoolDays = Number(reportMeta.schoolDaysCount || school.termSchoolDays || 60);
  const overall = meanOfNums(grades.map(g => g.avg));
  const overallClass = meanOfNums(grades.map(g => g.classAvg));
  const overallPrev = meanOfNums(grades.map(g => g.prevAvg));
  const overallS3 = meanOfNums(grades.map(g => g.step3Avg));
  const overallCum = meanOfNums(grades.map(g => computeMeqWeightedFinal(g)));
  const issueDate = new Date().toISOString().slice(0, 10);
  const justified = attendance.filter(a => a.justified).length;
  const unjustified = attendance.length - justified;
  const bs = profile.behaviorSummary || emptyBehaviorSummary();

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
            <div class="print-school-sub">${esc(school.schoolBoard || 'Réseau secondaire du Québec')} · Code école : <span class="mono">${esc(school.schoolCode || '660-401')}</span></div>
            <div class="print-school-sub">Bulletin unique conforme au Régime pédagogique du Québec (MEQ) · ${esc(school.educationLevel || 'Secondaire 4')}</div>
          </div>
        </div>
        <div class="print-doc-meta">
          <div><strong>${esc(reportMeta.term || school.term)}</strong></div>
          <div>Émis le : ${esc(issueDate)}</div>
          <div>Statut : ${reportMeta.publicationStatus === 'publie' ? 'Officiel publié' : 'Document de travail'}</div>
          <div>Note de passage : <strong>${passMark} %</strong></div>
        </div>
      </div>

      <div class="print-student-box">
        <div>Élève<strong>${esc(user.name)}</strong></div>
        <div>Code permanent (MEQ)<strong class="mono">${esc(user.permanentCode || 'À attribuer')}</strong></div>
        <div>Dossier / Naissance<strong>${esc(user.code || '—')}${user.birthDate ? ` · ${esc(user.birthDate)}` : ''}</strong></div>
        <div>Groupe / Moy. gén.<strong>${esc(user.grade || '—')} · ${hasNum(overall) ? `${overall}%${hasNum(overallClass) ? ` (gr. ${overallClass}%)` : ''}` : 'En attente'}</strong></div>
      </div>

      <div class="print-section-title">1. Résultats disciplinaires (pondération réglementaire 20 % / 20 % / 60 %)</div>
      <table class="print-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Matière & Enseignant</th>
            <th class="num">Étape 1 (20%)</th>
            <th class="num">Étape 2 (20%)</th>
            <th class="num">Étape 3 (60%)</th>
            <th class="num">Cumulatif</th>
            <th class="num">Moy. groupe</th>
            <th class="num">Rang</th>
          </tr>
        </thead>
        <tbody>
          ${grades.map(g => {
            const cum = computeMeqWeightedFinal(g);
            return `
              <tr>
                <td class="mono">${esc(g.code || '')}</td>
                <td><strong>${esc(g.subject)}</strong><br/><span style="color:#4B5565;">${esc(g.teacher)} · ${esc(g.credits || '')}</span></td>
                <td class="num">${fmtAvg(g.prevAvg)}</td>
                <td class="num"><strong>${fmtAvg(g.avg)}</strong></td>
                <td class="num">${fmtAvg(g.step3Avg)}</td>
                <td class="num"><strong>${fmtAvg(cum)}</strong></td>
                <td class="num">${fmtAvg(g.classAvg)}</td>
                <td class="num">${esc(g.rankLabel || '—')}</td>
              </tr>
            `;
          }).join('')}
          <tr style="background:#F9FAFB; font-weight:700;">
            <td colspan="2">Moyenne globale (Note de passage uniforme : ${passMark} %)</td>
            <td class="num">${fmtAvg(overallPrev)}</td>
            <td class="num">${fmtAvg(overall)}</td>
            <td class="num">${fmtAvg(overallS3)}</td>
            <td class="num">${fmtAvg(overallCum)}</td>
            <td class="num">${fmtAvg(overallClass)}</td>
            <td class="num">—</td>
          </tr>
        </tbody>
      </table>
      <div class="print-legend">
        Conformément au Régime pédagogique du Québec (art. 29–30), le résultat final de chaque discipline intègre l’étape 1 (20 %), l’étape 2 (20 %) et l’étape 3 / épreuves finales (60 %). La note de passage au secondaire est fixée à ${passMark} %.
      </div>

      <div class="print-section-title">2. Compétences, évaluations et remarques de cours</div>
      ${grades.map(g => `
        <div class="print-subject-block">
          <div class="print-subject-head">
            <div><strong>${esc(g.subject)}</strong> — ${esc(g.teacher)}</div>
            <div class="tabular"><strong>${fmtAvg(g.avg)}</strong>${hasNum(g.classAvg) ? ` · Groupe : ${g.classAvg}%` : ''} · ${esc(g.rankLabel || '—')}</div>
          </div>
          ${(g.competencies || []).length ? `
            <div style="font-size:11px; margin-bottom:4px;">
              <strong>Compétences évaluées :</strong>
              ${g.competencies.map(c => `${esc(c.name)} (${esc(c.weight)}) : <strong>${fmtAvg(c.score)}</strong>`).join(' · ')}
            </div>
          ` : ''}
          ${(g.items || []).length ? `
            <div style="font-size:11px; color:#374151; margin-bottom:4px;">
              <strong>Évaluations :</strong>
              ${g.items.map(it => {
                const rawTxt = hasNum(it.rawScore) && hasNum(it.maxScore) ? `${it.rawScore}/${it.maxScore} (${fmtAvg(it.score)})` : fmtAvg(it.score);
                return `${esc(it.title)} (${esc(it.date)}, ${esc(it.weight)}) : ${rawTxt}`;
              }).join(' | ')}
            </div>
          ` : '<div style="font-size:11px; color:#6C7686; margin-bottom:4px;">Aucune évaluation enregistrée pour le moment.</div>'}
          ${(g.courseworkStatus || g.behaviorRemark || g.questionFeedback) ? `
            <div style="font-size:11px; color:#374151; margin-bottom:4px;">
              ${g.courseworkStatus ? `<strong>Remise des travaux :</strong> ${esc(g.courseworkStatus)} · ` : ''}
              ${g.behaviorRemark ? `<strong>Attitude :</strong> ${esc(g.behaviorRemark)} · ` : ''}
              ${g.questionFeedback ? `<strong>Questions / suivis :</strong> ${esc(g.questionFeedback)}` : ''}
            </div>
          ` : ''}
          <div style="font-size:11px; color:#4B5565; font-style:italic;">
            ${esc(g.comment || 'Aucun commentaire.')}
          </div>
        </div>
      `).join('')}

      <div class="print-section-title">3. Assiduité, compétences transversales, conduite et direction</div>
      <div class="print-subject-block">
        <div style="font-size:11.5px; margin-bottom:5px;">
          <strong>Assiduité de l’étape :</strong> ${schoolDays} jours de classe prévus · ${attendance.length} mention(s) — ${justified} justifiée(s), ${unjustified} non justifiée(s).
        </div>
        <div style="font-size:11.5px; margin-bottom:5px;">
          <strong>Pointage de conduite :</strong> Bons points (+${bs.goodPoints || 0}) · Mauvais points (−${bs.badPoints || 0}) · <strong>Solde net : ${Number(bs.netPoints || 0) > 0 ? `+${bs.netPoints}` : Number(bs.netPoints || 0)} pt(s)</strong> — ${esc(bs.standingLabel || 'Aucun point enregistré')}.
        </div>
        ${reportMeta.transversalNote ? `
          <div style="font-size:11.5px; margin-bottom:5px;">
            <strong>Compétences transversales / méthodes de travail :</strong> ${esc(reportMeta.transversalNote)}
          </div>
        ` : ''}
        <div style="font-size:11.5px; margin-bottom:4px;">
          <strong>Observations de la direction :</strong> ${esc(reportMeta.directorComment || '—')}
        </div>
        <div style="font-size:11px; color:#4B5565;">
          <strong>Cheminement / promotion :</strong> ${esc(reportMeta.promotionNote || 'Parcours régulier.')}
          ${reportMeta.parentAcknowledgedAt ? ` · <strong>Accusé de réception :</strong> ${esc(reportMeta.parentAcknowledgedAt)}` : ''}
        </div>
      </div>

      ${reportMeta.firstCommSummary ? `
        <div class="print-section-title">4. Rappel — Première communication écrite (non chiffrée · ≤ 15 oct.)</div>
        <div class="print-subject-block" style="font-size:11px;">
          <strong>Comportement :</strong> ${esc(reportMeta.firstCommBehavior || 'Satisfaisant')} ·
          <strong>Autonomie :</strong> ${esc(reportMeta.firstCommAutonomy || 'Satisfaisant')} ·
          <strong>Participation :</strong> ${esc(reportMeta.firstCommParticipation || 'Satisfaisant')}<br/>
          ${esc(reportMeta.firstCommSummary)}
        </div>
      ` : ''}

      <div class="print-signatures">
        <div>
          <div class="print-sig-line">Signature de la direction<br/>Marc-Antoine Pelletier</div>
        </div>
        <div>
          <div class="print-sig-line">Signature du parent / répondant<br/>${reportMeta.parentAcknowledgedAt ? `Reçu le ${esc(reportMeta.parentAcknowledgedAt)}` : ''}</div>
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

  const gbSubjects = schoolSubjectsList();
  const defaultSubj = teacher && state.data.user.subject ? state.data.user.subject : gbSubjects[0];
  if (!state.gradebookSubject || !gbSubjects.includes(state.gradebookSubject)) {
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

  const createPanelHtml = canEdit ? `
    <div class="panel gb-create-panel">
      <div class="panel-head">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <h2>Nouveau test ou examen — ${esc(activeSubject)}</h2>
          <span class="draft-badge" data-draft-badge="gb-create-test-form" hidden>Brouillon conservé</span>
        </div>
        <span class="list-meta">Crée automatiquement un tableau vierge pour les ${allStudents.length} élèves du groupe</span>
      </div>
      <form id="gb-create-test-form" data-draft-key="gb-create-test-form" class="panel-body">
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

  const testStats = t => {
    const scores = [];
    const max = Number(t.maxScore) || 100;
    for (const s of allStudents) {
      const it = getItem(s.id, activeSubject, t.id);
      const draft = getGbDraft(t.id, s.id);
      if (draft && Object.prototype.hasOwnProperty.call(draft, 'rawScore')) {
        const rs = String(draft.rawScore ?? '').trim();
        if (rs !== '') {
          const num = Number(rs.replace(',', '.'));
          if (Number.isFinite(num) && num >= 0 && num <= max) {
            scores.push(Math.round((num / max) * 1000) / 10);
          }
        }
      } else if (it && hasNum(it.score)) {
        scores.push(Number(it.score));
      }
    }
    const passMark = Number((state.data.school && state.data.school.passingMark) || 60);
    const mean = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;
    const passed = scores.filter(v => v >= passMark).length;
    const passRate = scores.length ? Math.round((passed / scores.length) * 100) : null;
    return { graded: scores.length, total: allStudents.length, mean, passRate, passMark };
  };

  const perTestHtml = subjectTests.map(t => {
    const stats = testStats(t);
    const isEditingMeta = canEdit && state.editingTestId === Number(t.id);
    const isConfirmDelete = canEdit && state.confirmDeleteTestId === Number(t.id);
    const hasDraft = hasGbTestDrafts(t.id);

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
            <span class="gb-stat-pill" data-stat-pass="${t.id}">Réussite ≥${stats.passMark}% : <strong>${stats.passRate !== null ? `${stats.passRate}%` : '—'}</strong></span>
            <span class="gb-stat-pill" data-stat-count="${t.id}">Saisis : <strong>${stats.graded}/${stats.total}</strong></span>
            <button type="button" class="btn btn-outline" onclick="exportTestCsv(${t.id})">CSV</button>
            ${canEdit ? `
              <button type="button" class="btn btn-outline" data-toggle-edit-test="${t.id}">${isEditingMeta ? '← Fermer' : 'Paramètres'}</button>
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
          <form class="gb-edit-meta" data-gb-meta-form="${t.id}" data-draft-key="gb-meta-form-${t.id}">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:8px;">
                <strong style="font-size:13px;">Paramètres du tableau</strong>
                <span class="draft-badge" data-draft-badge="gb-meta-form-${t.id}" hidden>Brouillon conservé</span>
              </div>
              <button type="button" class="btn-ghost" data-toggle-edit-test="${t.id}">← Retour au tableau</button>
            </div>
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
            <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
              <button type="submit" class="btn">Enregistrer les paramètres</button>
              <button type="button" class="btn btn-outline" data-toggle-edit-test="${t.id}">← Fermer</button>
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
                const draft = getGbDraft(t.id, s.id);
                const origRaw = it && hasNum(it.rawScore) ? String(it.rawScore) : '';
                const origNote = it && it.teacherNote ? String(it.teacherNote) : '';
                const hasRawDraft = draft && Object.prototype.hasOwnProperty.call(draft, 'rawScore');
                const hasNoteDraft = draft && Object.prototype.hasOwnProperty.call(draft, 'teacherNote');
                const rawVal = hasRawDraft ? String(draft.rawScore ?? '') : origRaw;
                const noteVal = hasNoteDraft ? String(draft.teacherNote ?? '') : origNote;
                const rawDirty = rawVal.trim() !== origRaw;
                const noteDirty = noteVal !== origNote;

                let pctVal = it && hasNum(it.score) ? it.score : null;
                let invalidRaw = false;
                if (hasRawDraft) {
                  if (rawVal.trim() === '') {
                    pctVal = null;
                  } else {
                    const num = Number(rawVal.replace(',', '.'));
                    if (Number.isFinite(num) && num >= 0 && num <= t.maxScore) {
                      pctVal = Math.round((num / t.maxScore) * 1000) / 10;
                    } else {
                      pctVal = null;
                      invalidRaw = true;
                    }
                  }
                }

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
                          class="gb-raw-input ${rawDirty ? 'is-dirty' : ''} ${invalidRaw ? 'is-invalid' : ''}"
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
                          data-orig="${esc(origRaw)}"
                          ${canEdit ? '' : 'disabled'}
                        />
                        <span class="gb-max-suffix">/ ${t.maxScore}</span>
                      </div>
                    </td>
                    <td class="num">
                      <span class="gb-pct-cell ${invalidRaw ? 'is-bad' : pctToneClass(pctVal)}" data-pct-cell="${t.id}-${esc(s.id)}">${invalidRaw ? 'Invalide' : fmtAvg(pctVal)}</span>
                    </td>
                    <td>
                      <input
                        type="text"
                        class="gb-note-input ${noteDirty ? 'is-dirty' : ''}"
                        value="${esc(noteVal)}"
                        placeholder="${canEdit ? 'Remarque optionnelle…' : '—'}"
                        aria-label="Commentaire pour ${esc(s.name)}"
                        data-gb-input="note"
                        data-test-id="${t.id}"
                        data-student-id="${esc(s.id)}"
                        data-orig="${esc(origNote)}"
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
            <span class="gb-dirty-badge" data-dirty-badge="${t.id}" ${hasDraft ? '' : 'hidden'}>Modifications non enregistrées</span>
          </div>
          ${canEdit ? `
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" data-discard-test="${t.id}" ${hasDraft ? '' : 'hidden'}>Annuler modifs</button>
              <button type="button" class="btn" data-save-test="${t.id}">Enregistrer ce tableau</button>
            </div>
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
                    const draft = getGbDraft(t.id, s.id);
                    const origRaw = it && hasNum(it.rawScore) ? String(it.rawScore) : '';
                    const hasRawDraft = draft && Object.prototype.hasOwnProperty.call(draft, 'rawScore');
                    const rawVal = hasRawDraft ? String(draft.rawScore ?? '') : origRaw;
                    const rawDirty = rawVal.trim() !== origRaw;
                    let pctVal = it && hasNum(it.score) ? it.score : null;
                    let invalidRaw = false;
                    if (hasRawDraft) {
                      if (rawVal.trim() === '') {
                        pctVal = null;
                      } else {
                        const num = Number(rawVal.replace(',', '.'));
                        if (Number.isFinite(num) && num >= 0 && num <= t.maxScore) {
                          pctVal = Math.round((num / t.maxScore) * 1000) / 10;
                        } else {
                          pctVal = null;
                          invalidRaw = true;
                        }
                      }
                    }
                    return `
                      <td class="num">
                        <div class="gb-matrix-cell">
                          <div class="gb-raw-wrap">
                            <input
                              type="number"
                              class="gb-raw-input ${rawDirty ? 'is-dirty' : ''} ${invalidRaw ? 'is-invalid' : ''}"
                              step="0.5"
                              min="0"
                              max="${t.maxScore}"
                              value="${esc(rawVal)}"
                              placeholder="—"
                              data-gb-input="raw"
                              data-test-id="${t.id}"
                              data-student-id="${esc(s.id)}"
                              data-max="${t.maxScore}"
                              data-orig="${esc(origRaw)}"
                              ${canEdit ? '' : 'disabled'}
                            />
                          </div>
                          <span class="gb-matrix-pct" data-pct-cell="${t.id}-${esc(s.id)}">${invalidRaw ? 'Invalide' : hasNum(pctVal) ? `${pctVal}%` : `/ ${t.maxScore}`}</span>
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
          ${gbSubjects.map(s => `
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
  const school = state.data.school || {};
  const passingMark = Number(school.passingMark || 60);
  const dir = isDirector();
  const teacher = isTeacher();
  const preferredSubject = teacher && state.data.user.subject && !state.selectedSubject
    ? state.data.user.subject
    : state.selectedSubject;
  const active = grades.find(g => g.subject === preferredSubject) || grades[0];
  state.selectedSubject = active.subject;
  const canEditActive = canEditGradeSubject(active.subject);

  const gTab = state.gradesTab || 'report';
  const overall = meanOfNums(grades.map(g => g.avg));
  const overallClass = meanOfNums(grades.map(g => g.classAvg));
  const overallPrev = meanOfNums(grades.map(g => hasNum(g.prevAvg) ? g.prevAvg : g.avg));
  const diffClass = hasNum(overall) && hasNum(overallClass) ? overall - overallClass : null;
  const diffPrev = hasNum(overall) && hasNum(overallPrev) ? overall - overallPrev : null;
  const totalAbs = attendance.length;
  const unjustifiedAbs = attendance.filter(a => !a.justified).length;
  const isPublished = reportMeta.publicationStatus === 'publie';
  const ackDate = reportMeta.parentAcknowledgedAt || '';
  const hasAnyComment = grades.some(g => g.comment && g.comment.trim());
  const weightedFinalActive = computeMeqWeightedFinal(active);

  const hasActiveStats = hasNum(active.classMin) && hasNum(active.classMax) && hasNum(active.classAvg);
  const spanLeft = hasActiveStats ? Math.max(0, Math.min(100, Number(active.classMin))) : 0;
  const spanWidth = hasActiveStats ? Math.max(3, Math.min(100 - spanLeft, Number(active.classMax) - spanLeft)) : 0;

  const roleBannerText = dir
    ? `<strong>Mode direction actif</strong> — Bulletin conforme MEQ (20% / 20% / 60% · seuil ${passingMark}%) pour ${esc(user.name)}.`
    : teacher
      ? canEditActive
        ? `<strong>Mode enseignant (${esc(active.subject)})</strong> — Notes, compétences et remarques pédagogiques modifiables.`
        : `<strong>Lecture seule sur ${esc(active.subject)}</strong> — Votre compte permet de modifier uniquement « ${esc(state.data.user.subject)} ».`
      : `<strong>Consultation élève</strong> — Résultats pondérés selon le Régime pédagogique du Québec (20% / 20% / 60%).`;

  const meqChecks = [
    { label: 'Code permanent de l’élève', ok: Boolean(user.permanentCode), detail: user.permanentCode || 'À renseigner dans Élèves & Équipe → Dossier' },
    { label: 'Code d’établissement & CSS', ok: Boolean(school.schoolCode && school.schoolBoard), detail: `${school.schoolCode || '—'} · ${school.schoolBoard || '—'}` },
    { label: 'Seuil de réussite uniforme', ok: passingMark === 60, detail: `Fixé à ${passingMark}% (norme MEQ : 60%)` },
    { label: 'Pondération réglementaire', ok: true, detail: 'Étape 1 (20%) · Étape 2 (20%) · Étape 3 (60%)' },
    { label: 'Moyenne du groupe affichée', ok: true, detail: hasNum(overallClass) ? `Moyenne actuelle : ${overallClass}%` : 'Sera affichée dès la saisie des notes' },
    { label: 'Compétences disciplinaires', ok: grades.every(g => (g.competencies || []).length > 0), detail: 'Présentes pour chaque matière du programme' },
    { label: 'Jours de classe & absences', ok: Boolean(reportMeta.schoolDaysCount), detail: `${reportMeta.schoolDaysCount || school.termSchoolDays || 60} jours · ${totalAbs} absence(s)` },
    { label: 'Première communication (≤ 15 oct.)', ok: Boolean(reportMeta.firstCommSummary && reportMeta.firstCommSummary.trim()), detail: reportMeta.firstCommDate ? `Datée du ${reportMeta.firstCommDate}` : 'En attente de rédaction qualitative' },
    { label: 'Appréciations pédagogiques', ok: hasAnyComment, detail: hasAnyComment ? 'Au moins une appréciation enregistrée' : 'À compléter avant la publication' },
    { label: 'Statut de publication', ok: isPublished, detail: isPublished ? `Publié le ${reportMeta.publishedAt || '—'}` : 'Brouillon interne' },
    { label: 'Accusé de réception famille/élève', ok: Boolean(ackDate), detail: ackDate ? `Confirmé le ${ackDate}` : 'En attente de confirmation' }
  ];
  const meqDoneCount = meqChecks.filter(c => c.ok).length;

  const firstCommHtml = `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2>Première communication écrite (≤ 15 octobre)</h2>
          <div class="list-meta">Bilan qualitatif <strong>sans note chiffrée</strong> — Régime pédagogique du Québec, art. 29.1</div>
        </div>
        <button type="button" class="btn btn-outline no-print" onclick="printFullReport()">Imprimer le dossier</button>
      </div>
      <div class="panel-body">
        ${isStaff() ? `
          <form id="first-comm-form" data-draft-key="first-comm-form-${esc(user.id)}" style="display:flex; flex-direction:column; gap:12px;">
            <div class="form-grid">
              <div class="field">
                <label>Date d’émission</label>
                <input name="firstCommDate" type="date" value="${esc(reportMeta.firstCommDate || school.firstCommDeadline || '2026-10-15')}" />
              </div>
              <div class="field">
                <label>Comportement & respect des règles</label>
                <select name="firstCommBehavior">
                  ${['Exemplaire', 'Satisfaisant', 'À améliorer'].map(v => `<option ${reportMeta.firstCommBehavior === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Autonomie & organisation</label>
                <select name="firstCommAutonomy">
                  ${['Exemplaire', 'Satisfaisant', 'À améliorer'].map(v => `<option ${reportMeta.firstCommAutonomy === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Participation & remise des travaux</label>
                <select name="firstCommParticipation">
                  ${['Exemplaire', 'Satisfaisant', 'À améliorer'].map(v => `<option ${reportMeta.firstCommParticipation === v ? 'selected' : ''}>${v}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="field">
              <label>Synthèse qualitative (forces, défis observés et moyens de soutien)</label>
              <textarea name="firstCommSummary" rows="5" placeholder="Décrivez les apprentissages et attitudes de l’élève sans inscrire de note en pourcentage...">${esc(reportMeta.firstCommSummary || '')}</textarea>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
              <span class="list-meta">Aucun pourcentage ne figure sur la première communication écrite.</span>
              <button type="submit" class="btn">Enregistrer la première communication</button>
            </div>
          </form>
        ` : `
          <div class="kpi-strip" style="margin-bottom:14px;">
            <div class="kpi-cell">
              <div class="kpi-label">Date d’émission</div>
              <div class="kpi-value" style="font-size:17px;">${esc(reportMeta.firstCommDate || 'En attente')}</div>
              <div class="kpi-foot">Échéance MEQ : ${esc(school.firstCommDeadline || '2026-10-15')}</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Comportement</div>
              <div class="kpi-value" style="font-size:17px;">${esc(reportMeta.firstCommBehavior || 'Satisfaisant')}</div>
              <div class="kpi-foot">Qualitatif</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Autonomie</div>
              <div class="kpi-value" style="font-size:17px;">${esc(reportMeta.firstCommAutonomy || 'Satisfaisant')}</div>
              <div class="kpi-foot">Organisation</div>
            </div>
            <div class="kpi-cell">
              <div class="kpi-label">Participation</div>
              <div class="kpi-value" style="font-size:17px;">${esc(reportMeta.firstCommParticipation || 'Satisfaisant')}</div>
              <div class="kpi-foot">Engagement</div>
            </div>
          </div>
          <p class="comment-block">${esc(reportMeta.firstCommSummary || 'La première communication écrite n’a pas encore été déposée par l’équipe pédagogique.')}</p>
        `}
      </div>
    </div>
  `;

  const meqComplianceHtml = `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2>Calendrier officiel MEQ</h2>
          <div class="list-meta">${esc(school.schoolBoard || 'Centre de services scolaire')} · Code ${esc(school.schoolCode || '660-401')}</div>
        </div>
        <span class="status-text ${meqDoneCount === meqChecks.length ? 'status-ok' : 'status-accent'}">${meqDoneCount}/${meqChecks.length} critères remplis</span>
      </div>
      <div class="panel-body">
        ${meqTimelineHtml(school)}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>Liste de conformité — ${esc(user.name)}</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${dir ? `<button type="button" class="btn btn-outline" onclick="openDossierModal('${esc(user.id)}')">Compléter le dossier</button>` : ''}
          ${dir ? `<button type="button" class="btn" onclick="togglePublishReport('${esc(user.id)}', ${!isPublished})">${isPublished ? 'Repasser en brouillon' : 'Publier le bulletin'}</button>` : ''}
        </div>
      </div>
      <div class="panel-body">
        <div class="meq-check-grid">
          ${meqChecks.map(c => `
            <div class="meq-check-item ${c.ok ? 'is-ok' : 'is-pending'}">
              <div class="meq-check-icon">${c.ok ? '✓' : '·'}</div>
              <div>
                <div style="font-weight:600; font-size:13px;">${esc(c.label)}</div>
                <div class="list-meta">${esc(c.detail)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  const officialReportHtml = `
    <div class="report-header-card">
      <div>
        <div class="report-student-title">${esc(user.name)}</div>
        <div class="report-meta-grid">
          <span><strong>Dossier :</strong> <span class="mono">${esc(user.code || '—')}</span></span>
          <span><strong>Code permanent :</strong> <span class="mono">${esc(user.permanentCode || 'À compléter')}</span></span>
          <span><strong>Groupe :</strong> ${esc(user.grade || '—')}</span>
          <span><strong>Local :</strong> ${esc(user.homeroom || '—')}</span>
          <span><strong>Tuteur :</strong> ${esc(user.tutor || '—')}</span>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="margin-bottom:4px;">
          <span class="status-text ${isPublished ? 'status-ok' : 'status-muted'}">${isPublished ? 'Publié officiellement' : 'Brouillon interne'}</span>
        </div>
        <div style="font-size:15px; font-weight:700; color:var(--ink);">${esc(reportMeta.mention || 'En attente de notes')}</div>
        <div style="font-size:12px; color:var(--muted); margin-top:2px;">
          ${ackDate ? `Accusé le ${esc(ackDate)}` : `Mis à jour le ${esc(reportMeta.updatedAt || '—')}`}
        </div>
        <div style="display:flex; gap:6px; justify-content:flex-end; margin-top:8px; flex-wrap:wrap;" class="no-print">
          ${dir ? `<button type="button" class="btn btn-outline" onclick="togglePublishReport('${esc(user.id)}', ${!isPublished})">${isPublished ? 'Brouillon' : 'Publier'}</button>` : ''}
          ${!ackDate && (user.id === state.data.user.id || dir) ? `<button type="button" class="btn" onclick="acknowledgeReport('${esc(user.id)}')">Accuser réception</button>` : ''}
        </div>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value ${hasNum(overall) && overall < passingMark ? 'status-bad' : ''}">${fmtAvg(overall)}</div>
        <div class="kpi-foot">${levelLabel(overall)} · seuil ${passingMark}%</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Position vs groupe</div>
        <div class="kpi-value">${diffClass !== null ? `${diffClass >= 0 ? '+' : ''}${Math.round(diffClass * 10) / 10} pts` : '—'}</div>
        <div class="kpi-foot">${hasNum(overallClass) ? `Moyenne groupe : ${overallClass}%` : 'En attente de notes'}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Évolution (Étape 1 → 2)</div>
        <div class="kpi-value ${diffPrev === null ? '' : diffPrev >= 0 ? 'status-ok' : 'status-bad'}">${diffPrev !== null ? `${diffPrev >= 0 ? '↑ +' : '↓ '}${Math.round(diffPrev * 10) / 10} pts` : '—'}</div>
        <div class="kpi-foot">${hasNum(overallPrev) ? `Étape 1 : ${overallPrev}%` : 'Première étape vierge'}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Assiduité & jours</div>
        <div class="kpi-value">${totalAbs} / ${reportMeta.schoolDaysCount || school.termSchoolDays || 60}j</div>
        <div class="kpi-foot">${unjustifiedAbs} absence(s) non justifiée(s)</div>
      </div>
    </div>

    <div class="grid-main-side" style="margin-bottom:20px;">
      <div class="panel">
        <div class="panel-head">
          <h2>Synthèse par matière</h2>
          <span class="list-meta">Cliquez une matière pour le détail</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Matière</th>
                <th class="num">Ét. 1 (20%)</th>
                <th class="num">Ét. 2 (20%)</th>
                <th class="num">Ét. 3 (60%)</th>
                <th class="num">Final</th>
                <th class="num">Groupe</th>
              </tr>
            </thead>
            <tbody>
              ${grades.map(g => {
                const wFinal = computeMeqWeightedFinal(g);
                return `
                  <tr class="is-selectable ${active.subject === g.subject ? 'is-selected' : ''}" data-select-subject="${esc(g.subject)}">
                    <td>
                      <div class="list-title">${esc(g.subject)}${teacher && canEditGradeSubject(g.subject) ? ' <span class="status-text status-ok" style="font-size:11px;">(Ma matière)</span>' : ''}</div>
                      <div class="meta-inline">
                        <span class="mono">${esc(g.code || '')}</span>
                        <span>·</span><span>${esc(g.teacher)}</span>
                        ${g.rankLabel ? `<span>·</span><span>Rang ${esc(g.rankLabel)}</span>` : ''}
                      </div>
                    </td>
                    <td class="num" style="color:var(--muted);">${fmtAvg(g.prevAvg)}</td>
                    <td class="num"><strong>${fmtAvg(g.avg)}</strong></td>
                    <td class="num" style="color:var(--muted);">${fmtAvg(g.step3Avg)}</td>
                    <td class="num"><strong class="${hasNum(wFinal) && wFinal < passingMark ? 'status-bad' : ''}">${fmtAvg(wFinal)}</strong></td>
                    <td class="num" style="color:var(--muted);">${fmtAvg(g.classAvg)}</td>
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
              <div class="list-meta">${esc(active.code || '')} · ${esc(active.teacher)} · Pondération finale ${fmtAvg(weightedFinalActive)}</div>
            </div>
            <strong class="tabular ${hasNum(active.avg) && active.avg < passingMark ? 'status-bad' : ''}" style="font-size:20px;">${fmtAvg(active.avg)}</strong>
          </div>
          <div class="panel-body">
            <div style="font-size:12.5px; font-weight:600; margin-bottom:2px;">Distribution dans le groupe (${esc(active.rankLabel || '—')})</div>
            ${hasActiveStats ? `
              <div class="range-bar" title="Plage min-max du groupe avec seuil MEQ ${passingMark}%">
                <div class="range-span" style="left:${spanLeft}%; width:${spanWidth}%;"></div>
                <div class="bar-pass-marker" style="left:${passingMark}%;" title="Seuil de réussite MEQ : ${passingMark}%"></div>
                <div class="range-avg" style="left:${active.classAvg}%;" title="Moyenne du groupe : ${active.classAvg}%"></div>
                ${hasNum(active.avg) ? `<div class="range-student" style="left:${active.avg}%;" title="Élève : ${active.avg}%"></div>` : ''}
              </div>
              <div class="range-legend">
                <span>Min ${active.classMin}%</span>
                <span>Seuil ${passingMark}% · Moy. ${active.classAvg}%</span>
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
              <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Suivi pédagogique & remarques MEQ</div>
              ${canEditActive ? `
                <form id="subject-comment-form" data-draft-key="subject-comment-form-${esc(user.id)}-${esc(active.subject)}" style="display:flex; flex-direction:column; gap:10px;">
                  <div class="form-grid">
                    <div class="field">
                      <label>Étape 1 (20%)</label>
                      <input name="prevAvg" type="number" min="0" max="100" step="0.5" value="${hasNum(active.prevAvg) ? esc(active.prevAvg) : ''}" placeholder="—" />
                    </div>
                    <div class="field">
                      <label>Étape 3 (60%)</label>
                      <input name="step3Avg" type="number" min="0" max="100" step="0.5" value="${hasNum(active.step3Avg) ? esc(active.step3Avg) : ''}" placeholder="—" />
                    </div>
                    <div class="field">
                      <label>Remise des travaux</label>
                      <select name="courseworkStatus">
                        ${['À jour', 'Exemplaire', 'Retard occasionnel', 'Travaux manquants'].map(st => `<option ${(active.courseworkStatus || 'À jour') === st ? 'selected' : ''}>${st}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <div class="field">
                    <label>Appréciation de l’enseignant</label>
                    <textarea name="comment" rows="3" placeholder="Progrès observés, forces et pistes d’amélioration...">${esc(active.comment || '')}</textarea>
                  </div>
                  <div class="field">
                    <label>Remarque sur le comportement en classe</label>
                    <input name="behaviorRemark" value="${esc(active.behaviorRemark || '')}" placeholder="Ex. Participation respectueuse et constante" />
                  </div>
                  <div class="field">
                    <label>Retour sur les questions et démarches de cours</label>
                    <input name="questionFeedback" value="${esc(active.questionFeedback || '')}" placeholder="Ex. Pose des questions pertinentes, vérifie ses démarches" />
                  </div>
                  ${(active.competencies || []).length ? `
                    <div style="border-top:1px solid var(--line); padding-top:8px;">
                      <div style="font-size:12px; font-weight:600; color:var(--muted); margin-bottom:6px;">Notes des compétences (%)</div>
                      <div style="display:flex; flex-direction:column; gap:6px;">
                        ${(active.competencies || []).map((c, idx) => `
                          <div style="display:grid; grid-template-columns:1fr 64px 76px; gap:8px; align-items:center;">
                            <input type="text" data-comp-name="${idx}" value="${esc(c.name)}" placeholder="Compétence" />
                            <input type="text" data-comp-weight="${idx}" value="${esc(c.weight || '50%')}" placeholder="50%" />
                            <input type="number" data-comp-score="${idx}" min="0" max="100" step="1" value="${hasNum(c.score) ? esc(c.score) : ''}" placeholder="%" />
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                  <div style="display:flex; justify-content:space-between; gap:8px; align-items:center; flex-wrap:wrap;">
                    ${dir ? `<input name="rankLabel" value="${esc(active.rankLabel || '')}" placeholder="Rang (ex. 5 / 20)" style="max-width:150px;" />` : `<span class="list-meta">Rang calculé automatiquement</span>`}
                    <button type="submit" class="btn">Enregistrer la matière</button>
                  </div>
                </form>
              ` : `
                <div style="display:flex; flex-direction:column; gap:8px;">
                  <div class="list-meta"><strong>Remise des travaux :</strong> ${esc(active.courseworkStatus || 'À jour')}</div>
                  <p class="comment-block">${esc(active.comment || 'Aucun commentaire saisi pour le moment.')}</p>
                  ${active.behaviorRemark ? `<div class="list-meta"><strong>Comportement :</strong> ${esc(active.behaviorRemark)}</div>` : ''}
                  ${active.questionFeedback ? `<div class="list-meta"><strong>Questions & démarches :</strong> ${esc(active.questionFeedback)}</div>` : ''}
                </div>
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
              <form class="eval-edit-form" data-item-id="${it.id}" data-draft-key="eval-edit-form-${esc(user.id)}-${it.id}">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap;">
                  <strong style="font-size:12.5px;">Modifier l’évaluation</strong>
                  <button type="button" class="btn-ghost" onclick="cancelEditEval()">← Retour</button>
                </div>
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
                  <button type="button" class="btn btn-outline" onclick="cancelEditEval()">← Annuler</button>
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
                <strong class="tabular ${hasNum(it.score) && it.score < passingMark ? 'status-bad' : ''}" style="font-size:16px;">${fmtAvg(it.score)}</strong>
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
          <form id="add-eval-form" data-draft-key="add-eval-form-${esc(user.id)}-${esc(active.subject)}">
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
        <h2>Appréciation globale & compétences transversales</h2>
        <span class="list-meta">${esc(school.name || 'École HA')} · Direction</span>
      </div>
      <div class="panel-body">
        ${dir ? `
          <form id="report-meta-form" data-draft-key="report-meta-form-${esc(user.id)}" style="display:flex; flex-direction:column; gap:10px;">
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
              <div class="field">
                <label>Jours de classe de l’étape</label>
                <input name="schoolDaysCount" type="number" min="1" max="200" value="${esc(reportMeta.schoolDaysCount || school.termSchoolDays || 60)}" />
              </div>
            </div>
            <div class="field">
              <label>Compétences transversales (collaboration, méthodes, autonomie)</label>
              <textarea name="transversalNote" rows="2" placeholder="Observations sur l’organisation, la coopération et les méthodes de travail...">${esc(reportMeta.transversalNote || '')}</textarea>
            </div>
            <div class="field">
              <label>Mot de la direction</label>
              <textarea name="directorComment" rows="3">${esc(reportMeta.directorComment || '')}</textarea>
            </div>
            <button type="submit" class="btn" style="align-self:flex-start;">Mettre à jour le bulletin</button>
          </form>
        ` : `
          <p class="comment-block">${esc(reportMeta.directorComment || 'Aucun commentaire global publié pour cette étape.')}</p>
          ${reportMeta.transversalNote ? `<div class="list-meta" style="margin-top:10px;"><strong>Compétences transversales :</strong> ${esc(reportMeta.transversalNote)}</div>` : ''}
          <div class="list-meta" style="margin-top:10px; padding-top:10px; border-top:1px solid var(--line);">
            <strong>Cheminement :</strong> ${esc(reportMeta.promotionNote || 'Parcours régulier.')} · <strong>Jours de classe :</strong> ${esc(reportMeta.schoolDaysCount || school.termSchoolDays || 60)}
          </div>
        `}
      </div>
    </div>
  `;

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

      <div class="toolbar no-print">
        <div class="segmented" role="tablist">
          <button type="button" class="${gTab === 'report' ? 'active' : ''}" data-grades-tab="report">Bulletin officiel — Étape</button>
          <button type="button" class="${gTab === 'first-comm' ? 'active' : ''}" data-grades-tab="first-comm">Première communication (≤ 15 oct.)</button>
          <button type="button" class="${gTab === 'meq' ? 'active' : ''}" data-grades-tab="meq">Conformité MEQ (${meqDoneCount}/${meqChecks.length})</button>
        </div>
      </div>

      ${gTab === 'first-comm' ? firstCommHtml : gTab === 'meq' ? meqComplianceHtml : officialReportHtml}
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
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:4px;">
          <div class="msg-detail-subject" style="margin:0;">Nouveau message</div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="draft-badge" data-draft-badge="msg-form" hidden>Brouillon conservé</span>
            <button type="button" class="btn btn-outline" onclick="cancelCompose()">← Retour</button>
          </div>
        </div>
        <div class="list-meta">${isDirector() ? 'Diffusion générale, élèves et équipe enseignante.' : isTeacher() ? 'Écrivez à vos élèves, collègues ou à la direction.' : 'Votre message sera transmis à la direction ou à l’enseignant choisi.'}</div>
      </div>
      <form id="msg-form" data-draft-key="msg-form" class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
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
        <div class="field">
          <label>Pièces jointes réelles (PDF, images, Office, TXT, CSV — max 5 Mo chacune)</label>
          <div class="file-picker-bar">
            <label class="file-picker-label" for="msg-file-input">
              <span>+ Joindre des fichiers</span>
            </label>
            <input id="msg-file-input" class="file-picker-input" type="file" multiple accept="${ACCEPTED_FILE_EXTS}" />
            <span class="file-picker-hint">Les destinataires pourront prévisualiser et télécharger les vrais fichiers.</span>
          </div>
          ${renderAttachmentChipsHtml(state.msgPendingFiles, { pendingKey: 'msgPendingFiles' })}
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
          ${(selected.attachments || []).length ? renderAttachmentChipsHtml(selected.attachments) : ''}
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
              ${(r.attachments || []).length ? `<div style="margin-top:8px;">${renderAttachmentChipsHtml(r.attachments)}</div>` : ''}
            </div>
          `).join('')}
        </div>

        <form id="reply-form" data-msg-id="${selected.id}" data-draft-key="reply-form-${selected.id}" class="msg-reply-box no-print">
          <div class="msg-quick-replies">
            ${quickReplies.map(txt => `<button type="button" class="msg-quick-reply-btn" data-quick-reply="${esc(txt)}">${esc(txt)}</button>`).join('')}
          </div>
          <textarea name="body" id="reply-textarea" rows="3" placeholder="Répondre dans cette conversation..." required></textarea>
          ${state.replyPendingFiles.length ? renderAttachmentChipsHtml(state.replyPendingFiles, { pendingKey: 'replyPendingFiles' }) : ''}
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div class="file-picker-bar">
              <label class="file-picker-label is-compact" for="reply-file-input">
                <span>+ Joindre un fichier</span>
              </label>
              <input id="reply-file-input" class="file-picker-input" type="file" multiple accept="${ACCEPTED_FILE_EXTS}" />
              <span class="file-picker-hint">Max 5 Mo · PDF, image, Office, TXT</span>
            </div>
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
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const todayShort = dayNames[new Date().getDay()] || '';
  const { schedule, events } = state.data;
  const canManage = isDirector();

  return `
    <div class="notice-bar no-print">
      <span><strong>Horaire de la semaine</strong> — ${schedule.length} période(s) planifiée(s)${days.includes(todayShort) ? ` · Aujourd’hui : <strong>${todayShort}</strong>` : ''}.</span>
      <button type="button" class="btn btn-outline" onclick="window.print()">Imprimer l’horaire</button>
    </div>

    <div class="week-grid" style="margin-bottom:22px;">
      ${days.map(day => {
        const slots = schedule.filter(s => s.day === day);
        const isToday = day === todayShort;
        return `
          <div class="day-col ${isToday ? 'is-today' : ''}">
            <div class="day-head">${day}${isToday ? ' · Aujourd’hui' : ''}</div>
            ${slots.map(s => `
              <div class="slot">
                <div class="slot-time">${esc(s.period)} · ${esc(s.time)}</div>
                <div class="slot-sub">${esc(s.subject)}</div>
                <div class="slot-meta">Local ${esc(s.room)} · ${esc(s.teacher)}</div>
                ${canManage ? `<button type="button" class="btn-ghost btn-danger-text no-print" style="margin-top:4px; padding:2px 0; font-size:11.5px;" onclick="deleteScheduleSlot(${s.id})">Retirer</button>` : ''}
              </div>
            `).join('') || '<div class="list-meta" style="padding:10px;">Libre</div>'}
          </div>
        `;
      }).join('')}
    </div>

    ${canManage ? `
      <div class="panel no-print" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Ajouter une période à l’horaire</h2></div>
        <form id="schedule-slot-form" data-draft-key="schedule-slot-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <select name="day">
              ${days.map(d => `<option value="${d}">${d}</option>`).join('')}
            </select>
            <input name="period" placeholder="Période (ex. P1)" value="P1" required />
            <input name="time" placeholder="Heure (ex. 08:30–09:45)" value="08:30–09:45" required />
            <select name="subject" required>
              ${schoolSubjectsList().map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}
            </select>
            <input name="room" placeholder="Local (ex. 204)" value="204" required />
            <input name="teacher" placeholder="Enseignant" required />
          </div>
          <button type="submit" class="btn">Ajouter à la grille</button>
        </form>
      </div>
    ` : ''}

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
        <form id="event-form" data-draft-key="event-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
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
  const base = state.data.assignments || [];
  const countTodo = base.filter(a => a.status === 'todo').length;
  const countProg = base.filter(a => a.status === 'in_progress').length;
  const countDone = base.filter(a => a.status === 'submitted').length;
  const subjectsAvail = [...new Set(base.map(a => a.subject).filter(Boolean))];
  const subjFilter = state.assignSubjectFilter || 'all';
  const prioFilter = state.assignPriorityFilter || 'all';

  const all = base.filter(a => {
    const okFilter = state.taskFilter === 'all' || a.status === state.taskFilter;
    const okSubj = subjFilter === 'all' || a.subject === subjFilter;
    const okPrio = prioFilter === 'all' || a.priority === prioFilter;
    return okFilter && okSubj && okPrio && matchQuery(`${a.title} ${a.subject} ${a.details || ''} ${a.group || ''} ${a.type || ''}`);
  });

  const renderTags = a => {
    const tags = [];
    tags.push(`<span class="assignment-tag">${a.isSchool ? 'Officiel' : 'Personnel'}</span>`);
    if (a.type) tags.push(`<span class="assignment-tag">${esc(a.type)}</span>`);
    if (a.group) tags.push(`<span class="assignment-tag">${esc(a.group)}</span>`);
    if (a.estimatedMinutes) tags.push(`<span class="assignment-tag">⏱ ${esc(a.estimatedMinutes)}</span>`);
    if (a.submissionMode) tags.push(`<span class="assignment-tag">${esc(a.submissionMode)}</span>`);
    if (hasNum(a.maxScore)) tags.push(`<span class="assignment-tag mono">Sur ${esc(a.maxScore)} pts</span>`);
    if (a.weight) tags.push(`<span class="assignment-tag">${esc(a.weight)}</span>`);
    return tags.join('');
  };

  const renderAttachment = a => {
    const parts = [];
    if (a.attachmentFileId) {
      parts.push(renderAttachmentChipsHtml([{
        fileId: a.attachmentFileId,
        name: a.attachmentName || 'Document joint',
        size: a.attachmentSize || '',
        mimeType: a.attachmentMime || ''
      }]));
    } else if (a.attachmentName) {
      const href = safeHref(a.attachmentUrl);
      parts.push(href
        ? `<a class="assignment-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">↗ ${esc(a.attachmentName)}</a>`
        : `<span class="list-meta">${esc(a.attachmentName)}</span>`);
    }
    return parts.join('');
  };

  const renderSubmissionBlock = a => {
    if (canManageSchool) {
      const subs = Array.isArray(a.submissions) ? a.submissions : [];
      if (!a.isSchool) return '';
      if (!subs.length) {
        return '<div class="list-meta" style="margin-top:6px;">Aucune remise de fichier reçue pour le moment.</div>';
      }
      return `
        <details class="submission-staff-details">
          <summary>Remises élèves (${subs.length}) — voir et télécharger</summary>
          <div class="submission-staff-list">
            ${subs.map(s => `
              <div class="submission-staff-item">
                <div>
                  <strong>${esc(s.studentName || s.userId)}</strong>
                  <span class="list-meta"> · ${esc(formatDateFr(s.submittedAt))}</span>
                </div>
                ${renderAttachmentChipsHtml([{
                  fileId: s.fileId,
                  name: s.fileName || 'Travail remis',
                  size: s.size || '',
                  mimeType: s.mimeType || ''
                }])}
              </div>
            `).join('')}
          </div>
        </details>
      `;
    }
    const mine = a.mySubmission || null;
    if (!mine) {
      return `
        <div class="submission-panel">
          <div class="submission-row">
            <span class="list-meta">Remettre mon travail (PDF, image, Office — max 5 Mo)</span>
            <label class="file-picker-label is-compact" for="submit-assign-${a.id}">+ Déposer un fichier</label>
            <input id="submit-assign-${a.id}" class="file-picker-input" type="file" data-submit-assign="${a.id}" accept="${ACCEPTED_FILE_EXTS}" />
          </div>
        </div>
      `;
    }
    return `
      <div class="submission-panel">
        <div class="submission-row">
          <span class="status-text status-ok">Travail remis le ${esc(formatDateFr(mine.submittedAt))}</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <label class="file-picker-label is-compact" for="submit-assign-${a.id}">Remplacer</label>
            <input id="submit-assign-${a.id}" class="file-picker-input" type="file" data-submit-assign="${a.id}" accept="${ACCEPTED_FILE_EXTS}" />
            <button type="button" class="btn-ghost btn-danger-text" data-rm-submission="${a.id}">Retirer</button>
          </div>
        </div>
        ${renderAttachmentChipsHtml([{
          fileId: mine.fileId,
          name: mine.fileName || 'Travail remis',
          size: mine.size || '',
          mimeType: mine.mimeType || ''
        }])}
      </div>
    `;
  };

  const listHtml = `
    <div class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="min-width:260px;">Travail & consignes</th>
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
                  <div class="assignment-tag-row">${renderTags(a)}</div>
                  ${a.details ? `<div class="list-meta" style="margin-top:6px;">${esc(a.details)}</div>` : ''}
                  ${renderAttachment(a) ? `<div style="margin-top:5px;">${renderAttachment(a)}</div>` : ''}
                  ${renderSubmissionBlock(a)}
                </td>
                <td>${esc(a.subject)}</td>
                <td class="tabular">
                  <div>${esc(a.due)}</div>
                  ${a.dueTime ? `<div class="list-meta">${esc(a.dueTime)}</div>` : ''}
                </td>
                <td><span class="status-text ${a.priority === 'Haute' || a.priority === 'Urgente' ? 'status-bad' : 'status-muted'}">${esc(a.priority)}</span></td>
                <td>
                  <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:5px 8px;">
                    <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                    <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                    <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                  </select>
                </td>
                <td class="num">
                  <div style="display:inline-flex; gap:6px; align-items:center; justify-content:flex-end; flex-wrap:wrap;">
                    ${a.canEdit ? `<button type="button" class="btn btn-outline" onclick="openAssignmentForm(${a.id})">Modifier</button>` : ''}
                    ${a.canDelete ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteTask(${a.id})">Suppr.</button>` : (!a.canEdit ? '<span class="list-meta">Officiel</span>' : '')}
                  </div>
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
                <div class="list-meta">${esc(a.subject)} · ${esc(a.due)}${a.dueTime ? ` à ${esc(a.dueTime)}` : ''}</div>
                <div class="list-title" style="margin:4px 0 6px;">${esc(a.title)}</div>
                <div class="assignment-tag-row" style="margin-bottom:8px;">${renderTags(a)}</div>
                ${a.details ? `<div class="list-meta" style="margin-bottom:8px;">${esc(a.details)}</div>` : ''}
                ${renderAttachment(a) ? `<div style="margin-bottom:8px;">${renderAttachment(a)}</div>` : ''}
                ${renderSubmissionBlock(a)}
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px;">
                  <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:4px 6px; font-size:12px;">
                    <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                    <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                    <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                  </select>
                  <div style="display:inline-flex; gap:4px; align-items:center;">
                    ${a.canEdit ? `<button type="button" class="btn-ghost" onclick="openAssignmentForm(${a.id})">Modifier</button>` : ''}
                    ${a.canDelete ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteTask(${a.id})">Suppr.</button>` : ''}
                  </div>
                </div>
              </div>
            `).join('') || '<div class="empty">Vide</div>'}
          </div>
        `;
      }).join('')}
    </div>
  `;

  return `
    <div class="notice-bar">
      <span>
        <strong>${canManageSchool ? 'Gestion des devoirs et travaux' : 'Mes devoirs et tâches'}</strong> — ${all.length} élément(s) affiché(s). Utilisez la page dédiée pour renseigner les consignes, la remise, la durée et les ressources.
      </span>
      <button type="button" class="btn" onclick="openAssignmentForm(null)">${canManageSchool ? '+ Nouveau devoir' : '+ Nouvelle tâche'}</button>
    </div>

    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Total</div>
        <div class="kpi-value tabular">${base.length}</div>
        <div class="kpi-foot">Devoirs & tâches</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">À faire</div>
        <div class="kpi-value tabular">${countTodo}</div>
        <div class="kpi-foot">En attente</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">En cours</div>
        <div class="kpi-value tabular status-accent">${countProg}</div>
        <div class="kpi-foot">En progression</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Remis</div>
        <div class="kpi-value tabular status-ok">${countDone}</div>
        <div class="kpi-foot">Terminés</div>
      </div>
    </div>

    <div class="toolbar">
      <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        <div class="segmented">
          <button type="button" class="${state.taskFilter === 'all' ? 'active' : ''}" onclick="setTaskFilter('all')">Tous</button>
          <button type="button" class="${state.taskFilter === 'todo' ? 'active' : ''}" onclick="setTaskFilter('todo')">À faire</button>
          <button type="button" class="${state.taskFilter === 'in_progress' ? 'active' : ''}" onclick="setTaskFilter('in_progress')">En cours</button>
          <button type="button" class="${state.taskFilter === 'submitted' ? 'active' : ''}" onclick="setTaskFilter('submitted')">Remis</button>
        </div>
        <select id="assign-subject-filter" class="msg-filter-select" aria-label="Filtrer par matière">
          <option value="all" ${subjFilter === 'all' ? 'selected' : ''}>Toutes matières</option>
          ${subjectsAvail.map(s => `<option value="${esc(s)}" ${subjFilter === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
        </select>
        <select id="assign-priority-filter" class="msg-filter-select" aria-label="Filtrer par priorité">
          <option value="all" ${prioFilter === 'all' ? 'selected' : ''}>Toutes priorités</option>
          ${['Urgente', 'Haute', 'Normale', 'Basse'].map(p => `<option value="${esc(p)}" ${prioFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
        </select>
      </div>
      <div class="segmented">
        <button type="button" class="${state.taskLayout === 'list' ? 'active' : ''}" onclick="setTaskLayout('list')">Liste</button>
        <button type="button" class="${state.taskLayout === 'kanban' ? 'active' : ''}" onclick="setTaskLayout('kanban')">Kanban</button>
      </div>
    </div>

    ${state.taskLayout === 'list' ? listHtml : kanbanHtml}
  `;
}

function viewAssignmentForm() {
  const editingId = state.assignmentFormId;
  const existing = editingId
    ? (state.data.assignments || []).find(a => Number(a.id) === Number(editingId))
    : null;
  const isEdit = Boolean(existing);
  const staff = isStaff();
  const teacher = isTeacher();
  const draftKey = isEdit ? `assignment-form-${existing.id}` : 'assignment-form-new';
  const dynamicSubjects = schoolSubjectsList();
  const dynamicGroups = schoolGroupsList();
  const defaultSubject = teacher && state.data.user.subject
    ? state.data.user.subject
    : (existing ? existing.subject : dynamicSubjects[0]);
  const defaultDue = existing ? existing.due : '2026-12-28';
  const defaultIsSchool = existing ? Boolean(existing.isSchool) : staff;

  const typeOptions = ['Devoir noté', 'Exercice', 'Laboratoire', 'Projet', 'Lecture', 'Oral', 'Production écrite', 'Tâche personnelle'];
  const groupOptions = [...new Set([...dynamicGroups, ...(existing && existing.group ? [existing.group] : []), 'Tous les groupes'])];
  const submissionOptions = ['Portail en ligne', 'En classe (papier)', 'Présentation orale', 'Courriel scolaire', 'Aucune remise'];
  const lateOptions = ['Accepté avec pénalité', 'Non accepté', 'Accepté sans pénalité', 'À discuter avec l’enseignant'];
  const durationOptions = ['', '15 min', '30 min', '45 min', '1 h', '1 h 30', '2 h', '3 h+'];

  return `
    <div class="assignment-page-header">
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="goBack()">← Retour aux devoirs</button>
        <div>
          <h2 style="font-size:20px; font-weight:700; margin:0;">${isEdit ? 'Modifier le devoir' : (staff ? 'Créer un nouveau devoir' : 'Ajouter une tâche personnelle')}</h2>
          <div class="list-meta">${isEdit ? `Modification de « ${esc(existing.title)} »` : 'Vos saisies sont conservées en brouillon si vous naviguez ailleurs.'}</div>
        </div>
      </div>
      <span class="draft-badge" data-draft-badge="${esc(draftKey)}" hidden>Brouillon conservé</span>
    </div>

    <form id="assignment-form" data-draft-key="${esc(draftKey)}" data-edit-id="${isEdit ? existing.id : ''}">
      <div class="assignment-layout">
        <div style="display:flex; flex-direction:column; gap:18px;">
          <section class="assignment-section">
            <div class="assignment-section-head">
              <h3>Informations générales</h3>
              <span class="list-meta">Champs principaux</span>
            </div>
            <div class="assignment-section-body">
              <div class="field">
                <label>Titre du devoir / de la tâche *</label>
                <input name="title" value="${esc(existing ? existing.title : '')}" placeholder="Ex. Analyse littéraire — Chapitre 4" required />
              </div>

              <div class="assignment-grid-2">
                <div class="field">
                  <label>Matière *</label>
                  ${teacher && defaultIsSchool ? `
                    <input name="subject" value="${esc(defaultSubject)}" readonly />
                  ` : `
                    <select name="subject" required>
                      ${[...new Set([...dynamicSubjects, defaultSubject].filter(Boolean))].map(s => `<option value="${esc(s)}" ${s === defaultSubject ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                    </select>
                  `}
                </div>
                <div class="field">
                  <label>Type de travail</label>
                  <select name="type">
                    ${typeOptions.map(t => `<option value="${esc(t)}" ${(existing ? existing.type : (staff ? 'Devoir noté' : 'Tâche personnelle')) === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="assignment-grid-2">
                <div class="field">
                  <label>Groupe visé</label>
                  <select name="group">
                    ${groupOptions.map(g => `<option value="${esc(g)}" ${(existing ? existing.group : (dynamicGroups[0] || 'Secondaire 4 — Groupe 401')) === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
                  </select>
                </div>
                ${staff ? `
                  <div class="field">
                    <label>Portée</label>
                    <select name="isSchool">
                      <option value="true" ${defaultIsSchool ? 'selected' : ''}>Officiel (visible par le groupe)</option>
                      <option value="false" ${!defaultIsSchool ? 'selected' : ''}>Personnel (privé)</option>
                    </select>
                  </div>
                ` : '<input type="hidden" name="isSchool" value="false" />'}
              </div>
            </div>
          </section>

          <section class="assignment-section">
            <div class="assignment-section-head">
              <h3>Consignes détaillées</h3>
              <span class="list-meta">Objectifs, matériel et critères</span>
            </div>
            <div class="assignment-section-body">
              <div class="field">
                <label>Description & instructions pour l’élève</label>
                <textarea name="details" rows="7" placeholder="Décrivez précisément les attentes, les chapitres à lire, la mise en page ou le barème...">${esc(existing ? existing.details || '' : '')}</textarea>
              </div>
            </div>
          </section>

          <section class="assignment-section">
            <div class="assignment-section-head">
              <h3>Fichier joint ou lien de référence</h3>
              <span class="list-meta">Optionnel · PDF, image, Office, TXT (max 5 Mo)</span>
            </div>
            <div class="assignment-section-body">
              ${(() => {
                const activeFile = state.assignPendingFile !== undefined
                  ? state.assignPendingFile
                  : (existing && existing.attachmentFileId ? {
                      fileId: existing.attachmentFileId,
                      name: existing.attachmentName || 'Document joint',
                      size: existing.attachmentSize || '',
                      mimeType: existing.attachmentMime || ''
                    } : null);
                return `
                  <div class="file-picker-bar">
                    <label class="file-picker-label" for="assign-file-input">+ Joindre un vrai fichier</label>
                    <input id="assign-file-input" class="file-picker-input" type="file" accept="${ACCEPTED_FILE_EXTS}" />
                    ${activeFile ? '<button type="button" class="btn-ghost btn-danger-text" data-clear-assign-file="1">Retirer le fichier</button>' : '<span class="file-picker-hint">Ex. consignes en PDF ou grille de correction</span>'}
                  </div>
                  ${activeFile ? renderAttachmentChipsHtml([activeFile]) : ''}
                `;
              })()}
              <div class="assignment-grid-2">
                <div class="field">
                  <label>Nom du document ou lien</label>
                  <input name="attachmentName" value="${esc(existing ? existing.attachmentName || '' : '')}" placeholder="Ex. Grille d’évaluation PDF" />
                </div>
                <div class="field">
                  <label>URL de référence</label>
                  <input name="attachmentUrl" type="url" value="${esc(existing ? existing.attachmentUrl || '' : '')}" placeholder="https://..." />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div style="display:flex; flex-direction:column; gap:18px;">
          <section class="assignment-section">
            <div class="assignment-section-head">
              <h3>Échéance & évaluation</h3>
            </div>
            <div class="assignment-section-body">
              <div class="assignment-grid-2">
                <div class="field">
                  <label>Date d’échéance *</label>
                  <input name="due" type="date" value="${esc(defaultDue)}" required />
                </div>
                <div class="field">
                  <label>Heure limite</label>
                  <input name="dueTime" type="time" value="${esc(existing && existing.dueTime ? existing.dueTime : '23:59')}" />
                </div>
              </div>

              <div class="assignment-grid-2">
                <div class="field">
                  <label>Priorité</label>
                  <select name="priority">
                    ${['Basse', 'Normale', 'Haute', 'Urgente'].map(p => `<option value="${esc(p)}" ${(existing ? existing.priority : 'Normale') === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label>Durée estimée</label>
                  <select name="estimatedMinutes">
                    ${durationOptions.map(d => `<option value="${esc(d)}" ${(existing ? existing.estimatedMinutes || '' : '') === d ? 'selected' : ''}>${d || 'Non précisée'}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="assignment-grid-2">
                <div class="field">
                  <label>Pondération</label>
                  <input name="weight" value="${esc(existing ? existing.weight || '' : (staff ? '10%' : 'Tâche perso'))}" placeholder="Ex. 10%" />
                </div>
                <div class="field">
                  <label>Note sur combien (optionnel)</label>
                  <input name="maxScore" type="number" min="1" max="1000" step="1" value="${existing && hasNum(existing.maxScore) ? esc(existing.maxScore) : ''}" placeholder="Ex. 20" />
                </div>
              </div>
            </div>
          </section>

          <section class="assignment-section">
            <div class="assignment-section-head">
              <h3>Remise & suivi</h3>
            </div>
            <div class="assignment-section-body">
              <div class="field">
                <label>Mode de remise</label>
                <select name="submissionMode">
                  ${submissionOptions.map(m => `<option value="${esc(m)}" ${(existing ? existing.submissionMode || 'Portail en ligne' : 'Portail en ligne') === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Politique de retard</label>
                <select name="latePolicy">
                  ${lateOptions.map(lp => `<option value="${esc(lp)}" ${(existing ? existing.latePolicy || 'Accepté avec pénalité' : 'Accepté avec pénalité') === lp ? 'selected' : ''}>${esc(lp)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>Statut initial</label>
                <select name="status">
                  <option value="todo" ${(existing ? existing.status : 'todo') === 'todo' ? 'selected' : ''}>À faire</option>
                  <option value="in_progress" ${(existing ? existing.status : 'todo') === 'in_progress' ? 'selected' : ''}>En cours</option>
                  <option value="submitted" ${(existing ? existing.status : 'todo') === 'submitted' ? 'selected' : ''}>Remis</option>
                </select>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div class="assignment-actions-bar">
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="goBack()">← Retour</button>
          <button type="button" class="btn-ghost" id="reset-assignment-draft-btn" data-draft-key="${esc(draftKey)}">Effacer le brouillon</button>
        </div>
        <button type="submit" class="btn">${isEdit ? 'Enregistrer les modifications' : (staff ? 'Publier le devoir' : 'Ajouter la tâche')}</button>
      </div>
    </form>
  `;
}

function viewResources() {
  const canManage = isStaff();
  const teacherSubject = isTeacher() ? state.data.user.subject : '';
  const allRes = state.data.resources || [];
  const subjects = [...new Set(allRes.map(r => r.subject).filter(Boolean))];
  const typeFilter = state.resourceTypeFilter || 'all';
  const items = allRes.filter(r =>
    (state.resourceFilter === 'all' || r.subject === state.resourceFilter) &&
    (typeFilter === 'all' || r.type === typeFilter) &&
    matchQuery(`${r.title} ${r.subject} ${r.teacher} ${r.chapter || ''} ${r.description || ''}`)
  );
  const canEditRes = r => isDirector() || (isTeacher() && r.subject === state.data.user.subject);

  return `
    ${canManage ? `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Publier une ressource pédagogique</h2></div>
        <form id="resource-form" data-draft-key="resource-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="title" placeholder="Titre du document ou lien" required />
            <input name="subject" placeholder="Matière" value="${esc(teacherSubject)}" ${teacherSubject ? 'readonly' : ''} required />
            <select name="type">
              <option>PDF</option>
              <option>Vidéo</option>
              <option>Guide</option>
              <option>Lien</option>
            </select>
            <input name="chapter" placeholder="Chapitre / Module (optionnel)" />
            <input name="size" placeholder="Taille / Durée (ex. 1.2 Mo)" />
            <input name="url" type="url" placeholder="Lien https://... (optionnel)" />
          </div>
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:10px;">
            <input name="description" placeholder="Courte description du contenu (optionnel)" style="flex:1; min-width:220px;" />
            <div class="file-picker-bar">
              <label class="file-picker-label" for="res-file-input">+ Joindre un fichier réel</label>
              <input id="res-file-input" class="file-picker-input" type="file" accept="${ACCEPTED_FILE_EXTS}" />
              ${state.resPendingFile ? '<button type="button" class="btn-ghost btn-danger-text" data-clear-res-file="1">Retirer</button>' : ''}
            </div>
            <button type="submit" class="btn">Publier</button>
          </div>
          ${state.resPendingFile ? renderAttachmentChipsHtml([state.resPendingFile]) : ''}
        </form>
      </div>
    ` : ''}

    <div class="toolbar">
      <div class="segmented">
        <button type="button" class="${state.resourceFilter === 'all' ? 'active' : ''}" onclick="setResourceFilter('all')">Toutes</button>
        ${subjects.map(s => `<button type="button" class="${state.resourceFilter === s ? 'active' : ''}" data-resource-filter="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
      <select id="resource-type-filter" class="msg-filter-select" aria-label="Filtrer par type">
        <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>Tous types</option>
        ${['PDF', 'Vidéo', 'Guide', 'Lien'].map(t => `<option value="${t}" ${typeFilter === t ? 'selected' : ''}>${t}</option>`).join('')}
      </select>
    </div>

    <div class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Document / Lien</th>
              <th>Matière & chapitre</th>
              <th>Enseignant</th>
              <th>Type</th>
              <th class="num">Taille</th>
              <th class="num">Publié le</th>
              ${canManage ? '<th class="num">Actions</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${items.map(r => {
              const editable = canEditRes(r);
              if (editable && state.editingResourceId === r.id) {
                return `
                  <tr>
                    <td colspan="7" style="background:var(--surface-subtle);">
                      <form id="resource-edit-form" data-res-id="${r.id}" style="display:flex; flex-direction:column; gap:8px;">
                        <div class="form-grid">
                          <input name="title" value="${esc(r.title)}" required />
                          <select name="type">
                            ${['PDF', 'Vidéo', 'Guide', 'Lien'].map(t => `<option ${r.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                          </select>
                          <input name="chapter" value="${esc(r.chapter || '')}" placeholder="Chapitre" />
                          <input name="size" value="${esc(r.size || '')}" placeholder="Taille" />
                          <input name="url" type="url" value="${esc(r.url || '')}" placeholder="https://..." />
                        </div>
                        <input name="description" value="${esc(r.description || '')}" placeholder="Description" />
                        ${(() => {
                          const editFile = state.resEditPendingFile !== undefined
                            ? state.resEditPendingFile
                            : (r.fileId ? { fileId: r.fileId, name: r.fileName || r.title, size: r.size || '', mimeType: r.fileMime || '' } : null);
                          return `
                            <div class="file-picker-bar">
                              <label class="file-picker-label is-compact" for="res-edit-file-input">${editFile ? 'Remplacer le fichier' : '+ Joindre un fichier'}</label>
                              <input id="res-edit-file-input" class="file-picker-input" type="file" accept="${ACCEPTED_FILE_EXTS}" />
                              ${editFile ? '<button type="button" class="btn-ghost btn-danger-text" data-clear-res-edit-file="1">Retirer</button>' : ''}
                            </div>
                            ${editFile ? renderAttachmentChipsHtml([editFile]) : ''}
                          `;
                        })()}
                        <div style="display:flex; gap:8px;">
                          <button type="submit" class="btn">Enregistrer</button>
                          <button type="button" class="btn btn-outline" onclick="cancelEditResource()">Annuler</button>
                        </div>
                      </form>
                    </td>
                  </tr>
                `;
              }
              const href = safeHref(r.url);
              return `
                <tr>
                  <td>
                    <div class="list-title">${href ? `<a class="assignment-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(r.title)} ↗</a>` : esc(r.title)}</div>
                    ${r.description ? `<div class="list-meta">${esc(r.description)}</div>` : ''}
                    ${r.fileId ? renderAttachmentChipsHtml([{ fileId: r.fileId, name: r.fileName || r.title, size: r.size || '', mimeType: r.fileMime || '' }]) : ''}
                  </td>
                  <td>
                    <div>${esc(r.subject)}</div>
                    ${r.chapter ? `<div class="list-meta">${esc(r.chapter)}</div>` : ''}
                  </td>
                  <td>${esc(r.teacher)}</td>
                  <td>${esc(r.type)}</td>
                  <td class="num">${esc(r.size)}</td>
                  <td class="num">${esc(r.updatedAt)}</td>
                  ${canManage ? `
                    <td class="num">
                      ${editable ? `
                        <button type="button" class="btn-ghost" onclick="startEditResource(${r.id})">Modifier</button>
                        <button type="button" class="btn-ghost btn-danger-text" onclick="deleteResource(${r.id})">Suppr.</button>
                      ` : '<span class="list-meta">—</span>'}
                    </td>
                  ` : ''}
                </tr>
              `;
            }).join('') || `<tr><td colspan="${canManage ? 7 : 6}" class="empty">Aucune ressource trouvée.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function viewNotes() {
  const tagFilter = state.noteTagFilter || 'all';
  const tags = ['all', 'Général', 'Examen', 'Projet', 'Rappel'];
  const notes = [...state.data.notes]
    .filter(n => (tagFilter === 'all' || n.tag === tagFilter) && matchQuery(n.title + ' ' + n.content + ' ' + n.tag))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head"><h2>Nouvelle note personnelle</h2></div>
      <form id="note-form" data-draft-key="note-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
        <div class="form-grid">
          <input name="title" placeholder="Titre" required />
          <select name="tag">
            <option>Général</option>
            <option>Examen</option>
            <option>Projet</option>
            <option>Rappel</option>
          </select>
        </div>
        <textarea name="content" rows="2" placeholder="Contenu de votre note..." required></textarea>
        <button class="btn" type="submit" style="align-self:flex-start;">Enregistrer</button>
      </form>
    </div>

    <div class="toolbar">
      <div class="segmented">
        ${tags.map(t => `<button type="button" class="${tagFilter === t ? 'active' : ''}" data-note-tag="${esc(t)}">${t === 'all' ? 'Toutes' : esc(t)}</button>`).join('')}
      </div>
      <span class="list-meta">${notes.length} note(s) affichée(s)</span>
    </div>

    <div class="grid-3">
      ${notes.map(n => state.editingNoteId === n.id ? `
        <div class="panel">
          <div class="panel-head">
            <strong>Modifier la note</strong>
            <button type="button" class="btn-ghost" onclick="cancelEditNote()">← Retour</button>
          </div>
          <form id="note-edit-form" data-note-id="${n.id}" class="panel-body" style="display:flex; flex-direction:column; gap:8px;">
            <input name="title" value="${esc(n.title)}" required />
            <select name="tag">
              ${['Général', 'Examen', 'Projet', 'Rappel'].map(t => `<option ${n.tag === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
            <textarea name="content" rows="3" required>${esc(n.content)}</textarea>
            <div style="display:flex; gap:8px;">
              <button type="submit" class="btn">Enregistrer</button>
              <button type="button" class="btn btn-outline" onclick="cancelEditNote()">Annuler</button>
            </div>
          </form>
        </div>
      ` : `
        <div class="panel">
          <div class="panel-head">
            <span class="status-text ${n.pinned ? 'status-accent' : 'status-muted'}">${n.pinned ? '★ Épinglée · ' : ''}${esc(n.tag)}</span>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn-ghost" onclick="startEditNote(${n.id})">Modifier</button>
              <button type="button" class="btn-ghost" onclick="togglePin(${n.id})">${n.pinned ? 'Détacher' : 'Épingler'}</button>
              <button type="button" class="btn-ghost btn-danger-text" onclick="deleteNote(${n.id})">Suppr.</button>
            </div>
          </div>
          <div class="panel-body">
            <div class="list-title" style="margin-bottom:6px;">${esc(n.title)}</div>
            <p style="font-size:13px; color:var(--ink-soft); white-space:pre-line;">${esc(n.content)}</p>
            <div class="list-meta" style="margin-top:10px;">Mis à jour le ${esc(n.updatedAt)}</div>
          </div>
        </div>
      `).join('') || '<div class="empty">Aucune note dans cette catégorie.</div>'}
    </div>
  `;
}

function viewAttendance() {
  const profile = activeStudentProfile();
  if (!profile) return '<div class="panel"><div class="empty">Aucun dossier sélectionné.</div></div>';
  const { user, attendance, behaviorEntries, behaviorSummary } = profile;
  const canAdd = isStaff();
  const canEdit = isDirector();
  const teacherSubject = isTeacher() ? state.data.user.subject : 'Mathématiques SN';
  const justified = attendance.filter(a => a.justified).length;
  const unjustified = attendance.length - justified;
  const todayIso = new Date().toISOString().slice(0, 10);

  const allRules = state.data.behaviorRules || [];
  const activeRules = allRules.filter(r => r.isActive);
  const posRules = activeRules.filter(r => r.polarity === 'positive');
  const negRules = activeRules.filter(r => r.polarity === 'negative');

  if (!canEdit && state.attendanceTab === 'rules') {
    state.attendanceTab = 'behavior';
  }
  const activeTab = state.attendanceTab || 'behavior';

  // Sélection par défaut d'un critère actif pour le formulaire
  let selectedRule = activeRules.find(r => Number(r.id) === Number(state.behSelectedRuleId));
  if (!selectedRule) {
    selectedRule = negRules[0] || posRules[0] || null;
    if (selectedRule) state.behSelectedRuleId = selectedRule.id;
  }

  const net = Number(behaviorSummary.netPoints || 0);
  const netDisplay = net > 0 ? `+${net}` : `${net}`;
  const netCls = net > 0 ? 'beh-kpi-good' : net < 0 ? 'beh-kpi-bad' : 'beh-kpi-net';

  const filteredEntries = (behaviorEntries || []).filter(e => {
    if (state.behFilter === 'positive') return e.polarity === 'positive';
    if (state.behFilter === 'negative') return e.polarity === 'negative';
    return true;
  });

  const byRule = behaviorSummary.byRule || [];
  const maxRulePts = Math.max(1, ...byRule.map(b => Math.abs(Number(b.totalPoints || 0))));

  return `
    ${!canAdd ? `
      <div class="notice-bar">
        <span><strong>Consultation seule</strong> — Votre solde de conduite et vos mentions d’assiduité sont mis à jour par vos enseignants et la direction.</span>
        <button type="button" class="btn btn-outline" onclick="go('messages')">Écrire à la direction</button>
      </div>
    ` : ''}

    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Bons points</div>
        <div class="kpi-value beh-kpi-good tabular">+${Number(behaviorSummary.goodPoints || 0)}</div>
        <div class="beh-kpi-sub">${Number(behaviorSummary.goodCount || 0)} mention(s) positive(s)</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Mauvais points</div>
        <div class="kpi-value beh-kpi-bad tabular">−${Number(behaviorSummary.badPoints || 0)}</div>
        <div class="beh-kpi-sub">${Number(behaviorSummary.badCount || 0)} active(s)${behaviorSummary.justifiedBadCount ? ` · ${behaviorSummary.justifiedBadCount} justifiée(s)` : ''}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Solde de conduite</div>
        <div class="kpi-value ${netCls} tabular">${netDisplay}</div>
        <div class="beh-kpi-sub">${esc(behaviorSummary.standingLabel || 'Aucun point enregistré')}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Assiduité classique</div>
        <div class="kpi-value tabular">${attendance.length}</div>
        <div class="beh-kpi-sub">${justified} justifiée(s) · ${unjustified} non justifiée(s)</div>
      </div>
    </div>

    <div class="beh-tab-row" role="tablist" aria-label="Sections assiduité et comportement">
      <button type="button" class="beh-tab-btn ${activeTab === 'behavior' ? 'active' : ''}" data-att-tab="behavior" role="tab" aria-selected="${activeTab === 'behavior'}">Pointage comportement</button>
      <button type="button" class="beh-tab-btn ${activeTab === 'classic' ? 'active' : ''}" data-att-tab="classic" role="tab" aria-selected="${activeTab === 'classic'}">Mentions d’assiduité (${attendance.length})</button>
      ${canEdit ? `<button type="button" class="beh-tab-btn ${activeTab === 'rules' ? 'active' : ''}" data-att-tab="rules" role="tab" aria-selected="${activeTab === 'rules'}">Barème &amp; pondérations (${allRules.length})</button>` : ''}
    </div>

    ${activeTab === 'behavior' ? `
      <div class="beh-layout">
        ${canAdd ? `
          <div class="panel">
            <div class="panel-head">
              <h2>Attribuer un pointage — ${esc(user.name)}</h2>
              <span class="list-meta">${selectedRule ? `${selectedRule.polarity === 'positive' ? 'Bon point' : 'Mauvais point'} · ${selectedRule.polarity === 'positive' ? '+' : '−'}${selectedRule.points} pts` : 'Choisissez un critère'}</span>
            </div>
            <form id="behavior-entry-form" data-draft-key="behavior-entry-form-${esc(state.data.user.id)}" class="panel-body">
              <input type="hidden" name="ruleId" value="${selectedRule ? selectedRule.id : ''}" />
              <div class="beh-rule-grid">
                <div class="beh-rule-group">
                  <div class="beh-rule-group-head is-neg">
                    <span>Mauvais points</span>
                    <span>Déductions</span>
                  </div>
                  <div class="beh-chip-list">
                    ${negRules.map(r => `
                      <button type="button" class="beh-chip-btn is-neg ${selectedRule && selectedRule.id === r.id ? 'active' : ''}" data-pick-rule="${r.id}">
                        <span>${esc(r.label)}</span>
                        <span class="beh-chip-pts">−${r.points}</span>
                      </button>
                    `).join('') || '<span class="list-meta">Aucun critère négatif actif.</span>'}
                  </div>
                </div>
                <div class="beh-rule-group">
                  <div class="beh-rule-group-head is-pos">
                    <span>Bons points</span>
                    <span>Bonifications</span>
                  </div>
                  <div class="beh-chip-list">
                    ${posRules.map(r => `
                      <button type="button" class="beh-chip-btn is-pos ${selectedRule && selectedRule.id === r.id ? 'active' : ''}" data-pick-rule="${r.id}">
                        <span>${esc(r.label)}</span>
                        <span class="beh-chip-pts">+${r.points}</span>
                      </button>
                    `).join('') || '<span class="list-meta">Aucun critère positif actif.</span>'}
                  </div>
                </div>
              </div>

              <div class="form-grid" style="margin-bottom:10px;">
                <input name="date" type="date" value="${todayIso}" required />
                <select name="period">
                  <option value="P1">Période 1 (P1)</option>
                  <option value="P2">Période 2 (P2)</option>
                  <option value="P3">Période 3 (P3)</option>
                  <option value="P4">Période 4 (P4)</option>
                  <option value="Récréation">Récréation / Pause</option>
                  <option value="Journée" selected>Journée complète</option>
                </select>
                <input name="subject" placeholder="Matière / lieu" value="${esc(teacherSubject)}" ${isTeacher() ? 'readonly' : ''} />
                <input name="customPoints" type="number" min="1" max="100" step="1" placeholder="Pondération (${selectedRule ? selectedRule.points : 2} pts)" />
              </div>

              <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                <input name="note" placeholder="Précision ou contexte observé (optionnel)" style="flex:1; min-width:200px;" />
                ${canEdit && selectedRule && selectedRule.polarity === 'negative' ? `
                  <label style="display:inline-flex; align-items:center; gap:6px; font-size:13px; white-space:nowrap;">
                    <input type="checkbox" name="justified" style="width:auto;" /> Justifié (sans pénalité)
                  </label>
                ` : ''}
                <button type="submit" class="btn" ${selectedRule ? '' : 'disabled'}>
                  ${selectedRule ? (selectedRule.polarity === 'positive' ? `Ajouter +${selectedRule.points} pts` : `Appliquer −${selectedRule.points} pts`) : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        ` : `
          <div class="panel">
            <div class="panel-head"><h2>Mon bilan de conduite</h2></div>
            <div class="panel-body">
              <p style="color:var(--ink-soft); font-size:13.5px; margin-bottom:12px;">
                Chaque critère positif ajoute des points à votre dossier et chaque écart non justifié retire le nombre de points prévu au barème de l’école.
              </p>
              <div class="beh-rule-grid" style="margin-bottom:0;">
                <div class="beh-rule-group">
                  <div class="beh-rule-group-head is-pos"><span>Bons points</span><span>Barème</span></div>
                  <div style="display:flex; flex-direction:column; gap:5px; font-size:12.5px;">
                    ${posRules.map(r => `<div style="display:flex; justify-content:space-between;"><span>${esc(r.label)}</span><strong class="beh-kpi-good tabular">+${r.points}</strong></div>`).join('')}
                  </div>
                </div>
                <div class="beh-rule-group">
                  <div class="beh-rule-group-head is-neg"><span>Mauvais points</span><span>Barème</span></div>
                  <div style="display:flex; flex-direction:column; gap:5px; font-size:12.5px;">
                    ${negRules.map(r => `<div style="display:flex; justify-content:space-between;"><span>${esc(r.label)}</span><strong class="beh-kpi-bad tabular">−${r.points}</strong></div>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `}

        <div class="panel">
          <div class="panel-head">
            <h2>Synthèse par critère</h2>
            <span class="list-meta">${esc(user.name)}</span>
          </div>
          <div class="panel-body">
            ${byRule.length ? `
              <div class="beh-breakdown-list">
                ${byRule.map(item => {
                  const isPos = item.polarity === 'positive';
                  const mag = Math.abs(Number(item.totalPoints || 0));
                  const pct = Math.max(8, Math.round((mag / maxRulePts) * 100));
                  return `
                    <div class="beh-breakdown-row">
                      <div class="beh-breakdown-top">
                        <span><strong>${esc(item.label)}</strong> <span class="list-meta">×${item.count}</span></span>
                        <span class="${isPos ? 'beh-kpi-good' : 'beh-kpi-bad'} tabular" style="font-weight:700;">${isPos ? `+${mag}` : `−${mag}`} pts</span>
                      </div>
                      <div class="beh-bar-track">
                        <div class="beh-bar-fill ${isPos ? 'is-pos' : 'is-neg'}" style="width:${pct}%;"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : '<div class="empty" style="padding:22px 12px;">Aucun point enregistré pour cet élève pour le moment.</div>'}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head" style="flex-wrap:wrap; gap:10px;">
          <h2>Registre des points — ${esc(user.name)} (${filteredEntries.length})</h2>
          <div class="beh-filter-row">
            <button type="button" class="beh-filter-btn ${state.behFilter === 'all' ? 'active' : ''}" data-beh-filter="all">Tous (${behaviorEntries.length})</button>
            <button type="button" class="beh-filter-btn ${state.behFilter === 'positive' ? 'active' : ''}" data-beh-filter="positive">Bons points</button>
            <button type="button" class="beh-filter-btn ${state.behFilter === 'negative' ? 'active' : ''}" data-beh-filter="negative">Mauvais points</button>
            <button type="button" class="btn btn-outline" onclick="exportBehaviorCsv()">Exporter CSV</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Période</th>
                <th>Critère</th>
                <th class="num">Points</th>
                <th>Matière &amp; Note</th>
                <th>Enregistré par</th>
                <th>Statut</th>
                ${canAdd ? '<th class="num">Actions</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${filteredEntries.map(e => {
                const isPos = e.polarity === 'positive';
                const delta = Number(e.pointsDelta || 0);
                const pillCls = isPos ? 'beh-pill-pos' : e.justified ? 'beh-pill-justified' : 'beh-pill-neg';
                const deltaTxt = delta > 0 ? `+${delta} pt${Math.abs(delta) > 1 ? 's' : ''}` : `−${Math.abs(delta)} pt${Math.abs(delta) > 1 ? 's' : ''}`;
                const canDeleteRow = canEdit || (isTeacher() && e.recordedById === state.data.user.id);
                return `
                  <tr>
                    <td class="tabular">${esc(e.date)}</td>
                    <td>${esc(e.period)}</td>
                    <td class="list-title">${esc(e.ruleLabel)}</td>
                    <td class="num"><span class="${pillCls}">${deltaTxt}</span></td>
                    <td>
                      <div>${esc(e.subject || '—')}</div>
                      ${e.note ? `<div class="list-meta">${esc(e.note)}</div>` : ''}
                    </td>
                    <td class="list-meta">${esc(e.recordedByName || '—')}</td>
                    <td>
                      ${isPos
                        ? '<span class="status-text status-ok">Bonus</span>'
                        : e.justified
                          ? '<span class="status-text status-ok">Justifié</span>'
                          : '<span class="status-text status-bad">Actif</span>'}
                    </td>
                    ${canAdd ? `
                      <td class="num">
                        <div style="display:inline-flex; gap:4px; justify-content:flex-end; flex-wrap:wrap;">
                          ${canEdit && !isPos ? `<button type="button" class="btn-ghost" onclick="toggleBehaviorJustified(${e.id}, ${!e.justified})">${e.justified ? 'Réactiver' : 'Justifier'}</button>` : ''}
                          ${canDeleteRow ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteBehaviorEntry(${e.id})">Suppr.</button>` : ''}
                        </div>
                      </td>
                    ` : ''}
                  </tr>
                `;
              }).join('') || `<tr><td colspan="${canAdd ? 8 : 7}" class="empty">Aucune entrée de pointage dans cette catégorie.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    ` : activeTab === 'classic' ? `
      ${canAdd ? `
        <div class="panel" style="margin-bottom:18px;">
          <div class="panel-head"><h2>${canEdit ? 'Ajouter une mention d’assiduité' : 'Signaler une absence / un retard'} — ${esc(user.name)}</h2></div>
          <form id="attendance-form" data-draft-key="attendance-form" class="panel-body">
            <div class="form-grid" style="margin-bottom:10px;">
              <input name="date" type="date" value="${todayIso}" required />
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
      ` : ''}

      <div class="panel">
        <div class="panel-head"><h2>Historique des mentions d’assiduité — ${esc(user.name)}</h2></div>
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
    ` : `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head">
          <h2>Ajouter un critère au barème</h2>
          <span class="list-meta">Disponible immédiatement pour la direction et les enseignants</span>
        </div>
        <form id="behavior-rule-form" data-draft-key="behavior-rule-form" class="panel-body">
          <div class="form-grid" style="margin-bottom:10px;">
            <input name="label" placeholder="Nom du critère (ex. Aide aux pairs)" required />
            <select name="polarity">
              <option value="negative">Mauvais point (déduction)</option>
              <option value="positive">Bon point (bonus)</option>
            </select>
            <input name="points" type="number" min="1" max="100" step="1" value="2" placeholder="Pondération (pts)" required />
            <input name="category" placeholder="Catégorie (ex. Discipline, Assiduité)" value="Comportement" />
          </div>
          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
            <input name="description" placeholder="Description courte (optionnel)" style="flex:1; min-width:220px;" />
            <button type="submit" class="btn">Ajouter le critère</button>
          </div>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Barème et pondérations (${allRules.length})</h2>
          <span class="list-meta">Modifiez la valeur de chaque point et cliquez sur Enregistrer</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Critère</th>
                <th>Type</th>
                <th>Catégorie</th>
                <th class="num">Pondération (pts)</th>
                <th>État</th>
                <th class="num">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allRules.map(r => `
                <tr data-rule-row="${r.id}">
                  <td>
                    <input class="beh-rule-input" data-rule-field="label" value="${esc(r.label)}" />
                  </td>
                  <td>
                    <span class="${r.polarity === 'positive' ? 'beh-pill-pos' : 'beh-pill-neg'}">${r.polarity === 'positive' ? 'Bon point (+)' : 'Mauvais point (−)'}</span>
                  </td>
                  <td>
                    <input class="beh-rule-input" data-rule-field="category" value="${esc(r.category || '')}" />
                  </td>
                  <td class="num">
                    <input class="beh-rule-input is-pts" type="number" min="1" max="100" step="1" data-rule-field="points" value="${r.points}" />
                  </td>
                  <td>
                    <span class="status-text ${r.isActive ? 'status-ok' : ''}">${r.isActive ? 'Actif' : 'Désactivé'}</span>
                  </td>
                  <td class="num">
                    <div style="display:inline-flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
                      <button type="button" class="btn btn-outline" data-save-rule="${r.id}">Enregistrer</button>
                      <button type="button" class="btn-ghost" data-toggle-rule="${r.id}" data-rule-active="${r.isActive ? '0' : '1'}">${r.isActive ? 'Désactiver' : 'Activer'}</button>
                    </div>
                  </td>
                </tr>
              `).join('') || '<tr><td colspan="6" class="empty">Aucun critère configuré.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `}
  `;
}

function viewAnnouncements() {
  const canManage = isDirector();
  const catFilter = state.annCategoryFilter || 'all';
  const categories = ['all', 'Vie scolaire', 'Ressources', 'Examens', 'Parents & Élèves'];
  const items = (state.data.announcements || []).filter(a =>
    (catFilter === 'all' || a.category === catFilter) &&
    matchQuery(a.title + ' ' + a.body)
  );
  return `
    ${canManage ? `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head"><h2>Publier un communiqué officiel</h2></div>
        <form id="announcement-form" data-draft-key="announcement-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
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
          <div class="file-picker-bar">
            <label class="file-picker-label" for="ann-file-input">+ Joindre des fichiers (PDF, images, Office…)</label>
            <input id="ann-file-input" class="file-picker-input" type="file" multiple accept="${ACCEPTED_FILE_EXTS}" />
            <span class="file-picker-hint">Max 5 Mo par fichier · Téléchargeables par toute l’école</span>
          </div>
          ${state.annPendingFiles.length ? renderAttachmentChipsHtml(state.annPendingFiles, { pendingKey: 'annPendingFiles' }) : ''}
          <button type="submit" class="btn" style="align-self:flex-start;">Publier le communiqué</button>
        </form>
      </div>
    ` : ''}

    <div class="toolbar">
      <div class="segmented">
        ${categories.map(c => `<button type="button" class="${catFilter === c ? 'active' : ''}" data-ann-cat="${esc(c)}">${c === 'all' ? 'Tous' : esc(c)}</button>`).join('')}
      </div>
      <span class="list-meta">${items.length} communiqué(s)</span>
    </div>

    <div style="display:flex; flex-direction:column; gap:14px;">
      ${items.map(a => canManage && state.editingAnnId === a.id ? `
        <article class="panel">
          <div class="panel-head">
            <strong>Modifier le communiqué</strong>
            <button type="button" class="btn-ghost" onclick="cancelEditAnn()">← Retour</button>
          </div>
          <form id="ann-edit-form" data-ann-id="${a.id}" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
            <div class="form-grid">
              <input name="title" value="${esc(a.title)}" required />
              <select name="category">
                ${categories.filter(c => c !== 'all').map(c => `<option ${a.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
              <select name="priority">
                <option ${a.priority === 'Normale' ? 'selected' : ''}>Normale</option>
                <option ${a.priority === 'Importante' ? 'selected' : ''}>Importante</option>
              </select>
            </div>
            <textarea name="body" rows="3" required>${esc(a.body)}</textarea>
            ${(() => {
              const keptIds = Array.isArray(state.annEditKeepIds) ? state.annEditKeepIds : (a.attachments || []).map(x => Number(x.fileId));
              const kept = (a.attachments || []).filter(x => keptIds.includes(Number(x.fileId)));
              return `
                <div class="file-picker-bar">
                  <label class="file-picker-label is-compact" for="ann-edit-file-input">+ Ajouter des fichiers</label>
                  <input id="ann-edit-file-input" class="file-picker-input" type="file" multiple accept="${ACCEPTED_FILE_EXTS}" />
                  <span class="file-picker-hint">Max 5 Mo par fichier</span>
                </div>
                ${kept.length ? renderAttachmentChipsHtml(kept, { keepBucket: true }) : ''}
                ${state.annEditPendingFiles.length ? renderAttachmentChipsHtml(state.annEditPendingFiles, { pendingKey: 'annEditPendingFiles' }) : ''}
              `;
            })()}
            <div style="display:flex; gap:8px;">
              <button type="submit" class="btn">Enregistrer</button>
              <button type="button" class="btn btn-outline" onclick="cancelEditAnn()">Annuler</button>
            </div>
          </form>
        </article>
      ` : `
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
            ${canManage ? `
              <div style="display:flex; gap:4px;">
                <button type="button" class="btn-ghost" onclick="startEditAnn(${a.id})">Modifier</button>
                <button type="button" class="btn-ghost btn-danger-text" onclick="deleteAnnouncement(${a.id})">Suppr.</button>
              </div>
            ` : ''}
          </div>
          <div class="panel-body">
            <p style="font-size:13.5px; color:var(--ink-soft); margin-bottom:8px; line-height:1.6;">${esc(a.body)}</p>
            <div class="list-meta">Publié par ${esc(a.author)}</div>
            ${(a.attachments || []).length ? `
              <div class="ann-attachments">
                <div class="ann-attachments-title">Pièces jointes (${a.attachments.length})</div>
                ${renderAttachmentChipsHtml(a.attachments)}
              </div>
            ` : ''}
          </div>
        </article>
      `).join('') || '<div class="panel"><div class="empty">Aucun communiqué dans cette catégorie.</div></div>'}
    </div>
  `;
}

function viewQuestions() {
  const allQ = state.data.questions || [];
  const subjFilter = state.qaSubjectFilter || 'all';
  const statusFilter = state.qaStatusFilter || 'all';
  const me = state.data.user;
  const filtered = allQ.filter(q =>
    (subjFilter === 'all' || q.subject === subjFilter) &&
    (statusFilter === 'all' || q.status === statusFilter) &&
    matchQuery(`${q.title} ${q.question} ${q.answer || ''} ${q.subject} ${q.authorName}`)
  );
  const canAnswerQ = q => isDirector() || (isTeacher() && me.subject === q.subject);
  const canDeleteQ = q => canAnswerQ(q) || q.authorId === me.id;
  const statusLabel = { ouverte: 'Ouverte', repondue: 'Répondue', resolue: 'Résolue' };
  const statusTone = { ouverte: 'status-accent', repondue: 'status-ok', resolue: 'status-muted' };

  return `
    <div class="notice-bar">
      <span><strong>Questions & Remarques du cours</strong> — Espace structuré conforme aux suivis pédagogiques MEQ pour poser une question ou déposer une remarque (publique ou privée).</span>
      <span class="list-meta">${allQ.filter(q => q.status === 'ouverte').length} ouverte(s)</span>
    </div>

    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <h2>Poser une question ou déposer une remarque</h2>
        <span class="list-meta">Transmise à l’enseignant de la matière</span>
      </div>
      <form id="question-form" data-draft-key="question-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
        <div class="form-grid">
          <div class="field">
            <label>Matière</label>
            <select name="subject" required>
              ${schoolSubjectsList().map(s => `<option value="${esc(s)}" ${(isTeacher() && me.subject === s) ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Nature de l’entrée</label>
            <select name="kind">
              <option>Question de cours</option>
              <option>Remarque de cours</option>
              <option>Question d’évaluation</option>
            </select>
          </div>
          <div class="field">
            <label>Titre précis</label>
            <input name="title" placeholder="Ex. Clarification sur la question 3 du chapitre 4" required />
          </div>
        </div>
        <div class="field">
          <label>Détail de la question ou remarque</label>
          <textarea name="question" rows="3" placeholder="Expliquez le point à clarifier, l’exercice ou la remarque pédagogique..." required></textarea>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
          <label style="display:inline-flex; align-items:center; gap:6px; font-size:13px;">
            <input type="checkbox" name="isPrivate" style="width:auto;" /> Confidentiel (visible uniquement par l’enseignant et la direction)
          </label>
          <button type="submit" class="btn">Envoyer</button>
        </div>
      </form>
    </div>

    <div class="toolbar">
      <div class="segmented">
        ${['all', 'ouverte', 'repondue', 'resolue'].map(st => `
          <button type="button" class="${statusFilter === st ? 'active' : ''}" data-qa-status="${st}">
            ${st === 'all' ? `Toutes (${allQ.length})` : `${statusLabel[st]} (${allQ.filter(q => q.status === st).length})`}
          </button>
        `).join('')}
      </div>
      <select id="qa-subject-filter" class="msg-filter-select" aria-label="Filtrer par matière">
        <option value="all" ${subjFilter === 'all' ? 'selected' : ''}>Toutes matières</option>
        ${schoolSubjectsList().map(s => `<option value="${esc(s)}" ${subjFilter === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
      </select>
    </div>

    <div style="display:flex; flex-direction:column; gap:14px;">
      ${filtered.map(q => `
        <article class="qa-card">
          <div style="display:flex; justify-content:space-between; gap:12px; align-items:flex-start; flex-wrap:wrap;">
            <div>
              <div class="meta-inline" style="margin-bottom:4px;">
                <span class="status-text ${statusTone[q.status] || 'status-muted'}">${esc(statusLabel[q.status] || q.status)}</span>
                <span>·</span><span>${esc(q.subject)}</span>
                <span>·</span><span>${esc(q.kind)}</span>
                ${q.isPrivate ? '<span>·</span><span class="status-text status-bad">Privée</span>' : '<span>·</span><span>Publique</span>'}
              </div>
              <div class="list-title" style="font-size:15px;">${esc(q.title)}</div>
              <div class="list-meta" style="margin-top:2px;">Par ${esc(q.authorName)} · ${esc(formatDateFr(q.createdAt))}</div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${q.status !== 'resolue' && (canAnswerQ(q) || q.authorId === me.id) ? `<button type="button" class="btn btn-outline" onclick="resolveQuestion(${q.id})">Marquer résolue</button>` : ''}
              ${canDeleteQ(q) ? `<button type="button" class="btn-ghost btn-danger-text" onclick="deleteQuestion(${q.id})">Suppr.</button>` : ''}
            </div>
          </div>

          <p style="font-size:13.5px; color:var(--ink-soft); margin-top:10px; white-space:pre-line; line-height:1.55;">${esc(q.question)}</p>

          ${q.answer ? `
            <div class="qa-answer-box">
              <div class="list-meta" style="margin-bottom:4px;"><strong>Réponse de ${esc(q.answeredBy || 'l’équipe pédagogique')}</strong> · ${esc(formatDateFr(q.answeredAt))}</div>
              <div style="font-size:13.5px; color:var(--ink); white-space:pre-line; line-height:1.55;">${esc(q.answer)}</div>
            </div>
          ` : ''}

          ${canAnswerQ(q) ? `
            <form class="qa-answer-form" data-qa-id="${q.id}" style="margin-top:12px; padding-top:12px; border-top:1px solid var(--line); display:flex; flex-direction:column; gap:8px;">
              <textarea name="answer" rows="2" placeholder="${q.answer ? 'Mettre à jour la réponse officielle…' : 'Rédiger la réponse pédagogique…'}" required>${esc(q.answer || '')}</textarea>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="submit" class="btn">${q.answer ? 'Mettre à jour la réponse' : 'Publier la réponse'}</button>
              </div>
            </form>
          ` : ''}
        </article>
      `).join('') || '<div class="panel"><div class="empty">Aucune question ou remarque ne correspond à vos filtres.</div></div>'}
    </div>
  `;
}

function viewProfile() {
  const user = state.data.user;
  const school = state.data.school || {};
  const dir = isDirector();
  const hasAvatar = Boolean(safeAvatarSrc(user.avatarData));
  const roleLabel = dir ? 'Direction' : isTeacher() ? 'Enseignant' : 'Élève';

  return `
    <div class="profile-hero-card">
      <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap;">
        ${avatarHtml(user, 'is-lg')}
        <div>
          <div style="font-size:21px; font-weight:700; color:var(--ink);">${esc(user.name)}</div>
          <div class="meta-inline" style="margin-top:4px;">
            <span>${esc(roleLabel)}</span>
            <span>·</span><span>${esc(user.email)}</span>
            ${user.code ? `<span>·</span><span class="mono">${esc(user.code)}</span>` : ''}
          </div>
          <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; align-items:center;">
            <label class="btn" style="cursor:pointer;">
              Changer la photo
              <input type="file" id="avatar-file-input" accept="image/png,image/jpeg,image/webp" hidden />
            </label>
            ${hasAvatar ? `<button type="button" class="btn btn-outline" id="remove-avatar-btn">Retirer la photo</button>` : ''}
            <button type="button" class="btn btn-outline" onclick="openPasswordModal({ mode: 'self' })">Changer mon mot de passe</button>
          </div>
          <div class="list-meta" style="margin-top:6px;">Formats acceptés : PNG, JPEG ou WebP (redimensionnée automatiquement).</div>
        </div>
      </div>
    </div>

    <div class="grid-main-side" style="margin-bottom:20px;">
      <div class="panel">
        <div class="panel-head">
          <h2>Informations personnelles & coordonnées</h2>
          <span class="draft-badge" data-draft-badge="profile-form" hidden>Brouillon conservé</span>
        </div>
        <form id="profile-form" data-draft-key="profile-form" class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
          <div class="profile-form-grid">
            <div class="field">
              <label>Nom complet</label>
              <input name="name" value="${esc(user.name || '')}" required />
            </div>
            <div class="field">
              <label>Téléphone</label>
              <input name="phone" value="${esc(user.phone || '')}" placeholder="514-555-0100" />
            </div>
            <div class="field">
              <label>Date de naissance</label>
              <input name="birthDate" type="date" value="${esc(user.birthDate || '')}" />
            </div>
            <div class="field">
              <label>Langue préférée</label>
              <select name="preferredLanguage">
                ${['Français', 'Anglais', 'Bilingue'].map(l => `<option ${(user.preferredLanguage || 'Français') === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label>Adresse postale</label>
            <input name="address" value="${esc(user.address || '')}" placeholder="Numéro, rue, ville, code postal" />
          </div>
          <div class="field">
            <label>Présentation / bio</label>
            <textarea name="bio" rows="3" placeholder="Intérêts scolaires, matières fortes, objectifs ou fonction...">${esc(user.bio || '')}</textarea>
          </div>
          <button type="submit" class="btn" style="align-self:flex-start;">Enregistrer mon profil</button>
        </form>
      </div>

      <div style="display:flex; flex-direction:column; gap:18px;">
        <div class="panel">
          <div class="panel-head"><h2>Dossier académique</h2></div>
          <div class="panel-body">
            <div class="profile-meta-list">
              <div><span>Établissement</span><strong>${esc(school.name || 'École HA')}</strong></div>
              <div><span>Rôle</span><strong>${esc(roleLabel)}</strong></div>
              <div><span>Code dossier</span><strong class="mono">${esc(user.code || '—')}</strong></div>
              <div><span>Code permanent</span><strong class="mono">${esc(user.permanentCode || 'À compléter')}</strong></div>
              ${user.grade ? `<div><span>Groupe</span><strong>${esc(user.grade)}</strong></div>` : ''}
              ${user.subject ? `<div><span>Matière</span><strong>${esc(user.subject)}</strong></div>` : ''}
              ${user.homeroom ? `<div><span>Local titulaire</span><strong>${esc(user.homeroom)}</strong></div>` : ''}
              ${user.tutor ? `<div><span>Tuteur</span><strong>${esc(user.tutor)}</strong></div>` : ''}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h2>Parent / Répondant & urgence</h2></div>
          <form id="profile-guardian-form" data-draft-key="profile-guardian-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
            <div class="field">
              <label>Nom du parent ou répondant</label>
              <input name="guardianName" value="${esc(user.guardianName || '')}" />
            </div>
            <div class="form-grid">
              <div class="field">
                <label>Tél. répondant</label>
                <input name="guardianPhone" value="${esc(user.guardianPhone || '')}" />
              </div>
              <div class="field">
                <label>Courriel répondant</label>
                <input name="guardianEmail" type="email" value="${esc(user.guardianEmail || '')}" />
              </div>
            </div>
            <div class="field">
              <label>Contact d’urgence</label>
              <input name="emergencyContact" value="${esc(user.emergencyContact || '')}" placeholder="Nom et téléphone d’urgence" />
            </div>
            <button type="submit" class="btn btn-outline" style="align-self:flex-start;">Enregistrer les contacts</button>
          </form>
        </div>
      </div>
    </div>

    ${dir ? `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Paramètres de l’école</h2>
            <div class="list-meta">Page dédiée de configuration complète : niveaux, classes par niveau, matières, horaire, MEQ et règles du portail</div>
          </div>
          <span class="status-text status-ok">Direction</span>
        </div>
        <div class="panel-body">
          ${(() => {
            const lvls = Array.isArray(school.levelsConfig) ? school.levelsConfig : [];
            const totalClasses = lvls.reduce((acc, l) => acc + ((l.classes || []).length), 0);
            const totalSubjects = Array.isArray(school.subjectsConfig) ? school.subjectsConfig.length : 0;
            const totalCap = lvls.reduce((acc, l) => acc + (l.classes || []).reduce((s, c) => s + (Number(c.capacity) || 0), 0), 0);
            return `
              <div class="ss-profile-launch">
                <div>
                  <div class="list-title" style="font-size:15px;">${esc(school.name || 'École HA')} · ${esc(school.schoolCode || '660-401')}</div>
                  <div class="meta-inline" style="margin-top:6px;">
                    <span class="tabular">${lvls.length} niveaux</span>
                    <span>·</span>
                    <span class="tabular">${totalClasses} classes / groupes</span>
                    <span>·</span>
                    <span class="tabular">${totalCap} places max</span>
                    <span>·</span>
                    <span class="tabular">${totalSubjects} matières</span>
                    <span>·</span>
                    <span class="tabular">Passage ${esc(school.passingMark || 60)} %</span>
                    <span>·</span>
                    <span class="tabular">Étape ${esc(school.currentStep || 2)}</span>
                  </div>
                </div>
                <button type="button" class="btn btn-lg" onclick="openSchoolSettings()">Ouvrir les paramètres de l’école →</button>
              </div>
            `;
          })()}
        </div>
      </div>
    ` : ''}
  `;
}

function getSchoolSettingsDraft() {
  if (!state.schoolSettingsDraft) {
    state.schoolSettingsDraft = JSON.parse(JSON.stringify((state.data && state.data.school) || {}));
    if (!Array.isArray(state.schoolSettingsDraft.levelsConfig)) state.schoolSettingsDraft.levelsConfig = [];
    if (!Array.isArray(state.schoolSettingsDraft.subjectsConfig)) state.schoolSettingsDraft.subjectsConfig = [];
  }
  return state.schoolSettingsDraft;
}

function viewSchoolSettings() {
  if (!isDirector()) {
    return `
      <div class="panel">
        <div class="empty">
          Cette section est réservée à la direction de l’établissement.<br />
          <button type="button" class="btn btn-outline" style="margin-top:12px;" onclick="go('profile')">← Retour à Mon profil</button>
        </div>
      </div>
    `;
  }

  const d = getSchoolSettingsDraft();
  const tab = state.schoolSettingsTab || 'identity';
  const lvls = Array.isArray(d.levelsConfig) ? d.levelsConfig : [];
  const subs = Array.isArray(d.subjectsConfig) ? d.subjectsConfig : [];
  const totalClasses = lvls.reduce((acc, l) => acc + ((l.classes || []).length), 0);
  const totalCap = lvls.reduce((acc, l) => acc + (l.classes || []).reduce((s, c) => s + (Number(c.capacity) || 0), 0), 0);
  const totalCredits = subs.reduce((acc, s) => acc + (Number(s.credits) || 0), 0);
  const wSum = (Number(d.step1Weight) || 0) + (Number(d.step2Weight) || 0) + (Number(d.step3Weight) || 0);

  const tabs = [
    { id: 'identity', label: 'Identité & coordonnées' },
    { id: 'structure', label: `Niveaux & classes (${lvls.length} / ${totalClasses})` },
    { id: 'subjects', label: `Matières (${subs.length})` },
    { id: 'calendar', label: 'Calendrier & horaire' },
    { id: 'evaluation', label: 'Évaluation & MEQ' },
    { id: 'policies', label: 'Conduite, fichiers & portail' }
  ];

  const sw = (field, title, desc) => `
    <label class="ss-switch-item">
      <div>
        <div class="ss-switch-title">${esc(title)}</div>
        <div class="ss-switch-desc">${esc(desc)}</div>
      </div>
      <input type="checkbox" data-ss-bool="${esc(field)}" ${d[field] ? 'checked' : ''} />
    </label>
  `;

  let bodyHtml = '';
  if (tab === 'identity') {
    bodyHtml = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Identité officielle et coordonnées</h2>
            <div class="list-meta">14 paramètres utilisés sur l’en-tête du portail, les communiqués et les bulletins MEQ</div>
          </div>
        </div>
        <div class="panel-body ss-section-grid">
          <div class="field"><label>Nom de l’établissement</label><input data-ss-field="name" value="${esc(d.name || '')}" /></div>
          <div class="field"><label>Centre de services scolaire (CSS)</label><input data-ss-field="schoolBoard" value="${esc(d.schoolBoard || '')}" /></div>
          <div class="field"><label>Code d’établissement MEQ</label><input data-ss-field="schoolCode" value="${esc(d.schoolCode || '')}" placeholder="Ex. 660-401" /></div>
          <div class="field"><label>Ordre d’enseignement</label><input data-ss-field="educationLevel" value="${esc(d.educationLevel || '')}" /></div>
          <div class="field"><label>Ville / Région</label><input data-ss-field="city" value="${esc(d.city || '')}" /></div>
          <div class="field"><label>Adresse civique</label><input data-ss-field="address" value="${esc(d.address || '')}" /></div>
          <div class="field"><label>Code postal</label><input data-ss-field="postalCode" value="${esc(d.postalCode || '')}" placeholder="H2X 2W5" /></div>
          <div class="field"><label>Téléphone principal</label><input data-ss-field="phone" value="${esc(d.phone || '')}" placeholder="514-555-0190" /></div>
          <div class="field"><label>Courriel officiel de la direction</label><input data-ss-field="contactEmail" type="email" value="${esc(d.contactEmail || '')}" /></div>
          <div class="field"><label>Site web officiel (https://...)</label><input data-ss-field="website" type="url" value="${esc(d.website || '')}" /></div>
          <div class="field"><label>Nom du directeur / directrice</label><input data-ss-field="directorName" value="${esc(d.directorName || '')}" /></div>
          <div class="field"><label>Langue principale d’enseignement</label>
            <select data-ss-field="defaultLanguage">
              ${['Français', 'Français & Anglais intensif', 'Bilingue'].map(x => `<option value="${esc(x)}" ${(d.defaultLanguage || 'Français') === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Fuseau horaire</label>
            <select data-ss-field="timezone">
              ${['America/Toronto', 'America/Montreal', 'America/Moncton', 'America/Vancouver', 'Europe/Paris'].map(x => `<option value="${esc(x)}" ${(d.timezone || 'America/Toronto') === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="grid-column:span 2;"><label>Devise ou signature institutionnelle</label><input data-ss-field="schoolMotto" value="${esc(d.schoolMotto || '')}" /></div>
        </div>
      </div>
    `;
  } else if (tab === 'structure') {
    bodyHtml = `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head">
          <div>
            <h2>Paramètres globaux des niveaux et classes</h2>
            <div class="list-meta">Définissez combien de niveaux compte l’école, combien de classes créer par niveau et la capacité maximale par classe</div>
          </div>
          <button type="button" class="btn" id="ss-add-level-btn">+ Ajouter un niveau</button>
        </div>
        <div class="panel-body ss-section-grid">
          <div class="field">
            <label>Nombre de niveaux actifs (auto)</label>
            <input type="number" value="${lvls.length}" readonly />
          </div>
          <div class="field">
            <label>Classes par défaut / niveau</label>
            <input data-ss-num="classesPerLevelDefault" type="number" min="1" max="20" value="${esc(d.classesPerLevelDefault || 2)}" />
          </div>
          <div class="field">
            <label>Capacité maximale par défaut / classe</label>
            <input data-ss-num="maxStudentsPerClass" type="number" min="5" max="60" value="${esc(d.maxStudentsPerClass || 32)}" />
          </div>
        </div>
      </div>

      ${lvls.map((lvl, lIdx) => {
        const classes = Array.isArray(lvl.classes) ? lvl.classes : [];
        return `
          <div class="ss-level-card">
            <div class="ss-level-head">
              <div class="ss-level-controls">
                <div class="field" style="flex:1.4;">
                  <label>Nom du niveau</label>
                  <input class="ss-table-input" data-lvl-field="name" data-lvl-idx="${lIdx}" value="${esc(lvl.name || '')}" />
                </div>
                <div class="field" style="flex:1;">
                  <label>Cycle</label>
                  <select class="ss-table-input" data-lvl-field="cycle" data-lvl-idx="${lIdx}">
                    ${['1er cycle', '2e cycle', 'Primaire 1er cycle', 'Primaire 2e cycle', 'Primaire 3e cycle', 'Pré-DEP / Adaptation'].map(cy => `<option value="${esc(cy)}" ${(lvl.cycle || '') === cy ? 'selected' : ''}>${esc(cy)}</option>`).join('')}
                  </select>
                </div>
                <div class="field" style="flex:0.6; min-width:84px;">
                  <label>Ordre</label>
                  <input class="ss-table-input" type="number" min="1" max="12" data-lvl-num="levelOrder" data-lvl-idx="${lIdx}" value="${esc(lvl.levelOrder || lIdx + 1)}" />
                </div>
                <div class="field" style="flex:0;">
                  <label>Classes dans ce niveau</label>
                  <div class="ss-stepper">
                    <button type="button" class="ss-stepper-btn" data-lvl-dec="${lIdx}" aria-label="Retirer une classe">−</button>
                    <span class="ss-stepper-val">${classes.length}</span>
                    <button type="button" class="ss-stepper-btn" data-lvl-inc="${lIdx}" aria-label="Ajouter une classe">+</button>
                  </div>
                </div>
              </div>
              <button type="button" class="btn-ghost btn-danger-text" data-lvl-rm="${lIdx}">Supprimer le niveau</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:96px;">Code</th>
                    <th style="min-width:220px;">Nom complet du groupe</th>
                    <th style="width:100px;">Local</th>
                    <th style="width:96px;">Capacité</th>
                    <th style="min-width:150px;">Tuteur / Titulaire</th>
                    <th style="min-width:160px;">Programme</th>
                    <th class="num" style="width:76px;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${classes.map((c, cIdx) => `
                    <tr>
                      <td><input class="ss-table-input mono" data-cls-field="code" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}" value="${esc(c.code || '')}" /></td>
                      <td><input class="ss-table-input" data-cls-field="label" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}" value="${esc(c.label || '')}" /></td>
                      <td><input class="ss-table-input" data-cls-field="homeroom" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}" value="${esc(c.homeroom || '')}" placeholder="204" /></td>
                      <td><input class="ss-table-input tabular" type="number" min="5" max="60" data-cls-num="capacity" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}" value="${esc(c.capacity || 30)}" /></td>
                      <td><input class="ss-table-input" data-cls-field="tutor" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}" value="${esc(c.tutor || '')}" placeholder="Nom de l’enseignant" /></td>
                      <td>
                        <select class="ss-table-input" data-cls-field="program" data-lvl-idx="${lIdx}" data-cls-idx="${cIdx}">
                          ${['Régulier', 'Enrichi', 'Sciences naturelles (SN)', 'CST', 'Sport-études', 'Arts-études', 'PEI / International', 'Adaptation scolaire'].map(p => `<option value="${esc(p)}" ${(c.program || 'Régulier') === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
                        </select>
                      </td>
                      <td class="num"><button type="button" class="btn-ghost btn-danger-text" data-cls-rm="${lIdx}:${cIdx}">Retirer</button></td>
                    </tr>
                  `).join('') || '<tr><td colspan="7" class="empty">Aucune classe dans ce niveau. Cliquez sur « + » ci-dessus pour en ajouter.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }).join('') || '<div class="panel"><div class="empty">Aucun niveau configuré. Cliquez sur « + Ajouter un niveau ».</div></div>'}
    `;
  } else if (tab === 'subjects') {
    bodyHtml = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Catalogue détaillé des matières</h2>
            <div class="list-meta">Configurez le nom, le code MEQ, le département, les unités, les périodes par semaine et le seuil de passage de chaque matière</div>
          </div>
          <button type="button" class="btn" id="ss-add-subject-btn">+ Ajouter une matière</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:105px;">Code</th>
                <th style="min-width:180px;">Nom de la matière</th>
                <th style="width:110px;">Abrégé</th>
                <th style="min-width:145px;">Département</th>
                <th style="width:82px;">Unités</th>
                <th style="width:84px;">Pér./sem.</th>
                <th style="width:86px;">Seuil (%)</th>
                <th style="min-width:140px;">Titulaire défaut</th>
                <th style="width:54px;">Coul.</th>
                <th style="width:94px;">Statut</th>
                <th class="num" style="width:70px;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${subs.map((s, sIdx) => `
                <tr>
                  <td><input class="ss-table-input mono" data-sub-field="code" data-sub-idx="${sIdx}" value="${esc(s.code || '')}" /></td>
                  <td><input class="ss-table-input" data-sub-field="name" data-sub-idx="${sIdx}" value="${esc(s.name || '')}" /></td>
                  <td><input class="ss-table-input" data-sub-field="shortName" data-sub-idx="${sIdx}" value="${esc(s.shortName || '')}" /></td>
                  <td>
                    <select class="ss-table-input" data-sub-field="department" data-sub-idx="${sIdx}">
                      ${['Mathématiques', 'Langues', 'Sciences et technologie', 'Univers social', 'Arts', 'Éducation physique', 'Éthique / CCQ', 'Informatique', 'Orientation', 'Option / Parascolaire'].map(dep => `<option value="${esc(dep)}" ${(s.department || '') === dep ? 'selected' : ''}>${esc(dep)}</option>`).join('')}
                    </select>
                  </td>
                  <td><input class="ss-table-input tabular" type="number" step="0.5" min="0" max="20" data-sub-num="credits" data-sub-idx="${sIdx}" value="${esc(s.credits ?? 4)}" /></td>
                  <td><input class="ss-table-input tabular" type="number" min="0" max="20" data-sub-num="weeklyPeriods" data-sub-idx="${sIdx}" value="${esc(s.weeklyPeriods ?? 4)}" /></td>
                  <td><input class="ss-table-input tabular" type="number" min="50" max="85" placeholder="${esc(d.passingMark || 60)}" data-sub-nullable="passMarkOverride" data-sub-idx="${sIdx}" value="${s.passMarkOverride !== null && s.passMarkOverride !== undefined ? esc(s.passMarkOverride) : ''}" /></td>
                  <td><input class="ss-table-input" data-sub-field="defaultTeacher" data-sub-idx="${sIdx}" value="${esc(s.defaultTeacher || '')}" placeholder="Enseignant" /></td>
                  <td><input class="ss-color-input" type="color" data-sub-field="color" data-sub-idx="${sIdx}" value="${esc(/^#[0-9a-fA-F]{6}$/.test(s.color || '') ? s.color : '#1B365D')}" /></td>
                  <td>
                    <select class="ss-table-input" data-sub-bool="isMandatory" data-sub-idx="${sIdx}">
                      <option value="true" ${s.isMandatory !== false ? 'selected' : ''}>Obligatoire</option>
                      <option value="false" ${s.isMandatory === false ? 'selected' : ''}>Optionnelle</option>
                    </select>
                  </td>
                  <td class="num"><button type="button" class="btn-ghost btn-danger-text" data-sub-rm="${sIdx}">Retirer</button></td>
                </tr>
              `).join('') || '<tr><td colspan="11" class="empty">Aucune matière configurée. Cliquez sur « + Ajouter une matière ».</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (tab === 'calendar') {
    bodyHtml = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Calendrier scolaire et grille horaire</h2>
            <div class="list-meta">14 paramètres de rythme annuel, durée des périodes, heures de cloche et dates limites MEQ</div>
          </div>
        </div>
        <div class="panel-body ss-section-grid">
          <div class="field"><label>Année scolaire</label><input data-ss-field="year" value="${esc(d.year || '2026–2027')}" /></div>
          <div class="field"><label>Étape active</label>
            <select data-ss-num="currentStep">
              <option value="1" ${Number(d.currentStep) === 1 ? 'selected' : ''}>Étape 1</option>
              <option value="2" ${Number(d.currentStep) === 2 ? 'selected' : ''}>Étape 2</option>
              <option value="3" ${Number(d.currentStep) === 3 ? 'selected' : ''}>Étape 3</option>
            </select>
          </div>
          <div class="field"><label>Jours de classe / année</label><input data-ss-num="schoolDaysPerYear" type="number" min="50" max="250" value="${esc(d.schoolDaysPerYear || 180)}" /></div>
          <div class="field"><label>Jours de classe / étape</label><input data-ss-num="termSchoolDays" type="number" min="10" max="200" value="${esc(d.termSchoolDays || 60)}" /></div>
          <div class="field"><label>Longueur du cycle horaire (jours)</label><input data-ss-num="cycleLengthDays" type="number" min="1" max="15" value="${esc(d.cycleLengthDays || 5)}" /></div>
          <div class="field"><label>Nombre de périodes / jour</label><input data-ss-num="periodsPerDay" type="number" min="1" max="10" value="${esc(d.periodsPerDay || 4)}" /></div>
          <div class="field"><label>Durée d’une période (minutes)</label><input data-ss-num="periodDurationMinutes" type="number" min="30" max="120" value="${esc(d.periodDurationMinutes || 75)}" /></div>
          <div class="field"><label>Heure de début des cours</label><input data-ss-field="schoolStartTime" type="time" value="${esc(d.schoolStartTime || '08:30')}" /></div>
          <div class="field"><label>Heure de fin des cours</label><input data-ss-field="schoolEndTime" type="time" value="${esc(d.schoolEndTime || '15:40')}" /></div>
          <div class="field"><label>Heure du dîner</label><input data-ss-field="lunchStartTime" type="time" value="${esc(d.lunchStartTime || '12:00')}" /></div>
          <div class="field"><label>Durée du dîner (minutes)</label><input data-ss-num="lunchDurationMinutes" type="number" min="20" max="120" value="${esc(d.lunchDurationMinutes || 60)}" /></div>
          <div class="field"><label>Échéance 1re communication</label><input data-ss-field="firstCommDeadline" type="date" value="${esc(d.firstCommDeadline || '2026-10-15')}" /></div>
          <div class="field"><label>Échéance Bulletin Étape 1</label><input data-ss-field="step1Deadline" type="date" value="${esc(d.step1Deadline || '2026-11-20')}" /></div>
          <div class="field"><label>Échéance Bulletin Étape 2</label><input data-ss-field="step2Deadline" type="date" value="${esc(d.step2Deadline || '2027-03-15')}" /></div>
          <div class="field"><label>Échéance Bulletin Étape 3</label><input data-ss-field="step3Deadline" type="date" value="${esc(d.step3Deadline || '2027-07-10')}" /></div>
        </div>
      </div>
    `;
  } else if (tab === 'evaluation') {
    bodyHtml = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Évaluation et conformité des bulletins MEQ</h2>
            <div class="list-meta">Seuil de réussite, pondération officielle des étapes, arrondis et affichage sur le bulletin</div>
          </div>
        </div>
        <div class="panel-body" style="display:flex; flex-direction:column; gap:16px;">
          <div class="ss-section-grid">
            <div class="field"><label>Note de passage globale (%)</label><input data-ss-num="passingMark" type="number" min="50" max="85" value="${esc(d.passingMark || 60)}" /></div>
            <div class="field"><label>Pondération Étape 1 (%)</label><input data-ss-num="step1Weight" type="number" min="0" max="100" value="${esc(d.step1Weight ?? 20)}" /></div>
            <div class="field"><label>Pondération Étape 2 (%)</label><input data-ss-num="step2Weight" type="number" min="0" max="100" value="${esc(d.step2Weight ?? 20)}" /></div>
            <div class="field"><label>Pondération Étape 3 (%)</label><input data-ss-num="step3Weight" type="number" min="0" max="100" value="${esc(d.step3Weight ?? 60)}" /></div>
            <div class="field"><label>Mode d’arrondissement</label>
              <select data-ss-field="roundingMode">
                ${['Entier', '1 décimale', 'Seuil supérieur'].map(m => `<option value="${esc(m)}" ${(d.roundingMode || 'Entier') === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>Pondération max. d’une évaluation (%)</label><input data-ss-num="maxAssignmentWeight" type="number" min="5" max="100" value="${esc(d.maxAssignmentWeight ?? 40)}" /></div>
          </div>
          <div id="ss-weight-sum-box" class="ss-weight-summary ${wSum === 100 ? 'is-ok' : 'is-bad'}">
            <span><strong>Somme des pondérations des 3 étapes :</strong> <span id="ss-weight-sum-val" class="tabular">${wSum} %</span></span>
            <span>${wSum === 100 ? 'Conforme (total exact = 100 %)' : 'Attention : le total doit égaler 100 % avant l’enregistrement.'}</span>
          </div>
          <div class="ss-switch-list">
            ${sw('showClassStats', 'Afficher moyenne, min et max du groupe', 'Indique la position relative de l’élève sur le bulletin officiel.')}
            ${sw('showClassRank', 'Afficher le rang dans le groupe', 'Active l’affichage du classement sur le bulletin imprimable.')}
            ${sw('requireDirectorValidation', 'Exiger la validation direction avant publication', 'Maintient les bulletins en brouillon jusqu’à l’approbation officielle.')}
            ${sw('allowParentAcknowledgment', 'Activer l’accusé de réception parent', 'Permet aux familles de confirmer la lecture du bulletin publié.')}
          </div>
          <div class="field">
            <label>Mention légale en pied de page des bulletins imprimés</label>
            <textarea data-ss-field="reportFooterNote" rows="2">${esc(d.reportFooterNote || '')}</textarea>
          </div>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="panel" style="margin-bottom:18px;">
        <div class="panel-head">
          <div>
            <h2>Assiduité, conduite et devoirs</h2>
            <div class="list-meta">Seuils d’alerte, politique de retard et code vestimentaire</div>
          </div>
        </div>
        <div class="panel-body" style="display:flex; flex-direction:column; gap:16px;">
          <div class="ss-section-grid">
            <div class="field"><label>Seuil d’alerte absences / étape</label><input data-ss-num="absenceAlertThreshold" type="number" min="1" max="50" value="${esc(d.absenceAlertThreshold ?? 3)}" /></div>
            <div class="field"><label>Seuil d’alerte retards / étape</label><input data-ss-num="lateAlertThreshold" type="number" min="1" max="50" value="${esc(d.lateAlertThreshold ?? 4)}" /></div>
            <div class="field"><label>Seuil d’alerte mauvais points</label><input data-ss-num="negativePointsAlertThreshold" type="number" min="1" max="100" value="${esc(d.negativePointsAlertThreshold ?? 6)}" /></div>
            <div class="field"><label>Pénalité de retard / jour (%)</label><input data-ss-num="latePenaltyPerDay" type="number" min="0" max="50" value="${esc(d.latePenaltyPerDay ?? 10)}" /></div>
            <div class="field" style="grid-column:span 2;"><label>Mention d’honneur conduite (bons points)</label><input data-ss-field="positivePointsBonusLabel" value="${esc(d.positivePointsBonusLabel || '')}" /></div>
          </div>
          <div class="ss-switch-list">
            ${sw('uniformRequired', 'Port de l’uniforme obligatoire', 'Active le suivi réglementaire du code vestimentaire.')}
            ${sw('allowLateSubmissions', 'Autoriser les remises de devoirs en retard', 'Permet aux élèves de déposer un fichier après l’échéance.')}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Portail, communications, fichiers et sécurité</h2>
            <div class="list-meta">Permissions globales, quotas de pièces jointes, sessions et notes internes</div>
          </div>
        </div>
        <div class="panel-body" style="display:flex; flex-direction:column; gap:16px;">
          <div class="ss-switch-list">
            ${sw('allowStudentRegistration', 'Autoriser l’inscription de nouveaux élèves', 'Affiche l’onglet Nouvel élève sur l’écran de connexion.')}
            ${sw('allowStudentMessagingTeachers', 'Messagerie élèves vers enseignants', 'Permet aux élèves d’ouvrir une nouvelle conversation avec l’équipe.')}
            ${sw('allowPrivateCourseQuestions', 'Questions confidentielles dans les cours', 'Permet aux élèves de poser une question visible uniquement par l’enseignant.')}
            ${sw('maintenanceMode', 'Mode maintenance (bandeau d’information)', 'Signale une maintenance planifiée aux utilisateurs connectés.')}
          </div>
          <div class="ss-section-grid">
            <div class="field"><label>Taille max. des pièces jointes (Mo)</label><input data-ss-num="maxUploadSizeMb" type="number" min="1" max="5" value="${esc(d.maxUploadSizeMb ?? 5)}" /></div>
            <div class="field"><label>Expiration de session (heures)</label><input data-ss-num="sessionTimeoutHours" type="number" min="1" max="720" value="${esc(d.sessionTimeoutHours ?? 72)}" /></div>
            <div class="field"><label>Formats de fichiers autorisés</label><input data-ss-field="allowedFileFormats" value="${esc(d.allowedFileFormats || 'PDF, PNG, JPEG, WebP, DOCX, XLSX, PPTX, TXT, CSV')}" /></div>
          </div>
          <div class="field">
            <label>Notes internes de la direction (privées — invisibles des élèves et enseignants)</label>
            <textarea data-ss-field="internalNotes" rows="3" placeholder="Rappels de gouvernance, suivis CSS, décisions du conseil d’établissement...">${esc(d.internalNotes || '')}</textarea>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="ss-top-bar">
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="go('profile')">← Retour à Mon profil & École</button>
        <div>
          <div class="list-meta">Configuration complète enregistrée en base de données · 55+ paramètres</div>
        </div>
      </div>
      <span id="ss-dirty-badge" class="ss-dirty-note" ${state.schoolSettingsDirty ? '' : 'hidden'}>Modifications non enregistrées</span>
    </div>

    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Niveaux configurés</div>
        <div class="kpi-value tabular">${lvls.length}</div>
        <div class="kpi-foot">${esc(d.educationLevel || 'Secondaire')}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Classes / groupes</div>
        <div class="kpi-value tabular">${totalClasses}</div>
        <div class="kpi-foot">Défaut : ${esc(d.classesPerLevelDefault || 2)} par niveau</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Capacité totale</div>
        <div class="kpi-value tabular">${totalCap}</div>
        <div class="kpi-foot">Max ${esc(d.maxStudentsPerClass || 32)} élèves / classe</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Matières actives</div>
        <div class="kpi-value tabular">${subs.length}</div>
        <div class="kpi-foot">${totalCredits} unités cumulées</div>
      </div>
    </div>

    <div class="ss-tabs" role="tablist" aria-label="Sections des paramètres de l’école">
      ${tabs.map(t => `<button type="button" class="ss-tab ${tab === t.id ? 'active' : ''}" data-ss-tab="${t.id}" role="tab">${esc(t.label)}</button>`).join('')}
    </div>

    ${bodyHtml}

    <div class="ss-save-bar">
      <div class="list-meta" id="ss-save-status">
        ${state.schoolSettingsDirty ? 'Vous avez des modifications en attente d’enregistrement.' : 'Tous les paramètres affichés sont synchronisés avec la base de données.'}
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" id="ss-reset-btn">Annuler les modifications</button>
        <button type="button" class="btn" id="ss-save-btn">Enregistrer tous les paramètres</button>
      </div>
    </div>
  `;
}

/* =========================================================
   RENDU & LIAISON DES FORMULAIRES
   ========================================================= */

function render() {
  if (!state.data) return;
  document.getElementById('page-title').textContent = pageTitleOf(state.view);

  const backBtn = document.getElementById('topbar-back-btn');
  if (backBtn) backBtn.hidden = !canGoBack();

  const map = {
    dashboard: isDirector() ? viewDirectorDashboard : isTeacher() ? viewTeacherDashboard : viewStudentDashboard,
    gradebook: viewGradebook,
    students: viewStudents,
    schedule: viewSchedule,
    assignments: viewAssignments,
    'assignment-form': viewAssignmentForm,
    resources: viewResources,
    grades: viewGrades,
    questions: viewQuestions,
    messages: viewMessages,
    notes: viewNotes,
    attendance: viewAttendance,
    announcements: viewAnnouncements,
    profile: viewProfile,
    'school-settings': viewSchoolSettings
  };

  const fn = map[state.view] || map.dashboard;
  document.getElementById('view-root').innerHTML = fn();
  bindForms();
  restoreFormDrafts();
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

  // Capture automatique des brouillons sur tous les formulaires annotés
  document.querySelectorAll('form[data-draft-key]').forEach(formEl => {
    const capture = () => saveFormDraft(formEl);
    formEl.addEventListener('input', capture);
    formEl.addEventListener('change', capture);
  });

  // Listeners des sélecteurs de fichiers réels
  const wireMultiInput = (id, stateKey) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', async () => {
      try {
        await handleBatchFileUpload(el.files, meta => { state[stateKey].push(meta); });
      } catch (err) {
        toast(err.message || 'Téléversement refusé', true);
      } finally {
        el.value = '';
      }
    });
  };
  wireMultiInput('ann-file-input', 'annPendingFiles');
  wireMultiInput('ann-edit-file-input', 'annEditPendingFiles');
  wireMultiInput('msg-file-input', 'msgPendingFiles');
  wireMultiInput('reply-file-input', 'replyPendingFiles');

  const resFileInput = document.getElementById('res-file-input');
  if (resFileInput) {
    resFileInput.addEventListener('change', async () => {
      const f = resFileInput.files && resFileInput.files[0];
      if (!f) return;
      try {
        let meta = null;
        await withLoader('Téléversement de la ressource…', 'École HA · Stockage sécurisé', async () => {
          meta = await uploadRealFile(f);
        }, 180);
        state.resPendingFile = meta;
        const form = document.getElementById('resource-form');
        if (form && meta) {
          if (form.title && !form.title.value.trim()) form.title.value = meta.name.replace(/\.[^.]+$/, '');
          if (form.size && !form.size.value.trim()) form.size.value = meta.size || '';
          saveFormDraft(form);
        }
        toast('Fichier prêt à publier');
        render();
      } catch (err) {
        toast(err.message || 'Téléversement refusé', true);
      } finally {
        resFileInput.value = '';
      }
    });
  }

  const resEditFileInput = document.getElementById('res-edit-file-input');
  if (resEditFileInput) {
    resEditFileInput.addEventListener('change', async () => {
      const f = resEditFileInput.files && resEditFileInput.files[0];
      if (!f) return;
      try {
        let meta = null;
        await withLoader('Téléversement du fichier…', 'École HA · Stockage sécurisé', async () => {
          meta = await uploadRealFile(f);
        }, 180);
        state.resEditPendingFile = meta;
        toast('Nouveau fichier prêt à enregistrer');
        render();
      } catch (err) {
        toast(err.message || 'Téléversement refusé', true);
      } finally {
        resEditFileInput.value = '';
      }
    });
  }

  const assignFileInput = document.getElementById('assign-file-input');
  if (assignFileInput) {
    assignFileInput.addEventListener('change', async () => {
      const f = assignFileInput.files && assignFileInput.files[0];
      if (!f) return;
      try {
        let meta = null;
        await withLoader('Téléversement du document…', 'École HA · Devoirs & Travaux', async () => {
          meta = await uploadRealFile(f);
        }, 180);
        state.assignPendingFile = meta;
        const form = document.getElementById('assignment-form');
        if (form && meta && form.attachmentName && !form.attachmentName.value.trim()) {
          form.attachmentName.value = meta.name;
          saveFormDraft(form);
        }
        toast('Document joint au devoir');
        render();
      } catch (err) {
        toast(err.message || 'Téléversement refusé', true);
      } finally {
        assignFileInput.value = '';
      }
    });
  }

  document.querySelectorAll('input[data-submit-assign]').forEach(el => {
    el.addEventListener('change', async () => {
      const assignId = Number(el.dataset.submitAssign);
      const f = el.files && el.files[0];
      if (!f || !assignId) return;
      try {
        await withLoader('Remise du travail en cours…', 'École HA · Dépôt sécurisé', async () => {
          const meta = await uploadRealFile(f);
          await api(`/api/assignments/${assignId}/submission`, {
            method: 'POST',
            body: JSON.stringify({ fileId: meta.fileId })
          });
          await loadData();
        }, 250);
        toast('Votre fichier a bien été remis');
      } catch (err) {
        toast(err.message || 'Impossible de remettre le fichier', true);
      } finally {
        el.value = '';
      }
    });
  });

  const resetAssignBtn = document.getElementById('reset-assignment-draft-btn');
  if (resetAssignBtn) {
    resetAssignBtn.addEventListener('click', () => {
      const key = resetAssignBtn.dataset.draftKey;
      clearFormDraft(key);
      render();
      toast('Brouillon effacé');
    });
  }

  bind('assignment-form', async f => {
    const editId = f.dataset.editId ? Number(f.dataset.editId) : null;
    const draftKey = f.dataset.draftKey;
    const raw = Object.fromEntries(new FormData(f));
    const payload = {
      title: raw.title,
      subject: raw.subject,
      group: raw.group,
      type: raw.type,
      due: raw.due,
      dueTime: raw.dueTime || '23:59',
      priority: raw.priority,
      weight: raw.weight,
      maxScore: raw.maxScore === '' ? null : raw.maxScore,
      estimatedMinutes: raw.estimatedMinutes || '',
      submissionMode: raw.submissionMode,
      latePolicy: raw.latePolicy,
      status: raw.status,
      isSchool: raw.isSchool === 'true',
      details: raw.details || '',
      attachmentName: raw.attachmentName || '',
      attachmentUrl: raw.attachmentUrl || ''
    };
    if (state.assignPendingFile === null) {
      payload.attachmentFileId = null;
    } else if (state.assignPendingFile && state.assignPendingFile.fileId) {
      payload.attachmentFileId = state.assignPendingFile.fileId;
      if (!payload.attachmentName) payload.attachmentName = state.assignPendingFile.name;
    }
    await withLoader(
      editId ? 'Enregistrement du devoir…' : 'Publication du devoir…',
      'École HA · Mise à jour des travaux',
      async () => {
        if (editId) {
          await api(`/api/assignments/${editId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        } else {
          await api('/api/assignments', { method: 'POST', body: JSON.stringify(payload) });
        }
        clearFormDraft(draftKey);
        state.assignPendingFile = undefined;
        state.assignmentFormId = null;
        state.view = 'assignments';
        await loadData();
      }
    );
    toast(editId ? 'Devoir mis à jour' : (payload.isSchool ? 'Devoir officiel publié' : 'Tâche personnelle ajoutée'));
  });

  bind('event-form', async f => {
    const body = Object.fromEntries(new FormData(f));
    await withLoader('Ajout à l’agenda…', 'École HA · Synchronisation du calendrier', async () => {
      await api('/api/events', { method: 'POST', body: JSON.stringify(body) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Événement ajouté à l’agenda');
  });

  bind('msg-form', async f => {
    const raw = Object.fromEntries(new FormData(f));
    const fileIds = state.msgPendingFiles.map(x => Number(x.fileId)).filter(Boolean);
    await withLoader('Envoi du message…', 'École HA · Messagerie scolaire', async () => {
      const created = await api('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          toId: raw.toId,
          category: raw.category,
          priority: raw.priority,
          subject: raw.subject,
          referenceLabel: raw.referenceLabel,
          body: raw.body,
          fileIds
        })
      });
      clearFormDraft(formDraftKey(f));
      state.msgPendingFiles = [];
      state.showNewMsgForm = false;
      state.composeToId = null;
      state.msgFolder = 'sent';
      state.selectedMsgId = created.id;
      await loadData();
    });
    toast('Message envoyé');
  });

  bind('reply-form', async f => {
    const msgId = Number(f.dataset.msgId);
    const raw = Object.fromEntries(new FormData(f));
    const fileIds = state.replyPendingFiles.map(x => Number(x.fileId)).filter(Boolean);
    await withLoader('Envoi de la réponse…', 'École HA · Messagerie scolaire', async () => {
      await api(`/api/messages/${msgId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body: raw.body, fileIds })
      });
      clearFormDraft(formDraftKey(f));
      state.replyPendingFiles = [];
      await loadData();
    });
    toast('Réponse envoyée');
  });

  bind('note-form', async f => {
    await withLoader('Enregistrement de la note…', 'École HA · Carnet personnel', async () => {
      await api('/api/notes', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Note enregistrée');
  });

  bind('resource-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    if (state.resPendingFile && state.resPendingFile.fileId) {
      payload.fileId = state.resPendingFile.fileId;
      if (!payload.size) payload.size = state.resPendingFile.size || '';
    }
    await withLoader('Publication de la ressource…', 'École HA · Contenus de cours', async () => {
      await api('/api/resources', { method: 'POST', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      state.resPendingFile = null;
      await loadData();
    });
    toast('Ressource publiée');
  });

  bind('announcement-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    payload.fileIds = state.annPendingFiles.map(x => Number(x.fileId)).filter(Boolean);
    await withLoader('Publication du communiqué…', 'École HA · Vie scolaire', async () => {
      await api('/api/announcements', { method: 'POST', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      state.annPendingFiles = [];
      await loadData();
    });
    toast('Communiqué publié');
  });

  bind('create-student-form', async f => {
    await withLoader('Inscription de l’élève…', 'École HA · Gestion des dossiers', async () => {
      await api('/api/students', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Nouvel élève inscrit');
  });

  bind('create-teacher-form', async f => {
    await withLoader('Création du compte enseignant…', 'École HA · Équipe pédagogique', async () => {
      await api('/api/teachers', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(f))) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Compte enseignant créé');
  });

  bind('add-eval-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    payload.subject = state.selectedSubject;
    await withLoader('Ajout de la note…', 'École HA · Calcul de la moyenne', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/items`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Évaluation ajoutée et moyenne recalculée');
  });

  bind('subject-comment-form', async f => {
    const fd = new FormData(f);
    const payload = Object.fromEntries(fd);
    const compNameEls = [...f.querySelectorAll('[data-comp-name]')];
    if (compNameEls.length) {
      payload.competencies = compNameEls.map(el => {
        const idx = el.dataset.compName;
        const w = f.querySelector(`[data-comp-weight="${idx}"]`)?.value || '50%';
        const sc = f.querySelector(`[data-comp-score="${idx}"]`)?.value;
        return { name: el.value, weight: w, score: sc === '' || sc === undefined ? null : Number(sc) };
      }).filter(c => c.name && c.name.trim());
    }
    await withLoader('Sauvegarde de la matière…', 'École HA · Bulletin MEQ', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/${encodeURIComponent(state.selectedSubject)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Matière et remarques enregistrées');
  });

  bind('first-comm-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Sauvegarde de la première communication…', 'École HA · Suivi MEQ', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/report`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Première communication enregistrée');
  });

  bind('report-meta-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Mise à jour du bulletin…', 'École HA · Bulletin officiel', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/report`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Bulletin mis à jour');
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
    await withLoader('Enregistrement de l’assiduité…', 'École HA · Suivi des présences', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/attendance`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Mention d’assiduité enregistrée');
  });

  bind('behavior-entry-form', async f => {
    const fd = new FormData(f);
    const ruleId = Number(fd.get('ruleId'));
    if (!ruleId) {
      toast('Choisissez un critère de pointage.', true);
      return;
    }
    const customRaw = String(fd.get('customPoints') || '').trim();
    const payload = {
      ruleId,
      date: fd.get('date'),
      period: fd.get('period'),
      subject: fd.get('subject'),
      note: fd.get('note'),
      customPoints: customRaw ? Number(customRaw) : null,
      justified: fd.get('justified') === 'on'
    };
    await withLoader('Enregistrement du pointage…', 'École HA · Dossier de conduite', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/behavior`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Pointage enregistré au dossier de l’élève');
  });

  bind('behavior-rule-form', async f => {
    const fd = new FormData(f);
    const payload = {
      label: fd.get('label'),
      polarity: fd.get('polarity'),
      points: Number(fd.get('points')),
      category: fd.get('category'),
      description: fd.get('description')
    };
    await withLoader('Ajout du critère…', 'École HA · Barème de conduite', async () => {
      await api('/api/behavior/rules', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Critère ajouté au barème');
  });

  document.querySelectorAll('[data-att-tab]').forEach(el => {
    el.addEventListener('click', () => {
      state.attendanceTab = el.dataset.attTab;
      render();
    });
  });

  document.querySelectorAll('[data-beh-filter]').forEach(el => {
    el.addEventListener('click', () => {
      state.behFilter = el.dataset.behFilter;
      render();
    });
  });

  document.querySelectorAll('[data-pick-rule]').forEach(el => {
    el.addEventListener('click', () => {
      const ruleId = Number(el.dataset.pickRule);
      state.behSelectedRuleId = ruleId;
      const formEl = document.getElementById('behavior-entry-form');
      if (formEl) {
        const key = formDraftKey(formEl);
        if (key) {
          state.formDrafts[key] = state.formDrafts[key] || {};
          state.formDrafts[key].ruleId = String(ruleId);
        }
      }
      render();
    });
  });

  document.querySelectorAll('[data-save-rule]').forEach(el => {
    el.addEventListener('click', async () => {
      const id = Number(el.dataset.saveRule);
      const row = document.querySelector(`[data-rule-row="${id}"]`);
      if (!row) return;
      const label = row.querySelector('[data-rule-field="label"]')?.value || '';
      const category = row.querySelector('[data-rule-field="category"]')?.value || '';
      const points = Number(row.querySelector('[data-rule-field="points"]')?.value || 1);
      try {
        await withLoader('Mise à jour de la pondération…', 'École HA · Barème de conduite', async () => {
          await api(`/api/behavior/rules/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ label, category, points })
          });
          await loadData();
        });
        toast('Barème mis à jour');
      } catch (err) {
        toast(err.message || 'Erreur lors de la mise à jour', true);
      }
    });
  });

  document.querySelectorAll('[data-toggle-rule]').forEach(el => {
    el.addEventListener('click', async () => {
      const id = Number(el.dataset.toggleRule);
      const isActive = el.dataset.ruleActive === '1';
      try {
        await withLoader(isActive ? 'Activation du critère…' : 'Désactivation du critère…', 'École HA · Barème de conduite', async () => {
          await api(`/api/behavior/rules/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isActive })
          });
          await loadData();
        });
        toast(isActive ? 'Critère activé' : 'Critère désactivé');
      } catch (err) {
        toast(err.message || 'Erreur lors de la mise à jour', true);
      }
    });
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
        await withLoader('Mise à jour de la note…', 'École HA · Recalcul de la moyenne', async () => {
          await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/grades/items/${itemId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
          clearFormDraft(formDraftKey(f));
          state.editingEvalId = null;
          await loadData();
        });
        toast('Note modifiée et moyenne recalculée');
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
    let created = null;
    await withLoader('Création du tableau…', 'École HA · Carnet de notes', async () => {
      created = await api('/api/gradebook/tests', {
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
      clearFormDraft(formDraftKey(f));
      state.editingTestId = null;
      state.confirmDeleteTestId = null;
      await loadData();
    });
    toast(`Tableau créé : ${created ? created.title : ''}`);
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
        await withLoader('Suppression du tableau…', 'École HA · Carnet de notes', async () => {
          await api(`/api/gradebook/tests/${id}`, { method: 'DELETE' });
          clearGbTestDrafts(id);
          clearFormDraft(`gb-meta-form-${id}`);
          state.confirmDeleteTestId = null;
          state.editingTestId = null;
          await loadData();
        });
        toast('Évaluation supprimée de toute la classe');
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
        await withLoader('Mise à jour des paramètres…', 'École HA · Recalcul des pourcentages', async () => {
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
          clearFormDraft(formDraftKey(f));
          state.editingTestId = null;
          await loadData();
        });
        toast('Paramètres mis à jour et pourcentages recalculés');
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    };
  });

  document.querySelectorAll('[data-discard-test]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.discardTest);
      clearGbTestDrafts(id);
      render();
      toast('Modifications non enregistrées annulées');
    });
  });

  // Calcul live du % et détection des modifications sans re-render
  const refreshTestLiveStats = testId => {
    const rawInputs = [...document.querySelectorAll(`[data-gb-input="raw"][data-test-id="${testId}"]`)];
    const noteInputs = [...document.querySelectorAll(`[data-gb-input="note"][data-test-id="${testId}"]`)];
    let dirty = hasGbTestDrafts(testId);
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
      const isDirty = String(inp.value) !== String(inp.dataset.orig ?? '');
      inp.classList.toggle('is-dirty', isDirty);
      if (isDirty) dirty = true;
    }

    const passMark = Number((state.data && state.data.school && state.data.school.passingMark) || 60);
    const mean = pcts.length ? Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 10) / 10 : null;
    const passRate = pcts.length ? Math.round((pcts.filter(v => v >= passMark).length / pcts.length) * 100) : null;
    const avgPill = document.querySelector(`[data-stat-avg="${testId}"]`);
    if (avgPill) avgPill.innerHTML = `Moyenne : <strong>${fmtAvg(mean)}</strong>`;
    const passPill = document.querySelector(`[data-stat-pass="${testId}"]`);
    if (passPill) passPill.innerHTML = `Réussite ≥${passMark}% : <strong>${passRate !== null ? `${passRate}%` : '—'}</strong>`;
    const countPill = document.querySelector(`[data-stat-count="${testId}"]`);
    if (countPill) countPill.innerHTML = `Saisis : <strong>${pcts.length}/${rawInputs.length}</strong>`;
    const footSum = document.querySelector(`[data-footer-summary="${testId}"]`);
    if (footSum) footSum.innerHTML = `Moyenne actuelle : <strong>${fmtAvg(mean)}</strong> · ${pcts.length}/${rawInputs.length} note(s) saisie(s)`;
    const dirtyBadge = document.querySelector(`[data-dirty-badge="${testId}"]`);
    if (dirtyBadge) dirtyBadge.hidden = !dirty;
    const discardBtn = document.querySelector(`[data-discard-test="${testId}"]`);
    if (discardBtn) discardBtn.hidden = !dirty;
  };

  document.querySelectorAll('[data-gb-input]').forEach(inp => {
    inp.addEventListener('input', () => {
      const testId = Number(inp.dataset.testId);
      const studentId = inp.dataset.studentId;
      if (inp.dataset.gbInput === 'raw') {
        const val = String(inp.value).trim();
        const orig = String(inp.dataset.orig ?? '');
        if (val === orig) {
          const cur = state.gbDrafts[gbDraftKey(testId, studentId)];
          if (cur) {
            delete cur.rawScore;
            if (!Object.keys(cur).length) delete state.gbDrafts[gbDraftKey(testId, studentId)];
          }
        } else {
          setGbDraft(testId, studentId, { rawScore: val });
        }
      } else {
        const val = String(inp.value);
        const orig = String(inp.dataset.orig ?? '');
        if (val === orig) {
          const cur = state.gbDrafts[gbDraftKey(testId, studentId)];
          if (cur) {
            delete cur.teacherNote;
            if (!Object.keys(cur).length) delete state.gbDrafts[gbDraftKey(testId, studentId)];
          }
        } else {
          setGbDraft(testId, studentId, { teacherNote: val });
        }
      }
      refreshTestLiveStats(testId);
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
    clearGbTestDrafts(testId);
  };

  document.querySelectorAll('[data-save-test]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const testId = Number(btn.dataset.saveTest);
      btn.disabled = true;
      try {
        await withLoader('Sauvegarde des notes brutes…', 'École HA · Recalcul des moyennes et rangs', async () => {
          await saveSingleTestScores(testId);
          await loadData();
        });
        toast('Notes brutes enregistrées et moyennes recalculées');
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
      await withLoader('Enregistrement du grand tableau…', 'École HA · Mise à jour des résultats de la classe', async () => {
        for (const tid of testIds) {
          await saveSingleTestScores(tid);
        }
        await loadData();
      });
      toast('Tout le grand tableau a été enregistré');
    } catch (err) {
      btn.disabled = false;
      toast(err.message || 'Erreur lors de la sauvegarde', true);
    }
  };
  const matrixBtnTop = document.getElementById('gb-save-all-matrix');
  if (matrixBtnTop) matrixBtnTop.addEventListener('click', () => saveMatrixAll(matrixBtnTop));
  const matrixBtnFoot = document.getElementById('gb-save-all-matrix-foot');
  if (matrixBtnFoot) matrixBtnFoot.addEventListener('click', () => saveMatrixAll(matrixBtnFoot));

  // --- Nouvelles liaisons : MEQ, Profil, Avatar, Q&R, Horaire, Filtres ---

  document.querySelectorAll('[data-stu-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.studentStatusFilter = btn.dataset.stuFilter;
      render();
    });
  });

  document.querySelectorAll('[data-student-day]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.studentDay = btn.dataset.studentDay;
      render();
    });
  });

  document.querySelectorAll('[data-grades-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.gradesTab = btn.dataset.gradesTab;
      render();
    });
  });

  document.querySelectorAll('[data-edit-dossier]').forEach(btn => {
    btn.addEventListener('click', () => window.openDossierModal(btn.dataset.editDossier));
  });

  const assignSubjSel = document.getElementById('assign-subject-filter');
  if (assignSubjSel) assignSubjSel.addEventListener('change', () => { state.assignSubjectFilter = assignSubjSel.value; render(); });
  const assignPrioSel = document.getElementById('assign-priority-filter');
  if (assignPrioSel) assignPrioSel.addEventListener('change', () => { state.assignPriorityFilter = assignPrioSel.value; render(); });

  const resTypeSel = document.getElementById('resource-type-filter');
  if (resTypeSel) resTypeSel.addEventListener('change', () => { state.resourceTypeFilter = resTypeSel.value; render(); });

  document.querySelectorAll('[data-note-tag]').forEach(btn => {
    btn.addEventListener('click', () => { state.noteTagFilter = btn.dataset.noteTag; render(); });
  });

  document.querySelectorAll('[data-ann-cat]').forEach(btn => {
    btn.addEventListener('click', () => { state.annCategoryFilter = btn.dataset.annCat; render(); });
  });

  document.querySelectorAll('[data-qa-status]').forEach(btn => {
    btn.addEventListener('click', () => { state.qaStatusFilter = btn.dataset.qaStatus; render(); });
  });

  const qaSubjSel = document.getElementById('qa-subject-filter');
  if (qaSubjSel) qaSubjSel.addEventListener('change', () => { state.qaSubjectFilter = qaSubjSel.value; render(); });

  bind('schedule-slot-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Ajout de la période…', 'École HA · Horaire', async () => {
      await api('/api/schedule', { method: 'POST', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Période ajoutée à l’horaire');
  });

  bind('resource-edit-form', async f => {
    const id = Number(f.dataset.resId);
    const payload = Object.fromEntries(new FormData(f));
    if (state.resEditPendingFile === null) {
      payload.fileId = null;
    } else if (state.resEditPendingFile && state.resEditPendingFile.fileId) {
      payload.fileId = state.resEditPendingFile.fileId;
      if (!payload.size) payload.size = state.resEditPendingFile.size || '';
    }
    await withLoader('Mise à jour de la ressource…', 'École HA · Contenus de cours', async () => {
      await api(`/api/resources/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      state.editingResourceId = null;
      state.resEditPendingFile = undefined;
      await loadData();
    });
    toast('Ressource mise à jour');
  });

  bind('note-edit-form', async f => {
    const id = Number(f.dataset.noteId);
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Mise à jour de la note…', 'École HA · Notes personnelles', async () => {
      await api(`/api/notes/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      state.editingNoteId = null;
      await loadData();
    });
    toast('Note mise à jour');
  });

  bind('ann-edit-form', async f => {
    const id = Number(f.dataset.annId);
    const payload = Object.fromEntries(new FormData(f));
    const existing = (state.data.announcements || []).find(x => x.id === id);
    payload.keepFileIds = Array.isArray(state.annEditKeepIds)
      ? state.annEditKeepIds
      : ((existing && existing.attachments) || []).map(x => Number(x.fileId)).filter(Boolean);
    payload.fileIds = state.annEditPendingFiles.map(x => Number(x.fileId)).filter(Boolean);
    await withLoader('Mise à jour du communiqué…', 'École HA · Vie scolaire', async () => {
      await api(`/api/announcements/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      state.editingAnnId = null;
      state.annEditKeepIds = null;
      state.annEditPendingFiles = [];
      await loadData();
    });
    toast('Communiqué mis à jour');
  });

  bind('question-form', async f => {
    const fd = new FormData(f);
    const payload = {
      subject: fd.get('subject'),
      kind: fd.get('kind'),
      title: fd.get('title'),
      question: fd.get('question'),
      isPrivate: fd.get('isPrivate') === 'on'
    };
    await withLoader('Envoi de la question…', 'École HA · Questions & Remarques', async () => {
      await api('/api/questions', { method: 'POST', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Entrée publiée');
  });

  document.querySelectorAll('.qa-answer-form').forEach(f => {
    f.onsubmit = async e => {
      e.preventDefault();
      try {
        const id = Number(f.dataset.qaId);
        const answer = f.querySelector('textarea[name="answer"]')?.value || '';
        await withLoader('Publication de la réponse…', 'École HA · Questions & Remarques', async () => {
          await api(`/api/questions/${id}`, { method: 'PATCH', body: JSON.stringify({ answer }) });
          await loadData();
        });
        toast('Réponse enregistrée');
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    };
  });

  bind('profile-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Mise à jour du profil…', 'École HA · Mon compte', async () => {
      await api('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Profil enregistré');
  });

  bind('profile-guardian-form', async f => {
    const payload = Object.fromEntries(new FormData(f));
    await withLoader('Mise à jour des contacts…', 'École HA · Mon compte', async () => {
      await api('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) });
      clearFormDraft(formDraftKey(f));
      await loadData();
    });
    toast('Contacts d’urgence enregistrés');
  });

  function markSsDirty() {
    state.schoolSettingsDirty = true;
    const badge = document.getElementById('ss-dirty-badge');
    if (badge) badge.hidden = false;
    const st = document.getElementById('ss-save-status');
    if (st) st.textContent = 'Vous avez des modifications en attente d’enregistrement.';
    const sumEl = document.getElementById('ss-weight-sum-val');
    const sumBox = document.getElementById('ss-weight-sum-box');
    if (sumEl && sumBox && state.schoolSettingsDraft) {
      const dd = state.schoolSettingsDraft;
      const tot = (Number(dd.step1Weight) || 0) + (Number(dd.step2Weight) || 0) + (Number(dd.step3Weight) || 0);
      sumEl.textContent = `${tot} %`;
      sumBox.classList.toggle('is-ok', tot === 100);
      sumBox.classList.toggle('is-bad', tot !== 100);
      const msgSpan = sumBox.querySelectorAll('span')[2];
      if (msgSpan) msgSpan.textContent = tot === 100 ? 'Conforme (total exact = 100 %)' : 'Attention : le total doit égaler 100 % avant l’enregistrement.';
    }
  }

  document.querySelectorAll('[data-ss-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.schoolSettingsTab = btn.dataset.ssTab;
      render();
    });
  });

  document.querySelectorAll('[data-ss-field]').forEach(el => {
    el.addEventListener('input', () => {
      const d = getSchoolSettingsDraft();
      d[el.dataset.ssField] = el.value;
      markSsDirty();
    });
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      d[el.dataset.ssField] = el.value;
      markSsDirty();
    });
  });

  document.querySelectorAll('[data-ss-num]').forEach(el => {
    el.addEventListener('input', () => {
      const d = getSchoolSettingsDraft();
      d[el.dataset.ssNum] = el.value === '' ? 0 : Number(el.value);
      markSsDirty();
    });
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      d[el.dataset.ssNum] = el.value === '' ? 0 : Number(el.value);
      markSsDirty();
    });
  });

  document.querySelectorAll('[data-ss-bool]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      d[el.dataset.ssBool] = Boolean(el.checked);
      markSsDirty();
    });
  });

  // Niveaux & Classes
  document.querySelectorAll('[data-lvl-field]').forEach(el => {
    el.addEventListener('input', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.lvlIdx);
      if (d.levelsConfig[idx]) d.levelsConfig[idx][el.dataset.lvlField] = el.value;
      markSsDirty();
    });
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.lvlIdx);
      if (d.levelsConfig[idx]) d.levelsConfig[idx][el.dataset.lvlField] = el.value;
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-lvl-num]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.lvlIdx);
      if (d.levelsConfig[idx]) d.levelsConfig[idx][el.dataset.lvlNum] = Number(el.value) || 1;
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-cls-field]').forEach(el => {
    el.addEventListener('input', () => {
      const d = getSchoolSettingsDraft();
      const lIdx = Number(el.dataset.lvlIdx);
      const cIdx = Number(el.dataset.clsIdx);
      if (d.levelsConfig[lIdx] && d.levelsConfig[lIdx].classes[cIdx]) {
        d.levelsConfig[lIdx].classes[cIdx][el.dataset.clsField] = el.value;
      }
      markSsDirty();
    });
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const lIdx = Number(el.dataset.lvlIdx);
      const cIdx = Number(el.dataset.clsIdx);
      if (d.levelsConfig[lIdx] && d.levelsConfig[lIdx].classes[cIdx]) {
        d.levelsConfig[lIdx].classes[cIdx][el.dataset.clsField] = el.value;
      }
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-cls-num]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const lIdx = Number(el.dataset.lvlIdx);
      const cIdx = Number(el.dataset.clsIdx);
      if (d.levelsConfig[lIdx] && d.levelsConfig[lIdx].classes[cIdx]) {
        d.levelsConfig[lIdx].classes[cIdx][el.dataset.clsNum] = Number(el.value) || 30;
      }
      markSsDirty();
    });
  });

  const addLvlBtn = document.getElementById('ss-add-level-btn');
  if (addLvlBtn) {
    addLvlBtn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      const nextOrder = d.levelsConfig.length + 1;
      const defCount = Math.max(1, Math.min(10, Number(d.classesPerLevelDefault) || 2));
      const defCap = Math.max(5, Math.min(60, Number(d.maxStudentsPerClass) || 30));
      const name = `Secondaire ${nextOrder}`;
      const classes = Array.from({ length: defCount }, (_, i) => {
        const code = `${nextOrder}${String(i + 1).padStart(2, '0')}`;
        return { code, label: `${name} — Groupe ${code}`, homeroom: '', capacity: defCap, tutor: '', program: 'Régulier' };
      });
      d.levelsConfig.push({ id: `lvl-${Date.now()}`, name, cycle: nextOrder <= 2 ? '1er cycle' : '2e cycle', levelOrder: nextOrder, classCount: classes.length, classes });
      d.levelsCount = d.levelsConfig.length;
      state.schoolSettingsDirty = true;
      render();
    });
  }

  document.querySelectorAll('[data-lvl-inc]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      const lvl = d.levelsConfig[Number(btn.dataset.lvlInc)];
      if (!lvl) return;
      if (!Array.isArray(lvl.classes)) lvl.classes = [];
      const nextNum = lvl.classes.length + 1;
      const code = `${lvl.levelOrder || 1}${String(nextNum).padStart(2, '0')}`;
      lvl.classes.push({
        code,
        label: `${lvl.name} — Groupe ${code}`,
        homeroom: '',
        capacity: Number(d.maxStudentsPerClass) || 30,
        tutor: '',
        program: 'Régulier'
      });
      lvl.classCount = lvl.classes.length;
      state.schoolSettingsDirty = true;
      render();
    });
  });

  document.querySelectorAll('[data-lvl-dec]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      const lvl = d.levelsConfig[Number(btn.dataset.lvlDec)];
      if (!lvl || !Array.isArray(lvl.classes) || !lvl.classes.length) return;
      lvl.classes.pop();
      lvl.classCount = lvl.classes.length;
      state.schoolSettingsDirty = true;
      render();
    });
  });

  document.querySelectorAll('[data-lvl-rm]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(btn.dataset.lvlRm);
      d.levelsConfig.splice(idx, 1);
      d.levelsCount = d.levelsConfig.length;
      state.schoolSettingsDirty = true;
      render();
    });
  });

  document.querySelectorAll('[data-cls-rm]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [lIdx, cIdx] = btn.dataset.clsRm.split(':').map(Number);
      const d = getSchoolSettingsDraft();
      const lvl = d.levelsConfig[lIdx];
      if (!lvl || !Array.isArray(lvl.classes)) return;
      lvl.classes.splice(cIdx, 1);
      lvl.classCount = lvl.classes.length;
      state.schoolSettingsDirty = true;
      render();
    });
  });

  // Matières
  document.querySelectorAll('[data-sub-field]').forEach(el => {
    el.addEventListener('input', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.subIdx);
      if (d.subjectsConfig[idx]) d.subjectsConfig[idx][el.dataset.subField] = el.value;
      markSsDirty();
    });
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.subIdx);
      if (d.subjectsConfig[idx]) d.subjectsConfig[idx][el.dataset.subField] = el.value;
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-sub-num]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.subIdx);
      if (d.subjectsConfig[idx]) d.subjectsConfig[idx][el.dataset.subNum] = Number(el.value) || 0;
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-sub-nullable]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.subIdx);
      if (d.subjectsConfig[idx]) {
        d.subjectsConfig[idx][el.dataset.subNullable] = el.value === '' ? null : Number(el.value);
      }
      markSsDirty();
    });
  });
  document.querySelectorAll('[data-sub-bool]').forEach(el => {
    el.addEventListener('change', () => {
      const d = getSchoolSettingsDraft();
      const idx = Number(el.dataset.subIdx);
      if (d.subjectsConfig[idx]) d.subjectsConfig[idx][el.dataset.subBool] = el.value === 'true';
      markSsDirty();
    });
  });

  const addSubBtn = document.getElementById('ss-add-subject-btn');
  if (addSubBtn) {
    addSubBtn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      const idx = d.subjectsConfig.length + 1;
      d.subjectsConfig.push({
        id: `sub-${Date.now()}`,
        code: `OPT-${400 + idx}`,
        name: `Nouvelle matière ${idx}`,
        shortName: `Matière ${idx}`,
        department: 'Option / Parascolaire',
        cycle: '2e cycle',
        credits: 4,
        weeklyPeriods: 4,
        weightPercent: 100,
        color: '#1B365D',
        isMandatory: false,
        passMarkOverride: null,
        defaultTeacher: ''
      });
      state.schoolSettingsDirty = true;
      render();
    });
  }

  document.querySelectorAll('[data-sub-rm]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = getSchoolSettingsDraft();
      d.subjectsConfig.splice(Number(btn.dataset.subRm), 1);
      state.schoolSettingsDirty = true;
      render();
    });
  });

  const ssResetBtn = document.getElementById('ss-reset-btn');
  if (ssResetBtn) {
    ssResetBtn.addEventListener('click', () => {
      state.schoolSettingsDraft = null;
      state.schoolSettingsDirty = false;
      render();
      toast('Modifications annulées');
    });
  }

  const ssSaveBtn = document.getElementById('ss-save-btn');
  if (ssSaveBtn) {
    ssSaveBtn.addEventListener('click', async () => {
      const d = getSchoolSettingsDraft();
      const wSum = (Number(d.step1Weight) || 0) + (Number(d.step2Weight) || 0) + (Number(d.step3Weight) || 0);
      if (wSum !== 100) {
        toast(`La somme des pondérations des 3 étapes doit égaler 100 % (actuellement ${wSum} %).`, true);
        state.schoolSettingsTab = 'evaluation';
        render();
        return;
      }
      try {
        await withLoader('Enregistrement des paramètres de l’école…', 'École HA · Sauvegarde PostgreSQL', async () => {
          await api('/api/school/settings', {
            method: 'PATCH',
            body: JSON.stringify(d)
          });
          state.schoolSettingsDraft = null;
          state.schoolSettingsDirty = false;
          await loadData();
        }, 300);
        toast('Tous les paramètres de l’école ont été enregistrés');
      } catch (err) {
        toast(err.message || 'Erreur lors de la sauvegarde', true);
      }
    });
  }

  const avatarInput = document.getElementById('avatar-file-input');
  if (avatarInput) {
    avatarInput.addEventListener('change', async () => {
      const file = avatarInput.files && avatarInput.files[0];
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        toast('Format non pris en charge (utilisez PNG, JPEG ou WebP).', true);
        avatarInput.value = '';
        return;
      }
      try {
        const dataUrl = await resizeAvatarFile(file);
        await withLoader('Mise à jour de la photo…', 'École HA · Mon profil', async () => {
          await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ avatarData: dataUrl }) });
          await loadData();
        });
        toast('Photo de profil mise à jour');
      } catch (err) {
        toast(err.message || 'Impossible de charger cette image', true);
      }
    });
  }

  const removeAvatarBtn = document.getElementById('remove-avatar-btn');
  if (removeAvatarBtn) {
    removeAvatarBtn.addEventListener('click', async () => {
      try {
        await withLoader('Suppression de la photo…', 'École HA · Mon profil', async () => {
          await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ avatarData: '' }) });
          await loadData();
        });
        toast('Photo de profil retirée');
      } catch (err) {
        toast(err.message || 'Erreur', true);
      }
    });
  }
}

/* =========================================================
   ACTIONS GLOBALES EXPOSÉES
   ========================================================= */

function snapshotNavState() {
  return {
    view: state.view,
    selectedStudentId: state.selectedStudentId,
    selectedSubject: state.selectedSubject,
    gradebookSubject: state.gradebookSubject,
    gradebookMode: state.gradebookMode,
    assignmentFormId: state.assignmentFormId,
    showNewMsgForm: state.showNewMsgForm,
    selectedMsgId: state.selectedMsgId,
    editingTestId: state.editingTestId,
    editingEvalId: state.editingEvalId
  };
}

function pushHistory() {
  const snap = snapshotNavState();
  const last = state.viewHistory[state.viewHistory.length - 1];
  if (last && last.view === snap.view
      && last.selectedStudentId === snap.selectedStudentId
      && last.selectedSubject === snap.selectedSubject
      && last.gradebookSubject === snap.gradebookSubject
      && last.assignmentFormId === snap.assignmentFormId
      && last.showNewMsgForm === snap.showNewMsgForm) {
    return;
  }
  state.viewHistory.push(snap);
  if (state.viewHistory.length > 20) state.viewHistory.shift();
}

function canGoBack() {
  if (state.view === 'assignment-form' || state.showNewMsgForm || state.editingTestId !== null || state.editingEvalId !== null) {
    return true;
  }
  return state.viewHistory.length > 0 || state.view !== 'dashboard';
}

window.go = (v, opts = {}) => {
  if (!opts.skipHistory && state.view !== v) {
    pushHistory();
  }
  state.view = v;
  if (v !== 'assignment-form') state.assignmentFormId = null;
  state.editingEvalId = null;
  document.getElementById('director-student-picker').hidden = !(isStaff() && ['grades', 'attendance'].includes(v));
  renderNav();
  render();
};

window.goBack = () => {
  if (state.editingEvalId !== null) {
    state.editingEvalId = null;
    render();
    return;
  }
  if (state.editingTestId !== null) {
    state.editingTestId = null;
    render();
    return;
  }
  if (state.showNewMsgForm) {
    state.showNewMsgForm = false;
    state.composeToId = null;
    render();
    return;
  }
  if (state.viewHistory.length > 0) {
    const prev = state.viewHistory.pop();
    state.view = prev.view;
    state.selectedStudentId = prev.selectedStudentId;
    state.selectedSubject = prev.selectedSubject;
    state.gradebookSubject = prev.gradebookSubject;
    state.gradebookMode = prev.gradebookMode;
    state.assignmentFormId = prev.assignmentFormId;
    state.showNewMsgForm = prev.showNewMsgForm;
    state.selectedMsgId = prev.selectedMsgId;
    state.editingTestId = null;
    state.editingEvalId = null;
  } else if (state.view === 'assignment-form') {
    state.assignmentFormId = null;
    state.view = 'assignments';
  } else {
    state.view = 'dashboard';
  }
  document.getElementById('director-student-picker').hidden = !(isStaff() && ['grades', 'attendance'].includes(state.view));
  renderNav();
  render();
};

window.openAssignmentForm = (id = null) => {
  pushHistory();
  state.assignPendingFile = undefined;
  state.assignmentFormId = id ? Number(id) : null;
  state.view = 'assignment-form';
  document.getElementById('director-student-picker').hidden = true;
  renderNav();
  render();
};

window.openStudentGrades = id => {
  pushHistory();
  state.selectedStudentId = id;
  state.selectedSubject = null;
  state.editingEvalId = null;
  window.go('grades', { skipHistory: true });
};

window.openGradebookFor = subject => {
  pushHistory();
  if (subject) state.gradebookSubject = subject;
  state.editingTestId = null;
  state.confirmDeleteTestId = null;
  window.go('gradebook', { skipHistory: true });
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
  state.msgPendingFiles = [];
  render();
};

window.selectMessage = async id => {
  state.showNewMsgForm = false;
  state.selectedMsgId = id;
  state.replyPendingFiles = [];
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
  const subject = state.gradebookSubject || schoolSubjectsList()[0];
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

window.exportTestCsv = testId => {
  if (!isStaff()) return;
  const test = (state.data.tests || []).find(t => Number(t.id) === Number(testId));
  if (!test) return;
  const students = state.data.students || [];
  const studentData = state.data.studentData || {};
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Code', 'Élève', 'Groupe', `Note brute (/${test.maxScore})`, 'Pourcentage (%)', 'Commentaire'].map(csvCell).join(';')];
  for (const s of students) {
    const sd = studentData[s.id];
    const subjRec = sd && Array.isArray(sd.grades) ? sd.grades.find(g => g.subject === test.subject) : null;
    const it = subjRec && Array.isArray(subjRec.items) ? subjRec.items.find(x => Number(x.testId ?? x.id) === Number(test.id)) : null;
    lines.push([
      s.code || '', s.name, s.grade || '',
      it && hasNum(it.rawScore) ? it.rawScore : '',
      it && hasNum(it.score) ? it.score : '',
      it && it.teacherNote ? it.teacherNote : ''
    ].map(csvCell).join(';'));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `test-${(test.title || 'evaluation').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Export CSV du test téléchargé');
};

window.exportBehaviorCsv = () => {
  const profile = activeStudentProfile();
  if (!profile) return;
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Élève', 'Date', 'Période', 'Critère', 'Type', 'Points', 'Matière', 'Note', 'Enregistré par', 'Statut'].map(csvCell).join(';')];
  for (const e of profile.behaviorEntries || []) {
    lines.push([
      profile.user.name, e.date, e.period, e.ruleLabel,
      e.polarity === 'positive' ? 'Bon point' : 'Mauvais point',
      e.pointsDelta, e.subject || '', e.note || '', e.recordedByName || '',
      e.polarity === 'positive' ? 'Bonus' : (e.justified ? 'Justifié' : 'Actif')
    ].map(csvCell).join(';'));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conduite-${(profile.user.name || 'eleve').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Registre de conduite exporté');
};

function resizeAvatarFile(file, maxDim = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide ou corrompue.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Traitement d’image indisponible.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

window.openPasswordModal = openPasswordModal;

window.askDeleteUser = id => { state.confirmDeleteUserId = id; render(); };
window.cancelDeleteUser = () => { state.confirmDeleteUserId = null; render(); };
window.deleteUserAccount = async id => {
  try {
    await withLoader('Suppression du compte…', 'École HA · Gestion des dossiers', async () => {
      await api(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
      state.confirmDeleteUserId = null;
      await loadData();
    });
    toast('Compte supprimé');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.openDossierModal = userId => {
  const target = (state.data.students || []).find(s => s.id === userId)
    || (state.data.teachers || []).find(t => t.id === userId);
  if (!target) return;
  const modal = document.getElementById('dossier-modal');
  const alertEl = document.getElementById('dossier-modal-alert');
  alertEl.hidden = true;
  document.getElementById('dossier-modal-title').textContent = `Dossier — ${target.name}`;
  document.getElementById('dossier-user-id').value = target.id;
  document.getElementById('dossier-name').value = target.name || '';
  document.getElementById('dossier-perm').value = target.permanentCode || '';
  document.getElementById('dossier-birth').value = target.birthDate || '';
  document.getElementById('dossier-grade').value = target.grade || '';
  document.getElementById('dossier-room').value = target.homeroom || '';
  document.getElementById('dossier-tutor').value = target.tutor || '';
  document.getElementById('dossier-phone').value = target.phone || '';
  document.getElementById('dossier-guardian-name').value = target.guardianName || '';
  document.getElementById('dossier-guardian-phone').value = target.guardianPhone || '';
  document.getElementById('dossier-guardian-email').value = target.guardianEmail || '';
  document.getElementById('dossier-emergency').value = target.emergencyContact || '';
  modal.hidden = false;
  document.getElementById('dossier-perm').focus();
};

function closeDossierModal() {
  const modal = document.getElementById('dossier-modal');
  if (modal) modal.hidden = true;
}

window.togglePublishReport = async (studentId, publish) => {
  try {
    await withLoader(publish ? 'Publication du bulletin…' : 'Retour en brouillon…', 'École HA · Bulletins MEQ', async () => {
      await api(`/api/students/${encodeURIComponent(studentId)}/report`, {
        method: 'PATCH',
        body: JSON.stringify({ publicationStatus: publish ? 'publie' : 'brouillon' })
      });
      await loadData();
    });
    toast(publish ? 'Bulletin publié officiellement' : 'Bulletin repassé en brouillon');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.acknowledgeReport = async studentId => {
  try {
    await withLoader('Confirmation de réception…', 'École HA · Bulletins MEQ', async () => {
      await api(`/api/students/${encodeURIComponent(studentId)}/report/acknowledge`, { method: 'POST' });
      await loadData();
    });
    toast('Accusé de réception enregistré');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.resolveQuestion = async id => {
  try {
    await withLoader('Mise à jour du statut…', 'École HA · Questions & Remarques', async () => {
      await api(`/api/questions/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'resolue' }) });
      await loadData();
    });
    toast('Question marquée résolue');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.deleteQuestion = async id => {
  try {
    await withLoader('Suppression…', 'École HA · Questions & Remarques', async () => {
      await api(`/api/questions/${id}`, { method: 'DELETE' });
      await loadData();
    });
    toast('Entrée supprimée');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.deleteScheduleSlot = async id => {
  try {
    await withLoader('Mise à jour de l’horaire…', 'École HA · Agenda & Horaire', async () => {
      await api(`/api/schedule/${id}`, { method: 'DELETE' });
      await loadData();
    });
    toast('Période retirée');
  } catch (err) { toast(err.message || 'Erreur', true); }
};

window.startEditResource = id => { state.editingResourceId = id; state.resEditPendingFile = undefined; render(); };
window.cancelEditResource = () => { state.editingResourceId = null; state.resEditPendingFile = undefined; render(); };
window.startEditNote = id => { state.editingNoteId = id; render(); };
window.cancelEditNote = () => { state.editingNoteId = null; render(); };
window.startEditAnn = id => {
  state.editingAnnId = id;
  const item = (state.data.announcements || []).find(a => a.id === id);
  state.annEditKeepIds = item ? (item.attachments || []).map(x => Number(x.fileId)).filter(Boolean) : [];
  state.annEditPendingFiles = [];
  render();
};
window.cancelEditAnn = () => {
  state.editingAnnId = null;
  state.annEditKeepIds = null;
  state.annEditPendingFiles = [];
  render();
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

window.toggleBehaviorJustified = async (entryId, justified) => {
  try {
    await withLoader(justified ? 'Justification en cours…' : 'Réactivation en cours…', 'École HA · Dossier de conduite', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/behavior/${entryId}`, {
        method: 'PATCH',
        body: JSON.stringify({ justified })
      });
      await loadData();
    });
    toast(justified ? 'Pointage justifié (pénalité retirée)' : 'Pointage réactivé');
  } catch (err) { toast(err.message, true); }
};

window.deleteBehaviorEntry = async entryId => {
  try {
    await withLoader('Suppression du pointage…', 'École HA · Dossier de conduite', async () => {
      await api(`/api/students/${encodeURIComponent(state.selectedStudentId)}/behavior/${entryId}`, { method: 'DELETE' });
      await loadData();
    });
    toast('Pointage supprimé');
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
const cancelRegisterBtn = document.getElementById('cancel-register');
if (cancelRegisterBtn) cancelRegisterBtn.addEventListener('click', () => setAuthMode('login'));
const cancelSetupDirBtn = document.getElementById('cancel-setup-director');
if (cancelSetupDirBtn) cancelSetupDirBtn.addEventListener('click', () => setAuthMode('login'));
const topbarBackBtn = document.getElementById('topbar-back-btn');
if (topbarBackBtn) topbarBackBtn.addEventListener('click', () => window.goBack());

document.getElementById('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  const fd = new FormData(e.target);
  try {
    const res = await withLoader('Connexion en cours…', 'École HA · Vérification des identifiants', () =>
      api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
      }), 500);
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
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

document.getElementById('register-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  const payload = Object.fromEntries(new FormData(e.target));
  try {
    const res = await withLoader('Création du compte…', 'École HA · Préparation de votre dossier', () =>
      api('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }), 500);
    await completeSignIn(res.token, res.user);
    toast('Bienvenue sur Plix Portail');
  } catch (err) {
    setAuthAlert(err.message || 'Impossible de créer le compte.');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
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
  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  try {
    const res = await withLoader('Activation du compte direction…', 'École HA · Initialisation de votre espace', () =>
      api('/api/auth/setup-director', {
        method: 'POST',
        body: JSON.stringify({ password: pw })
      }), 500);
    await completeSignIn(res.token, res.user);
    toast('Compte direction activé');
  } catch (err) {
    setAuthAlert(err.message || 'Activation impossible.');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

document.getElementById('setup-student-form').addEventListener('submit', async e => {
  e.preventDefault();
  setAuthAlert('');
  const submitBtn = document.getElementById('setup-stu-submit') || e.target.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;
  const fd = new FormData(e.target);
  try {
    const res = await withLoader('Activation du compte…', 'École HA · Préparation de votre espace', () =>
      api('/api/auth/setup-account', {
        method: 'POST',
        body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
      }), 500);
    await completeSignIn(res.token, res.user);
    toast(res.user && res.user.role === 'enseignant' ? 'Espace enseignant activé' : 'Espace élève activé');
  } catch (err) {
    setAuthAlert(err.message || 'Activation impossible.');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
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
  await withLoader('Déconnexion en cours…', 'À bientôt sur Plix · École HA', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch { /* ignore */ }
    state.token = null;
    state.data = null;
    state.viewHistory = [];
    state.selectedStudentId = null;
    state.selectedSubject = null;
    state.gradebookSubject = null;
    state.editingTestId = null;
    state.confirmDeleteTestId = null;
    state.assignmentFormId = null;
    state.selectedMsgId = null;
    state.showNewMsgForm = false;
    state.gbDrafts = {};
    state.formDrafts = {};
    state.attendanceTab = 'behavior';
    state.behSelectedRuleId = null;
    state.behFilter = 'all';
    state.gradesTab = 'report';
    state.studentDay = null;
    state.studentStatusFilter = 'all';
    state.confirmDeleteUserId = null;
    state.assignSubjectFilter = 'all';
    state.assignPriorityFilter = 'all';
    state.resourceTypeFilter = 'all';
    state.editingResourceId = null;
    state.noteTagFilter = 'all';
    state.editingNoteId = null;
    state.annCategoryFilter = 'all';
    state.editingAnnId = null;
    state.qaSubjectFilter = 'all';
    state.qaStatusFilter = 'all';
    state.answeringQuestionId = null;
    state.schoolSettingsTab = 'identity';
    state.schoolSettingsDraft = null;
    state.schoolSettingsDirty = false;
    resetPendingUploads();
    showAuthScreen();
  }, 750);
});

window.openSchoolSettings = () => {
  state.schoolSettingsDraft = null;
  state.schoolSettingsDirty = false;
  window.go('school-settings');
};

const openProfileBtn = document.getElementById('open-profile-btn');
if (openProfileBtn) openProfileBtn.addEventListener('click', () => window.go('profile'));

const dossierClose = document.getElementById('dossier-modal-close');
if (dossierClose) dossierClose.addEventListener('click', closeDossierModal);
const dossierCancel = document.getElementById('dossier-modal-cancel');
if (dossierCancel) dossierCancel.addEventListener('click', closeDossierModal);
const dossierModal = document.getElementById('dossier-modal');
if (dossierModal) {
  dossierModal.addEventListener('click', e => {
    if (e.target.id === 'dossier-modal') closeDossierModal();
  });
}
const dossierForm = document.getElementById('dossier-modal-form');
if (dossierForm) {
  dossierForm.addEventListener('submit', async e => {
    e.preventDefault();
    const alertEl = document.getElementById('dossier-modal-alert');
    alertEl.hidden = true;
    const raw = Object.fromEntries(new FormData(dossierForm));
    const userId = raw.userId;
    delete raw.userId;
    try {
      await withLoader('Mise à jour du dossier…', 'École HA · Dossier officiel MEQ', async () => {
        await api(`/api/users/${encodeURIComponent(userId)}/profile`, {
          method: 'PATCH',
          body: JSON.stringify(raw)
        });
        closeDossierModal();
        await loadData();
      });
      toast('Dossier officiel mis à jour');
    } catch (err) {
      alertEl.textContent = err.message || 'Impossible de mettre à jour le dossier.';
      alertEl.hidden = false;
    }
  });
}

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

const filePreviewClose = document.getElementById('file-preview-close');
if (filePreviewClose) filePreviewClose.addEventListener('click', closeFilePreviewModal);
const filePreviewDownload = document.getElementById('file-preview-download');
if (filePreviewDownload) {
  filePreviewDownload.addEventListener('click', () => {
    if (state.previewFileMeta) {
      downloadRealFile(state.previewFileMeta.fileId, state.previewFileMeta.fileName);
    }
  });
}
const filePreviewModal = document.getElementById('file-preview-modal');
if (filePreviewModal) {
  filePreviewModal.addEventListener('click', e => {
    if (e.target.id === 'file-preview-modal') closeFilePreviewModal();
  });
}

document.addEventListener('click', async e => {
  const dlBtn = e.target.closest('[data-file-dl]');
  if (dlBtn) {
    e.preventDefault();
    downloadRealFile(Number(dlBtn.dataset.fileDl), dlBtn.dataset.fileName || 'document');
    return;
  }
  const pvBtn = e.target.closest('[data-file-preview]');
  if (pvBtn) {
    e.preventDefault();
    previewRealFile(
      Number(pvBtn.dataset.filePreview),
      pvBtn.dataset.fileName || 'document',
      pvBtn.dataset.fileMime || '',
      pvBtn.dataset.fileSize || ''
    );
    return;
  }
  const rmPendingBtn = e.target.closest('[data-rm-pending]');
  if (rmPendingBtn) {
    const key = rmPendingBtn.dataset.rmPending;
    const idx = Number(rmPendingBtn.dataset.rmIdx);
    const arr = Array.isArray(state[key]) ? state[key] : null;
    if (arr && Number.isInteger(idx) && arr[idx]) {
      const removed = arr.splice(idx, 1)[0];
      if (removed && removed.fileId) {
        api(`/api/files/${Number(removed.fileId)}`, { method: 'DELETE' }).catch(() => {});
      }
      render();
    }
    return;
  }
  const rmAnnKeepBtn = e.target.closest('[data-rm-ann-keep]');
  if (rmAnnKeepBtn) {
    const fid = Number(rmAnnKeepBtn.dataset.rmAnnKeep);
    if (Array.isArray(state.annEditKeepIds)) {
      state.annEditKeepIds = state.annEditKeepIds.filter(x => x !== fid);
      render();
    }
    return;
  }
  const clearAssignFileBtn = e.target.closest('[data-clear-assign-file]');
  if (clearAssignFileBtn) {
    if (state.assignPendingFile && state.assignPendingFile.fileId) {
      api(`/api/files/${Number(state.assignPendingFile.fileId)}`, { method: 'DELETE' }).catch(() => {});
    }
    state.assignPendingFile = null;
    render();
    return;
  }
  const clearResFileBtn = e.target.closest('[data-clear-res-file]');
  if (clearResFileBtn) {
    if (state.resPendingFile && state.resPendingFile.fileId) {
      api(`/api/files/${Number(state.resPendingFile.fileId)}`, { method: 'DELETE' }).catch(() => {});
    }
    state.resPendingFile = null;
    render();
    return;
  }
  const clearResEditFileBtn = e.target.closest('[data-clear-res-edit-file]');
  if (clearResEditFileBtn) {
    if (state.resEditPendingFile && state.resEditPendingFile.fileId) {
      api(`/api/files/${Number(state.resEditPendingFile.fileId)}`, { method: 'DELETE' }).catch(() => {});
    }
    state.resEditPendingFile = null;
    render();
    return;
  }
  const rmSubBtn = e.target.closest('[data-rm-submission]');
  if (rmSubBtn) {
    const assignId = Number(rmSubBtn.dataset.rmSubmission);
    try {
      await withLoader('Suppression du fichier remis…', 'École HA · Devoirs & Travaux', async () => {
        await api(`/api/assignments/${assignId}/submission`, { method: 'DELETE' });
        await loadData();
      }, 200);
      toast('Fichier remis retiré');
    } catch (err) {
      toast(err.message || 'Erreur lors du retrait', true);
    }
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('file-preview-modal');
    if (modal && !modal.hidden) closeFilePreviewModal();
  }
});

document.querySelectorAll('[data-open-portal]').forEach(btn => {
  btn.addEventListener('click', () => {
    showAuthScreen();
  });
});

const backToLandingBtn = document.getElementById('back-to-landing-btn');
if (backToLandingBtn) {
  backToLandingBtn.addEventListener('click', () => {
    showLandingScreen();
  });
}

document.querySelectorAll('#landing-screen a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const id = link.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

showLandingScreen();