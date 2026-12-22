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

function sanitizeUser(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    title: u.title || (u.role === 'directeur' ? 'Directeur de l’école' : 'Élève'),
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
  if (avg >= 90) return 'Félicitations du conseil';
  if (avg >= 85) return 'Tableau d’honneur';
  if (avg >= 75) return 'Mention très bien';
  if (avg >= 65) return 'En progression';
  return 'Suivi pédagogique recommandé';
}

function recalcSubjectAvg(subjectObj) {
  const items = Array.isArray(subjectObj.items) ? subjectObj.items : [];
  if (!items.length) return subjectObj.avg ?? 0;
  let weightedSum = 0;
  let weightTotal = 0;
  for (const it of items) {
    const w = parseWeight(it.weight);
    const score = Number(it.score);
    if (Number.isFinite(score) && w > 0) {
      weightedSum += score * w;
      weightTotal += w;
    }
  }
  const avg = weightTotal > 0
    ? Math.round(weightedSum / weightTotal)
    : Math.round(items.reduce((s, it) => s + (Number(it.score) || 0), 0) / items.length);
  subjectObj.avg = Math.max(0, Math.min(100, avg));
  return subjectObj.avg;
}

function overallAvgOf(grades = []) {
  if (!grades.length) return 0;
  return Math.round(grades.reduce((s, g) => s + (Number(g.avg) || 0), 0) / grades.length);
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

function createFreshGradesForNewStudent() {
  return buildDefaultGradesTemplate('lucas').map(g => ({
    ...g,
    avg: 80,
    prevAvg: 78,
    rankLabel: 'En cours',
    comment: 'Dossier nouvellement créé — les appréciations détaillées seront ajoutées par l’équipe enseignante.',
    competencies: g.competencies.map(c => ({ ...c, score: 80 })),
    items: [
      { id: Math.floor(Math.random() * 90000) + 1000, title: 'Évaluation diagnostique', date: todayDate(), score: 80, weight: '100%', type: 'Évaluation initiale', teacherNote: 'Note initiale de référence.' }
    ]
  }));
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
    {
      id: 'u-camille',
      email: 'camille.tremblay@ecoleha.qc.ca',
      name: 'Camille Tremblay',
      role: 'eleve',
      title: 'Élève',
      grade: 'Secondaire 4 — Groupe 402',
      cycle: '2e cycle',
      homeroom: 'Local 204',
      tutor: 'M. Marc Gagnon',
      code: 'CT-402',
      initials: 'CT',
      passwordHash: null
    },
    {
      id: 'u-lucas',
      email: 'lucas.gauthier@ecoleha.qc.ca',
      name: 'Lucas Gauthier',
      role: 'eleve',
      title: 'Élève',
      grade: 'Secondaire 4 — Groupe 402',
      cycle: '2e cycle',
      homeroom: 'Local 204',
      tutor: 'M. Marc Gagnon',
      code: 'LG-402',
      initials: 'LG',
      passwordHash: null
    },
    {
      id: 'u-sarah',
      email: 'sarah.benali@ecoleha.qc.ca',
      name: 'Sarah Benali',
      role: 'eleve',
      title: 'Élève',
      grade: 'Secondaire 4 — Groupe 401',
      cycle: '2e cycle',
      homeroom: 'Local 206',
      tutor: 'Mme Sophie Bouchard',
      code: 'SB-401',
      initials: 'SB',
      passwordHash: null
    }
  ];

  const studentData = {
    'u-camille': {
      grades: buildDefaultGradesTemplate('camille'),
      reportMeta: {
        term: 'Étape 2 · 2026–2027',
        mention: 'Tableau d’honneur',
        directorComment: 'Très belle étape pour Camille. Le travail est régulier, l’attitude en classe est exemplaire et la progression en sciences confirme son sérieux. Poursuivre sur cette lancée en vue des examens de fin d’année.',
        promotionNote: 'Parcours régulier — En bonne voie pour la réussite du cycle.',
        updatedAt: '2026-12-18'
      },
      attendance: [
        { id: 1, date: '2026-12-16', period: 'P1', subject: 'Mathématiques SN', type: 'Retard (6 min)', justified: true, note: 'Transport scolaire retardé' },
        { id: 2, date: '2026-12-09', period: 'Journée', subject: 'Toutes les matières', type: 'Absence maladie', justified: true, note: 'Motif transmis par répondant' },
        { id: 3, date: '2026-12-02', period: 'P3', subject: 'Sciences & Tech.', type: 'Retard (3 min)', justified: false, note: 'En attente de justification' }
      ]
    },
    'u-lucas': {
      grades: buildDefaultGradesTemplate('lucas'),
      reportMeta: {
        term: 'Étape 2 · 2026–2027',
        mention: 'Mention très bien',
        directorComment: 'Lucas affiche une progression encourageante en mathématiques et en histoire. Maintenir la présence aux séances de récupération du lundi midi permettra de consolider les bases en sciences.',
        promotionNote: 'Suivi léger recommandé en mathématiques SN et sciences.',
        updatedAt: '2026-12-17'
      },
      attendance: [
        { id: 1, date: '2026-12-14', period: 'P1', subject: 'Mathématiques SN', type: 'Retard (12 min)', justified: false, note: 'En attente de justification parentale' },
        { id: 2, date: '2026-12-04', period: 'Après-midi', subject: 'Français / Sciences', type: 'Absence autorisée', justified: true, note: 'Rendez-vous médical' }
      ]
    },
    'u-sarah': {
      grades: buildDefaultGradesTemplate('sarah'),
      reportMeta: {
        term: 'Étape 2 · 2026–2027',
        mention: 'Félicitations du conseil',
        directorComment: 'Résultats exceptionnels dans l’ensemble des matières. L’entraide dont Sarah fait preuve au sein du groupe 401 est particulièrement appréciée par l’équipe pédagogique.',
        promotionNote: 'Admissible aux projets d’enrichissement scientifique et littéraire.',
        updatedAt: '2026-12-18'
      },
      attendance: [
        { id: 1, date: '2026-11-26', period: 'P2', subject: 'Histoire du Québec', type: 'Absence autorisée', justified: true, note: 'Compétition régionale de débat' }
      ]
    }
  };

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
      date: '2026-12-18 14:20',
      reference: { type: 'assignment', label: 'Devoir : Analyse littéraire — Chapitre 4 (22 déc.)' },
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
      date: '2026-12-17 09:45',
      reference: { type: 'event', label: 'Agenda : Récupération Mathématiques SN — 21 déc. 12:00' },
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
      date: '2026-12-15 16:00',
      reference: { type: 'announcement', label: 'Communiqué : Début du congé d’hiver' },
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
      date: '2026-12-16 11:12',
      reference: { type: 'attendance', label: 'Assiduité : Retard (12 min) — 14 déc.' },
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
    ]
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

// --- Helpers données filtrées par rôle ---

function messagesVisibleTo(db, user) {
  return db.messages.filter(m => {
    if (user.role === 'directeur') {
      return m.fromId === user.id || m.toId === user.id || m.toId === 'ALL' || (m.replies || []).some(r => r.fromId === user.id) || true;
    }
    return m.fromId === user.id || m.toId === user.id || m.toId === 'ALL';
  }).map(m => {
    const readBy = Array.isArray(m.readBy) ? m.readBy : [];
    const starredBy = Array.isArray(m.starredBy) ? m.starredBy : [];
    const archivedBy = Array.isArray(m.archivedBy) ? m.archivedBy : [];
    const isSent = m.fromId === user.id;
    const unread = !readBy.includes(user.id) && m.fromId !== user.id;
    return {
      ...m,
      folder: isSent ? 'sent' : 'inbox',
      unread,
      starred: starredBy.includes(user.id),
      archived: archivedBy.includes(user.id),
      readCount: readBy.length,
      replies: Array.isArray(m.replies) ? m.replies : []
    };
  });
}

function assignmentsVisibleTo(db, user) {
  return db.assignments
    .filter(a => a.isSchool || !a.ownerId || a.ownerId === user.id || user.role === 'directeur')
    .map(a => {
      const status = (a.statusByUser && a.statusByUser[user.id]) || a.status || 'todo';
      return {
        id: a.id,
        title: a.title,
        subject: a.subject,
        due: a.due,
        priority: a.priority || 'Normale',
        weight: a.weight || 'Tâche perso',
        details: a.details || '',
        isSchool: Boolean(a.isSchool),
        ownerId: a.ownerId || null,
        status,
        canDelete: user.role === 'directeur' || (!a.isSchool && a.ownerId === user.id)
      };
    });
}

function buildDirectory(db, user) {
  const staff = db.staff.filter(s => s.id !== user.id).map(s => ({
    id: s.id,
    name: s.name,
    role: s.title,
    email: s.email,
    group: 'Équipe école'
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
      ...staff
    ];
  }
  return staff;
}

function buildPayload(db, user) {
  const isDirector = user.role === 'directeur';
  const studentsList = db.users
    .filter(u => u.role === 'eleve')
    .map(u => {
      const sd = db.studentData[u.id] || { grades: [], attendance: [], reportMeta: {} };
      const avg = overallAvgOf(sd.grades);
      const unjustified = (sd.attendance || []).filter(a => !a.justified).length;
      return {
        ...sanitizeUser(u),
        avg,
        attendanceCount: (sd.attendance || []).length,
        unjustifiedCount: unjustified,
        mention: (sd.reportMeta && sd.reportMeta.mention) || computeMention(avg)
      };
    });

  const ownStudentData = !isDirector
    ? (db.studentData[user.id] || { grades: [], attendance: [], reportMeta: { term: db.school.term, mention: '', directorComment: '', promotionNote: '', updatedAt: todayDate() } })
    : null;

  return {
    user: sanitizeUser(user),
    permissions: {
      canEditGrades: isDirector,
      canEditAttendance: isDirector,
      canManageAnnouncements: isDirector,
      canManageResources: isDirector,
      canManageStudents: isDirector,
      canManageSchoolAssignments: isDirector,
      canBroadcastMessages: isDirector,
      canManageSchoolEvents: isDirector
    },
    school: db.school,
    student: sanitizeUser(user),
    schedule: db.schedule,
    events: db.events.filter(e => e.isSchool || !e.ownerId || e.ownerId === user.id || isDirector),
    assignments: assignmentsVisibleTo(db, user),
    resources: db.resources,
    grades: isDirector ? [] : ownStudentData.grades,
    reportMeta: isDirector ? null : ownStudentData.reportMeta,
    attendance: isDirector ? [] : ownStudentData.attendance,
    students: isDirector ? studentsList : [],
    studentData: isDirector ? db.studentData : {},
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
  res.json({
    schoolName: db.school.name,
    term: db.school.term,
    directorEmail: director ? director.email : 'directeur@ecoleha.qc.ca',
    directorEnvConfigured: envConfigured,
    directorNeedsSetup,
    demoStudents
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

app.post('/api/auth/setup-student', (req, res) => {
  const db = readDb();
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  if (!email || password.length < 6) {
    return res.status(400).json({ error: 'Courriel et mot de passe (6+ caractères) requis.' });
  }
  const student = db.users.find(u => u.role === 'eleve' && u.email.toLowerCase() === email);
  if (!student) return res.status(404).json({ error: 'Compte élève introuvable.' });
  if (student.passwordHash) {
    return res.status(409).json({ error: 'Ce compte élève est déjà activé. Connectez-vous normalement.' });
  }
  student.passwordHash = hashPassword(password);
  writeDb(db);
  const token = createSession(student.id);
  res.status(201).json({ token, user: sanitizeUser(student) });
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
    return res.status(409).json({
      error: user.role === 'directeur'
        ? 'Le compte directeur n’a pas encore de mot de passe. Utilisez l’onglet « Activer Direction ».'
        : 'Ce compte élève n’est pas encore activé. Définissez d’abord un mot de passe.',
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
  db.studentData[id] = {
    grades: createFreshGradesForNewStudent(),
    reportMeta: {
      term: db.school.term,
      mention: 'En progression',
      directorComment: 'Dossier ouvert par la direction.',
      promotionNote: 'Parcours régulier.',
      updatedAt: todayDate()
    },
    attendance: []
  };
  writeDb(db);
  res.status(201).json(sanitizeUser(student));
});

// --- Notes & Bulletins (Modification réservée au Directeur) ---

app.post('/api/students/:studentId/grades/items', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const subjectName = cleanStr(req.body.subject, 80);
  const subj = sd.grades.find(g => g.subject === subjectName);
  if (!subj) return res.status(404).json({ error: 'Matière introuvable.' });

  const title = cleanStr(req.body.title, 120);
  if (!title) return res.status(400).json({ error: 'Titre de l’évaluation requis.' });

  const maxId = subj.items.reduce((m, it) => Math.max(m, Number(it.id) || 0), 0);
  const item = {
    id: maxId + 1,
    title,
    date: cleanStr(req.body.date, 20) || todayDate(),
    score: cleanNum(req.body.score, 0, 100, 0),
    weight: `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`,
    type: cleanStr(req.body.type, 50) || 'Évaluation',
    teacherNote: cleanStr(req.body.teacherNote, 400)
  };
  subj.items.push(item);
  recalcSubjectAvg(subj);
  sd.reportMeta.updatedAt = todayDate();
  sd.reportMeta.mention = computeMention(overallAvgOf(sd.grades));
  writeDb(db);
  res.status(201).json({ item, subject: subj });
});

app.patch('/api/students/:studentId/grades/items/:itemId', requireAuth, requireRole('directeur'), (req, res) => {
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

  if (req.body.title !== undefined) foundItem.title = cleanStr(req.body.title, 120) || foundItem.title;
  if (req.body.date !== undefined) foundItem.date = cleanStr(req.body.date, 20) || foundItem.date;
  if (req.body.score !== undefined) foundItem.score = cleanNum(req.body.score, 0, 100, foundItem.score);
  if (req.body.weight !== undefined) foundItem.weight = `${cleanNum(parseWeight(req.body.weight), 1, 100, 15)}%`;
  if (req.body.type !== undefined) foundItem.type = cleanStr(req.body.type, 50) || foundItem.type;
  if (req.body.teacherNote !== undefined) foundItem.teacherNote = cleanStr(req.body.teacherNote, 400);

  recalcSubjectAvg(foundSubj);
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json({ item: foundItem, subject: foundSubj });
});

app.delete('/api/students/:studentId/grades/items/:itemId', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const itemId = Number(req.params.itemId);
  let updated = null;
  for (const g of sd.grades) {
    const idx = g.items.findIndex(x => Number(x.id) === itemId);
    if (idx !== -1) {
      g.items.splice(idx, 1);
      recalcSubjectAvg(g);
      updated = g;
      break;
    }
  }
  if (!updated) return res.status(404).json({ error: 'Évaluation introuvable.' });
  sd.reportMeta.updatedAt = todayDate();
  writeDb(db);
  res.json({ ok: true, subject: updated });
});

app.patch('/api/students/:studentId/grades/:subject', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const subjectName = decodeURIComponent(req.params.subject);
  const subj = sd.grades.find(g => g.subject === subjectName);
  if (!subj) return res.status(404).json({ error: 'Matière introuvable.' });

  if (req.body.comment !== undefined) subj.comment = cleanStr(req.body.comment, 1000);
  if (req.body.rankLabel !== undefined) subj.rankLabel = cleanStr(req.body.rankLabel, 40);
  if (req.body.classAvg !== undefined) subj.classAvg = cleanNum(req.body.classAvg, 0, 100, subj.classAvg);
  if (req.body.classMin !== undefined) subj.classMin = cleanNum(req.body.classMin, 0, 100, subj.classMin);
  if (req.body.classMax !== undefined) subj.classMax = cleanNum(req.body.classMax, 0, 100, subj.classMax);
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

// --- Assiduité (Directeur uniquement pour création/modification/suppression) ---

app.post('/api/students/:studentId/attendance', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const sd = db.studentData[req.params.studentId];
  if (!sd) return res.status(404).json({ error: 'Dossier élève introuvable.' });

  const date = cleanStr(req.body.date, 20) || todayDate();
  const type = cleanStr(req.body.type, 80);
  if (!type) return res.status(400).json({ error: 'Type de mention requis.' });

  const id = sd.attendance.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const entry = {
    id,
    date,
    period: cleanStr(req.body.period, 40) || 'P1',
    subject: cleanStr(req.body.subject, 80) || 'Toutes les matières',
    type,
    justified: Boolean(req.body.justified),
    note: cleanStr(req.body.note, 300) || (req.body.justified ? 'Justifié par la direction' : 'En attente de justification')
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

app.post('/api/assignments', requireAuth, (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 140);
  const subject = cleanStr(req.body.subject, 80);
  const due = cleanStr(req.body.due, 20);
  if (!title || !subject || !due) return res.status(400).json({ error: 'Champs requis manquants.' });

  const isDirector = req.user.role === 'directeur';
  const isSchool = isDirector && Boolean(req.body.isSchool !== false);
  const id = db.assignments.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const item = {
    id,
    title,
    subject,
    due,
    priority: ['Haute', 'Normale', 'Basse'].includes(req.body.priority) ? req.body.priority : 'Normale',
    weight: isSchool ? (cleanStr(req.body.weight, 20) || '10%') : 'Tâche perso',
    details: cleanStr(req.body.details, 600),
    isSchool,
    ownerId: isSchool ? null : req.user.id,
    statusByUser: { [req.user.id]: 'todo' }
  };
  db.assignments.unshift(item);
  writeDb(db);
  res.status(201).json(item);
});

app.patch('/api/assignments/:id', requireAuth, (req, res) => {
  const db = readDb();
  const item = db.assignments.find(a => a.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });

  if (!item.isSchool && item.ownerId && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Accès refusé.' });
  }
  if (req.body.status && ['todo', 'in_progress', 'submitted'].includes(req.body.status)) {
    if (!item.statusByUser) item.statusByUser = {};
    item.statusByUser[req.user.id] = req.body.status;
  }
  if (req.body.priority && req.user.role === 'directeur') {
    if (['Haute', 'Normale', 'Basse'].includes(req.body.priority)) item.priority = req.body.priority;
  }
  writeDb(db);
  res.json(item);
});

app.delete('/api/assignments/:id', requireAuth, (req, res) => {
  const db = readDb();
  const item = db.assignments.find(a => a.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });
  if (item.isSchool && req.user.role !== 'directeur') {
    return res.status(403).json({ error: 'Seule la direction peut supprimer un devoir officiel.' });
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

// --- Contenus de cours (Création/suppression réservées au Directeur) ---

app.post('/api/resources', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
  const title = cleanStr(req.body.title, 140);
  const subject = cleanStr(req.body.subject, 80);
  if (!title || !subject) return res.status(400).json({ error: 'Titre et matière requis.' });

  const id = db.resources.reduce((m, r) => Math.max(m, r.id), 0) + 1;
  const resource = {
    id,
    subject,
    title,
    type: cleanStr(req.body.type, 30) || 'PDF',
    updatedAt: todayDate(),
    teacher: cleanStr(req.body.teacher, 80) || req.user.name,
    size: cleanStr(req.body.size, 30) || 'Document',
    description: cleanStr(req.body.description, 300)
  };
  db.resources.unshift(resource);
  writeDb(db);
  res.status(201).json(resource);
});

app.delete('/api/resources/:id', requireAuth, requireRole('directeur'), (req, res) => {
  const db = readDb();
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
      toRole = recipientUser.role === 'directeur' ? 'Directeur — École HA' : `Élève · ${recipientUser.grade}`;
    } else if (recipientStaff) {
      toName = recipientStaff.name;
      toRole = `${recipientStaff.role === 'enseignant' ? 'Enseignant' : 'Direction'} · ${recipientStaff.title}`;
    } else {
      return res.status(404).json({ error: 'Destinataire introuvable.' });
    }
  }

  const refLabel = cleanStr(req.body.referenceLabel, 140);
  const id = db.messages.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const msg = {
    id,
    fromId: req.user.id,
    from: req.user.name,
    fromRole: req.user.role === 'directeur' ? 'Directeur — École HA' : `Élève · ${req.user.grade}`,
    fromEmail: req.user.email,
    toId,
    to: toName,
    toRole,
    subject,
    category: ['Académique', 'Administratif', 'Suivi', 'Rappel', 'Général'].includes(req.body.category)
      ? req.body.category
      : 'Général',
    priority: ['Haute', 'Normale', 'Basse'].includes(req.body.priority) ? req.body.priority : 'Normale',
    date: nowStamp(),
    reference: refLabel ? { type: 'context', label: refLabel } : null,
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

  const canAccess = req.user.role === 'directeur' || msg.fromId === req.user.id || msg.toId === req.user.id || msg.toId === 'ALL';
  if (!canAccess) return res.status(403).json({ error: 'Accès refusé.' });

  const body = cleanStr(req.body.body, 2500);
  if (!body) return res.status(400).json({ error: 'Votre réponse ne peut pas être vide.' });

  if (!Array.isArray(msg.replies)) msg.replies = [];
  const reply = {
    id: msg.replies.reduce((m, r) => Math.max(m, r.id), 0) + 1,
    fromId: req.user.id,
    from: req.user.name,
    fromRole: req.user.role === 'directeur' ? 'Directeur — École HA' : `Élève · ${req.user.grade}`,
    date: nowStamp(),
    body
  };
  msg.replies.push(reply);
  msg.date = reply.date;
  msg.readBy = [req.user.id]; // marque non lu pour l'autre partie
  writeDb(db);
  res.status(201).json(reply);
});

app.patch('/api/messages/:id/read', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable.' });
  const canAccess = req.user.role === 'directeur' || msg.fromId === req.user.id || msg.toId === req.user.id || msg.toId === 'ALL';
  if (!canAccess) return res.status(403).json({ error: 'Accès refusé.' });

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
  res.json({ ok: true, unread: !msg.readBy.includes(req.user.id) });
});

app.patch('/api/messages/:id/star', requireAuth, (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable.' });
  const canAccess = req.user.role === 'directeur' || msg.fromId === req.user.id || msg.toId === req.user.id || msg.toId === 'ALL';
  if (!canAccess) return res.status(403).json({ error: 'Accès refusé.' });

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
  const canAccess = req.user.role === 'directeur' || msg.fromId === req.user.id || msg.toId === req.user.id || msg.toId === 'ALL';
  if (!canAccess) return res.status(403).json({ error: 'Accès refusé.' });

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

app.listen(PORT, '0.0.0.0', () => {
  readDb();
  console.log(`Plix Portail (École HA) → http://localhost:${PORT}`);
});