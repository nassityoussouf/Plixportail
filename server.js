const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DEFAULT_DB = {
  student: {
    name: 'Camille Tremblay',
    grade: 'Secondaire 4 — Groupe 402',
    school: 'École HA',
    cycle: '2e cycle',
    homeroom: 'Local 204',
    tutor: 'M. Marc Gagnon',
    email: 'camille.tremblay@ecoleha.qc.ca',
    term: 'Étape 2 · 2026–2027'
  },
  schedule: [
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
  ],
  events: [
    { id: 1, date: '2026-12-21', time: '12:00', title: 'Récupération Mathématiques SN', place: 'Local 204', category: 'Soutien' },
    { id: 2, date: '2026-12-22', time: '09:45', title: 'Remise — Analyse littéraire ch. 4', place: 'Portail', category: 'Échéance' },
    { id: 3, date: '2026-12-23', time: '15:15', title: 'Répétition club de théâtre', place: 'Auditorium', category: 'Parascolaire' },
    { id: 4, date: '2027-01-12', time: '08:15', title: 'Examen de synthèse — Sciences', place: 'Labo 305', category: 'Examen' }
  ],
  assignments: [
    { id: 1, title: 'Exercices fonctions quadratiques (p. 112–114)', subject: 'Mathématiques SN', due: '2026-12-21', status: 'todo', priority: 'Haute', weight: '10%', details: 'Compléter les numéros 1 à 14 en détaillant toutes les étapes de factorisation.' },
    { id: 2, title: 'Analyse littéraire — Chapitre 4', subject: 'Français', due: '2026-12-22', status: 'in_progress', priority: 'Haute', weight: '15%', details: '500 à 600 mots avec deux citations exactes tirées du roman et une conclusion ouverte.' },
    { id: 3, title: 'Rapport de laboratoire : circuits électriques', subject: 'Sciences & Tech.', due: '2026-12-18', status: 'submitted', priority: 'Normale', weight: '20%', details: 'Inclure le tableau de mesures, le schéma normalisé et la source d’erreur principale.' },
    { id: 4, title: 'Ligne du temps : Révolution tranquille', subject: 'Histoire du Québec', due: '2026-12-23', status: 'todo', priority: 'Normale', weight: '10%', details: 'Sélectionner 8 événements majeurs entre 1960 et 1970 et justifier leur impact.' },
    { id: 5, title: 'Oral presentation draft — Climate solutions', subject: 'Anglais enrichi', due: '2026-12-28', status: 'in_progress', priority: 'Basse', weight: '15%', details: 'Plan structuré de 3 minutes avec vocabulaire technique et supports visuels.' }
  ],
  resources: [
    { id: 1, subject: 'Mathématiques SN', title: 'Aide-mémoire : Formule quadratique & paraboles', type: 'PDF', updatedAt: '2026-12-16', teacher: 'M. Gagnon', size: '1.4 Mo' },
    { id: 2, subject: 'Mathématiques SN', title: 'Capsule vidéo : Compléter le carré pas à pas', type: 'Vidéo', updatedAt: '2026-12-14', teacher: 'M. Gagnon', size: '11 min' },
    { id: 3, subject: 'Français', title: 'Grille d’évaluation — Texte argumentatif', type: 'PDF', updatedAt: '2026-12-15', teacher: 'Mme Bouchard', size: '420 Ko' },
    { id: 4, subject: 'Sciences & Tech.', title: 'Simulateur de circuits en série et parallèle', type: 'Lien', updatedAt: '2026-12-11', teacher: 'Mme Lavoie', size: 'Externe' },
    { id: 5, subject: 'Histoire du Québec', title: 'Dossier documentaire : 1960–1980', type: 'PDF', updatedAt: '2026-12-10', teacher: 'M. Roy', size: '3.2 Mo' },
    { id: 6, subject: 'Anglais enrichi', title: 'Transition words & academic connectors', type: 'Guide', updatedAt: '2026-12-09', teacher: 'Mme Patel', size: '280 Ko' }
  ],
  grades: [
    {
      subject: 'Mathématiques SN',
      avg: 88,
      classAvg: 79,
      teacher: 'M. Gagnon',
      items: [
        { title: 'Mini-test algèbre', date: '2026-11-04', score: 85, weight: '10%' },
        { title: 'Examen fonction affine', date: '2026-11-22', score: 91, weight: '25%' },
        { title: 'Devoir noté #3', date: '2026-12-08', score: 87, weight: '15%' }
      ]
    },
    {
      subject: 'Français',
      avg: 91,
      classAvg: 82,
      teacher: 'Mme Bouchard',
      items: [
        { title: 'Compréhension de lecture', date: '2026-11-10', score: 94, weight: '20%' },
        { title: 'Production écrite #1', date: '2026-11-28', score: 89, weight: '25%' },
        { title: 'Exposé oral', date: '2026-12-11', score: 90, weight: '15%' }
      ]
    },
    {
      subject: 'Sciences & Tech.',
      avg: 84,
      classAvg: 77,
      teacher: 'Mme Lavoie',
      items: [
        { title: 'Labo concentration', date: '2026-11-12', score: 82, weight: '15%' },
        { title: 'Examen électricité', date: '2026-12-02', score: 86, weight: '30%' }
      ]
    },
    {
      subject: 'Histoire du Québec',
      avg: 89,
      classAvg: 81,
      teacher: 'M. Roy',
      items: [
        { title: 'Analyse de sources', date: '2026-11-18', score: 88, weight: '20%' },
        { title: 'Examen 1840–1945', date: '2026-12-05', score: 90, weight: '25%' }
      ]
    },
    {
      subject: 'Anglais enrichi',
      avg: 93,
      classAvg: 85,
      teacher: 'Mme Patel',
      items: [
        { title: 'Listening assessment', date: '2026-11-15', score: 95, weight: '20%' },
        { title: 'Essay draft review', date: '2026-12-04', score: 91, weight: '20%' }
      ]
    }
  ],
  attendance: [
    { id: 1, date: '2026-12-16', period: 'P1', subject: 'Mathématiques SN', type: 'Retard (6 min)', justified: true, note: 'Transport scolaire retardé' },
    { id: 2, date: '2026-12-09', period: 'Journée', subject: 'Toutes les matières', type: 'Absence maladie', justified: true, note: 'Motif transmis par répondant' },
    { id: 3, date: '2026-12-02', period: 'P3', subject: 'Sciences & Tech.', type: 'Retard (3 min)', justified: false, note: 'En attente de justification' }
  ],
  messages: [
    {
      id: 1,
      folder: 'inbox',
      from: 'Mme Bouchard (Français)',
      to: 'Camille Tremblay',
      subject: 'Consignes pour l’analyse littéraire',
      date: '2026-12-18 14:20',
      body: 'Bonjour Camille,\n\nN’oublie pas d’ajouter deux citations tirées du chapitre 4 dans ton développement et de vérifier la mise en page des références avant mardi matin.\n\nBonne fin de semaine,',
      unread: true
    },
    {
      id: 2,
      folder: 'inbox',
      from: 'M. Gagnon (Mathématiques)',
      to: 'Camille Tremblay',
      subject: 'Récupération avant l’examen de janvier',
      date: '2026-12-17 09:45',
      body: 'Une séance de récupération aura lieu lundi midi au local 204 pour réviser la factorisation et le sommet de la parabole. Apporte ton cahier d’exercices.',
      unread: true
    },
    {
      id: 3,
      folder: 'inbox',
      from: 'Direction — École HA',
      to: 'Tous les élèves Sec. 4',
      subject: 'Horaire spécial de la dernière semaine',
      date: '2026-12-15 16:00',
      body: 'Veuillez noter que les casiers devront être vidés au plus tard le mercredi 23 décembre à 15 h 15.',
      unread: false
    }
  ],
  notes: [
    { id: 1, title: 'À réviser en maths', tag: 'Examen', content: 'Formule quadratique, sommet de la parabole (h, k), axe de symétrie et discriminant b² - 4ac.', pinned: true, updatedAt: '2026-12-18' },
    { id: 2, title: 'Matériel labo sciences', tag: 'Rappel', content: 'Apporter sarrau, lunettes de sécurité et cahier quadrillé pour la séance de mardi.', pinned: false, updatedAt: '2026-12-17' },
    { id: 3, title: 'Idées d’exposé en anglais', tag: 'Projet', content: 'Énergies solaires urbaines, toits verts à Montréal, pistes cyclables quatre saisons.', pinned: false, updatedAt: '2026-12-14' }
  ],
  announcements: [
    { id: 1, date: '2026-12-18', author: 'Direction', category: 'Vie scolaire', title: 'Début du congé d’hiver', body: 'Les cours se terminent le mercredi 23 décembre à 15 h 00. La rentrée aura lieu le jeudi 7 janvier 2027 selon le jour 2.' },
    { id: 2, date: '2026-12-16', author: 'Bibliothèque', category: 'Ressources', title: 'Prolongation des prêts de livres', body: 'Tous les romans empruntés avant le congé sont automatiquement prolongés jusqu’au 15 janvier 2027.' }
  ]
};

function readDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

app.get('/api/data', (req, res) => res.json(readDb()));

// Devoirs
app.post('/api/assignments', (req, res) => {
  const db = readDb();
  const { title, subject, due, priority = 'Normale', details = '' } = req.body;
  if (!title || !subject || !due) return res.status(400).json({ error: 'Champs requis manquants' });
  const id = db.assignments.reduce((m, a) => Math.max(m, a.id), 0) + 1;
  const item = { id, title, subject, due, priority, status: 'todo', weight: 'Tâche perso', details };
  db.assignments.unshift(item);
  writeDb(db);
  res.status(201).json(item);
});

app.patch('/api/assignments/:id', (req, res) => {
  const db = readDb();
  const item = db.assignments.find(a => a.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Devoir introuvable' });
  if (req.body.status) item.status = req.body.status;
  if (req.body.priority) item.priority = req.body.priority;
  writeDb(db);
  res.json(item);
});

app.delete('/api/assignments/:id', (req, res) => {
  const db = readDb();
  db.assignments = db.assignments.filter(a => a.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

// Événements agenda
app.post('/api/events', (req, res) => {
  const db = readDb();
  const { date, time, title, place, category = 'Personnel' } = req.body;
  if (!date || !title) return res.status(400).json({ error: 'Date et titre requis' });
  const id = db.events.reduce((m, e) => Math.max(m, e.id), 0) + 1;
  const ev = { id, date, time: time || '—', title, place: place || 'École HA', category };
  db.events.push(ev);
  db.events.sort((a, b) => a.date.localeCompare(b.date));
  writeDb(db);
  res.status(201).json(ev);
});

// Messagerie
app.post('/api/messages', (req, res) => {
  const db = readDb();
  const { to, subject, body } = req.body;
  if (!to || !subject || !body) return res.status(400).json({ error: 'Champs requis manquants' });
  const id = db.messages.reduce((m, x) => Math.max(m, x.id), 0) + 1;
  const msg = {
    id,
    folder: 'sent',
    from: db.student.name,
    to,
    subject,
    date: new Date().toISOString().slice(0, 16).replace('T', ' '),
    body,
    unread: false
  };
  db.messages.unshift(msg);
  writeDb(db);
  res.status(201).json(msg);
});

app.patch('/api/messages/:id/read', (req, res) => {
  const db = readDb();
  const msg = db.messages.find(m => m.id === Number(req.params.id));
  if (!msg) return res.status(404).json({ error: 'Message introuvable' });
  msg.unread = !msg.unread;
  writeDb(db);
  res.json(msg);
});

// Notes personnelles
app.post('/api/notes', (req, res) => {
  const db = readDb();
  const { title, content, tag = 'Général' } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Titre et contenu requis' });
  const id = db.notes.reduce((m, n) => Math.max(m, n.id), 0) + 1;
  const note = { id, title, content, tag, pinned: false, updatedAt: new Date().toISOString().slice(0, 10) };
  db.notes.unshift(note);
  writeDb(db);
  res.status(201).json(note);
});

app.patch('/api/notes/:id/pin', (req, res) => {
  const db = readDb();
  const note = db.notes.find(n => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Note introuvable' });
  note.pinned = !note.pinned;
  writeDb(db);
  res.json(note);
});

app.delete('/api/notes/:id', (req, res) => {
  const db = readDb();
  db.notes = db.notes.filter(n => n.id !== Number(req.params.id));
  writeDb(db);
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Plix Portail (École HA) → http://localhost:${PORT}`);
});