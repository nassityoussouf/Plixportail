import { asc, desc, eq, sql } from 'drizzle-orm';
import fs from 'node:fs';
import path from 'node:path';
import { db } from './index.ts';
import {
  announcements,
  assignments,
  attendanceEntries,
  behaviorEntries,
  behaviorRules,
  courseQuestions,
  events,
  gradebookTests,
  messages,
  personalNotes,
  resources,
  scheduleSlots,
  schoolSettings,
  sessions,
  studentGradeItems,
  studentReportMeta,
  studentSubjectRecords,
  users,
} from './schema.ts';
import { DEFAULT_EXTENDED_SCHOOL_SETTINGS } from '../lib/school-defaults.ts';

export const DEFAULT_BEHAVIOR_RULES = [
  {
    code: 'bavardage',
    label: 'Bavardage',
    polarity: 'negative',
    points: 2,
    category: 'Discipline',
    description: 'Bavardage répétitif perturbant le déroulement du cours.',
    sortOrder: 1,
  },
  {
    code: 'flanage',
    label: 'Flânage',
    polarity: 'negative',
    points: 3,
    category: 'Discipline',
    description: 'Déplacement non autorisé ou flânage dans les couloirs / hors du local.',
    sortOrder: 2,
  },
  {
    code: 'non_port_uniforme',
    label: 'Non-port de l’uniforme',
    polarity: 'negative',
    points: 2,
    category: 'Tenue',
    description: 'Tenue non conforme au code vestimentaire / uniforme scolaire.',
    sortOrder: 3,
  },
  {
    code: 'bon_comportement',
    label: 'Bon comportement',
    polarity: 'positive',
    points: 2,
    category: 'Comportement',
    description: 'Attitude respectueuse, écoute active et coopération en classe.',
    sortOrder: 4,
  },
  {
    code: 'assiduite',
    label: 'Assiduité',
    polarity: 'positive',
    points: 3,
    category: 'Assiduité',
    description: 'Présence régulière, ponctualité constante et engagement continu.',
    sortOrder: 5,
  },
  {
    code: 'comportement_exemplaire',
    label: 'Comportement exemplaire en classe',
    polarity: 'positive',
    points: 5,
    category: 'Comportement',
    description: 'Leadership positif, entraide remarquable et attitude exemplaire.',
    sortOrder: 6,
  },
] as const;

let _seedPromise: Promise<void> | null = null;

function wrapDbError(context: string, error: unknown): Error {
  console.error(`[DB] ${context}:`, error);
  return new Error('Erreur lors de l’accès à la base de données. Veuillez réessayer.', {
    cause: error,
  });
}

async function resetSerialSeq(tableName: string) {
  // Sync serial sequence safely after explicit seeded IDs
  const allowed = new Set([
    'gradebook_tests',
    'assignments',
    'messages',
    'resources',
    'schedule_slots',
    'events',
    'personal_notes',
    'announcements',
    'course_questions',
    'attendance_entries',
    'behavior_entries',
    'behavior_rules',
    'student_grade_items',
    'student_subject_records',
    'uploaded_files',
    'users',
  ]);
  if (!allowed.has(tableName)) return;
  await db.execute(
    sql.raw(
      `SELECT setval(pg_get_serial_sequence('${tableName}', 'id'), COALESCE((SELECT MAX(id) FROM "${tableName}"), 1), true);`
    )
  );
}

export async function ensureSeeded(): Promise<void> {
  if (_seedPromise) return _seedPromise;
  _seedPromise = (async () => {
    try {
      // 1. Always guarantee default behavior rules exist (idempotent upsert by code)
      for (const rule of DEFAULT_BEHAVIOR_RULES) {
        await db
          .insert(behaviorRules)
          .values({
            code: rule.code,
            label: rule.label,
            polarity: rule.polarity,
            points: rule.points,
            category: rule.category,
            description: rule.description,
            isActive: true,
            sortOrder: rule.sortOrder,
          })
          .onConflictDoNothing({ target: behaviorRules.code });
      }

      // 2. Check if users are already seeded in PostgreSQL
      const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
      if (existingUsers.length > 0) {
        // Ensure school_settings exists
        const existingSchool = await db.select({ id: schoolSettings.id }).from(schoolSettings).limit(1);
        if (!existingSchool.length) {
          await db
            .insert(schoolSettings)
            .values({
              id: 1,
              name: 'École HA',
              term: 'Étape 2 · 2026–2027',
              year: '2026–2027',
              city: 'Montréal, Québec',
              schemaVersion: 2,
            })
            .onConflictDoNothing();
        }
        return;
      }

      // 3. Seed from data/db.json if present (migrating the 20 blank Secondary 4 - 401 students + all portal data)
      const legacyPath = path.join(process.cwd(), 'data', 'db.json');
      if (!fs.existsSync(legacyPath)) {
        return;
      }
      const raw = JSON.parse(fs.readFileSync(legacyPath, 'utf8'));

      const school = raw.school || {
        name: 'École HA',
        term: 'Étape 2 · 2026–2027',
        year: '2026–2027',
        city: 'Montréal, Québec',
      };
      await db
        .insert(schoolSettings)
        .values({
          id: 1,
          name: school.name,
          term: school.term,
          year: school.year || '2026–2027',
          city: school.city || 'Montréal, Québec',
          schemaVersion: raw.schemaVersion || 2,
        })
        .onConflictDoNothing();

      for (const u of raw.users || []) {
        await db
          .insert(users)
          .values({
            legacyId: String(u.id),
            email: String(u.email).toLowerCase(),
            name: String(u.name),
            role: String(u.role),
            title: u.title || null,
            subject: u.subject || null,
            grade: u.grade || null,
            cycle: u.cycle || null,
            homeroom: u.homeroom || null,
            tutor: u.tutor || null,
            code: u.code || null,
            initials: u.initials || null,
            passwordHash: u.passwordHash || null,
          })
          .onConflictDoNothing({ target: users.legacyId });
      }

      for (const t of raw.tests || []) {
        await db
          .insert(gradebookTests)
          .values({
            id: Number(t.id),
            subject: String(t.subject),
            title: String(t.title),
            type: String(t.type || 'Test'),
            date: String(t.date || '2026-12-21'),
            maxScore: Number(t.maxScore) || 20,
            weight: String(t.weight || '15%'),
            createdBy: t.createdBy || null,
          })
          .onConflictDoNothing();
      }

      const studentData = raw.studentData || {};
      for (const [stuId, sd] of Object.entries<any>(studentData)) {
        const meta = sd.reportMeta || {};
        await db
          .insert(studentReportMeta)
          .values({
            studentLegacyId: stuId,
            term: meta.term || school.term,
            mention: meta.mention || 'En attente de notes',
            directorComment: meta.directorComment || '',
            promotionNote: meta.promotionNote || 'Parcours régulier.',
            updatedAt: meta.updatedAt || '2026-12-22',
          })
          .onConflictDoNothing();

        for (const g of sd.grades || []) {
          await db
            .insert(studentSubjectRecords)
            .values({
              studentLegacyId: stuId,
              subject: String(g.subject),
              code: g.code || null,
              teacher: g.teacher || null,
              credits: g.credits || null,
              weightTerm: g.weightTerm || '20%',
              prevAvg: g.prevAvg === null || g.prevAvg === undefined ? null : Number(g.prevAvg),
              avg: g.avg === null || g.avg === undefined ? null : Number(g.avg),
              classAvg: g.classAvg === null || g.classAvg === undefined ? null : Number(g.classAvg),
              classMin: g.classMin === null || g.classMin === undefined ? null : Number(g.classMin),
              classMax: g.classMax === null || g.classMax === undefined ? null : Number(g.classMax),
              rankLabel: g.rankLabel || '—',
              comment: g.comment || '',
              competencies: Array.isArray(g.competencies) ? g.competencies : [],
            })
            .onConflictDoNothing();

          for (const it of g.items || []) {
            await db.insert(studentGradeItems).values({
              studentLegacyId: stuId,
              subject: String(g.subject),
              testId: it.testId ? Number(it.testId) : null,
              title: String(it.title),
              type: String(it.type || 'Test'),
              date: String(it.date || '2026-12-21'),
              rawScore: it.rawScore === null || it.rawScore === undefined ? null : Number(it.rawScore),
              maxScore: it.maxScore === null || it.maxScore === undefined ? 20 : Number(it.maxScore),
              score: it.score === null || it.score === undefined ? null : Number(it.score),
              weight: String(it.weight || '15%'),
              teacherNote: it.teacherNote || '',
            });
          }
        }

        for (const att of sd.attendance || []) {
          await db.insert(attendanceEntries).values({
            studentLegacyId: stuId,
            date: String(att.date || '2026-12-21'),
            period: String(att.period || 'P1'),
            subject: att.subject || '',
            type: String(att.type || 'Mention'),
            note: att.note || '',
            justified: Boolean(att.justified),
            createdBy: att.createdBy || null,
          });
        }
      }

      for (const a of raw.assignments || []) {
        await db
          .insert(assignments)
          .values({
            id: Number(a.id),
            title: String(a.title),
            subject: String(a.subject),
            groupName: String(a.group || 'Secondaire 4 — Groupe 401'),
            type: String(a.type || (a.isSchool ? 'Devoir noté' : 'Tâche personnelle')),
            due: String(a.due),
            dueTime: String(a.dueTime || '23:59'),
            priority: String(a.priority || 'Normale'),
            weight: String(a.weight || '10%'),
            maxScore: a.maxScore === null || a.maxScore === undefined ? null : Number(a.maxScore),
            estimatedMinutes: String(a.estimatedMinutes || ''),
            submissionMode: String(a.submissionMode || 'Portail en ligne'),
            latePolicy: String(a.latePolicy || 'Accepté avec pénalité'),
            attachmentName: String(a.attachmentName || ''),
            attachmentUrl: String(a.attachmentUrl || ''),
            details: String(a.details || ''),
            isSchool: Boolean(a.isSchool),
            ownerId: a.ownerId || null,
            statusByUser: a.statusByUser || {},
          })
          .onConflictDoNothing();
      }

      for (const m of raw.messages || []) {
        await db
          .insert(messages)
          .values({
            id: Number(m.id),
            fromId: String(m.fromId),
            fromName: String(m.from),
            fromRole: m.fromRole || null,
            fromEmail: m.fromEmail || null,
            toId: String(m.toId),
            toName: String(m.to),
            toRole: m.toRole || null,
            subject: String(m.subject),
            category: String(m.category || 'Général'),
            priority: String(m.priority || 'Normale'),
            date: String(m.date),
            reference: m.reference || null,
            body: String(m.body),
            readBy: Array.isArray(m.readBy) ? m.readBy : [],
            starredBy: Array.isArray(m.starredBy) ? m.starredBy : [],
            archivedBy: Array.isArray(m.archivedBy) ? m.archivedBy : [],
            replies: Array.isArray(m.replies) ? m.replies : [],
            status: String(m.status || 'open'),
            attachments: Array.isArray(m.attachments) ? m.attachments : [],
          })
          .onConflictDoNothing();
      }

      for (const r of raw.resources || []) {
        await db
          .insert(resources)
          .values({
            id: Number(r.id),
            subject: String(r.subject),
            title: String(r.title),
            type: String(r.type || 'PDF'),
            updatedAt: String(r.updatedAt || '2026-12-21'),
            teacher: String(r.teacher || 'Équipe HA'),
            size: String(r.size || 'Document'),
            description: String(r.description || ''),
          })
          .onConflictDoNothing();
      }

      for (const s of raw.schedule || []) {
        await db
          .insert(scheduleSlots)
          .values({
            day: String(s.day),
            period: String(s.period),
            time: String(s.time),
            subject: String(s.subject),
            room: String(s.room),
            teacher: String(s.teacher),
          });
      }

      for (const e of raw.events || []) {
        await db
          .insert(events)
          .values({
            id: Number(e.id),
            date: String(e.date),
            time: String(e.time || ''),
            title: String(e.title),
            place: String(e.place || ''),
            category: String(e.category || 'Échéance'),
            ownerId: e.ownerId || null,
            isSchool: Boolean(e.isSchool),
          })
          .onConflictDoNothing();
      }

      for (const n of raw.notes || []) {
        await db
          .insert(personalNotes)
          .values({
            id: Number(n.id),
            title: String(n.title),
            tag: String(n.tag || 'Général'),
            content: String(n.content),
            pinned: Boolean(n.pinned),
            updatedAt: String(n.updatedAt || '2026-12-21'),
            ownerId: String(n.ownerId),
          })
          .onConflictDoNothing();
      }

      for (const ann of raw.announcements || []) {
        await db
          .insert(announcements)
          .values({
            id: Number(ann.id),
            date: String(ann.date),
            author: String(ann.author),
            category: String(ann.category || 'Vie scolaire'),
            title: String(ann.title),
            body: String(ann.body),
            priority: String(ann.priority || 'Normale'),
          })
          .onConflictDoNothing();
      }

      for (const tbl of [
        'gradebook_tests',
        'assignments',
        'messages',
        'resources',
        'schedule_slots',
        'events',
        'personal_notes',
        'announcements',
        'attendance_entries',
        'behavior_entries',
        'behavior_rules',
        'student_grade_items',
        'student_subject_records',
        'users',
      ]) {
        await resetSerialSeq(tbl);
      }
    } catch (error) {
      _seedPromise = null;
      throw wrapDbError('ensureSeeded', error);
    }
  })();
  return _seedPromise;
}

export async function getSessionUser(token: string) {
  await ensureSeeded();
  try {
    const rows = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userLegacyId, users.legacyId))
      .where(eq(sessions.token, token))
      .limit(1);
    return rows[0]?.user || null;
  } catch (error) {
    throw wrapDbError('getSessionUser', error);
  }
}

export async function createSessionInDb(token: string, userLegacyId: string) {
  await ensureSeeded();
  try {
    await db.insert(sessions).values({ token, userLegacyId });
  } catch (error) {
    throw wrapDbError('createSessionInDb', error);
  }
}

export async function deleteSessionInDb(token: string) {
  try {
    await db.delete(sessions).where(eq(sessions.token, token));
  } catch (error) {
    throw wrapDbError('deleteSessionInDb', error);
  }
}

export async function deleteSessionsForUser(userLegacyId: string, exceptToken?: string) {
  try {
    const all = await db
      .select({ token: sessions.token })
      .from(sessions)
      .where(eq(sessions.userLegacyId, userLegacyId));
    for (const row of all) {
      if (exceptToken && row.token === exceptToken) continue;
      await db.delete(sessions).where(eq(sessions.token, row.token));
    }
  } catch (error) {
    throw wrapDbError('deleteSessionsForUser', error);
  }
}

export async function linkOrCreateFirebaseUser(uid: string, email: string, name?: string) {
  await ensureSeeded();
  try {
    const cleanEmail = email.trim().toLowerCase();
    const existingByUid = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existingByUid[0]) {
      const updated = await db
        .update(users)
        .set({ email: cleanEmail })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }
    const existingByEmail = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
    if (existingByEmail[0]) {
      const updated = await db
        .update(users)
        .set({ uid })
        .where(eq(users.email, cleanEmail))
        .returning();
      return updated[0];
    }
    const legacyId = `u-fb-${Date.now().toString(36)}`;
    const displayName = (name || cleanEmail.split('@')[0] || 'Élève').trim();
    const initials =
      displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'HA';
    const inserted = await db
      .insert(users)
      .values({
        legacyId,
        uid,
        email: cleanEmail,
        name: displayName,
        role: 'eleve',
        title: 'Élève',
        grade: 'Secondaire 4 — Groupe 401',
        cycle: '2e cycle',
        homeroom: 'Local 204',
        tutor: 'Mme Sophie Bouchard',
        code: `401-${Math.floor(100 + Math.random() * 899)}`,
        initials,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: cleanEmail },
      })
      .returning();
    await ensureStudentScaffoldInDb(inserted[0].legacyId);
    return inserted[0];
  } catch (error) {
    throw wrapDbError('linkOrCreateFirebaseUser', error);
  }
}

export async function ensureStudentScaffoldInDb(studentLegacyId: string) {
  const defaultSubjects = [
    { subject: 'Mathématiques SN', code: 'MAT-414', teacher: 'M. Marc Gagnon', credits: '6 unités', weightTerm: '20%', comps: [{ name: 'Résoudre une situation-problème', weight: '30%', score: null }, { name: 'Raisonnement mathématique', weight: '70%', score: null }] },
    { subject: 'Français', code: 'FRA-406', teacher: 'Mme Sophie Bouchard', credits: '6 unités', weightTerm: '20%', comps: [{ name: 'Lire et apprécier des textes', weight: '40%', score: null }, { name: 'Écrire des textes variés', weight: '40%', score: null }, { name: 'Communiquer oralement', weight: '20%', score: null }] },
    { subject: 'Sciences & Tech.', code: 'ST-404', teacher: 'M. David Lavoie', credits: '4 unités', weightTerm: '20%', comps: [{ name: 'Chercher des réponses', weight: '40%', score: null }, { name: 'Mettre à profit ses connaissances', weight: '60%', score: null }] },
    { subject: 'Histoire du Québec', code: 'HQC-404', teacher: 'Mme Julie Roy', credits: '4 unités', weightTerm: '20%', comps: [{ name: 'Caractériser une période', weight: '50%', score: null }, { name: 'Interpréter une réalité sociale', weight: '50%', score: null }] },
    { subject: 'Anglais enrichi', code: 'ANG-406', teacher: 'Mme Nadia Patel', credits: '4 unités', weightTerm: '20%', comps: [{ name: 'Interacts orally in English', weight: '40%', score: null }, { name: 'Reinvests understanding', weight: '30%', score: null }, { name: 'Writes and produces texts', weight: '30%', score: null }] },
  ];
  for (const s of defaultSubjects) {
    await db
      .insert(studentSubjectRecords)
      .values({
        studentLegacyId,
        subject: s.subject,
        code: s.code,
        teacher: s.teacher,
        credits: s.credits,
        weightTerm: s.weightTerm,
        prevAvg: null,
        avg: null,
        classAvg: null,
        classMin: null,
        classMax: null,
        rankLabel: '—',
        comment: '',
        competencies: s.comps,
      })
      .onConflictDoNothing();
  }
  await db
    .insert(studentReportMeta)
    .values({
      studentLegacyId,
      term: 'Étape 2 · 2026–2027',
      mention: 'En attente de notes',
      directorComment: 'Dossier prêt pour l’année scolaire 2026–2027.',
      promotionNote: 'Parcours régulier.',
      updatedAt: new Date().toISOString().slice(0, 10),
    })
    .onConflictDoNothing();
}

export interface BehaviorSummary {
  goodPoints: number;
  badPoints: number;
  netPoints: number;
  goodCount: number;
  badCount: number;
  justifiedBadCount: number;
  totalEntries: number;
  standingLabel: string;
  byRule: Array<{
    code: string;
    label: string;
    polarity: string;
    count: number;
    totalPoints: number;
  }>;
}

export function computeBehaviorSummary(
  entries: Array<{
    ruleCode: string;
    ruleLabel: string;
    polarity: string;
    pointsDelta: number;
    justified: boolean;
  }>
): BehaviorSummary {
  let goodPoints = 0;
  let badPoints = 0;
  let goodCount = 0;
  let badCount = 0;
  let justifiedBadCount = 0;
  const ruleMap = new Map<string, { code: string; label: string; polarity: string; count: number; totalPoints: number }>();

  for (const e of entries) {
    const isPos = e.polarity === 'positive';
    const mag = Math.abs(Number(e.pointsDelta) || 0);
    if (isPos) {
      goodPoints += mag;
      goodCount += 1;
    } else if (e.justified) {
      justifiedBadCount += 1;
    } else {
      badPoints += mag;
      badCount += 1;
    }

    const key = e.ruleCode || e.ruleLabel;
    const prev = ruleMap.get(key) || {
      code: e.ruleCode,
      label: e.ruleLabel,
      polarity: e.polarity,
      count: 0,
      totalPoints: 0,
    };
    prev.count += 1;
    if (isPos) prev.totalPoints += mag;
    else if (!e.justified) prev.totalPoints -= mag;
    ruleMap.set(key, prev);
  }

  const netPoints = goodPoints - badPoints;
  let standingLabel = 'Équilibre neutre';
  if (netPoints >= 10) standingLabel = 'Conduite exemplaire';
  else if (netPoints >= 4) standingLabel = 'Très bonne conduite';
  else if (netPoints > 0) standingLabel = 'Conduite positive';
  else if (netPoints === 0 && entries.length === 0) standingLabel = 'Aucun point enregistré';
  else if (netPoints <= -8) standingLabel = 'Suivi disciplinaire requis';
  else if (netPoints < 0) standingLabel = 'Vigilance comportement';

  return {
    goodPoints,
    badPoints,
    netPoints,
    goodCount,
    badCount,
    justifiedBadCount,
    totalEntries: entries.length,
    standingLabel,
    byRule: [...ruleMap.values()].sort((a, b) => Math.abs(b.totalPoints) - Math.abs(a.totalPoints)),
  };
}

export async function getBehaviorRulesFromDb() {
  await ensureSeeded();
  try {
    return await db
      .select()
      .from(behaviorRules)
      .orderBy(asc(behaviorRules.polarity), asc(behaviorRules.sortOrder), asc(behaviorRules.id));
  } catch (error) {
    throw wrapDbError('getBehaviorRulesFromDb', error);
  }
}

export async function createBehaviorRuleInDb(input: {
  code: string;
  label: string;
  polarity: 'positive' | 'negative';
  points: number;
  category: string;
  description?: string;
}) {
  await ensureSeeded();
  try {
    const existing = await db.select().from(behaviorRules).where(eq(behaviorRules.code, input.code)).limit(1);
    const code = existing.length ? `${input.code}_${Date.now().toString(36)}` : input.code;
    const rows = await db
      .insert(behaviorRules)
      .values({
        code,
        label: input.label,
        polarity: input.polarity,
        points: Math.max(1, Math.min(100, Math.round(input.points))),
        category: input.category || 'Comportement',
        description: input.description || '',
        isActive: true,
        sortOrder: 99,
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('createBehaviorRuleInDb', error);
  }
}

export async function updateBehaviorRuleInDb(
  id: number,
  patch: { label?: string; points?: number; category?: string; description?: string; isActive?: boolean; polarity?: string }
) {
  await ensureSeeded();
  try {
    const updateSet: Record<string, unknown> = {};
    if (patch.label !== undefined) updateSet.label = patch.label;
    if (patch.points !== undefined) updateSet.points = Math.max(1, Math.min(100, Math.round(patch.points)));
    if (patch.category !== undefined) updateSet.category = patch.category;
    if (patch.description !== undefined) updateSet.description = patch.description;
    if (patch.isActive !== undefined) updateSet.isActive = Boolean(patch.isActive);
    if (patch.polarity === 'positive' || patch.polarity === 'negative') updateSet.polarity = patch.polarity;
    const rows = await db
      .update(behaviorRules)
      .set(updateSet)
      .where(eq(behaviorRules.id, id))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('updateBehaviorRuleInDb', error);
  }
}

export async function addBehaviorEntryInDb(input: {
  studentLegacyId: string;
  ruleId: number;
  date: string;
  period?: string;
  subject?: string;
  note?: string;
  customPoints?: number | null;
  justified?: boolean;
  recordedById: string;
  recordedByName: string;
}) {
  await ensureSeeded();
  try {
    const ruleRows = await db.select().from(behaviorRules).where(eq(behaviorRules.id, input.ruleId)).limit(1);
    const rule = ruleRows[0];
    if (!rule) return null;
    const mag =
      input.customPoints && Number.isFinite(input.customPoints) && input.customPoints >= 1
        ? Math.min(100, Math.round(input.customPoints))
        : rule.points;
    const pointsDelta = rule.polarity === 'positive' ? mag : -mag;
    const rows = await db
      .insert(behaviorEntries)
      .values({
        studentLegacyId: input.studentLegacyId,
        ruleId: rule.id,
        ruleCode: rule.code,
        ruleLabel: rule.label,
        polarity: rule.polarity,
        pointsDelta,
        date: input.date,
        period: input.period || 'Journée',
        subject: input.subject || '',
        note: input.note || '',
        justified: rule.polarity === 'negative' ? Boolean(input.justified) : false,
        recordedById: input.recordedById,
        recordedByName: input.recordedByName,
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw wrapDbError('addBehaviorEntryInDb', error);
  }
}

export async function toggleBehaviorJustifiedInDb(entryId: number, justified: boolean) {
  await ensureSeeded();
  try {
    const rows = await db
      .update(behaviorEntries)
      .set({ justified: Boolean(justified) })
      .where(eq(behaviorEntries.id, entryId))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('toggleBehaviorJustifiedInDb', error);
  }
}

export async function deleteBehaviorEntryInDb(entryId: number) {
  await ensureSeeded();
  try {
    const rows = await db
      .delete(behaviorEntries)
      .where(eq(behaviorEntries.id, entryId))
      .returning();
    return rows[0] || null;
  } catch (error) {
    throw wrapDbError('deleteBehaviorEntryInDb', error);
  }
}

export async function loadBehaviorLedgerByStudent() {
  await ensureSeeded();
  try {
    const allEntries = await db
      .select()
      .from(behaviorEntries)
      .orderBy(desc(behaviorEntries.date), desc(behaviorEntries.id));
    const map = new Map<string, typeof allEntries>();
    for (const e of allEntries) {
      const list = map.get(e.studentLegacyId) || [];
      list.push(e);
      map.set(e.studentLegacyId, list);
    }
    return map;
  } catch (error) {
    throw wrapDbError('loadBehaviorLedgerByStudent', error);
  }
}

export async function loadAllPortalDataFromPg() {
  await ensureSeeded();
  try {
    const [
      schoolRows,
      userRows,
      testRows,
      subjRows,
      gradeItemRows,
      metaRows,
      attRows,
      ruleRows,
      behRows,
      assignRows,
      msgRows,
      resRows,
      schedRows,
      eventRows,
      noteRows,
      annRows,
      questionRows,
    ] = await Promise.all([
      db.select().from(schoolSettings).limit(1),
      db.select().from(users).orderBy(asc(users.id)),
      db.select().from(gradebookTests).orderBy(asc(gradebookTests.id)),
      db.select().from(studentSubjectRecords).orderBy(asc(studentSubjectRecords.id)),
      db.select().from(studentGradeItems).orderBy(asc(studentGradeItems.id)),
      db.select().from(studentReportMeta),
      db.select().from(attendanceEntries).orderBy(desc(attendanceEntries.date), desc(attendanceEntries.id)),
      db.select().from(behaviorRules).orderBy(asc(behaviorRules.polarity), asc(behaviorRules.sortOrder), asc(behaviorRules.id)),
      db.select().from(behaviorEntries).orderBy(desc(behaviorEntries.date), desc(behaviorEntries.id)),
      db.select().from(assignments).orderBy(desc(assignments.id)),
      db.select().from(messages).orderBy(desc(messages.id)),
      db.select().from(resources).orderBy(desc(resources.id)),
      db.select().from(scheduleSlots).orderBy(asc(scheduleSlots.id)),
      db.select().from(events).orderBy(asc(events.date), asc(events.id)),
      db.select().from(personalNotes).orderBy(desc(personalNotes.pinned), desc(personalNotes.id)),
      db.select().from(announcements).orderBy(desc(announcements.id)),
      db.select().from(courseQuestions).orderBy(desc(courseQuestions.id)),
    ]);

    const school = schoolRows[0] || {
      name: 'École HA',
      term: 'Étape 2 · 2026–2027',
      year: '2026–2027',
      city: 'Montréal, Québec',
      schoolBoard: 'Centre de services scolaire de Montréal — Réseau secondaire',
      schoolCode: '660-401',
      educationLevel: 'Secondaire — 2e cycle (4e secondaire)',
      passingMark: 60,
      currentStep: 2,
      termSchoolDays: 60,
      firstCommDeadline: '2026-10-15',
      step1Deadline: '2026-11-20',
      step2Deadline: '2027-03-15',
      step3Deadline: '2027-07-10',
      ...DEFAULT_EXTENDED_SCHOOL_SETTINGS,
      schemaVersion: 4,
    };

    const mappedUsers = userRows.map((u) => ({
      id: u.legacyId,
      dbId: u.id,
      uid: u.uid || null,
      email: u.email,
      name: u.name,
      role: u.role,
      title: u.title || '',
      subject: u.subject || '',
      grade: u.grade || '',
      cycle: u.cycle || '',
      homeroom: u.homeroom || '',
      tutor: u.tutor || '',
      code: u.code || '',
      initials: u.initials || 'HA',
      passwordHash: u.passwordHash || null,
      avatarData: u.avatarData || '',
      phone: u.phone || '',
      bio: u.bio || '',
      address: u.address || '',
      birthDate: u.birthDate || '',
      permanentCode: u.permanentCode || '',
      guardianName: u.guardianName || '',
      guardianPhone: u.guardianPhone || '',
      guardianEmail: u.guardianEmail || '',
      emergencyContact: u.emergencyContact || '',
      preferredLanguage: u.preferredLanguage || 'Français',
    }));

    const studentData: Record<string, any> = {};
    const itemsByStuSubj = new Map<string, any[]>();
    for (const it of gradeItemRows) {
      const k = `${it.studentLegacyId}::${it.subject}`;
      const arr = itemsByStuSubj.get(k) || [];
      arr.push({
        id: it.id,
        testId: it.testId,
        title: it.title,
        type: it.type,
        date: it.date,
        rawScore: it.rawScore,
        maxScore: it.maxScore,
        score: it.score,
        weight: it.weight,
        teacherNote: it.teacherNote || '',
      });
      itemsByStuSubj.set(k, arr);
    }

    const metaMap = new Map(metaRows.map((m) => [m.studentLegacyId, m]));
    const attByStu = new Map<string, any[]>();
    for (const a of attRows) {
      const arr = attByStu.get(a.studentLegacyId) || [];
      arr.push({
        id: a.id,
        date: a.date,
        period: a.period,
        subject: a.subject || '',
        type: a.type,
        note: a.note || '',
        justified: a.justified,
        createdBy: a.createdBy || null,
      });
      attByStu.set(a.studentLegacyId, arr);
    }

    const behByStu = new Map<string, any[]>();
    for (const b of behRows) {
      const arr = behByStu.get(b.studentLegacyId) || [];
      arr.push({
        id: b.id,
        studentId: b.studentLegacyId,
        ruleId: b.ruleId,
        ruleCode: b.ruleCode,
        ruleLabel: b.ruleLabel,
        polarity: b.polarity,
        pointsDelta: b.pointsDelta,
        date: b.date,
        period: b.period,
        subject: b.subject || '',
        note: b.note || '',
        justified: b.justified,
        recordedById: b.recordedById || '',
        recordedByName: b.recordedByName || '',
        createdAt: b.createdAt ? b.createdAt.toISOString() : '',
      });
      behByStu.set(b.studentLegacyId, arr);
    }

    const subjByStu = new Map<string, any[]>();
    for (const sr of subjRows) {
      const arr = subjByStu.get(sr.studentLegacyId) || [];
      arr.push({
        subject: sr.subject,
        code: sr.code || '',
        teacher: sr.teacher || '',
        credits: sr.credits || '',
        weightTerm: sr.weightTerm || '20%',
        prevAvg: sr.prevAvg,
        avg: sr.avg,
        step3Avg: sr.step3Avg,
        classAvg: sr.classAvg,
        classMin: sr.classMin,
        classMax: sr.classMax,
        rankLabel: sr.rankLabel || '—',
        comment: sr.comment || '',
        courseworkStatus: sr.courseworkStatus || '',
        behaviorRemark: sr.behaviorRemark || '',
        questionFeedback: sr.questionFeedback || '',
        competencies: sr.competencies || [],
        items: itemsByStuSubj.get(`${sr.studentLegacyId}::${sr.subject}`) || [],
      });
      subjByStu.set(sr.studentLegacyId, arr);
    }

    for (const u of mappedUsers) {
      if (u.role !== 'eleve') continue;
      const m = metaMap.get(u.id);
      const bEntries = behByStu.get(u.id) || [];
      studentData[u.id] = {
        grades: subjByStu.get(u.id) || [],
        reportMeta: m
          ? {
              term: m.term || school.term,
              mention: m.mention || 'En attente de notes',
              directorComment: m.directorComment || '',
              promotionNote: m.promotionNote || 'Parcours régulier.',
              firstCommDate: m.firstCommDate || '',
              firstCommSummary: m.firstCommSummary || '',
              firstCommBehavior: m.firstCommBehavior || 'Satisfaisant',
              firstCommAutonomy: m.firstCommAutonomy || 'Satisfaisant',
              firstCommParticipation: m.firstCommParticipation || 'Satisfaisant',
              transversalNote: m.transversalNote || '',
              schoolDaysCount: m.schoolDaysCount ?? (school.termSchoolDays || 60),
              publicationStatus: m.publicationStatus || 'brouillon',
              publishedAt: m.publishedAt || '',
              parentAcknowledgedAt: m.parentAcknowledgedAt || '',
              updatedAt: m.updatedAt || '2026-12-22',
            }
          : {
              term: school.term,
              mention: 'En attente de notes',
              directorComment: '',
              promotionNote: 'Parcours régulier.',
              firstCommDate: '',
              firstCommSummary: '',
              firstCommBehavior: 'Satisfaisant',
              firstCommAutonomy: 'Satisfaisant',
              firstCommParticipation: 'Satisfaisant',
              transversalNote: '',
              schoolDaysCount: school.termSchoolDays || 60,
              publicationStatus: 'brouillon',
              publishedAt: '',
              parentAcknowledgedAt: '',
              updatedAt: '2026-12-22',
            },
        attendance: attByStu.get(u.id) || [],
        behaviorEntries: bEntries,
        behaviorSummary: computeBehaviorSummary(bEntries),
      };
    }

    return {
      schemaVersion: school.schemaVersion || 4,
      school: {
        ...DEFAULT_EXTENDED_SCHOOL_SETTINGS,
        ...school,
        name: school.name,
        term: school.term,
        year: school.year,
        city: school.city,
        schoolBoard: school.schoolBoard || 'Centre de services scolaire de Montréal — Réseau secondaire',
        schoolCode: school.schoolCode || '660-401',
        educationLevel: school.educationLevel || 'Secondaire — 2e cycle (4e secondaire)',
        passingMark: school.passingMark ?? 60,
        currentStep: school.currentStep ?? 2,
        termSchoolDays: school.termSchoolDays ?? 60,
        firstCommDeadline: school.firstCommDeadline || '2026-10-15',
        step1Deadline: school.step1Deadline || '2026-11-20',
        step2Deadline: school.step2Deadline || '2027-03-15',
        step3Deadline: school.step3Deadline || '2027-07-10',
      },
      users: mappedUsers,
      tests: testRows.map((t) => ({
        id: t.id,
        subject: t.subject,
        title: t.title,
        type: t.type,
        date: t.date,
        maxScore: t.maxScore,
        weight: t.weight,
        createdBy: t.createdBy || null,
      })),
      studentData,
      behaviorRules: ruleRows.map((r) => ({
        id: r.id,
        code: r.code,
        label: r.label,
        polarity: r.polarity,
        points: r.points,
        signedPoints: r.polarity === 'positive' ? r.points : -r.points,
        category: r.category,
        description: r.description || '',
        isActive: r.isActive,
        sortOrder: r.sortOrder,
      })),
      assignments: assignRows.map((a) => ({
        id: a.id,
        title: a.title,
        subject: a.subject,
        group: a.groupName || 'Secondaire 4 — Groupe 401',
        type: a.type || 'Devoir noté',
        due: a.due,
        dueTime: a.dueTime || '23:59',
        priority: a.priority,
        weight: a.weight || '10%',
        maxScore: a.maxScore,
        estimatedMinutes: a.estimatedMinutes || '',
        submissionMode: a.submissionMode || 'Portail en ligne',
        latePolicy: a.latePolicy || 'Accepté avec pénalité',
        attachmentName: a.attachmentName || '',
        attachmentUrl: a.attachmentUrl || '',
        attachmentFileId: a.attachmentFileId || null,
        attachmentSize: a.attachmentSize || '',
        attachmentMime: a.attachmentMime || '',
        submissionsByUser: a.submissionsByUser || {},
        details: a.details || '',
        isSchool: a.isSchool,
        ownerId: a.ownerId || null,
        statusByUser: a.statusByUser || {},
      })),
      messages: msgRows.map((m) => ({
        id: m.id,
        fromId: m.fromId,
        from: m.fromName,
        fromRole: m.fromRole || '',
        fromEmail: m.fromEmail || '',
        toId: m.toId,
        to: m.toName,
        toRole: m.toRole || '',
        subject: m.subject,
        category: m.category || 'Général',
        priority: m.priority || 'Normale',
        date: m.date,
        reference: m.reference || null,
        body: m.body,
        readBy: m.readBy || [],
        starredBy: m.starredBy || [],
        archivedBy: m.archivedBy || [],
        replies: m.replies || [],
        status: m.status || 'open',
        attachments: m.attachments || [],
      })),
      resources: resRows.map((r) => ({
        id: r.id,
        subject: r.subject,
        title: r.title,
        type: r.type,
        chapter: r.chapter || '',
        url: r.url || '',
        updatedAt: r.updatedAt,
        teacher: r.teacher,
        size: r.size || 'Document',
        description: r.description || '',
        fileId: r.fileId || null,
        fileName: r.fileName || '',
        fileMime: r.fileMime || '',
      })),
      schedule: schedRows.map((s) => ({
        id: s.id,
        day: s.day,
        period: s.period,
        time: s.time,
        subject: s.subject,
        room: s.room,
        teacher: s.teacher,
      })),
      events: eventRows.map((e) => ({
        id: e.id,
        date: e.date,
        time: e.time || '',
        title: e.title,
        place: e.place || '',
        category: e.category || 'Échéance',
        ownerId: e.ownerId || null,
        isSchool: e.isSchool,
      })),
      notes: noteRows.map((n) => ({
        id: n.id,
        title: n.title,
        tag: n.tag || 'Général',
        content: n.content,
        pinned: n.pinned,
        updatedAt: n.updatedAt,
        ownerId: n.ownerId,
      })),
      announcements: annRows.map((a) => ({
        id: a.id,
        date: a.date,
        author: a.author,
        category: a.category || 'Vie scolaire',
        title: a.title,
        body: a.body,
        priority: a.priority || 'Normale',
        attachments: a.attachments || [],
      })),
      questions: questionRows.map((q) => ({
        id: q.id,
        subject: q.subject,
        authorId: q.authorId,
        authorName: q.authorName,
        authorRole: q.authorRole,
        title: q.title,
        question: q.question,
        kind: q.kind || 'Question de cours',
        isPrivate: q.isPrivate,
        status: q.status || 'ouverte',
        answer: q.answer || '',
        answeredBy: q.answeredBy || '',
        answeredAt: q.answeredAt || '',
        createdAt: q.createdAt,
      })),
    };
  } catch (error) {
    throw wrapDbError('loadAllPortalDataFromPg', error);
  }
}

export async function syncUsersToPg(userList: any[]) {
  for (const u of userList) {
    await db
      .insert(users)
      .values({
        legacyId: String(u.id),
        email: String(u.email).toLowerCase(),
        name: String(u.name),
        role: String(u.role),
        title: u.title || null,
        subject: u.subject || null,
        grade: u.grade || null,
        cycle: u.cycle || null,
        homeroom: u.homeroom || null,
        tutor: u.tutor || null,
        code: u.code || null,
        initials: u.initials || null,
        passwordHash: u.passwordHash || null,
      })
      .onConflictDoUpdate({
        target: users.legacyId,
        set: {
          email: String(u.email).toLowerCase(),
          name: String(u.name),
          role: String(u.role),
          title: u.title || null,
          subject: u.subject || null,
          grade: u.grade || null,
          cycle: u.cycle || null,
          homeroom: u.homeroom || null,
          tutor: u.tutor || null,
          code: u.code || null,
          initials: u.initials || null,
          passwordHash: u.passwordHash || null,
        },
      });
  }
}
