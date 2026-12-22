const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const sessions = new Map();

app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Utilitaires sécurité & validation ---

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function safeEqualText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function getEnvDirectorPassword() {
  const val = process.env.DIRECTOR_PASSWORD;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : '';
}

function cleanStr(val, max = 500) {
  return String(val ?? '').trim().slice(0, max);
}

function cleanSafeUrl(val, max = 300) {
  const s = cleanStr(val, max);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function cleanNum(val, min = 0, max = 100, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n * 10) / 10));
}

function parseWeight(weight) {
  if (typeof weight === 'number' && Number.isFinite(weight)) return Math.max(0, Math.min(100, weight));
  const m = String(weight ?? '').replace(',', '.').match(/(\d+(\.\d+)?)/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : 10;
}

function initialsOf(name) {
  return cleanStr(name, 80)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || 'HA';
}

function nowStamp() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function invalidateUserSessions(userId, keepToken = null) {
  for (const [token, session] of sessions.entries()) {
    if (session.userId === userId && token !== keepToken) {
      sessions.delete(token);
    }
  }
}

function roleLabelFor(user) {
  if (!user) return '';
  if (user.role === 'directeur') return 'Directeur — École HA';
  if (user.role === 'enseignant') return `Enseignant · ${user.subject || user.title || 'École HA'}`;
  return `Élève · ${user.grade || 'École HA'}`;
}

function sanitizeUser(u) {
  const defaultTitle = u.role === 'directeur'
    ? 'Directeur de l’école'
    : (u.role === 'enseignant' ? `Enseignant — ${u.subject || ''}`.trim() : 'Élève');
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    title: u.title || defaultTitle,
    subject: u.subject || '',
    grade: u.grade || '',
    cycle: u.cycle || '',
    homeroom: u.homeroom || '',
    tutor: u.tutor || '',
    code: u.code || '',
    initials: u.initials || initialsOf(u.name),
    hasPassword: Boolean(u.passwordHash)
  };
}

function computeMention(avg) {
  if (avg === null || avg === undefined || !Number.isFinite(Number(avg))) return 'En attente de notes';
  if (avg >= 90) return 'Félicitations du conseil';
  if (avg >= 85) return 'Tableau d’honneur';
  if (avg >= 75) return 'Mention très bien';
  if (avg >= 65) return 'En progression';
  return 'Suivi pédagogique recommandé';
}

function recalcSubjectAvg(subjectObj) {
  const items = Array.isArray(subjectObj.items) ? subjectObj.items : [];
  let weightedSum = 0;
  let weightTotal = 0;
  let fallbackSum = 0;
  let fallbackCount = 0;
  for (const it of items) {
    if (it.score === null || it.score === undefined || it.score === '') continue;
    const score = Number(it.score);
    if (!Number.isFinite(score)) continue;
    fallbackSum += score;
    fallbackCount += 1;
    const w = parseWeight(it.weight);
    if (w > 0) {
      weightedSum += score * w;
      weightTotal += w;
    }
  }
  if (fallbackCount === 0) {
    subjectObj.avg = null;
    return null;
  }
  const avg = weightTotal > 0
    ? Math.round((weightedSum / weightTotal) * 10) / 10
    : Math.round((fallbackSum / fallbackCount) * 10) / 10;
  subjectObj.avg = Math.max(0, Math.min(100, Math.round(avg)));
  return subjectObj.avg;
}

function overallAvgOf(grades = []) {
  const scored = grades.map(g => g.avg).filter(v => v !== null && v !== undefined && Number.isFinite(Number(v)));
  if (!scored.length) return null;
  return Math.round(scored.reduce((s, v) => s + Number(v), 0) / scored.length);
}

function recomputeClassStats(db, subjectName) {
  const studentUsers = db.users.filter(u => u.role === 'eleve');
  const avgs = [];
  for (const u of studentUsers) {
    const sd = db.studentData[u.id];
    if (!sd || !Array.isArray(sd.grades)) continue;
    const subj = sd.grades.find(g => g.subject === subjectName);
    if (!subj) continue;
    const avg = recalcSubjectAvg(subj);
    if (avg !== null) avgs.push({ userId: u.id, avg });
    if (sd.reportMeta) {
      sd.reportMeta.mention = computeMention(overallAvgOf(sd.grades));
    }
  }
  const values = avgs.map(x => x.avg);
  const classAvg = values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null;
  const classMin = values.length ? Math.min(...values) : null;
  const classMax = values.length ? Math.max(...values) : null;

  const sortedDesc = [...avgs].sort((a, b) => b.avg - a.avg);
  for (const u of studentUsers) {
    const sd = db.studentData[u.id];
    if (!sd || !Array.isArray(sd.grades)) continue;
    const subj = sd.grades.find(g => g.subject === subjectName);
    if (!subj) continue;
    subj.classAvg = classAvg;
    subj.classMin = classMin;
    subj.classMax = classMax;
    const rankIdx = sortedDesc.findIndex(x => x.userId === u.id);
    subj.rankLabel = rankIdx !== -1 ? `${rankIdx + 1} / ${sortedDesc.length}` : '—';
  }
}

// --- Données par défaut (École HA) ---

const DEFAULT_SCHEDULE = [
  { day: 'Lun', period: 'P1', time: '08:15 – 09:30', subject: 'Mathématiques SN', room: '204', teacher: 'M. Gagnon' },
  { day: 'Lun', period: 'P2', time: '09:45 – 11:00', subject: 'Français', room: '112', teacher: 'Mme Bouchard' },
  { day: 'Lun', period: 'P3', time: '12:15 – 13:30', subject: 'Sciences & Tech.', room: 'Labo 305', teacher: 'Mme Lavoie' },
  { day: 'Lun', period: 'P4', time: '13:45 – 15:00', subject: 'Histoire du Québec', room: '218', teacher: 'M. Roy' },
  { day: 'Mar', period: 'P1', time: '08:15 – 09:30', subject: 'Anglais enrichi', room: '109', teacher: 'Mme Patel' },
  { day: 'Mar', period: 'P2', time: '09:45 – 11:00', subject: 'Éducation physique', room: 'Gymnase B', teacher: 'M. Fortin' },
  { day: 'Mar', period: 'P3', time: '12:15 – 13:30', subject: 'Mathématiques SN', room: '204', teacher: 'M. Gagnon' },
  { day: 'Mar', period: 'P4', time: '13:45 – 15:00', subject: 'Arts plastiques', room: 'Atelier 14', teacher: 'Mme Pelletier' },
  { day: 'Mer', period: 'P1', time: '08:15 – 09:30', subject: 'Français', room: '112', teacher: 'Mme Bouchard' },
  { day: 'Mer', period: 'P2', time: '09:45 – 11:00', subject: 'Histoire du Québec', room: '218', teacher: 'M. Roy' },
  { day: 'Mer', period: 'P3', time: '12:15 – 13:30', subject: 'Sciences & Tech.', room: 'Labo 305', teacher: 'Mme Lavoie' },
  { day: 'Mer', period: 'P4', time: '13:45 – 15:00', subject: 'Éthique et culture', room: '201', teacher: 'M. Bélanger' },
  { day: 'Jeu', period: 'P1', time: '08:15 – 09:30', subject: 'Mathématiques SN', room: '204', teacher: 'M. Gagnon' },
  { day: 'Jeu', period: 'P2', time: '09:45 – 11:00', subject: 'Anglais enrichi', room: '109', teacher: 'Mme Patel' },
  { day: 'Jeu', period: 'P3', time: '12:15 – 13:30', subject: 'Français', room: '112', teacher: 'Mme Bouchard' },
  { day: 'Jeu', period: 'P4', time: '13:45 – 15:00', subject: 'Sciences & Tech.', room: 'Labo 305', teacher: 'Mme Lavoie' },
  { day: 'Ven', period: 'P1', time: '08:15 – 09:30', subject: 'Histoire du Québec', room: '218', teacher: 'M. Roy' },
  { day: 'Ven', period: 'P2', time: '09:45 – 11:00', subject: 'Mathématiques SN', room: '204', teacher: 'M. Gagnon' },
  { day: 'Ven', period: 'P3', time: '12:15 – 13:30', subject: 'Anglais enrichi', room: '109', teacher: 'Mme Patel' },
  { day: 'Ven', period: 'P4', time: '13:45 – 15:00', subject: 'Projet personnel', room: 'Biblio', teacher: 'M. Gagnon' }
];

const DEFAULT_STAFF = [
  { id: 'u-dir', name: 'Marc-Antoine Pelletier', role: 'directeur', title: 'Directeur — École HA', email: 'directeur@ecoleha.qc.ca' },
  { id: 'staff-gagnon', name: 'M. Marc Gagnon', role: 'enseignant', title: 'Mathématiques SN', email: 'm.gagnon@ecoleha.qc.ca' },
  { id: 'staff-bouchard', name: 'Mme Sophie Bouchard', role: 'enseignant', title: 'Français', email: 's.bouchard@ecoleha.qc.ca' },
  { id: 'staff-lavoie', name: 'Mme Julie Lavoie', role: 'enseignant', title: 'Sciences & Tech.', email: 'j.lavoie@ecoleha.qc.ca' },
  { id: 'staff-roy', name: 'M. François Roy', role: 'enseignant', title: 'Histoire du Québec', email: 'f.roy@ecoleha.qc.ca' },
  { id: 'staff-patel', name: 'Mme Ananya Patel', role: 'enseignant', title: 'Anglais enrichi', email: 'a.patel@ecoleha.qc.ca' }
];

const DEFAULT_TEACHER_USERS = [
  {
    id: 'staff-gagnon',
    email: 'm.gagnon@ecoleha.qc.ca',
    name: 'M. Marc Gagnon',
    role: 'enseignant',
    title: 'Enseignant — Mathématiques SN',
    subject: 'Mathématiques SN',
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom: 'Local 204',
    tutor: 'Tuteur Gr. 402',
    code: 'ENS-MG1',
    initials: 'MG',
    passwordHash: null
  },
  {
    id: 'staff-bouchard',
    email: 's.bouchard@ecoleha.qc.ca',
    name: 'Mme Sophie Bouchard',
    role: 'enseignant',
    title: 'Enseignante — Français',
    subject: 'Français',
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom: 'Local 112',
    tutor: 'Tutrice Gr. 401',
    code: 'ENS-SB2',
    initials: 'SB',
    passwordHash: null
  },
  {
    id: 'staff-lavoie',
    email: 'j.lavoie@ecoleha.qc.ca',
    name: 'Mme Julie Lavoie',
    role: 'enseignant',
    title: 'Enseignante — Sciences & Tech.',
    subject: 'Sciences & Tech.',
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom: 'Labo 305',
    tutor: 'Laboratoires',
    code: 'ENS-JL3',
    initials: 'JL',
    passwordHash: null
  },
  {
    id: 'staff-roy',
    email: 'f.roy@ecoleha.qc.ca',
    name: 'M. François Roy',
    role: 'enseignant',
    title: 'Enseignant — Histoire du Québec',
    subject: 'Histoire du Québec',
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom: 'Local 218',
    tutor: 'Sciences humaines',
    code: 'ENS-FR4',
    initials: 'FR',
    passwordHash: null
  },
  {
    id: 'staff-patel',
    email: 'a.patel@ecoleha.qc.ca',
    name: 'Mme Ananya Patel',
    role: 'enseignant',
    title: 'Enseignante — Anglais enrichi',
    subject: 'Anglais enrichi',
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom: 'Local 109',
    tutor: 'Langues',
    code: 'ENS-AP5',
    initials: 'AP',
    passwordHash: null
  }
];

function buildDefaultGradesTemplate(preset = 'camille') {
  const templates = {
    camille: {
      math: { avg: 88, prev: 85, rank: '5 / 28', scores: [85, 91, 87], comment: 'Raisonnement algébrique rigoureux et participation constante en classe. Excellente maîtrise des fonctions affines; poursuivre les exercices de factorisation complexe.' },
      fr: { avg: 91, prev: 89, rank: '3 / 28', scores: [94, 89, 90], comment: 'Expression écrite fluide et vocabulaire nuancé. Camille intègre très bien ses citations et structure ses analyses avec clarté.' },
      sci: { avg: 84, prev: 80, rank: '8 / 28', scores: [82, 86], comment: 'Bonne démarche expérimentale en laboratoire. Penser à mieux justifier les sources d’erreur dans les conclusions écrites.' },
      hist: { avg: 89, prev: 87, rank: '4 / 28', scores: [88, 90], comment: 'Esprit de synthèse remarquable dans l’analyse de sources historiques. Très bonne mise en contexte des repères temporels.' },
      ang: { avg: 93, prev: 91, rank: '2 / 28', scores: [95, 91], comment: 'Aisance exceptionnelle à l’oral comme à l’écrit. Continue d’enrichir les connecteurs logiques dans tes essais argumentatifs.' }
    },
    lucas: {
      math: { avg: 72, prev: 68, rank: '19 / 28', scores: [69, 76, 70], comment: 'Belle progression depuis l’étape 1 grâce à la récupération. Bien revoir les lois des exposants et la méthode de complétion du carré.' },
      fr: { avg: 75, prev: 74, rank: '16 / 28', scores: [78, 72, 76], comment: 'Idées pertinentes dans les productions écrites. Un effort supplémentaire en révision grammaticale fera rapidement monter la moyenne.' },
      sci: { avg: 70, prev: 73, rank: '21 / 28', scores: [68, 72], comment: 'Intérêt marqué lors des manipulations pratiques. Revoir les calculs de tension et de résistance avant l’examen de synthèse.' },
      hist: { avg: 77, prev: 72, rank: '14 / 28', scores: [74, 80], comment: 'Nette amélioration sur la dernière évaluation. La chronologie est solide, continuer à approfondir les liens de causalité.' },
      ang: { avg: 78, prev: 75, rank: '13 / 28', scores: [80, 76], comment: 'Bonne compréhension globale des textes et participation active. Travail régulier recommandé sur la fluidité à l’oral.' }
    },
    sarah: {
      math: { avg: 95, prev: 93, rank: '1 / 28', scores: [94, 96, 95], comment: 'Maîtrise remarquable des concepts avancés. Sarah explique volontiers ses stratégies à ses pairs et fait preuve d’autonomie exemplaire.' },
      fr: { avg: 94, prev: 92, rank: '1 / 28', scores: [95, 93, 94], comment: 'Plume mature, argumentation structurée et grande finesse d’interprétation littéraire.' },
      sci: { avg: 91, prev: 89, rank: '2 / 28', scores: [90, 92], comment: 'Rapports de laboratoire exemplaires : précision des mesures, schémas normalisés impeccables et analyse critique rigoureuse.' },
      hist: { avg: 92, prev: 90, rank: '2 / 28', scores: [91, 93], comment: 'Excellente capacité à croiser plusieurs documents d’époque et à défendre une thèse historique nuancée.' },
      ang: { avg: 95, prev: 94, rank: '1 / 28', scores: [96, 94], comment: 'Outstanding academic writing and persuasive speaking. Ready for enrichment debates next term.' }
    }
  };
  const p = templates[preset] || templates.camille;
  return [
    {
      code: 'MAT-402',
      subject: 'Mathématiques SN',
      teacher: 'M. Gagnon',
      teacherEmail: 'm.gagnon@ecoleha.qc.ca',
      credits: '6 unités',
      weightTerm: '20%',
      avg: p.math.avg,
      prevAvg: p.math.prev,
      classAvg: 79,
      classMin: 58,
      classMax: 96,
      rankLabel: p.math.rank,
      comment: p.math.comment,
      competencies: [
        { name: 'Résoudre une situation-problème', weight: '30%', score: Math.min(100, p.math.avg + 1) },
        { name: 'Déployer un raisonnement mathématique', weight: '70%', score: Math.max(0, p.math.avg - 1) }
      ],
      items: [
        { id: 101, title: 'Mini-test algèbre', date: '2026-11-04', score: p.math.scores[0], weight: '10%', type: 'Évaluation formative', teacherNote: 'Bonnes étapes de résolution; vérifier les signes lors du développement.' },
        { id: 102, title: 'Examen fonction affine', date: '2026-11-22', score: p.math.scores[1], weight: '25%', type: 'Examen', teacherNote: 'Graphiques soignés et excellente interprétation des paramètres.' },
        { id: 103, title: 'Devoir noté #3 — Factorisation', date: '2026-12-08', score: p.math.scores[2], weight: '15%', type: 'Devoir noté', teacherNote: 'Démarche claire sur l’ensemble des numéros demandés.' }
      ]
    },
    {
      code: 'FRA-402',
      subject: 'Français',
      teacher: 'Mme Bouchard',
      teacherEmail: 's.bouchard@ecoleha.qc.ca',
      credits: '6 unités',
      weightTerm: '20%',
      avg: p.fr.avg,
      prevAvg: p.fr.prev,
      classAvg: 82,
      classMin: 61,
      classMax: 95,
      rankLabel: p.fr.rank,
      comment: p.fr.comment,
      competencies: [
        { name: 'Lire et apprécier des textes variés', weight: '40%', score: Math.min(100, p.fr.avg + 2) },
        { name: 'Écrire des textes variés', weight: '40%', score: Math.max(0, p.fr.avg - 2) },
        { name: 'Communiquer oralement', weight: '20%', score: p.fr.avg }
      ],
      items: [
        { id: 201, title: 'Compréhension de lecture', date: '2026-11-10', score: p.fr.scores[0], weight: '20%', type: 'Analyse', teacherNote: 'Inférences justes et références précises au roman.' },
        { id: 202, title: 'Production écrite #1', date: '2026-11-28', score: p.fr.scores[1], weight: '25%', type: 'Production écrite', teacherNote: 'Structure cohérente; soigner la ponctuation des citations.' },
        { id: 203, title: 'Exposé oral', date: '2026-12-11', score: p.fr.scores[2], weight: '15%', type: 'Oral', teacherNote: 'Voix posée, bon rythme et contact visuel constant.' }
      ]
    },
    {
      code: 'SCT-404',
      subject: 'Sciences & Tech.',
      teacher: 'Mme Lavoie',
      teacherEmail: 'j.lavoie@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: p.sci.avg,
      prevAvg: p.sci.prev,
      classAvg: 77,
      classMin: 55,
      classMax: 94,
      rankLabel: p.sci.rank,
      comment: p.sci.comment,
      competencies: [
        { name: 'Chercher des réponses (labo)', weight: '40%', score: Math.max(0, p.sci.avg - 1) },
        { name: 'Mettre à profit ses connaissances', weight: '60%', score: Math.min(100, p.sci.avg + 1) }
      ],
      items: [
        { id: 301, title: 'Labo concentration', date: '2026-11-12', score: p.sci.scores[0], weight: '15%', type: 'Laboratoire', teacherNote: 'Protocole respecté et tableau de données complet.' },
        { id: 302, title: 'Examen électricité', date: '2026-12-02', score: p.sci.scores[1], weight: '30%', type: 'Examen', teacherNote: 'Bonne application de la loi d’Ohm dans les circuits mixtes.' }
      ]
    },
    {
      code: 'HST-404',
      subject: 'Histoire du Québec',
      teacher: 'M. Roy',
      teacherEmail: 'f.roy@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: p.hist.avg,
      prevAvg: p.hist.prev,
      classAvg: 81,
      classMin: 60,
      classMax: 94,
      rankLabel: p.hist.rank,
      comment: p.hist.comment,
      competencies: [
        { name: 'Caractériser une période', weight: '50%', score: p.hist.avg },
        { name: 'Interpréter une réalité sociale', weight: '50%', score: Math.min(100, p.hist.avg + 1) }
      ],
      items: [
        { id: 401, title: 'Analyse de sources', date: '2026-11-18', score: p.hist.scores[0], weight: '20%', type: 'Analyse', teacherNote: 'Bonne distinction entre point de vue politique et contexte social.' },
        { id: 402, title: 'Examen 1840–1945', date: '2026-12-05', score: p.hist.scores[1], weight: '25%', type: 'Examen', teacherNote: 'Réponses argumentées et repères historiques maîtrisés.' }
      ]
    },
    {
      code: 'ANG-404',
      subject: 'Anglais enrichi',
      teacher: 'Mme Patel',
      teacherEmail: 'a.patel@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: p.ang.avg,
      prevAvg: p.ang.prev,
      classAvg: 85,
      classMin: 66,
      classMax: 97,
      rankLabel: p.ang.rank,
      comment: p.ang.comment,
      competencies: [
        { name: 'Interacts orally in English', weight: '40%', score: Math.min(100, p.ang.avg + 1) },
        { name: 'Reinvests understanding & writes', weight: '60%', score: Math.max(0, p.ang.avg - 1) }
      ],
      items: [
        { id: 501, title: 'Listening assessment', date: '2026-11-15', score: p.ang.scores[0], weight: '20%', type: 'Compréhension', teacherNote: 'Strong grasp of nuance and implicit arguments.' },
        { id: 502, title: 'Essay draft review', date: '2026-12-04', score: p.ang.scores[1], weight: '20%', type: 'Production écrite', teacherNote: 'Well-structured thesis; refine transition connectors.' }
      ]
    }
  ];
}

function buildBlankGradesTemplate() {
  return [
    {
      code: 'MAT-401',
      subject: 'Mathématiques SN',
      teacher: 'M. Gagnon',
      teacherEmail: 'm.gagnon@ecoleha.qc.ca',
      credits: '6 unités',
      weightTerm: '20%',
      avg: null,
      prevAvg: null,
      classAvg: null,
      classMin: null,
      classMax: null,
      rankLabel: '—',
      comment: '',
      competencies: [
        { name: 'Résoudre une situation-problème', weight: '30%', score: null },
        { name: 'Déployer un raisonnement mathématique', weight: '70%', score: null }
      ],
      items: []
    },
    {
      code: 'FRA-401',
      subject: 'Français',
      teacher: 'Mme Bouchard',
      teacherEmail: 's.bouchard@ecoleha.qc.ca',
      credits: '6 unités',
      weightTerm: '20%',
      avg: null,
      prevAvg: null,
      classAvg: null,
      classMin: null,
      classMax: null,
      rankLabel: '—',
      comment: '',
      competencies: [
        { name: 'Lire et apprécier des textes variés', weight: '40%', score: null },
        { name: 'Écrire des textes variés', weight: '40%', score: null },
        { name: 'Communiquer oralement', weight: '20%', score: null }
      ],
      items: []
    },
    {
      code: 'SCT-401',
      subject: 'Sciences & Tech.',
      teacher: 'Mme Lavoie',
      teacherEmail: 'j.lavoie@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: null,
      prevAvg: null,
      classAvg: null,
      classMin: null,
      classMax: null,
      rankLabel: '—',
      comment: '',
      competencies: [
        { name: 'Chercher des réponses (labo)', weight: '40%', score: null },
        { name: 'Mettre à profit ses connaissances', weight: '60%', score: null }
      ],
      items: []
    },
    {
      code: 'HST-401',
      subject: 'Histoire du Québec',
      teacher: 'M. Roy',
      teacherEmail: 'f.roy@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: null,
      prevAvg: null,
      classAvg: null,
      classMin: null,
      classMax: null,
      rankLabel: '—',
      comment: '',
      competencies: [
        { name: 'Caractériser une période', weight: '50%', score: null },
        { name: 'Interpréter une réalité sociale', weight: '50%', score: null }
      ],
      items: []
    },
    {
      code: 'ANG-401',
      subject: 'Anglais enrichi',
      teacher: 'Mme Patel',
      teacherEmail: 'a.patel@ecoleha.qc.ca',
      credits: '4 unités',
      weightTerm: '20%',
      avg: null,
      prevAvg: null,
      classAvg: null,
      classMin: null,
      classMax: null,
      rankLabel: '—',
      comment: '',
      competencies: [
        { name: 'Interacts orally in English', weight: '40%', score: null },
        { name: 'Reinvests understanding & writes', weight: '60%', score: null }
      ],
      items: []
    }
  ];
}

const DEFAULT_CLASS_401_STUDENTS = [
  { id: 'u-camille', name: 'Camille Tremblay', email: 'camille.tremblay@ecoleha.qc.ca', code: '401-01', initials: 'CT' },
  { id: 'u-lucas', name: 'Lucas Gauthier', email: 'lucas.gauthier@ecoleha.qc.ca', code: '401-02', initials: 'LG' },
  { id: 'u-sarah', name: 'Sarah Benali', email: 'sarah.benali@ecoleha.qc.ca', code: '401-03', initials: 'SB' },
  { id: 'u-401-04', name: 'Antoine Bouchard', email: 'antoine.bouchard@ecoleha.qc.ca', code: '401-04', initials: 'AB' },
  { id: 'u-401-05', name: 'Léa Pelletier', email: 'lea.pelletier@ecoleha.qc.ca', code: '401-05', initials: 'LP' },
  { id: 'u-401-06', name: 'Félix Fortin', email: 'felix.fortin@ecoleha.qc.ca', code: '401-06', initials: 'FF' },
  { id: 'u-401-07', name: 'Chloé Morin', email: 'chloe.morin@ecoleha.qc.ca', code: '401-07', initials: 'CM' },
  { id: 'u-401-08', name: 'Gabriel Côté', email: 'gabriel.cote@ecoleha.qc.ca', code: '401-08', initials: 'GC' },
  { id: 'u-401-09', name: 'Jade Lavoie', email: 'jade.lavoie@ecoleha.qc.ca', code: '401-09', initials: 'JL' },
  { id: 'u-401-10', name: 'Raphaël Gagné', email: 'raphael.gagne@ecoleha.qc.ca', code: '401-10', initials: 'RG' },
  { id: 'u-401-11', name: 'Zoé Bélanger', email: 'zoe.belanger@ecoleha.qc.ca', code: '401-11', initials: 'ZB' },
  { id: 'u-401-12', name: 'Nathan Lefebvre', email: 'nathan.lefebvre@ecoleha.qc.ca', code: '401-12', initials: 'NL' },
  { id: 'u-401-13', name: 'Emma Girard', email: 'emma.girard@ecoleha.qc.ca', code: '401-13', initials: 'EG' },
  { id: 'u-401-14', name: 'Olivier Poirier', email: 'olivier.poirier@ecoleha.qc.ca', code: '401-14', initials: 'OP' },
  { id: 'u-401-15', name: 'Florence Ouellet', email: 'florence.ouellet@ecoleha.qc.ca', code: '401-15', initials: 'FO' },
  { id: 'u-401-16', name: 'Thomas Bergeron', email: 'thomas.bergeron@ecoleha.qc.ca', code: '401-16', initials: 'TB' },
  { id: 'u-401-17', name: 'Maya Deschamps', email: 'maya.deschamps@ecoleha.qc.ca', code: '401-17', initials: 'MD' },
  { id: 'u-401-18', name: 'Samuel Richard', email: 'samuel.richard@ecoleha.qc.ca', code: '401-18', initials: 'SR' },
  { id: 'u-401-19', name: 'Rosalie Arsenault', email: 'rosalie.arsenault@ecoleha.qc.ca', code: '401-19', initials: 'RA' },
  { id: 'u-401-20', name: 'Mathis Lemieux', email: 'mathis.lemieux@ecoleha.qc.ca', code: '401-20', initials: 'ML' }
];

function makeClass401User(s) {
  return {
    id: s.id,
    email: s.email,
    name: s.name,
    role: 'eleve',
    title: 'Élève',
    grade: 'Secondaire 4 — Groupe 401',
    cycle: '2e cycle',
    homeroom: 'Local 204',
    tutor: 'Mme Sophie Bouchard',
    code: s.code,
    initials: s.initials,
    passwordHash: null
  };
}

function makeBlankStudentRecord(term = 'Étape 2 · 2026–2027') {
  return {
    grades: buildBlankGradesTemplate(),
    reportMeta: {
      term,
      mention: 'En attente de notes',
      directorComment: '',
      promotionNote: 'Parcours régulier — Aucune évaluation saisie pour le moment.',
      updatedAt: todayDate()
    },
    attendance: []
  };
}

function createFreshGradesForNewStudent() {
  return buildBlankGradesTemplate();
}

function buildDefaultDb() {
  const users = [
    {
      id: 'u-dir',
      email: 'directeur@ecoleha.qc.ca',
      name: 'Marc-Antoine Pelletier',
      role: 'directeur',
      title: 'Directeur de l’école',
      grade: 'Direction générale',
      cycle: 'Administration',
      homeroom: 'Bureau 100',
      tutor: 'Direction',
      code: 'DIR-001',
      initials: 'MP',
      passwordHash: null
    },
    ...DEFAULT_CLASS_401_STUDENTS.map(makeClass401User),
    ...DEFAULT_TEACHER_USERS.map(t => ({ ...t }))
  ];

  const studentData = {};
  for (const s of DEFAULT_CLASS_401_STUDENTS) {
    studentData[s.id] = makeBlankStudentRecord('Étape 2 · 2026–2027');
  }

  const messages = [
    {
      id: 1,
      fromId: 'staff-bouchard',
      from: 'Mme Sophie Bouchard',
      fromRole: 'Enseignant · Français',
      fromEmail: 's.bouchard@ecoleha.qc.ca',
      toId: 'u-camille',
      to: 'Camille Tremblay',
      toRole: 'Élève · Gr. 402',
      subject: 'Consignes pour l’analyse littéraire — Chapitre 4',
      category: 'Académique',
      priority: 'Haute',
      status: 'open',
      date: '2026-12-18 14:20',
      reference: { type: 'assignment', label: 'Devoir : Analyse littéraire — Chapitre 4 (22 déc.)' },
      attachments: [
        { name: 'grille_evaluation_ch4.pdf', size: '420 Ko', kind: 'PDF' }
      ],
      body: 'Bonjour Camille,\n\nN’oublie pas d’ajouter deux citations exactes tirées du chapitre 4 dans ton développement et de vérifier la mise en page des références avant mardi matin.\n\nJe reste disponible à la pause de midi si tu souhaites faire valider ton plan d’introduction.',
      readBy: ['staff-bouchard'],
      starredBy: ['u-camille'],
      archivedBy: [],
      replies: [
        {
          id: 101,
          fromId: 'u-camille',
          from: 'Camille Tremblay',
          fromRole: 'Élève · Gr. 402',
          date: '2026-12-18 16:05',
          body: 'Merci beaucoup Mme Bouchard ! J’ai déjà intégré mes deux citations et je vais relire ma conclusion ce soir avant le dépôt.'
        }
      ]
    },
    {
      id: 2,
      fromId: 'staff-gagnon',
      from: 'M. Marc Gagnon',
      fromRole: 'Enseignant · Mathématiques SN',
      fromEmail: 'm.gagnon@ecoleha.qc.ca',
      toId: 'u-camille',
      to: 'Camille Tremblay',
      toRole: 'Élève · Gr. 402',
      subject: 'Récupération avant l’examen de janvier',
      category: 'Rappel',
      priority: 'Normale',
      status: 'pending',
      date: '2026-12-17 09:45',
      reference: { type: 'event', label: 'Agenda : Récupération Mathématiques SN — 21 déc. 12:00' },
      attachments: [],
      body: 'Bonjour,\n\nUne séance de récupération aura lieu lundi midi au local 204 pour réviser la factorisation, la forme canonique et le sommet de la parabole. Apporte ton cahier d’exercices et tes questions ciblées.',
      readBy: ['staff-gagnon'],
      starredBy: [],
      archivedBy: [],
      replies: []
    },
    {
      id: 3,
      fromId: 'u-dir',
      from: 'Marc-Antoine Pelletier',
      fromRole: 'Directeur — École HA',
      fromEmail: 'directeur@ecoleha.qc.ca',
      toId: 'ALL',
      to: 'Tous les élèves Sec. 4',
      toRole: 'Diffusion générale',
      subject: 'Horaire spécial de la dernière semaine avant le congé',
      category: 'Administratif',
      priority: 'Haute',
      status: 'open',
      date: '2026-12-15 16:00',
      reference: { type: 'announcement', label: 'Communiqué : Début du congé d’hiver' },
      attachments: [
        { name: 'horaire_special_decembre.pdf', size: '185 Ko', kind: 'PDF' }
      ],
      body: 'Chers élèves,\n\nVeuillez noter que les casiers devront être entièrement vidés et nettoyés au plus tard le mercredi 23 décembre à 15 h 15. Les cours reprendront le jeudi 7 janvier 2027 selon l’horaire du jour 2.\n\nJe vous souhaite un excellent repos et de très belles fêtes.',
      readBy: ['u-dir', 'u-camille'],
      starredBy: [],
      archivedBy: [],
      replies: []
    },
    {
      id: 4,
      fromId: 'u-lucas',
      from: 'Lucas Gauthier',
      fromRole: 'Élève · Gr. 402',
      fromEmail: 'lucas.gauthier@ecoleha.qc.ca',
      toId: 'u-dir',
      to: 'Marc-Antoine Pelletier',
      toRole: 'Directeur — École HA',
      subject: 'Justification de mon retard du 14 décembre',
      category: 'Suivi',
      priority: 'Normale',
      status: 'pending',
      date: '2026-12-16 11:12',
      reference: { type: 'attendance', label: 'Assiduité : Retard (12 min) — 14 déc.' },
      attachments: [],
      body: 'Bonjour M. Pelletier,\n\nMes parents ont envoyé ce matin un courriel au secrétariat concernant le retard de lundi causé par une panne d’autobus sur la ligne 14. Pouvez-vous confirmer que la mention sera mise à jour ?',
      readBy: ['u-lucas'],
      starredBy: ['u-dir'],
      archivedBy: [],
      replies: []
    }
  ];

  return {
    school: {
      name: 'École HA',
      term: 'Étape 2 · 2026–2027',
      year: '2026–2027',
      city: 'Montréal, Québec'
    },
    users,
    staff: DEFAULT_STAFF,
    studentData,
    schedule: DEFAULT_SCHEDULE,
    events: [
      { id: 1, date: '2026-12-21', time: '12:00', title: 'Récupération Mathématiques SN', place: 'Local 204', category: 'Soutien', ownerId: null, isSchool: true },
      { id: 2, date: '2026-12-22', time: '09:45', title: 'Remise — Analyse littéraire ch. 4', place: 'Portail', category: 'Échéance', ownerId: null, isSchool: true },
      { id: 3, date: '2026-12-23', time: '15:15', title: 'Répétition club de théâtre', place: 'Auditorium', category: 'Parascolaire', ownerId: null, isSchool: true },
      { id: 4, date: '2027-01-12', time: '08:15', title: 'Examen de synthèse — Sciences', place: 'Labo 305', category: 'Examen', ownerId: null, isSchool: true }
    ],
    assignments: [
      { id: 1, title: 'Exercices fonctions quadratiques (p. 112–114)', subject: 'Mathématiques SN', due: '2026-12-21', statusByUser: { 'u-camille': 'todo', 'u-lucas': 'in_progress', 'u-sarah': 'submitted' }, priority: 'Haute', weight: '10%', details: 'Compléter les numéros 1 à 14 en détaillant toutes les étapes de factorisation.', ownerId: null, isSchool: true },
      { id: 2, title: 'Analyse littéraire — Chapitre 4', subject: 'Français', due: '2026-12-22', statusByUser: { 'u-camille': 'in_progress', 'u-lucas': 'todo', 'u-sarah': 'in_progress' }, priority: 'Haute', weight: '15%', details: '500 à 600 mots avec deux citations exactes tirées du roman et une conclusion ouverte.', ownerId: null, isSchool: true },
      { id: 3, title: 'Rapport de laboratoire : circuits électriques', subject: 'Sciences & Tech.', due: '2026-12-18', statusByUser: { 'u-camille': 'submitted', 'u-lucas': 'submitted', 'u-sarah': 'submitted' }, priority: 'Normale', weight: '20%', details: 'Inclure le tableau de mesures, le schéma normalisé et la source d’erreur principale.', ownerId: null, isSchool: true },
      { id: 4, title: 'Ligne du temps : Révolution tranquille', subject: 'Histoire du Québec', due: '2026-12-23', statusByUser: { 'u-camille': 'todo', 'u-lucas': 'todo', 'u-sarah': 'in_progress' }, priority: 'Normale', weight: '10%', details: 'Sélectionner 8 événements majeurs entre 1960 et 1970 et justifier leur impact.', ownerId: null, isSchool: true },
      { id: 5, title: 'Oral presentation draft — Climate solutions', subject: 'Anglais enrichi', due: '2026-12-28', statusByUser: { 'u-camille': 'in_progress', 'u-lucas': 'todo', 'u-sarah': 'submitted' }, priority: 'Basse', weight: '15%', details: 'Plan structuré de 3 minutes avec vocabulaire technique et supports visuels.', ownerId: null, isSchool: true }
    ],
    resources: [
      { id: 1, subject: 'Mathématiques SN', title: 'Aide-mémoire : Formule quadratique & paraboles', type: 'PDF', updatedAt: '2026-12-16', teacher: 'M. Gagnon', size: '1.4 Mo', description: 'Synthèse complète des formes générale, canonique et factorisée.' },
      { id: 2, subject: 'Mathématiques SN', title: 'Capsule vidéo : Compléter le carré pas à pas', type: 'Vidéo', updatedAt: '2026-12-14', teacher: 'M. Gagnon', size: '11 min', description: 'Démonstration guidée avec 3 exemples corrigés.' },
      { id: 3, subject: 'Français', title: 'Grille d’évaluation — Texte argumentatif', type: 'PDF', updatedAt: '2026-12-15', teacher: 'Mme Bouchard', size: '420 Ko', description: 'Critères de cohérence, citations et qualité de la langue.' },
      { id: 4, subject: 'Sciences & Tech.', title: 'Simulateur de circuits en série et parallèle', type: 'Lien', updatedAt: '2026-12-11', teacher: 'Mme Lavoie', size: 'Externe', description: 'Outil interactif pour vérifier la loi d’Ohm.' },
      { id: 5, subject: 'Histoire du Québec', title: 'Dossier documentaire : 1960–1980', type: 'PDF', updatedAt: '2026-12-10', teacher: 'M. Roy', size: '3.2 Mo', description: 'Cartes, extraits de discours et chronologie annotée.' },
      { id: 6, subject: 'Anglais enrichi', title: 'Transition words & academic connectors', type: 'Guide', updatedAt: '2026-12-09', teacher: 'Mme Patel', size: '280 Ko', description: 'Liste pratique classée par fonction argumentative.' }
    ],
    messages,
    notes: [
      { id: 1, ownerId: 'u-camille', title: 'À réviser en maths', tag: 'Examen', content: 'Formule quadratique, sommet de la parabole (h, k), axe de symétrie et discriminant b² - 4ac.', pinned: true, updatedAt: '2026-12-18' },
      { id: 2, ownerId: 'u-camille', title: 'Matériel labo sciences', tag: 'Rappel', content: 'Apporter sarrau, lunettes de sécurité et cahier quadrillé pour la séance de mardi.', pinned: false, updatedAt: '2026-12-17' },
      { id: 3, ownerId: 'u-camille', title: 'Idées d’exposé en anglais', tag: 'Projet', content: 'Énergies solaires urbaines, toits verts à Montréal, pistes cyclables quatre saisons.', pinned: false, updatedAt: '2026-12-14' },
      { id: 4, ownerId: 'u-dir', title: 'Conseil pédagogique de janvier', tag: 'Direction', content: 'Préparer le bilan d’assiduité du groupe 402 et valider les mentions du Tableau d’honneur.', pinned: true, updatedAt: '2026-12-18' }
    ],
    announcements: [
      { id: 1, date: '2026-12-18', author: 'Marc-Antoine Pelletier (Direction)', category: 'Vie scolaire', priority: 'Importante', title: 'Début du congé d’hiver', body: 'Les cours se terminent le mercredi 23 décembre à 15 h 00. La rentrée aura lieu le jeudi 7 janvier 2027 selon l’horaire du jour 2.' },
      { id: 2, date: '2026-12-16', author: 'Bibliothèque', category: 'Ressources', priority: 'Normale', title: 'Prolongation des prêts de livres', body: 'Tous les romans empruntés avant le congé sont automatiquement prolongés jusqu’au 15 janvier 2027.' }
    ],
    tests: [],
    schemaVersion: 2
  };
}

function readDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const fresh = buildDefaultDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2), 'utf8');
    return fresh;
  }
  const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  // Auto-migration si ancien schéma détecté
  if (!raw.users || !raw.studentData || !raw.school) {
    const migrated = buildDefaultDb();
    if (Array.isArray(raw.notes) && raw.notes.length) {
      migrated.notes = raw.notes.map(n => ({ ...n, ownerId: n.ownerId || 'u-camille' }));
    }
    if (Array.isArray(raw.announcements) && raw.announcements.length) {
      migrated.announcements = raw.announcements.map(a => ({ ...a, priority: a.priority || 'Normale' }));
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(migrated, null, 2), 'utf8');
    return migrated;
  }

  // Migration incrémentale non destructive : ajouter les comptes enseignants manquants
  // et les nouveaux champs de messagerie sans écraser les mots de passe existants.
  let dirty = false;
  if (!Array.isArray(raw.staff)) {
    raw.staff = [...DEFAULT_STAFF];
    dirty = true;
  }
  for (const teacher of DEFAULT_TEACHER_USERS) {
    const exists = raw.users.some(u => u.id === teacher.id || u.email.toLowerCase() === teacher.email.toLowerCase());
    if (!exists) {
      raw.users.push({ ...teacher });
      dirty = true;
    }
    const staffExists = raw.staff.some(s => s.id === teacher.id);
    if (!staffExists) {
      raw.staff.push({
        id: teacher.id,
        name: teacher.name,
        role: 'enseignant',
        title: teacher.subject,
        email: teacher.email
      });
      dirty = true;
    }
  }
  if (Array.isArray(raw.messages)) {
    for (const m of raw.messages) {
      if (!m.status) {
        m.status = m.id === 2 || m.id === 4 ? 'pending' : 'open';
        dirty = true;
      }
      if (!Array.isArray(m.attachments)) {
        if (m.id === 1) {
          m.attachments = [{ name: 'grille_evaluation_ch4.pdf', size: '420 Ko', kind: 'PDF' }];
        } else if (m.id === 3) {
          m.attachments = [{ name: 'horaire_special_decembre.pdf', size: '185 Ko', kind: 'PDF' }];
        } else {
          m.attachments = [];
        }
        dirty = true;
      }
    }
  }

  // Migration unique v2 : classe type de 20 élèves Secondaire 4 — Groupe 401
  // avec tous les tests/examens vidés (vierge), en conservant les mots de passe existants.
  if (raw.schemaVersion !== 2) {
    const term = (raw.school && raw.school.term) || 'Étape 2 · 2026–2027';
    for (const s of DEFAULT_CLASS_401_STUDENTS) {
      const existing = raw.users.find(u => u.id === s.id || u.email.toLowerCase() === s.email.toLowerCase());
      if (existing) {
        existing.grade = 'Secondaire 4 — Groupe 401';
        existing.homeroom = 'Local 204';
        existing.tutor = 'Mme Sophie Bouchard';
        existing.code = s.code;
        existing.initials = s.initials;
      } else {
        raw.users.push(makeClass401User(s));
      }
    }
    raw.tests = [];
    raw.studentData = raw.studentData || {};
    for (const u of raw.users.filter(x => x.role === 'eleve')) {
      const prevAttendance = raw.studentData[u.id] && Array.isArray(raw.studentData[u.id].attendance)
        ? raw.studentData[u.id].attendance
        : [];
      raw.studentData[u.id] = {
        ...makeBlankStudentRecord(term),
        attendance: prevAttendance
      };
    }
    raw.schemaVersion = 2;
    dirty = true;
  }

  if (!Array.isArray(raw.tests)) {
    raw.tests = [];
    dirty = true;
  }

  if (dirty) {
    fs.writeFileSync(DB_FILE, JSON.stringify(raw, null, 2), 'utf8');
  }
  return raw;
}

function writeDb(data) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// --- Middlewares d'authentification & permissions ---

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'Authentification requise.' });
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessions.delete(token);
    return res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
  }
  const db = readDb();
  const user = db.users.find(u => u.id === session.userId);
  if (!user) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Compte introuvable.' });
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentification requise.' });
    if (req.user.role !== role) {
      return res.status(403).json({
        error: role === 'directeur'
          ? 'Accès refusé : cette action est réservée au compte directeur.'
          : 'Accès refusé.'
      });
    }
    next();
  };
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentification requise.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Accès refusé : permissions insuffisantes pour cette action.'
      });
    }
    next();
  };
}

function canEditSubject(user, subjectName) {
  if (!user) return false;
  if (user.role === 'directeur') return true;
  if (user.role === 'enseignant') {
    return Boolean(user.subject) && user.subject.toLowerCase() === String(subjectName || '').toLowerCase();
  }
  return false;
}

function canAccessMessage(msg, user) {
  if (!msg || !user) return false;
  if (user.role === 'directeur') return true;
  return (
    msg.fromId === user.id ||
    msg.toId === user.id ||
    msg.toId === 'ALL' ||
    (Array.isArray(msg.replies) && msg.replies.some(r => r.fromId === user.id))
  );
}

function resolveDisplayName(db, id) {
  const u = db.users.find(x => x.id === id);
  if (u) return u.name;
  const s = (db.staff || []).find(x => x.id === id);
  if (s) return s.name;
  return id;
}

// --- Helpers données filtrées par rôle ---

function messagesVisibleTo(db, user) {
  return db.messages
    .filter(m => canAccessMessage(m, user))
    .map(m => {
      const readBy = Array.isArray(m.readBy) ? m.readBy : [];
      const starredBy = Array.isArray(m.starredBy) ? m.starredBy : [];
      const archivedBy = Array.isArray(m.archivedBy) ? m.archivedBy : [];
      const replies = Array.isArray(m.replies) ? m.replies : [];
      const attachments = Array.isArray(m.attachments) ? m.attachments : [];
      const isSent = m.fromId === user.id;
      const unread = !readBy.includes(user.id) && m.fromId !== user.id;
      const participantIds = new Set([m.fromId]);
      if (m.toId && m.toId !== 'ALL') participantIds.add(m.toId);
      replies.forEach(r => { if (r.fromId) participantIds.add(r.fromId); });

      return {
        ...m,
        status: ['open', 'pending', 'resolved'].includes(m.status) ? m.status : 'open',
        attachments,
        folder: isSent ? 'sent' : 'inbox',
        unread,
        starred: starredBy.includes(user.id),
        archived: archivedBy.includes(user.id),
        readCount: readBy.length,
        readByNames: readBy.map(id => resolveDisplayName(db, id)),
        replyCount: replies.length,
        participantCount: m.toId === 'ALL' ? db.users.filter(u => u.role === 'eleve').length + 1 : participantIds.size,
        replies
      };
    });
}

function assignmentsVisibleTo(db, user) {
  const isStaff = user.role === 'directeur' || user.role === 'enseignant';
  return db.assignments
    .filter(a => a.isSchool || !a.ownerId || a.ownerId === user.id || isStaff)
    .map(a => {
      const status = (a.statusByUser && a.statusByUser[user.id]) || a.status || 'todo';
      const canEdit = user.role === 'directeur'
        || (user.role === 'enseignant' && a.ownerId === user.id)
        || (user.role === 'enseignant' && a.isSchool && canEditSubject(user, a.subject))
        || (!a.isSchool && a.ownerId === user.id);
      return {
        id: a.id,
        title: a.title,
        subject: a.subject,
        group: a.group || 'Secondaire 4 — Groupe 401',
        type: a.type || (a.isSchool ? 'Devoir noté' : 'Tâche personnelle'),
        due: a.due,
        dueTime: a.dueTime || '23:59',
        priority: a.priority || 'Normale',
        weight: a.weight || (a.isSchool ? '10%' : 'Tâche perso'),
        maxScore: a.maxScore !== undefined && a.maxScore !== null && a.maxScore !== '' ? Number(a.maxScore) : null,
        estimatedMinutes: a.estimatedMinutes || '',
        submissionMode: a.submissionMode || 'Portail en ligne',
        latePolicy: a.latePolicy || 'Accepté avec pénalité',
        attachmentName: a.attachmentName || '',
        attachmentUrl: a.attachmentUrl || '',
        details: a.details || '',
        isSchool: Boolean(a.isSchool),
        ownerId: a.ownerId || null,
        status,
        canEdit,
        canDelete: canEdit
      };
    });
}

function buildDirectory(db, user) {
  const directors = db.users
    .filter(u => u.role === 'directeur' && u.id !== user.id)
    .map(u => ({
      id: u.id,
      name: u.name,
      role: 'Directeur — École HA',
      email: u.email,
      group: 'Direction'
    }));

  const teachers = db.users
    .filter(u => u.role === 'enseignant' && u.id !== user.id)
    .map(u => ({
      id: u.id,
      name: u.name,
      role: u.subject || u.title || 'Enseignant',
      email: u.email,
      group: 'Enseignants'
    }));

  const students = db.users
    .filter(u => u.role === 'eleve' && u.id !== user.id)
    .map(u => ({
      id: u.id,
      name: u.name,
      role: u.grade,
      email: u.email,
      group: 'Élèves'
    }));

  if (user.role === 'directeur') {
    return [
      { id: 'ALL', name: 'Tous les élèves', role: 'Diffusion générale École HA', email: 'tous@ecoleha.qc.ca', group: 'Diffusion' },
      ...students,
      ...teachers
    ];
  }
  if (user.role === 'enseignant') {
    return [...students, ...directors, ...teachers];
  }
  return [...directors, ...teachers];
}

function buildPayload(db, user) {
  const isDirector = user.role === 'directeur';
  const isTeacher = user.role === 'enseignant';
  const isStaff = isDirector || isTeacher;

  const studentsList = db.users
    .filter(u => u.role === 'eleve')
    .map(u => {
      const sd = db.studentData[u.id] || { grades: [], attendance: [], reportMeta: {} };
      const avg = overallAvgOf(sd.grades);
      const unjustified = (sd.attendance || []).filter(a => !a.justified).length;
      const teacherSubj = isTeacher && user.subject
        ? (sd.grades || []).find(g => g.subject === user.subject)
        : null;
      return {
        ...sanitizeUser(u),
        avg,
        subjectAvg: teacherSubj ? teacherSubj.avg : null,
        attendanceCount: (sd.attendance || []).length,
        unjustifiedCount: unjustified,
        mention: (sd.reportMeta && sd.reportMeta.mention) || computeMention(avg)
      };
    });

  const teachersList = db.users
    .filter(u => u.role === 'enseignant')
    .map(u => sanitizeUser(u));

  const ownStudentData = !isStaff
    ? (db.studentData[user.id] || { grades: [], attendance: [], reportMeta: { term: db.school.term, mention: '', directorComment: '', promotionNote: '', updatedAt: todayDate() } })
    : null;

  return {
    user: sanitizeUser(user),
    permissions: {
      canEditGrades: isDirector,
      canEditOwnSubjectGrades: isTeacher,
      editableSubject: isTeacher ? user.subject : (isDirector ? '*' : ''),
      canEditAttendance: isDirector || isTeacher,
      canManageAnnouncements: isDirector,
      canManageResources: isDirector || isTeacher,
      canManageStudents: isDirector,
      canManageTeachers: isDirector,
      canResetPasswords: isDirector,
      canManageSchoolAssignments: isDirector || isTeacher,
      canBroadcastMessages: isDirector,
      canManageSchoolEvents: isDirector
    },
    school: db.school,
    student: sanitizeUser(user),
    schedule: db.schedule,
    events: db.events.filter(e => e.isSchool || !e.ownerId || e.ownerId === user.id || isDirector),
    assignments: assignmentsVisibleTo(db, user),
    resources: db.resources,
    grades: isStaff ? [] : ownStudentData.grades,
    reportMeta: isStaff ? null : ownStudentData.reportMeta,
    attendance: isStaff ? [] : ownStudentData.attendance,
    students: isStaff ? studentsList : [],
    teachers: isDirector ? teachersList : [],
    tests: isStaff ? (db.tests || []) : [],
    studentData: isStaff ? db.studentData : {},
    messages: messagesVisibleTo(db, user),
    directory: buildDirectory(db, user),
    notes: db.notes.filter(n => n.ownerId === user.id),
    announcements: db.announcements
  };
}

// --- Routes Authentification ---

app.get('/api/auth/bootstrap-status', (req, res) => {
  const db = readDb();
  const director = db.users.find(u => u.role === 'directeur');
  const envConfigured = Boolean(getEnvDirectorPassword());
  const directorNeedsSetup = !envConfigured && Boolean(director && !director.passwordHash);
  const demoStudents = db.users
    .filter(u => u.role === 'eleve' && ['u-camille', 'u-lucas', 'u-sarah'].includes(u.id))
    .map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      grade: u.grade,
      needsSetup: !u.passwordHash
    }));
  const teachers = db.users
    .filter(u => u.role === 'enseignant')
    .map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      subject: u.subject || '',
      needsSetup: !u.passwordHash
    }));
  res.json({
    schoolName: db.school.name,
    term: db.school.term,
    directorEmail: director ? director.email : 'directeur@ecoleha.qc.ca',
    directorEnvConfigured: envConfigured,
    directorNeedsSetup,
    demoStudents,
    teachers
  });
});

app.post('/api/auth/setup-director', (req, res) => {
  const db = readDb();
  const director = db.users.find(u => u.role === 'directeur');
  if (!director) return res.status(404).json({ error: 'Compte directeur introuvable.' });
  if (getEnvDirectorPassword() || director.passwordHash) {
    return res.status(409).json({ error: 'Le compte directeur est déjà configuré. Utilisez la connexion.' });
  }
  const password = String(req.body.password || '');
  if (password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
  }
  director.passwordHash = hashPassword(password);
  writeDb(db);
  const token = createSession(director.id);
  res.status(201).json({ token, user: sanitizeUser(director) });
});

function handleSetupPreseededAccount(req, res, allowedRoles) {
  const db = readDb();
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  if (!email || password.length < 6) {
    return res.status(400).json({ error: 'Courriel et mot de passe (6+ caractères) requis.' });
  }
  const account = db.users.find(u => allowedRoles.includes(u.role) && u.email.toLowerCase() === email);
  if (!account) return res.status(404).json({ error: 'Compte introuvable.' });
  if (account.passwordHash) {
    return res.status(409).json({ error: 'Ce compte est déjà activé. Connectez-vous normalement.' });
  }
  account.passwordHash = hashPassword(password);
  writeDb(db);
  const token = createSession(account.id);
  res.status(201).json({ token, user: sanitizeUser(account) });
}

app.post('/api/auth/setup-student', (req, res) => {
  return handleSetupPreseededAccount(req, res, ['eleve']);
});

app.post('/api/auth/setup-account', (req, res) => {
  return handleSetupPreseededAccount(req, res, ['eleve', 'enseignant']);
});

app.post('/api/auth/register', (req, res) => {
  const db = readDb();
  const name = cleanStr(req.body.name, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  const grade = cleanStr(req.body.grade, 80) || 'Secondaire 4 — Groupe 402';

  if (!name || !email || !email.includes('@')) {
    return res.status(400).json({ error: 'Nom complet et adresse courriel valide requis.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
  }
  if (db.users.some(u => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'Un compte utilise déjà cette adresse courriel.' });
  }

  const id = `u-${crypto.randomBytes(6).toString('hex')}`;
  const initials = initialsOf(name);
  const newUser = {
    id,
    email,
    name,
    role: 'eleve', // toujours élève sur l'inscription publique
    title: 'Élève',
    grade,
    cycle: '2e cycle',
    homeroom: 'Local 204',
    tutor: 'M. Marc Gagnon',
    code: `${initials}-${Math.floor(400 + Math.random() * 99)}`,
    initials,
    passwordHash: hashPassword(password)
  };
  db.users.push(newUser);
  db.studentData[id] = {
    grades: createFreshGradesForNewStudent(),
    reportMeta: {
      term: db.school.term,
      mention: 'En progression',
      directorComment: 'Bienvenue à l’École HA. Ce dossier sera complété au fil des évaluations de l’étape.',
      promotionNote: 'Dossier actif — Accès élève en consultation seule.',
      updatedAt: todayDate()
    },
    attendance: []
  };

  // Message de bienvenue de la direction
  const nextMsgId = db.messages.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  db.messages.unshift({
    id: nextMsgId,
    fromId: 'u-dir',
    from: 'Marc-Antoine Pelletier',
    fromRole: 'Directeur — École HA',
    fromEmail: 'directeur@ecoleha.qc.ca',
    toId: id,
    to: name,
    toRole: `Élève · ${grade}`,
    subject: 'Bienvenue sur Plix Portail — École HA',
    category: 'Administratif',
    priority: 'Normale',
    date: nowStamp(),
    reference: null,
    body: `Bonjour ${name.split(' ')[0]},\n\nTon compte élève est maintenant actif. Tu peux consulter ton horaire, tes devoirs, ton bulletin contextualisé et écrire à l’équipe pédagogique depuis la messagerie.\n\nBonne étape !`,
    readBy: ['u-dir'],
    starredBy: [],
    archivedBy: [],
    replies: []
  });

  writeDb(db);
  const token = createSession(id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const db = readDb();
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Veuillez entrer votre courriel et votre mot de passe.' });
  }
  const user = db.users.find(u => u.email.toLowerCase() === email);
  if (!user) {
    return res.status(401).json({ error: 'Identifiants invalides.' });
  }

  let ok = false;
  if (user.role === 'directeur' && getEnvDirectorPassword()) {
    ok = safeEqualText(password, getEnvDirectorPassword());
  } else if (!user.passwordHash) {
    const roleHint = user.role === 'directeur'
      ? 'Le compte directeur n’a pas encore de mot de passe. Utilisez l’onglet « Direction ».'
      : (user.role === 'enseignant'
        ? 'Ce compte enseignant n’est pas encore activé. Définissez d’abord un mot de passe.'
        : 'Ce compte élève n’est pas encore activé. Définissez d’abord un mot de passe.');
    return res.status(409).json({
      error: roleHint,
      needsSetup: true,
      role: user.role,
      email: user.email
    });
  } else {
    ok = verifyPassword(password, user.passwordHash);
  }

  if (!ok) {
    return res.status(401).json({ error: 'Mot de passe incorrect.' });
  }
  const token = createSession(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  sessions.delete(req.sessionToken);
  res.json({ ok: true });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Compte introuvable.' });

  if (user.role === 'directeur' && getEnvDirectorPassword()) {
    return res.status(409).json({
      error: 'Le mot de passe directeur est géré par la variable d’environnement DIRECTOR_PASSWORD.'
    });
  }

  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Mot de passe actuel et nouveau mot de passe requis.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'Choisissez un mot de passe différent de l’actuel.' });
  }
  if (!user.passwordHash || !verifyPassword(currentPassword, user.passwordHash)) {
    return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
  }

  user.passwordHash = hashPassword(newPassword);
  writeDb(db);
  invalidateUserSessions(user.id, req.sessionToken);
  res.json({ ok: true, message: 'Mot de passe mis à jour avec succès.' });
});

// --- Réinitialisation du mot de passe d'un utilisateur (Directeur uniquement) ---

app.patch('/api/users/:userId/password', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const target = db.users.find(u => u.id === req.params.userId);
  if (!target) return res.status(404).json({ error: 'Compte introuvable.' });

  if (target.role === 'directeur' && getEnvDirectorPassword()) {
    return res.status(409).json({
      error: 'Le mot de passe directeur est géré par la variable d’environnement DIRECTOR_PASSWORD.'
    });
  }

  const newPassword = String(req.body.newPassword || '');
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
  }

  target.passwordHash = hashPassword(newPassword);
  writeDb(db);
  // Ferme toutes les autres sessions actives de ce compte
  invalidateUserSessions(target.id, target.id === req.user.id ? req.sessionToken : null);
  res.json({
    ok: true,
    user: sanitizeUser(target),
    message: `Mot de passe mis à jour pour ${target.name}.`
  });
});

// --- Données globales filtrées selon le rôle ---

app.get('/api/data', requireAuth, (req, res) => {
  const db = readDb();
  res.json(buildPayload(db, req.user));
});

// --- Gestion des élèves (Directeur uniquement) ---

app.get('/api/students', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const payload = buildPayload(db, req.user);
  res.json(payload.students);
});

app.post('/api/students', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const name = cleanStr(req.body.name, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const grade = cleanStr(req.body.grade, 80) || 'Secondaire 4 — Groupe 402';
  const password = String(req.body.password || '');

  if (!name || !email || !email.includes('@')) {
    return res.status(400).json({ error: 'Nom complet et courriel valide requis.' });
  }
  if (db.users.some(u => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec ce courriel.' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe temporaire doit contenir au moins 6 caractères.' });
  }

  const id = `u-${crypto.randomBytes(6).toString('hex')}`;
  const initials = initialsOf(name);
  const student = {
    id,
    email,
    name,
    role: 'eleve',
    title: 'Élève',
    grade,
    cycle: '2e cycle',
    homeroom: cleanStr(req.body.homeroom, 40) || 'Local 204',
    tutor: cleanStr(req.body.tutor, 80) || 'M. Marc Gagnon',
    code: `${initials}-${Math.floor(400 + Math.random() * 99)}`,
    initials,
    passwordHash: password ? hashPassword(password) : null
  };
  db.users.push(student);
  const blank = makeBlankStudentRecord(db.school.term);
  // Attache les évaluations existantes de la classe (vierges) au nouvel élève
  for (const t of (db.tests || [])) {
    const subj = blank.grades.find(g => g.subject === t.subject);
    if (subj) {
      subj.items.push({
        id: Number(t.id),
        testId: Number(t.id),
        title: t.title,
        date: t.date,
        type: t.type,
        rawScore: null,
        maxScore: t.maxScore,
        score: null,
        weight: t.weight,
        teacherNote: ''
      });
    }
  }
  db.studentData[id] = blank;
  writeDb(db);
  res.status(201).json(sanitizeUser(student));
});

// --- Gestion des enseignants (Directeur uniquement) ---

app.get('/api/teachers', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  res.json(db.users.filter(u => u.role === 'enseignant').map(sanitizeUser));
});

app.post('/api/teachers', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const name = cleanStr(req.body.name, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const subject = cleanStr(req.body.subject, 80);
  const homeroom = cleanStr(req.body.homeroom, 40) || 'Local à confirmer';
  const password = String(req.body.password || '');

  if (!name || !email || !email.includes('@') || !subject) {
    return res.status(400).json({ error: 'Nom, courriel valide et matière requis.' });
  }
  if (db.users.some(u => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec ce courriel.' });
  }
  if (password && password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe temporaire doit contenir au moins 6 caractères.' });
  }

  const id = `staff-${crypto.randomBytes(4).toString('hex')}`;
  const initials = initialsOf(name);
  const teacher = {
    id,
    email,
    name,
    role: 'enseignant',
    title: `Enseignant — ${subject}`,
    subject,
    grade: 'Corps enseignant · 2e cycle',
    cycle: '2e cycle',
    homeroom,
    tutor: subject,
    code: `ENS-${initials}`,
    initials,
    passwordHash: password ? hashPassword(password) : null
  };
  db.users.push(teacher);
  db.staff.push({ id, name, role: 'enseignant', title: subject, email });
  writeDb(db);
  res.status(201).json(sanitizeUser(teacher));
});

// --- Carnet de notes par évaluation (tableau notes brutes, Directeur & Enseignant) ---

app.post('/api/gradebook/tests', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  if (!Array.isArray(db.tests)) db.tests = [];

  const requestedSubject = cleanStr(req.body.subject, 80);
  const subject = req.user.role === 'enseignant' ? (req.user.subject || requestedSubject) : requestedSubject;
  if (!subject) return res.status(400).json({ error: 'Matière requise.' });
  if (!canEditSubject(req.user, subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement créer des évaluations en « ${req.user.subject} ».` });
  }

  const title = cleanStr(req.body.title, 120);
  if (!title) return res.status(400).json({ error: 'Nom de l’examen ou du test requis.' });

  const maxScore = cleanNum(req.body.maxScore, 1, 1000, 100);
  const weight = `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`;
  const type = cleanStr(req.body.type, 50) || 'Examen';
  const date = cleanStr(req.body.date, 20) || todayDate();

  const nextId = db.tests.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
  const testObj = {
    id: nextId,
    subject,
    title,
    type,
    date,
    maxScore,
    weight,
    createdBy: req.user.id
  };
  db.tests.push(testObj);

  // Crée une ligne vierge (rawScore: null) pour chaque élève de la classe
  for (const u of db.users.filter(x => x.role === 'eleve')) {
    if (!db.studentData[u.id]) db.studentData[u.id] = makeBlankStudentRecord(db.school.term);
    const subj = db.studentData[u.id].grades.find(g => g.subject === subject);
    if (!subj) continue;
    subj.items.push({
      id: nextId,
      testId: nextId,
      title,
      date,
      type,
      rawScore: null,
      maxScore,
      score: null,
      weight,
      teacherNote: ''
    });
  }

  recomputeClassStats(db, subject);
  writeDb(db);
  res.status(201).json(testObj);
});

app.patch('/api/gradebook/tests/:testId', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const testId = Number(req.params.testId);
  const testObj = (db.tests || []).find(t => Number(t.id) === testId);
  if (!testObj) return res.status(404).json({ error: 'Évaluation introuvable.' });
  if (!canEditSubject(req.user, testObj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement modifier « ${req.user.subject} ».` });
  }

  if (req.body.title !== undefined) testObj.title = cleanStr(req.body.title, 120) || testObj.title;
  if (req.body.type !== undefined) testObj.type = cleanStr(req.body.type, 50) || testObj.type;
  if (req.body.date !== undefined) testObj.date = cleanStr(req.body.date, 20) || testObj.date;
  if (req.body.maxScore !== undefined) testObj.maxScore = cleanNum(req.body.maxScore, 1, 1000, testObj.maxScore);
  if (req.body.weight !== undefined) testObj.weight = `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`;

  for (const u of db.users.filter(x => x.role === 'eleve')) {
    const sd = db.studentData[u.id];
    if (!sd) continue;
    const subj = sd.grades.find(g => g.subject === testObj.subject);
    if (!subj) continue;
    const it = subj.items.find(x => Number(x.testId ?? x.id) === testId);
    if (!it) continue;
    it.title = testObj.title;
    it.type = testObj.type;
    it.date = testObj.date;
    it.maxScore = testObj.maxScore;
    it.weight = testObj.weight;
    if (it.rawScore !== null && it.rawScore !== undefined && Number.isFinite(Number(it.rawScore))) {
      const clamped = Math.min(testObj.maxScore, Math.max(0, Number(it.rawScore)));
      it.rawScore = Math.round(clamped * 100) / 100;
      it.score = Math.round((it.rawScore / testObj.maxScore) * 1000) / 10;
    }
    sd.reportMeta.updatedAt = todayDate();
  }

  recomputeClassStats(db, testObj.subject);
  writeDb(db);
  res.json(testObj);
});

app.put('/api/gradebook/tests/:testId/scores', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const testId = Number(req.params.testId);
  const testObj = (db.tests || []).find(t => Number(t.id) === testId);
  if (!testObj) return res.status(404).json({ error: 'Évaluation introuvable.' });
  if (!canEditSubject(req.user, testObj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement saisir les notes de « ${req.user.subject} ».` });
  }

  const entries = Array.isArray(req.body.entries) ? req.body.entries : [];
  if (!entries.length) return res.status(400).json({ error: 'Aucune note à enregistrer.' });

  let updatedCount = 0;
  for (const row of entries) {
    const studentId = cleanStr(row && row.studentId, 80);
    const sd = db.studentData[studentId];
    if (!sd) continue;
    const subj = sd.grades.find(g => g.subject === testObj.subject);
    if (!subj) continue;
    let it = subj.items.find(x => Number(x.testId ?? x.id) === testId);
    if (!it) {
      it = {
        id: testId,
        testId,
        title: testObj.title,
        date: testObj.date,
        type: testObj.type,
        rawScore: null,
        maxScore: testObj.maxScore,
        score: null,
        weight: testObj.weight,
        teacherNote: ''
      };
      subj.items.push(it);
    }

    const rawVal = row.rawScore;
    if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '') {
      it.rawScore = null;
      it.score = null;
    } else {
      const parsed = Number(String(rawVal).replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > testObj.maxScore) {
        return res.status(400).json({
          error: `Note brute invalide (${rawVal}). Entrez une valeur entre 0 et ${testObj.maxScore}.`
        });
      }
      it.rawScore = Math.round(parsed * 100) / 100;
      it.maxScore = testObj.maxScore;
      it.score = Math.round((it.rawScore / testObj.maxScore) * 1000) / 10;
    }

    if (row.teacherNote !== undefined) {
      it.teacherNote = cleanStr(row.teacherNote, 400);
    }
    sd.reportMeta.updatedAt = todayDate();
    updatedCount += 1;
  }

  recomputeClassStats(db, testObj.subject);
  writeDb(db);
  res.json({ ok: true, updatedCount, test: testObj });
});

app.delete('/api/gradebook/tests/:testId', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const testId = Number(req.params.testId);
  const idx = (db.tests || []).findIndex(t => Number(t.id) === testId);
  if (idx === -1) return res.status(404).json({ error: 'Évaluation introuvable.' });
  const testObj = db.tests[idx];
  if (!canEditSubject(req.user, testObj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement supprimer les évaluations de « ${req.user.subject} ».` });
  }

  db.tests.splice(idx, 1);
  for (const u of db.users.filter(x => x.role === 'eleve')) {
    const sd = db.studentData[u.id];
    if (!sd) continue;
    const subj = sd.grades.find(g => g.subject === testObj.subject);
    if (!subj) continue;
    subj.items = subj.items.filter(x => Number(x.testId ?? x.id) !== testId);
    sd.reportMeta.updatedAt = todayDate();
  }

  recomputeClassStats(db, testObj.subject);
  writeDb(db);
  res.json({ ok: true });
});

// --- Notes & Bulletins (Directeur : toutes matières · Enseignant : sa matière uniquement) ---

app.post('/api/students/:studentId/grades/items', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const subjectName = cleanStr(req.body.subject, 80);
  const subj = sd.grades.find(g => g.subject === subjectName);
  if (!subj) return res.status(404).json({ error: 'Matière introuvable.' });
  if (!canEditSubject(req.user, subj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement modifier les notes de « ${req.user.subject} ».` });
  }

  const title = cleanStr(req.body.title, 120);
  if (!title) return res.status(400).json({ error: 'Titre de l’évaluation requis.' });

  const maxScore = cleanNum(req.body.maxScore, 1, 1000, 100);
  const rawScore = req.body.rawScore !== undefined && String(req.body.rawScore).trim() !== ''
    ? cleanNum(req.body.rawScore, 0, maxScore, 0)
    : null;
  const pct = rawScore !== null
    ? Math.round((rawScore / maxScore) * 1000) / 10
    : (req.body.score !== undefined && String(req.body.score).trim() !== '' ? cleanNum(req.body.score, 0, 100, 0) : null);

  const maxId = subj.items.reduce((m, it) => Math.max(m, Number(it.id) || 0), 0);
  const item = {
    id: maxId + 1,
    title,
    date: cleanStr(req.body.date, 20) || todayDate(),
    rawScore,
    maxScore,
    score: pct,
    weight: `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`,
    type: cleanStr(req.body.type, 50) || 'Évaluation',
    teacherNote: cleanStr(req.body.teacherNote, 400)
  };
  subj.items.push(item);
  recomputeClassStats(db, subj.subject);
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.status(201).json({ item, subject: subj });
});

app.patch('/api/students/:studentId/grades/items/:itemId', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const itemId = Number(req.params.itemId);
  let foundSubj = null;
  let foundItem = null;
  for (const g of sd.grades) {
    const it = g.items.find(x => Number(x.id) === itemId);
    if (it) {
      foundSubj = g;
      foundItem = it;
      break;
    }
  }
  if (!foundItem) return res.status(404).json({ error: 'Évaluation introuvable.' });
  if (!canEditSubject(req.user, foundSubj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement modifier les notes de « ${req.user.subject} ».` });
  }

  if (req.body.title !== undefined) foundItem.title = cleanStr(req.body.title, 120) || foundItem.title;
  if (req.body.date !== undefined) foundItem.date = cleanStr(req.body.date, 20) || foundItem.date;
  if (req.body.maxScore !== undefined) foundItem.maxScore = cleanNum(req.body.maxScore, 1, 1000, foundItem.maxScore || 100);
  if (req.body.rawScore !== undefined) {
    const rawStr = String(req.body.rawScore ?? '').trim();
    if (rawStr === '') {
      foundItem.rawScore = null;
      foundItem.score = null;
    } else {
      const m = foundItem.maxScore || 100;
      foundItem.rawScore = cleanNum(rawStr.replace(',', '.'), 0, m, 0);
      foundItem.score = Math.round((foundItem.rawScore / m) * 1000) / 10;
    }
  } else if (req.body.score !== undefined) {
    foundItem.score = String(req.body.score).trim() === '' ? null : cleanNum(req.body.score, 0, 100, foundItem.score ?? 0);
  }
  if (req.body.weight !== undefined) foundItem.weight = `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`;
  if (req.body.type !== undefined) foundItem.type = cleanStr(req.body.type, 50) || foundItem.type;
  if (req.body.teacherNote !== undefined) foundItem.teacherNote = cleanStr(req.body.teacherNote, 400);

  recomputeClassStats(db, foundSubj.subject);
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json({ item: foundItem, subject: foundSubj });
});

app.delete('/api/students/:studentId/grades/items/:itemId', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const itemId = Number(req.params.itemId);
  let foundSubj = null;
  let foundIdx = -1;
  for (const g of sd.grades) {
    const idx = g.items.findIndex(x => Number(x.id) === itemId);
    if (idx !== -1) {
      foundSubj = g;
      foundIdx = idx;
      break;
    }
  }
  if (!foundSubj || foundIdx === -1) return res.status(404).json({ error: 'Évaluation introuvable.' });
  if (!canEditSubject(req.user, foundSubj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement supprimer les évaluations de « ${req.user.subject} ».` });
  }
  foundSubj.items.splice(foundIdx, 1);
  recomputeClassStats(db, foundSubj.subject);
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json({ ok: true, subject: foundSubj });
});

app.patch('/api/students/:studentId/grades/:subject', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const subjectName = decodeURIComponent(req.params.subject);
  const subj = sd.grades.find(g => g.subject === subjectName);
  if (!subj) return res.status(404).json({ error: 'Matière introuvable.' });
  if (!canEditSubject(req.user, subj.subject)) {
    return res.status(403).json({ error: `Accès refusé : vous pouvez uniquement modifier les appréciations de « ${req.user.subject} ».` });
  }

  if (req.body.comment !== undefined) subj.comment = cleanStr(req.body.comment, 1000);
  if (req.user.role === 'directeur') {
    if (req.body.rankLabel !== undefined) subj.rankLabel = cleanStr(req.body.rankLabel, 40);
    if (req.body.classAvg !== undefined) subj.classAvg = cleanNum(req.body.classAvg, 0, 100, subj.classAvg);
    if (req.body.classMin !== undefined) subj.classMin = cleanNum(req.body.classMin, 0, 100, subj.classMin);
    if (req.body.classMax !== undefined) subj.classMax = cleanNum(req.body.classMax, 0, 100, subj.classMax);
  }
  if (Array.isArray(req.body.competencies)) {
    subj.competencies = req.body.competencies.slice(0, 6).map(c => ({
      name: cleanStr(c.name, 100),
      weight: `${cleanNum(parseWeight(c.weight), 0, 100, 50)}%`,
      score: cleanNum(c.score, 0, 100, 0)
    }));
  }
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json(subj);
});

app.patch('/api/students/:studentId/report', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  if (req.body.directorComment !== undefined) sd.reportMeta.directorComment = cleanStr(req.body.directorComment, 1200);
  if (req.body.mention !== undefined) sd.reportMeta.mention = cleanStr(req.body.mention, 80);
  if (req.body.promotionNote !== undefined) sd.reportMeta.promotionNote = cleanStr(req.body.promotionNote, 300);
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json(sd.reportMeta);
});

// --- Assiduité (Directeur : complet · Enseignant : ajout dans sa matière) ---

app.post('/api/students/:studentId/attendance', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const date = cleanStr(req.body.date, 20) || todayDate();
  const type = cleanStr(req.body.type, 80);
  if (!type) return res.status(400).json({ error: 'Type de mention requis.' });

  const isDirector = req.user.role === 'directeur';
  const subject = isDirector
    ? (cleanStr(req.body.subject, 80) || 'Toutes les matières')
    : (req.user.subject || 'Cours');

  const id = sd.attendance.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const entry = {
    id,
    date,
    period: cleanStr(req.body.period, 40) || 'P1',
    subject,
    type,
    justified: isDirector ? Boolean(req.body.justified) : false,
    note: cleanStr(req.body.note, 300) || (isDirector && req.body.justified ? 'Justifié par la direction' : `Signalé par ${req.user.name}`)
  };
  sd.attendance.unshift(entry);
  writeDb(db);
  res.status(201).json(entry);
});

app.patch('/api/students/:studentId/attendance/:id', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const entry = sd.attendance.find(a => a.id === Number(req.params.id));
  if (!entry) return res.status(404).json({ error: 'Mention introuvable.' });

  if (req.body.justified !== undefined) entry.justified = Boolean(req.body.justified);
  if (req.body.note !== undefined) entry.note = cleanStr(req.body.note, 300);
  writeDb(db);
  res.json(entry);
});

app.delete('/api/students/:studentId/attendance/:id', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  sd.attendance = sd.attendance.filter(a => a.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// --- Devoirs & Travaux ---

const ALLOWED_PRIORITIES = ['Basse', 'Normale', 'Haute', 'Urgente'];
const ALLOWED_STATUSES = ['todo', 'in_progress', 'submitted'];

app.post('/api/assignments', requireAuth, (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 160);
  const subject = cleanStr(req.body.subject, 80);
  const due = cleanStr(req.body.due, 20);
  if (!title || !subject || !due) return res.status(400).json({ error: 'Titre, matière et date d’échéance requis.' });

  const isDirector = req.user.role === 'directeur';
  const isTeacher = req.user.role === 'enseignant';
  const wantsSchool = req.body.isSchool !== false && req.body.isSchool !== 'false' && req.body.isSchool !== 'personal';
  const isSchool = (isDirector || isTeacher) && Boolean(wantsSchool);
  const effectiveSubject = isTeacher && isSchool && req.user.subject ? req.user.subject : subject;
  const maxRaw = req.body.maxScore;
  const maxScore = maxRaw !== undefined && maxRaw !== null && String(maxRaw).trim() !== ''
    ? cleanNum(maxRaw, 1, 1000, 100)
    : null;
  const initStatus = ALLOWED_STATUSES.includes(req.body.status) ? req.body.status : 'todo';
  const rawUrl = cleanStr(req.body.attachmentUrl, 300);
  if (rawUrl && !cleanSafeUrl(rawUrl)) {
    return res.status(400).json({ error: 'Le lien de référence doit commencer par http:// ou https://.' });
  }

  const id = db.assignments.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const item = {
    id,
    title,
    subject: effectiveSubject,
    group: cleanStr(req.body.group, 80) || 'Secondaire 4 — Groupe 401',
    type: cleanStr(req.body.type, 50) || (isSchool ? 'Devoir noté' : 'Tâche personnelle'),
    due,
    dueTime: cleanStr(req.body.dueTime, 10) || '23:59',
    priority: ALLOWED_PRIORITIES.includes(req.body.priority) ? req.body.priority : 'Normale',
    weight: isSchool ? (cleanStr(req.body.weight, 25) || '10%') : 'Tâche perso',
    maxScore,
    estimatedMinutes: cleanStr(req.body.estimatedMinutes, 30) || '',
    submissionMode: cleanStr(req.body.submissionMode, 50) || 'Portail en ligne',
    latePolicy: cleanStr(req.body.latePolicy, 60) || 'Accepté avec pénalité',
    attachmentName: cleanStr(req.body.attachmentName, 140) || '',
    attachmentUrl: cleanSafeUrl(rawUrl),
    details: cleanStr(req.body.details, 2000),
    isSchool,
    ownerId: isDirector && isSchool ? null : req.user.id,
    statusByUser: { [req.user.id]: initStatus }
  };
  db.assignments.unshift(item);
  writeDb(db);
  res.status(201).json(item);
});

app.patch('/api/assignments/:id', requireAuth, (req, res) => {
  const db = readDb();
  const item = db.assignments.find(a => a.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });

  const canFullEdit = req.user.role === 'directeur'
    || (req.user.role === 'enseignant' && (item.ownerId === req.user.id || (item.isSchool && canEditSubject(req.user, item.subject))))
    || (!item.isSchool && item.ownerId === req.user.id);

  if (!item.isSchool && item.ownerId && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Accès refusé.' });
  }

  if (req.body.status && ALLOWED_STATUSES.includes(req.body.status)) {
    if (!item.statusByUser) item.statusByUser = {};
    item.statusByUser[req.user.id] = req.body.status;
  }

  if (canFullEdit) {
    if (req.body.title !== undefined) {
      const t = cleanStr(req.body.title, 160);
      if (!t) return res.status(400).json({ error: 'Le titre du devoir est requis.' });
      item.title = t;
    }
    if (req.body.subject !== undefined) {
      const subj = cleanStr(req.body.subject, 80);
      if (subj) {
        item.subject = (req.user.role === 'enseignant' && item.isSchool && req.user.subject) ? req.user.subject : subj;
      }
    }
    if (req.body.group !== undefined) item.group = cleanStr(req.body.group, 80) || item.group;
    if (req.body.type !== undefined) item.type = cleanStr(req.body.type, 50) || item.type;
    if (req.body.due !== undefined) {
      const d = cleanStr(req.body.due, 20);
      if (d) item.due = d;
    }
    if (req.body.dueTime !== undefined) item.dueTime = cleanStr(req.body.dueTime, 10) || '23:59';
    if (req.body.priority && ALLOWED_PRIORITIES.includes(req.body.priority)) item.priority = req.body.priority;
    if (req.body.weight !== undefined) item.weight = cleanStr(req.body.weight, 25) || (item.isSchool ? '10%' : 'Tâche perso');
    if (req.body.maxScore !== undefined) {
      item.maxScore = (req.body.maxScore === null || String(req.body.maxScore).trim() === '')
        ? null
        : cleanNum(req.body.maxScore, 1, 1000, 100);
    }
    if (req.body.estimatedMinutes !== undefined) item.estimatedMinutes = cleanStr(req.body.estimatedMinutes, 30);
    if (req.body.submissionMode !== undefined) item.submissionMode = cleanStr(req.body.submissionMode, 50);
    if (req.body.latePolicy !== undefined) item.latePolicy = cleanStr(req.body.latePolicy, 60);
    if (req.body.attachmentName !== undefined) item.attachmentName = cleanStr(req.body.attachmentName, 140);
    if (req.body.attachmentUrl !== undefined) {
      const rawUrl = cleanStr(req.body.attachmentUrl, 300);
      if (rawUrl && !cleanSafeUrl(rawUrl)) {
        return res.status(400).json({ error: 'Le lien de référence doit commencer par http:// ou https://.' });
      }
      item.attachmentUrl = cleanSafeUrl(rawUrl);
    }
    if (req.body.details !== undefined) item.details = cleanStr(req.body.details, 2000);
    if (req.body.isSchool !== undefined && (req.user.role === 'directeur' || req.user.role === 'enseignant')) {
      const wantsSchool = req.body.isSchool !== false && req.body.isSchool !== 'false' && req.body.isSchool !== 'personal';
      item.isSchool = Boolean(wantsSchool);
    }
  } else if (req.body.priority && (req.user.role === 'directeur' || (req.user.role === 'enseignant' && canEditSubject(req.user, item.subject)))) {
    if (ALLOWED_PRIORITIES.includes(req.body.priority)) item.priority = req.body.priority;
  }

  writeDb(db);
  res.json(item);
});

app.delete('/api/assignments/:id', requireAuth, (req, res) => {
  const db = readDb();
  const item = db.assignments.find(a => a.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });
  const teacherOwns = req.user.role === 'enseignant' && (item.ownerId === req.user.id || canEditSubject(req.user, item.subject));
  if (item.isSchool && req.user.role !== 'directeur' && !teacherOwns) {
    return res.status(403).json({ error: 'Seule la direction ou l’enseignant de la matière peut supprimer ce devoir.' });
  }
  if (!item.isSchool && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  db.assignments = db.assignments.filter(a => a.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// --- Agenda & Événements ---

app.post('/api/events', requireAuth, (req, res) => {
  const db = readDb();
  const date = cleanStr(req.body.date, 20);
  const title = cleanStr(req.body.title, 120);
  if (!date || !title) return res.status(400).json({ error: 'Date et titre requis.' });

  const isDirector = req.user.role === 'directeur';
  const isSchool = isDirector && Boolean(req.body.isSchool !== false);
  const id = db.events.reduce((m, e) => Math.max(m, e.id), 0) + 1;
  const ev = {
    id,
    date,
    time: cleanStr(req.body.time, 20) || '—',
    title,
    place: cleanStr(req.body.place, 80) || 'École HA',
    category: cleanStr(req.body.category, 40) || 'Personnel',
    ownerId: isSchool ? null : req.user.id,
    isSchool
  };
  db.events.push(ev);
  db.events.sort((a, b) => a.date.localeCompare(b.date));
  writeDb(db);
  res.status(201).json(ev);
});

app.delete('/api/events/:id', requireAuth, (req, res) => {
  const db = readDb();
  const ev = db.events.find(e => e.id === Number(req.params.id));
  if (!ev) return res.status(404).json({ error: 'Événement introuvable.' });
  if (ev.isSchool && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Seule la direction peut supprimer un événement officiel.' });
  }
  if (!ev.isSchool && ev.ownerId !== req.user.id && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  db.events = db.events.filter(e => e.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// --- Contenus de cours (Directeur : tout · Enseignant : sa matière) ---

app.post('/api/resources', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 140);
  const subject = req.user.role === 'enseignant' && req.user.subject
    ? req.user.subject
    : cleanStr(req.body.subject, 80);
  if (!title || !subject) return res.status(400).json({ error: 'Titre et matière requis.' });

  const id = db.resources.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const resource = {
    id,
    subject,
    title,
    type: cleanStr(req.body.type, 30) || 'PDF',
    updatedAt: todayDate(),
    teacher: cleanStr(req.body.teacher, 80) || req.user.name,
    ownerId: req.user.id,
    size: cleanStr(req.body.size, 30) || 'Document',
    description: cleanStr(req.body.description, 300)
  };
  db.resources.unshift(resource);
  writeDb(db);
  res.status(201).json(resource);
});

app.delete('/api/resources/:id', requireAuth, requireRoles('directeur', 'enseignant'), (req, res) => {
  const db = readDb();
  const resource = db.resources.find(r => r.id === Number(req.params.id));
  if (!resource) return res.status(404).json({ error: 'Ressource introuvable.' });
  if (req.user.role === 'enseignant' && resource.ownerId !== req.user.id && !canEditSubject(req.user, resource.subject)) {
    return res.status(403).json({ error: 'Accès refusé : vous pouvez uniquement retirer les documents de votre matière.' });
  }
  db.resources = db.resources.filter(r => r.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// --- Messagerie enrichie (fils de discussion, réponses, priorités, favoris, archives) ---

app.post('/api/messages', requireAuth, (req, res) => {
  const db = readDb();
  const toId = cleanStr(req.body.toId, 80);
  const subject = cleanStr(req.body.subject, 160);
  const body = cleanStr(req.body.body, 3000);
  if (!toId || !subject || !body) {
    return res.status(400).json({ error: 'Destinataire, objet et message requis.' });
  }
  if (toId === 'ALL' && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'La diffusion générale est réservée à la direction.' });
  }

  let toName = 'Destinataire';
  let toRole = '';
  if (toId === 'ALL') {
    toName = 'Tous les élèves';
    toRole = 'Diffusion générale';
  } else {
    const recipientUser = db.users.find(u => u.id === toId);
    const recipientStaff = db.staff.find(s => s.id === toId);
    if (recipientUser) {
      toName = recipientUser.name;
      toRole = roleLabelFor(recipientUser);
    } else if (recipientStaff) {
      toName = recipientStaff.name;
      toRole = `${recipientStaff.role === 'enseignant' ? 'Enseignant' : 'Direction'} · ${recipientStaff.title}`;
    } else {
      return res.status(404).json({ error: 'Destinataire introuvable.' });
    }
  }

  const refLabel = cleanStr(req.body.referenceLabel, 140);
  const rawAttachments = Array.isArray(req.body.attachments) ? req.body.attachments : [];
  const attachments = rawAttachments
    .slice(0, 4)
    .map(a => ({
      name: cleanStr(a && a.name, 100),
      size: cleanStr(a && a.size, 24) || 'Document',
      kind: cleanStr(a && a.kind, 16) || 'Fichier'
    }))
    .filter(a => a.name);

  const id = db.messages.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const msg = {
    id,
    fromId: req.user.id,
    from: req.user.name,
    fromRole: roleLabelFor(req.user),
    fromEmail: req.user.email,
    toId,
    to: toName,
    toRole,
    subject,
    category: ['Académique', 'Administratif', 'Suivi', 'Rappel', 'Général'].includes(req.body.category)
      ? req.body.category
      : 'Général',
    priority: ['Haute', 'Normale', 'Basse'].includes(req.body.priority) ? req.body.priority : 'Normale',
    status: ['open', 'pending', 'resolved'].includes(req.body.status) ? req.body.status : 'open',
    date: nowStamp(),
    reference: refLabel ? { type: 'context', label: refLabel } : null,
    attachments,
    body,
    readBy: [req.user.id],
    starredBy: [],
    archivedBy: [],
    replies: []
  };
  db.messages.unshift(msg);
  writeDb(db);
  res.status(201).json(msg);
});

app.post('/api/messages/:id/reply', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Conversation introuvable.' });

  if (!canAccessMessage(msg, req.user)) return res.status(403).json({ error: 'Accès refusé.' });

  const body = cleanStr(req.body.body, 2500);
  if (!body) return res.status(400).json({ error: 'Votre réponse ne peut pas être vide.' });

  if (!Array.isArray(msg.replies)) msg.replies = [];
  const reply = {
    id: msg.replies.reduce((m, r) => Math.max(m, r.id), 0) + 1,
    fromId: req.user.id,
    from: req.user.name,
    fromRole: roleLabelFor(req.user),
    date: nowStamp(),
    body
  };
  msg.replies.push(reply);
  msg.date = reply.date;
  msg.readBy = [req.user.id]; // marque non lu pour l'autre partie
  if (msg.status === 'resolved') msg.status = 'open';
  writeDb(db);
  res.status(201).json(reply);
});

app.patch('/api/messages/:id/status', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Conversation introuvable.' });
  if (!canAccessMessage(msg, req.user)) return res.status(403).json({ error: 'Accès refusé.' });

  const status = cleanStr(req.body.status, 20);
  if (!['open', 'pending', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'Statut de suivi invalide.' });
  }
  msg.status = status;
  writeDb(db);
  res.json({ ok: true, status: msg.status });
});

app.patch('/api/messages/:id/read', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable.' });
  if (!canAccessMessage(msg, req.user)) return res.status(403).json({ error: 'Accès refusé.' });

  if (!Array.isArray(msg.readBy)) msg.readBy = [];
  const idx = msg.readBy.indexOf(req.user.id);
  const forceRead = req.body && typeof req.body.read === 'boolean' ? req.body.read : null;
  if (forceRead === true) {
    if (idx === -1) msg.readBy.push(req.user.id);
  } else if (forceRead === false) {
    if (idx !== -1) msg.readBy.splice(idx, 1);
  } else {
    if (idx === -1) msg.readBy.push(req.user.id);
    else msg.readBy.splice(idx, 1);
  }
  writeDb(db);
  res.json({ ok: true, unread: !msg.readBy.includes(req.user.id), readByNames: msg.readBy.map(id => resolveDisplayName(db, id)) });
});

app.patch('/api/messages/:id/star', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable.' });
  if (!canAccessMessage(msg, req.user)) return res.status(403).json({ error: 'Accès refusé.' });

  if (!Array.isArray(msg.starredBy)) msg.starredBy = [];
  const idx = msg.starredBy.indexOf(req.user.id);
  if (idx === -1) msg.starredBy.push(req.user.id);
  else msg.starredBy.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true, starred: idx === -1 });
});

app.patch('/api/messages/:id/archive', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable.' });
  if (!canAccessMessage(msg, req.user)) return res.status(403).json({ error: 'Accès refusé.' });

  if (!Array.isArray(msg.archivedBy)) msg.archivedBy = [];
  const idx = msg.archivedBy.indexOf(req.user.id);
  if (idx === -1) msg.archivedBy.push(req.user.id);
  else msg.archivedBy.splice(idx, 1);
  writeDb(db);
  res.json({ ok: true, archived: idx === -1 });
});

// --- Notes personnelles (privées par compte) ---

app.post('/api/notes', requireAuth, (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 120);
  const content = cleanStr(req.body.content, 1500);
  if (!title || !content) return res.status(400).json({ error: 'Titre et contenu requis.' });

  const id = db.notes.reduce((m, n) => Math.max(m, n.id), 0) + 1;
  const note = {
    id,
    ownerId: req.user.id,
    title,
    content,
    tag: cleanStr(req.body.tag, 40) || 'Général',
    pinned: false,
    updatedAt: todayDate()
  };
  db.notes.unshift(note);
  writeDb(db);
  res.status(201).json(note);
});

app.patch('/api/notes/:id/pin', requireAuth, (req, res) => {
  const db = readDb();
  const note = db.notes.find(n => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Note introuvable.' });
  if (note.ownerId !== req.user.id) return res.status(403).json({ error: 'Accès refusé.' });

  note.pinned = !note.pinned;
  writeDb(db);
  res.json(note);
});

app.delete('/api/notes/:id', requireAuth, (req, res) => {
  const db = readDb();
  const note = db.notes.find(n => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Note introuvable.' });
  if (note.ownerId !== req.user.id) return res.status(403).json({ error: 'Accès refusé.' });

  db.notes = db.notes.filter(n => n.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// --- Communiqués (Publication/modification/suppression réservées au Directeur) ---

app.post('/api/announcements', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 140);
  const body = cleanStr(req.body.body, 2000);
  if (!title || !body) return res.status(400).json({ error: 'Titre et contenu requis.' });

  const id = db.announcements.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const ann = {
    id,
    date: todayDate(),
    author: `${req.user.name} (Direction)`,
    category: cleanStr(req.body.category, 40) || 'Vie scolaire',
    priority: ['Importante', 'Normale'].includes(req.body.priority) ? req.body.priority : 'Normale',
    title,
    body
  };
  db.announcements.unshift(ann);
  writeDb(db);
  res.status(201).json(ann);
});

app.delete('/api/announcements/:id', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  db.announcements = db.announcements.filter(a => a.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// Fallback propre pour API inconnues
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Point d’accès introuvable.' });
});

// Gestionnaire d'erreurs global JSON (évite les réponses HTML ou coupures brusques)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Données envoyées invalides (JSON illisible).' });
  }
  console.error('Erreur serveur:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'Une erreur serveur est survenue. Veuillez réessayer.' });
  } else {
    next(err);
  }
});

app.listen(PORT, '0.0.0.0', () => {
  readDb();
  console.log(`Plix Portail (École HA) → http://localhost:${PORT}`);
});