import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from './src/db/index.ts';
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
  studentGradeItems,
  studentReportMeta,
  studentSubjectRecords,
  uploadedFiles,
  users,
} from './src/db/schema.ts';
import {
  DEFAULT_EXTENDED_SCHOOL_SETTINGS,
  DEFAULT_LEVELS_CONFIG,
  DEFAULT_SUBJECTS_CONFIG,
  type SchoolClassConfig,
  type SchoolLevelConfig,
  type SchoolSubjectConfig,
} from './src/lib/school-defaults.ts';
import {
  addBehaviorEntryInDb,
  computeBehaviorSummary,
  createBehaviorRuleInDb,
  createSessionInDb,
  deleteBehaviorEntryInDb,
  deleteSessionInDb,
  deleteSessionsForUser,
  ensureSeeded,
  ensureStudentScaffoldInDb,
  getBehaviorRulesFromDb,
  getSessionUser,
  linkOrCreateFirebaseUser,
  loadAllPortalDataFromPg,
  toggleBehaviorJustifiedInDb,
  updateBehaviorRuleInDb,
} from './src/db/repository.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(process.cwd(), 'public')));

// --- Utilitaires sécurité & validation ---

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function getEnvDirectorPassword(): string {
  const val = process.env.DIRECTOR_PASSWORD;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : '';
}

function cleanStr(val: unknown, max = 500): string {
  return String(val ?? '').trim().slice(0, max);
}

function cleanSafeUrl(val: unknown, max = 300): string {
  const s = cleanStr(val, max);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function sanitizeAvatarData(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return '';
  const s = String(val).trim();
  if (!s) return '';
  // Accept strictly raster base64 data URLs (PNG, JPEG, WebP) — never SVG or arbitrary URIs
  if (s.length > 360_000) return null;
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return null;
  return s;
}

// --- Stockage sécurisé de fichiers réels (PostgreSQL) ---

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 Mo
const ALLOWED_UPLOAD_MIMES: Record<string, { ext: string; inlineAllowed: boolean }> = {
  'application/pdf': { ext: 'PDF', inlineAllowed: true },
  'image/png': { ext: 'PNG', inlineAllowed: true },
  'image/jpeg': { ext: 'JPG', inlineAllowed: true },
  'image/webp': { ext: 'WEBP', inlineAllowed: true },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: 'DOCX', inlineAllowed: false },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { ext: 'XLSX', inlineAllowed: false },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { ext: 'PPTX', inlineAllowed: false },
  'text/plain': { ext: 'TXT', inlineAllowed: false },
  'text/csv': { ext: 'CSV', inlineAllowed: false },
};

function formatBytesFr(bytes: number): string {
  const b = Math.max(0, Number(bytes) || 0);
  if (b < 1024) return `${b} o`;
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} Ko`;
  return `${(b / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

function sanitizeFileName(raw: unknown): string {
  const base = path.basename(String(raw ?? 'document')).replace(/[\r\n\t\0<>:"/\\|?*]+/g, '_').trim();
  const sliced = base.slice(0, 140);
  return sliced || 'document';
}

function asciiFallbackName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 100) || 'document';
}

function verifyMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (!buf || buf.length === 0) return false;
  if (mimeType === 'application/pdf') {
    return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mimeType.startsWith('application/vnd.openxmlformats-officedocument.')) {
    return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05) && (buf[3] === 0x04 || buf[3] === 0x06);
  }
  if (mimeType === 'text/plain' || mimeType === 'text/csv') {
    // Reject binary null bytes masquerading as text
    const sample = buf.subarray(0, Math.min(buf.length, 4096));
    return !sample.includes(0x00);
  }
  return false;
}

type AttachmentMeta = {
  fileId: number;
  name: string;
  size: string;
  sizeBytes: number;
  kind: string;
  mimeType: string;
};

function fileRowToMeta(f: typeof uploadedFiles.$inferSelect): AttachmentMeta {
  const info = ALLOWED_UPLOAD_MIMES[f.mimeType] || { ext: 'DOC', inlineAllowed: false };
  return {
    fileId: f.id,
    name: f.originalName,
    size: formatBytesFr(f.sizeBytes),
    sizeBytes: f.sizeBytes,
    kind: info.ext,
    mimeType: f.mimeType,
  };
}

async function bindUploadedFileIds(
  rawIds: unknown,
  user: any,
  scope: string,
  entityId: number,
  visibility: string
): Promise<AttachmentMeta[]> {
  if (!Array.isArray(rawIds) || !rawIds.length) return [];
  const ids = [...new Set(rawIds.map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 8);
  if (!ids.length) return [];
  const rows = await db.select().from(uploadedFiles).where(inArray(uploadedFiles.id, ids));
  const out: AttachmentMeta[] = [];
  for (const row of rows) {
    // Strict ownership check so a user cannot bind someone else's private file
    if (row.ownerId !== user.id && user.role !== 'directeur') continue;
    await db
      .update(uploadedFiles)
      .set({ scope, entityId, visibility })
      .where(eq(uploadedFiles.id, row.id));
    out.push(fileRowToMeta(row));
  }
  return out;
}

async function deleteFilesForEntity(scope: string, entityId: number) {
  await db
    .delete(uploadedFiles)
    .where(and(eq(uploadedFiles.scope, scope), eq(uploadedFiles.entityId, entityId)));
}

async function canDownloadUploadedFile(fileRow: typeof uploadedFiles.$inferSelect, user: any): Promise<boolean> {
  if (!fileRow || !user) return false;
  if (user.role === 'directeur') return true;
  if (fileRow.ownerId === user.id) return true;
  if (fileRow.scope === 'announcement' || fileRow.scope === 'resource') return true;
  if (fileRow.visibility === 'public' && fileRow.scope !== 'message' && fileRow.scope !== 'submission') return true;
  if (fileRow.scope === 'message' && fileRow.entityId) {
    const msgRows = await db.select().from(messages).where(eq(messages.id, fileRow.entityId)).limit(1);
    return Boolean(msgRows[0] && canAccessMessage(msgRows[0], user));
  }
  if (fileRow.scope === 'assignment' && fileRow.entityId) {
    const rows = await db.select().from(assignments).where(eq(assignments.id, fileRow.entityId)).limit(1);
    return Boolean(rows[0] && (rows[0].isSchool || rows[0].ownerId === user.id));
  }
  if (fileRow.scope === 'submission' && fileRow.entityId) {
    const rows = await db.select().from(assignments).where(eq(assignments.id, fileRow.entityId)).limit(1);
    return Boolean(rows[0] && user.role === 'enseignant' && canEditSubject(user, rows[0].subject));
  }
  return false;
}

function cleanNum(val: unknown, min = 0, max = 100, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n * 10) / 10));
}

function parseWeight(weight: unknown): number {
  if (typeof weight === 'number' && Number.isFinite(weight)) return Math.max(0, Math.min(100, weight));
  const m = String(weight ?? '').replace(',', '.').match(/(\d+(\.\d+)?)/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : 10;
}

function initialsOf(name: string): string {
  return (
    cleanStr(name, 80)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'HA'
  );
}

function slugifyCode(label: string): string {
  return (
    label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'regle'
  );
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function roleLabelFor(user: any): string {
  if (!user) return '';
  if (user.role === 'directeur') return 'Directeur — École HA';
  if (user.role === 'enseignant') return `Enseignant · ${user.subject || user.title || 'École HA'}`;
  return `Élève · ${user.grade || 'École HA'}`;
}

function sanitizeUser(u: any) {
  const defaultTitle =
    u.role === 'directeur'
      ? 'Directeur de l’école'
      : u.role === 'enseignant'
        ? `Enseignant — ${u.subject || ''}`.trim()
        : 'Élève';
  return {
    id: u.legacyId || u.id,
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
    hasPassword: Boolean(u.passwordHash),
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
  };
}

function computeMention(avg: number | null | undefined): string {
  if (avg === null || avg === undefined || !Number.isFinite(Number(avg))) return 'En attente de notes';
  if (avg >= 90) return 'Félicitations du conseil';
  if (avg >= 85) return 'Tableau d’honneur';
  if (avg >= 75) return 'Mention très bien';
  if (avg >= 65) return 'En progression';
  return 'Suivi pédagogique recommandé';
}

function overallAvgOf(grades: Array<{ avg?: number | null }> = []): number | null {
  const scored = grades.map((g) => g.avg).filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v))) as number[];
  if (!scored.length) return null;
  return Math.round(scored.reduce((s, v) => s + Number(v), 0) / scored.length);
}

function canEditSubject(user: any, subjectName: string): boolean {
  if (!user) return false;
  if (user.role === 'directeur') return true;
  if (user.role === 'enseignant') {
    return Boolean(user.subject) && user.subject.toLowerCase() === String(subjectName || '').toLowerCase();
  }
  return false;
}

function canAccessMessage(msg: any, user: any): boolean {
  if (!msg || !user) return false;
  if (user.role === 'directeur') return true;
  return (
    msg.fromId === user.id ||
    msg.toId === user.id ||
    msg.toId === 'ALL' ||
    (Array.isArray(msg.replies) && msg.replies.some((r: any) => r.fromId === user.id))
  );
}

function resolveDisplayName(data: any, id: string): string {
  const u = (data.users || []).find((x: any) => x.id === id);
  return u ? u.name : id;
}

async function recomputeSubjectStatsInDb(subjectName: string) {
  const studentRows = await db.select({ legacyId: users.legacyId }).from(users).where(eq(users.role, 'eleve'));
  const itemRows = await db.select().from(studentGradeItems).where(eq(studentGradeItems.subject, subjectName));
  const subjRows = await db.select().from(studentSubjectRecords).where(eq(studentSubjectRecords.subject, subjectName));

  const itemsByStu = new Map<string, typeof itemRows>();
  for (const it of itemRows) {
    const arr = itemsByStu.get(it.studentLegacyId) || [];
    arr.push(it);
    itemsByStu.set(it.studentLegacyId, arr);
  }

  const avgs: Array<{ stuId: string; avg: number }> = [];
  const avgByStu = new Map<string, number | null>();

  for (const s of studentRows) {
    const items = itemsByStu.get(s.legacyId) || [];
    let weightedSum = 0;
    let weightTotal = 0;
    let fallbackSum = 0;
    let fallbackCount = 0;
    for (const it of items) {
      if (it.score === null || it.score === undefined || !Number.isFinite(Number(it.score))) continue;
      const sc = Number(it.score);
      fallbackSum += sc;
      fallbackCount += 1;
      const w = parseWeight(it.weight);
      if (w > 0) {
        weightedSum += sc * w;
        weightTotal += w;
      }
    }
    const avg =
      fallbackCount === 0
        ? null
        : Math.max(
            0,
            Math.min(
              100,
              Math.round(weightTotal > 0 ? weightedSum / weightTotal : fallbackSum / fallbackCount)
            )
          );
    avgByStu.set(s.legacyId, avg);
    if (avg !== null) avgs.push({ stuId: s.legacyId, avg });
  }

  const values = avgs.map((x) => x.avg);
  const classAvg = values.length ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null;
  const classMin = values.length ? Math.min(...values) : null;
  const classMax = values.length ? Math.max(...values) : null;
  const sortedDesc = [...avgs].sort((a, b) => b.avg - a.avg);

  const subjMap = new Map(subjRows.map((r) => [r.studentLegacyId, r]));
  for (const s of studentRows) {
    const avg = avgByStu.get(s.legacyId) ?? null;
    const rankIdx = sortedDesc.findIndex((x) => x.stuId === s.legacyId);
    const rankLabel = rankIdx !== -1 ? `${rankIdx + 1} / ${sortedDesc.length}` : '—';
    const existing = subjMap.get(s.legacyId);
    if (existing) {
      await db
        .update(studentSubjectRecords)
        .set({ avg, classAvg, classMin, classMax, rankLabel, updatedAt: new Date() })
        .where(eq(studentSubjectRecords.id, existing.id));
    }
    // Update overall report mention
    const allSubj = await db
      .select({ avg: studentSubjectRecords.avg })
      .from(studentSubjectRecords)
      .where(eq(studentSubjectRecords.studentLegacyId, s.legacyId));
    const overall = overallAvgOf(allSubj);
    await db
      .update(studentReportMeta)
      .set({ mention: computeMention(overall), updatedAt: todayDate() })
      .where(eq(studentReportMeta.studentLegacyId, s.legacyId));
  }
}

function messagesVisibleTo(data: any, user: any) {
  return (data.messages || [])
    .filter((m: any) => canAccessMessage(m, user))
    .map((m: any) => {
      const readBy = Array.isArray(m.readBy) ? m.readBy : [];
      const starredBy = Array.isArray(m.starredBy) ? m.starredBy : [];
      const archivedBy = Array.isArray(m.archivedBy) ? m.archivedBy : [];
      const replies = Array.isArray(m.replies) ? m.replies : [];
      const attachments = Array.isArray(m.attachments) ? m.attachments : [];
      const isSent = m.fromId === user.id;
      const unread = !readBy.includes(user.id) && m.fromId !== user.id;
      const participantIds = new Set([m.fromId]);
      if (m.toId && m.toId !== 'ALL') participantIds.add(m.toId);
      replies.forEach((r: any) => {
        if (r.fromId) participantIds.add(r.fromId);
      });

      return {
        ...m,
        status: ['open', 'pending', 'resolved'].includes(m.status) ? m.status : 'open',
        attachments,
        folder: isSent ? 'sent' : 'inbox',
        unread,
        starred: starredBy.includes(user.id),
        archived: archivedBy.includes(user.id),
        readCount: readBy.length,
        readByNames: readBy.map((id: string) => resolveDisplayName(data, id)),
        replyCount: replies.length,
        participantCount:
          m.toId === 'ALL'
            ? (data.users || []).filter((u: any) => u.role === 'eleve').length + 1
            : participantIds.size,
        replies,
      };
    });
}

function assignmentsVisibleTo(data: any, user: any) {
  const isStaff = user.role === 'directeur' || user.role === 'enseignant';
  return (data.assignments || [])
    .filter((a: any) => a.isSchool || !a.ownerId || a.ownerId === user.id || isStaff)
    .map((a: any) => {
      const status = (a.statusByUser && a.statusByUser[user.id]) || a.status || 'todo';
      const canEdit =
        user.role === 'directeur' ||
        (user.role === 'enseignant' && a.ownerId === user.id) ||
        (user.role === 'enseignant' && a.isSchool && canEditSubject(user, a.subject)) ||
        (!a.isSchool && a.ownerId === user.id);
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
        maxScore: a.maxScore !== undefined && a.maxScore !== null ? Number(a.maxScore) : null,
        estimatedMinutes: a.estimatedMinutes || '',
        submissionMode: a.submissionMode || 'Portail en ligne',
        latePolicy: a.latePolicy || 'Accepté avec pénalité',
        attachmentName: a.attachmentName || '',
        attachmentUrl: a.attachmentUrl || '',
        attachmentFileId: a.attachmentFileId || null,
        attachmentSize: a.attachmentSize || '',
        attachmentMime: a.attachmentMime || '',
        mySubmission: (a.submissionsByUser && a.submissionsByUser[user.id]) || null,
        submissions: isStaff
          ? Object.entries(a.submissionsByUser || {}).map(([stuId, sub]: [string, any]) => ({
              studentId: stuId,
              studentName: resolveDisplayName(data, stuId),
              ...sub,
            }))
          : [],
        details: a.details || '',
        isSchool: Boolean(a.isSchool),
        ownerId: a.ownerId || null,
        status,
        canEdit,
        canDelete: canEdit,
      };
    });
}

function buildDirectory(data: any, user: any) {
  const directors = data.users
    .filter((u: any) => u.role === 'directeur' && u.id !== user.id)
    .map((u: any) => ({ id: u.id, name: u.name, role: 'Directeur — École HA', email: u.email, group: 'Direction' }));
  const teachers = data.users
    .filter((u: any) => u.role === 'enseignant' && u.id !== user.id)
    .map((u: any) => ({ id: u.id, name: u.name, role: u.subject || u.title || 'Enseignant', email: u.email, group: 'Enseignants' }));
  const students = data.users
    .filter((u: any) => u.role === 'eleve' && u.id !== user.id)
    .map((u: any) => ({ id: u.id, name: u.name, role: u.grade, email: u.email, group: 'Élèves' }));

  if (user.role === 'directeur') {
    return [
      { id: 'ALL', name: 'Tous les élèves', role: 'Diffusion générale École HA', email: 'tous@ecoleha.qc.ca', group: 'Diffusion' },
      ...students,
      ...teachers,
    ];
  }
  if (user.role === 'enseignant') {
    return [...students, ...directors, ...teachers];
  }
  return [...directors, ...teachers];
}

function buildPayload(data: any, user: any) {
  const isDirector = user.role === 'directeur';
  const isTeacher = user.role === 'enseignant';
  const isStaff = isDirector || isTeacher;

  const studentsList = data.users
    .filter((u: any) => u.role === 'eleve')
    .map((u: any) => {
      const sd = data.studentData[u.id] || {
        grades: [],
        attendance: [],
        reportMeta: {},
        behaviorEntries: [],
        behaviorSummary: computeBehaviorSummary([]),
      };
      const avg = overallAvgOf(sd.grades);
      const unjustified = (sd.attendance || []).filter((a: any) => !a.justified).length;
      const teacherSubj = isTeacher && user.subject ? (sd.grades || []).find((g: any) => g.subject === user.subject) : null;
      const behSum = sd.behaviorSummary || computeBehaviorSummary(sd.behaviorEntries || []);
      return {
        ...sanitizeUser(u),
        avg,
        subjectAvg: teacherSubj ? teacherSubj.avg : null,
        attendanceCount: (sd.attendance || []).length,
        unjustifiedCount: unjustified,
        goodPoints: behSum.goodPoints,
        badPoints: behSum.badPoints,
        netPoints: behSum.netPoints,
        behaviorStanding: behSum.standingLabel,
        mention: (sd.reportMeta && sd.reportMeta.mention) || computeMention(avg),
      };
    });

  const teachersList = data.users.filter((u: any) => u.role === 'enseignant').map(sanitizeUser);
  const ownStudentData = !isStaff
    ? data.studentData[user.id] || {
        grades: [],
        attendance: [],
        behaviorEntries: [],
        behaviorSummary: computeBehaviorSummary([]),
        reportMeta: { term: data.school.term, mention: '', directorComment: '', promotionNote: '', updatedAt: todayDate() },
      }
    : null;

  return {
    user: sanitizeUser(user),
    permissions: {
      canEditGrades: isDirector,
      canEditOwnSubjectGrades: isTeacher,
      editableSubject: isTeacher ? user.subject : isDirector ? '*' : '',
      canEditAttendance: isDirector || isTeacher,
      canEditBehavior: isDirector || isTeacher,
      canManageBehaviorRules: isDirector,
      canManageAnnouncements: isDirector,
      canManageResources: isDirector || isTeacher,
      canManageStudents: isDirector,
      canManageTeachers: isDirector,
      canResetPasswords: isDirector,
      canManageSchoolAssignments: isDirector || isTeacher,
      canBroadcastMessages: isDirector,
      canManageSchoolEvents: isDirector,
      canManageSchoolSettings: isDirector,
    },
    school: (() => {
      const s = { ...DEFAULT_EXTENDED_SCHOOL_SETTINGS, ...(data.school || {}) } as Record<string, any>;
      if (user.role !== 'directeur') delete s.internalNotes;
      return s;
    })(),
    student: sanitizeUser(user),
    schedule: data.schedule,
    events: data.events.filter((e: any) => e.isSchool || !e.ownerId || e.ownerId === user.id || isDirector),
    assignments: assignmentsVisibleTo(data, user),
    resources: data.resources,
    behaviorRules: data.behaviorRules || [],
    grades: isStaff ? [] : ownStudentData.grades,
    reportMeta: isStaff ? null : ownStudentData.reportMeta,
    attendance: isStaff ? [] : ownStudentData.attendance,
    behaviorEntries: isStaff ? [] : ownStudentData.behaviorEntries || [],
    behaviorSummary: isStaff ? null : ownStudentData.behaviorSummary || computeBehaviorSummary([]),
    students: isStaff ? studentsList : [],
    teachers: isDirector ? teachersList : [],
    tests: isStaff ? data.tests || [] : [],
    studentData: isStaff ? data.studentData : {},
    messages: messagesVisibleTo(data, user),
    directory: buildDirectory(data, user),
    notes: data.notes.filter((n: any) => n.ownerId === user.id),
    announcements: data.announcements,
    questions: (data.questions || []).filter((q: any) => {
      if (!q.isPrivate) return true;
      if (isDirector) return true;
      if (q.authorId === user.id) return true;
      if (isTeacher && user.subject && q.subject === user.subject) return true;
      return false;
    }),
  };
}

// --- Middleware Auth (PostgreSQL sessions + Firebase ID Token support) ---

interface AuthRequest extends Request {
  user?: any;
  token?: string;
}

const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentification requise.' });
      return;
    }

    // 1. Check PostgreSQL portal session token
    const sessionUser = await getSessionUser(token);
    if (sessionUser) {
      req.user = {
        ...sessionUser,
        id: sessionUser.legacyId,
      };
      req.token = token;
      next();
      return;
    }

    // 2. Fallback: verify Firebase ID token cryptographically
    if (token.split('.').length === 3) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        const linked = await linkOrCreateFirebaseUser(decoded.uid, decoded.email || `${decoded.uid}@ecoleha.qc.ca`, decoded.name);
        req.user = { ...linked, id: linked.legacyId };
        req.token = token;
        next();
        return;
      } catch {
        // invalid JWT
      }
    }

    res.status(401).json({ error: 'Session expirée ou invalide.' });
  } catch (err) {
    console.error('requireAuth error:', err);
    res.status(500).json({ error: 'Erreur de vérification de session.' });
  }
};

function requireRoles(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Permission insuffisante pour effectuer cette action.' });
      return;
    }
    next();
  };
}

const requireRole = (role: string) => requireRoles(role);

function asyncRoute(fn: (req: AuthRequest, res: Response) => Promise<any>) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
}

async function createAndStoreSession(legacyUserId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  await createSessionInDb(token, legacyUserId);
  return token;
}

// --- Routes Authentification ---

app.get(
  '/api/auth/bootstrap-status',
  asyncRoute(async (_req, res) => {
    await ensureSeeded();
    const allUsers = await db.select().from(users).orderBy(asc(users.id));
    const schoolRows = await db.select().from(schoolSettings).limit(1);
    const school = schoolRows[0] || { name: 'École HA', term: 'Étape 2 · 2026–2027' };
    const director = allUsers.find((u) => u.role === 'directeur');
    const envConfigured = Boolean(getEnvDirectorPassword());
    const directorNeedsSetup = !envConfigured && Boolean(director && !director.passwordHash);
    const demoStudents = allUsers
      .filter((u) => u.role === 'eleve' && ['u-camille', 'u-lucas', 'u-sarah'].includes(u.legacyId))
      .map((u) => ({
        id: u.legacyId,
        name: u.name,
        email: u.email,
        grade: u.grade,
        needsSetup: !u.passwordHash,
      }));
    const teachers = allUsers
      .filter((u) => u.role === 'enseignant')
      .map((u) => ({
        id: u.legacyId,
        name: u.name,
        email: u.email,
        subject: u.subject || '',
        needsSetup: !u.passwordHash,
      }));
    res.json({
      schoolName: school.name,
      term: school.term,
      directorEmail: director ? director.email : 'directeur@ecoleha.qc.ca',
      directorEnvConfigured: envConfigured,
      directorNeedsSetup,
      demoStudents,
      teachers,
    });
  })
);

app.post(
  '/api/auth/firebase',
  asyncRoute(async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : cleanStr(req.body.idToken, 4096);
    if (!idToken) {
      return res.status(400).json({ error: 'Jeton Firebase manquant.' });
    }
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = decoded.email || '';
    if (!email) return res.status(400).json({ error: 'Courriel introuvable sur le compte Google.' });
    const userRow = await linkOrCreateFirebaseUser(decoded.uid, email, decoded.name);
    const token = await createAndStoreSession(userRow.legacyId);
    res.json({ token, user: sanitizeUser(userRow) });
  })
);

app.post(
  '/api/auth/setup-director',
  asyncRoute(async (req, res) => {
    await ensureSeeded();
    const rows = await db.select().from(users).where(eq(users.role, 'directeur')).limit(1);
    const director = rows[0];
    if (!director) return res.status(404).json({ error: 'Compte directeur introuvable.' });
    if (getEnvDirectorPassword() || director.passwordHash) {
      return res.status(409).json({ error: 'Le compte directeur est déjà configuré. Utilisez la connexion.' });
    }
    const password = String(req.body.password || '');
    if (password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    const updated = await db
      .update(users)
      .set({ passwordHash: hashPassword(password) })
      .where(eq(users.id, director.id))
      .returning();
    const token = await createAndStoreSession(updated[0].legacyId);
    res.status(201).json({ token, user: sanitizeUser(updated[0]) });
  })
);

async function handleSetupPreseededAccount(req: AuthRequest, res: Response, allowedRoles: string[]) {
  await ensureSeeded();
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = String(req.body.password || '');
  if (!email || password.length < 6) {
    return res.status(400).json({ error: 'Courriel et mot de passe (6+ caractères) requis.' });
  }
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const account = rows[0];
  if (!account || !allowedRoles.includes(account.role)) {
    return res.status(404).json({ error: 'Compte introuvable.' });
  }
  if (account.passwordHash) {
    return res.status(409).json({ error: 'Ce compte est déjà activé. Connectez-vous normalement.' });
  }
  const updated = await db
    .update(users)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(users.id, account.id))
    .returning();
  const token = await createAndStoreSession(updated[0].legacyId);
  res.status(201).json({ token, user: sanitizeUser(updated[0]) });
}

app.post('/api/auth/setup-student', asyncRoute((req, res) => handleSetupPreseededAccount(req, res, ['eleve'])));
app.post('/api/auth/setup-account', asyncRoute((req, res) => handleSetupPreseededAccount(req, res, ['eleve', 'enseignant'])));

app.post(
  '/api/auth/register',
  asyncRoute(async (req, res) => {
    await ensureSeeded();
    const name = cleanStr(req.body.name, 100);
    const email = cleanStr(req.body.email, 160).toLowerCase();
    const password = String(req.body.password || '');
    const grade = cleanStr(req.body.grade, 60) || 'Secondaire 4 — Groupe 401';
    if (!name || !email || password.length < 6) {
      return res.status(400).json({ error: 'Nom, courriel et mot de passe (6+ caractères) requis.' });
    }
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Un compte utilise déjà ce courriel.' });
    }
    const legacyId = `u-${Date.now().toString(36)}`;
    const inserted = await db
      .insert(users)
      .values({
        legacyId,
        email,
        name,
        role: 'eleve',
        title: 'Élève',
        grade,
        cycle: '2e cycle',
        homeroom: 'Local 204',
        tutor: 'Mme Sophie Bouchard',
        code: `401-${Math.floor(100 + Math.random() * 899)}`,
        initials: initialsOf(name),
        passwordHash: hashPassword(password),
      })
      .returning();
    await ensureStudentScaffoldInDb(legacyId);
    const token = await createAndStoreSession(legacyId);
    res.status(201).json({ token, user: sanitizeUser(inserted[0]) });
  })
);

app.post(
  '/api/auth/login',
  asyncRoute(async (req, res) => {
    await ensureSeeded();
    const email = cleanStr(req.body.email, 160).toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Courriel et mot de passe requis.' });
    }
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const account = rows[0];
    if (!account) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }
    if (account.role === 'directeur') {
      const envPw = getEnvDirectorPassword();
      if (envPw) {
        if (!safeEqualText(password, envPw)) {
          return res.status(401).json({ error: 'Identifiants invalides.' });
        }
        const token = await createAndStoreSession(account.legacyId);
        return res.json({ token, user: sanitizeUser(account) });
      }
      if (!account.passwordHash) {
        return res.status(403).json({
          error: 'Le compte directeur n’est pas encore activé. Définissez son mot de passe initial.',
          needsSetup: true,
          role: 'directeur',
          email: account.email,
        });
      }
    } else if (!account.passwordHash) {
      return res.status(403).json({
        error: 'Ce compte doit d’abord être activé avec un mot de passe personnel.',
        needsSetup: true,
        role: account.role,
        email: account.email,
      });
    }
    if (!verifyPassword(password, account.passwordHash)) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }
    const token = await createAndStoreSession(account.legacyId);
    res.json({ token, user: sanitizeUser(account) });
  })
);

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

app.post(
  '/api/auth/logout',
  requireAuth,
  asyncRoute(async (req, res) => {
    if (req.token) await deleteSessionInDb(req.token);
    res.json({ ok: true });
  })
);

app.post(
  '/api/auth/change-password',
  requireAuth,
  asyncRoute(async (req, res) => {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
    }
    const rows = await db.select().from(users).where(eq(users.legacyId, req.user.id)).limit(1);
    const account = rows[0];
    if (!account) return res.status(404).json({ error: 'Compte introuvable.' });
    if (account.role === 'directeur' && getEnvDirectorPassword()) {
      return res.status(400).json({ error: 'Le mot de passe directeur est géré par la variable serveur DIRECTOR_PASSWORD.' });
    }
    if (account.passwordHash && !verifyPassword(currentPassword, account.passwordHash)) {
      return res.status(401).json({ error: 'Le mot de passe actuel est incorrect.' });
    }
    await db.update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq(users.id, account.id));
    await deleteSessionsForUser(account.legacyId, req.token);
    res.json({ ok: true, message: 'Votre mot de passe a été mis à jour.' });
  })
);

app.patch(
  '/api/users/:userId/password',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const userId = cleanStr(req.params.userId, 80);
    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
    }
    const rows = await db.select().from(users).where(eq(users.legacyId, userId)).limit(1);
    const target = rows[0];
    if (!target) return res.status(404).json({ error: 'Utilisateur introuvable.' });
    if (target.role === 'directeur' && getEnvDirectorPassword()) {
      return res.status(400).json({ error: 'Le mot de passe directeur est géré par la variable serveur DIRECTOR_PASSWORD.' });
    }
    await db.update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq(users.id, target.id));
    await deleteSessionsForUser(target.legacyId, target.legacyId === req.user.id ? req.token : undefined);
    res.json({ ok: true, message: `Mot de passe mis à jour pour ${target.name}.` });
  })
);

// --- Données globales ---

app.get(
  '/api/data',
  requireAuth,
  asyncRoute(async (req, res) => {
    const data = await loadAllPortalDataFromPg();
    res.json(buildPayload(data, req.user));
  })
);

// --- Gestion Élèves & Enseignants ---

app.get(
  '/api/students',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const data = await loadAllPortalDataFromPg();
    res.json({ students: buildPayload(data, req.user).students });
  })
);

app.post(
  '/api/students',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const name = cleanStr(req.body.name, 100);
    const email = cleanStr(req.body.email, 160).toLowerCase();
    const grade = cleanStr(req.body.grade, 60) || 'Secondaire 4 — Groupe 401';
    const password = String(req.body.password || '');
    if (!name || !email) return res.status(400).json({ error: 'Nom et courriel requis.' });
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) return res.status(409).json({ error: 'Un compte utilise déjà ce courriel.' });
    const legacyId = `u-${Date.now().toString(36)}`;
    const inserted = await db
      .insert(users)
      .values({
        legacyId,
        email,
        name,
        role: 'eleve',
        title: 'Élève',
        grade,
        cycle: '2e cycle',
        homeroom: 'Local 204',
        tutor: 'Mme Sophie Bouchard',
        code: `401-${Math.floor(100 + Math.random() * 899)}`,
        initials: initialsOf(name),
        passwordHash: password ? hashPassword(password) : null,
      })
      .returning();
    await ensureStudentScaffoldInDb(legacyId);
    res.status(201).json(sanitizeUser(inserted[0]));
  })
);

app.get(
  '/api/teachers',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (_req, res) => {
    const rows = await db.select().from(users).where(eq(users.role, 'enseignant')).orderBy(asc(users.id));
    res.json({ teachers: rows.map(sanitizeUser) });
  })
);

app.post(
  '/api/teachers',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const name = cleanStr(req.body.name, 100);
    const email = cleanStr(req.body.email, 160).toLowerCase();
    const subject = cleanStr(req.body.subject, 80);
    const homeroom = cleanStr(req.body.homeroom, 40) || 'Local 204';
    const password = String(req.body.password || '');
    if (!name || !email || !subject) return res.status(400).json({ error: 'Nom, courriel et matière requis.' });
    if (password && password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) return res.status(409).json({ error: 'Un compte utilise déjà ce courriel.' });
    const legacyId = `staff-${Date.now().toString(36)}`;
    const inserted = await db
      .insert(users)
      .values({
        legacyId,
        email,
        name,
        role: 'enseignant',
        title: `Enseignant — ${subject}`,
        subject,
        grade: 'Corps enseignant · 2e cycle',
        cycle: '2e cycle',
        homeroom,
        tutor: 'Équipe pédagogique',
        code: `ENS-${Math.floor(100 + Math.random() * 899)}`,
        initials: initialsOf(name),
        passwordHash: password ? hashPassword(password) : null,
      })
      .returning();
    res.status(201).json(sanitizeUser(inserted[0]));
  })
);

// --- Carnet de notes (tableaux par test) ---

app.post(
  '/api/gradebook/tests',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const subject = req.user.role === 'enseignant' ? req.user.subject : cleanStr(req.body.subject, 80);
    const title = cleanStr(req.body.title, 120);
    const type = cleanStr(req.body.type, 40) || 'Test';
    const date = cleanStr(req.body.date, 20) || todayDate();
    const maxScore = cleanNum(req.body.maxScore, 1, 1000, 20);
    const weight = cleanStr(req.body.weight, 20) || '15%';
    if (!subject || !title) return res.status(400).json({ error: 'Matière et titre requis.' });
    if (!canEditSubject(req.user, subject)) return res.status(403).json({ error: 'Vous ne pouvez modifier que votre matière.' });
    const inserted = await db
      .insert(gradebookTests)
      .values({ subject, title, type, date, maxScore, weight, createdBy: req.user.id })
      .returning();
    res.status(201).json(inserted[0]);
  })
);

app.patch(
  '/api/gradebook/tests/:testId',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const testId = Number(req.params.testId);
    const rows = await db.select().from(gradebookTests).where(eq(gradebookTests.id, testId)).limit(1);
    const test = rows[0];
    if (!test) return res.status(404).json({ error: 'Évaluation introuvable.' });
    if (!canEditSubject(req.user, test.subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });

    const title = cleanStr(req.body.title, 120) || test.title;
    const type = cleanStr(req.body.type, 40) || test.type;
    const date = cleanStr(req.body.date, 20) || test.date;
    const maxScore = req.body.maxScore !== undefined ? cleanNum(req.body.maxScore, 1, 1000, test.maxScore) : test.maxScore;
    const weight = cleanStr(req.body.weight, 20) || test.weight;

    const updated = await db
      .update(gradebookTests)
      .set({ title, type, date, maxScore, weight })
      .where(eq(gradebookTests.id, testId))
      .returning();

    // Update matching items and recalculate percentages
    const linkedItems = await db.select().from(studentGradeItems).where(eq(studentGradeItems.testId, testId));
    for (const it of linkedItems) {
      const score =
        it.rawScore !== null && it.rawScore !== undefined && maxScore > 0
          ? Math.max(0, Math.min(100, Math.round((it.rawScore / maxScore) * 1000) / 10))
          : null;
      await db
        .update(studentGradeItems)
        .set({ title, type, date, maxScore, weight, score })
        .where(eq(studentGradeItems.id, it.id));
    }
    await recomputeSubjectStatsInDb(test.subject);
    res.json(updated[0]);
  })
);

app.put(
  '/api/gradebook/tests/:testId/scores',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const testId = Number(req.params.testId);
    const rows = await db.select().from(gradebookTests).where(eq(gradebookTests.id, testId)).limit(1);
    const test = rows[0];
    if (!test) return res.status(404).json({ error: 'Évaluation introuvable.' });
    if (!canEditSubject(req.user, test.subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });

    const entries = Array.isArray(req.body.entries) ? req.body.entries : [];
    for (const e of entries) {
      const studentId = cleanStr(e.studentId, 80);
      if (!studentId) continue;
      const existing = await db
        .select()
        .from(studentGradeItems)
        .where(and(eq(studentGradeItems.studentLegacyId, studentId), eq(studentGradeItems.testId, testId)))
        .limit(1);

      const hasRaw = e.rawScore !== null && e.rawScore !== undefined && String(e.rawScore).trim() !== '';
      if (!hasRaw) {
        if (existing[0]) {
          await db.delete(studentGradeItems).where(eq(studentGradeItems.id, existing[0].id));
        }
        continue;
      }
      const rawScore = Number(String(e.rawScore).replace(',', '.'));
      if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > test.maxScore) {
        return res.status(400).json({ error: `Note brute invalide (0 à ${test.maxScore}).` });
      }
      const score = Math.round((rawScore / test.maxScore) * 1000) / 10;
      const teacherNote =
        e.teacherNote !== undefined ? cleanStr(e.teacherNote, 300) : existing[0]?.teacherNote || '';

      if (existing[0]) {
        await db
          .update(studentGradeItems)
          .set({ rawScore, maxScore: test.maxScore, score, teacherNote, title: test.title, type: test.type, date: test.date, weight: test.weight })
          .where(eq(studentGradeItems.id, existing[0].id));
      } else {
        await db.insert(studentGradeItems).values({
          studentLegacyId: studentId,
          subject: test.subject,
          testId,
          title: test.title,
          type: test.type,
          date: test.date,
          rawScore,
          maxScore: test.maxScore,
          score,
          weight: test.weight,
          teacherNote,
        });
      }
    }
    await recomputeSubjectStatsInDb(test.subject);
    res.json({ ok: true });
  })
);

app.delete(
  '/api/gradebook/tests/:testId',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const testId = Number(req.params.testId);
    const rows = await db.select().from(gradebookTests).where(eq(gradebookTests.id, testId)).limit(1);
    const test = rows[0];
    if (!test) return res.status(404).json({ error: 'Évaluation introuvable.' });
    if (!canEditSubject(req.user, test.subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });

    await db.delete(studentGradeItems).where(eq(studentGradeItems.testId, testId));
    await db.delete(gradebookTests).where(eq(gradebookTests.id, testId));
    await recomputeSubjectStatsInDb(test.subject);
    res.json({ ok: true });
  })
);

// --- Notes individuelles & Bulletin ---

app.post(
  '/api/students/:studentId/grades/items',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    const subject = cleanStr(req.body.subject, 80);
    const title = cleanStr(req.body.title, 120);
    const type = cleanStr(req.body.type, 40) || 'Évaluation';
    const date = cleanStr(req.body.date, 20) || todayDate();
    const weight = cleanStr(req.body.weight, 20) || '15%';
    const maxScore = cleanNum(req.body.maxScore, 1, 1000, 20);
    const rawScore = req.body.rawScore !== '' && req.body.rawScore !== null && req.body.rawScore !== undefined
      ? cleanNum(req.body.rawScore, 0, maxScore, 0)
      : null;
    const score = rawScore !== null ? Math.round((rawScore / maxScore) * 1000) / 10 : null;
    const teacherNote = cleanStr(req.body.teacherNote, 400);
    if (!studentId || !subject || !title) return res.status(400).json({ error: 'Matière et titre requis.' });
    if (!canEditSubject(req.user, subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    const inserted = await db
      .insert(studentGradeItems)
      .values({ studentLegacyId: studentId, subject, title, type, date, rawScore, maxScore, score, weight, teacherNote })
      .returning();
    await recomputeSubjectStatsInDb(subject);
    res.status(201).json(inserted[0]);
  })
);

app.patch(
  '/api/students/:studentId/grades/items/:itemId',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const itemId = Number(req.params.itemId);
    const rows = await db.select().from(studentGradeItems).where(eq(studentGradeItems.id, itemId)).limit(1);
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'Évaluation introuvable.' });
    if (!canEditSubject(req.user, existing.subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    const maxScore = req.body.maxScore !== undefined ? cleanNum(req.body.maxScore, 1, 1000, existing.maxScore || 20) : existing.maxScore || 20;
    const rawScore =
      req.body.rawScore !== undefined
        ? req.body.rawScore === '' || req.body.rawScore === null
          ? null
          : cleanNum(req.body.rawScore, 0, maxScore, 0)
        : existing.rawScore;
    const score = rawScore !== null && rawScore !== undefined ? Math.round((rawScore / maxScore) * 1000) / 10 : null;
    const updated = await db
      .update(studentGradeItems)
      .set({
        title: cleanStr(req.body.title, 120) || existing.title,
        type: cleanStr(req.body.type, 40) || existing.type,
        date: cleanStr(req.body.date, 20) || existing.date,
        maxScore,
        rawScore,
        score,
        weight: cleanStr(req.body.weight, 20) || existing.weight,
        teacherNote: req.body.teacherNote !== undefined ? cleanStr(req.body.teacherNote, 400) : existing.teacherNote,
      })
      .where(eq(studentGradeItems.id, itemId))
      .returning();
    await recomputeSubjectStatsInDb(existing.subject);
    res.json(updated[0]);
  })
);

app.delete(
  '/api/students/:studentId/grades/items/:itemId',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const itemId = Number(req.params.itemId);
    const rows = await db.select().from(studentGradeItems).where(eq(studentGradeItems.id, itemId)).limit(1);
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'Évaluation introuvable.' });
    if (!canEditSubject(req.user, existing.subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    await db.delete(studentGradeItems).where(eq(studentGradeItems.id, itemId));
    await recomputeSubjectStatsInDb(existing.subject);
    res.json({ ok: true });
  })
);

app.patch(
  '/api/students/:studentId/grades/:subject',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    const subject = cleanStr(req.params.subject, 80);
    if (!canEditSubject(req.user, subject)) return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    const rows = await db
      .select()
      .from(studentSubjectRecords)
      .where(and(eq(studentSubjectRecords.studentLegacyId, studentId), eq(studentSubjectRecords.subject, subject)))
      .limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Matière introuvable.' });
    const patch: Record<string, any> = { updatedAt: new Date() };
    if (req.body.comment !== undefined) patch.comment = cleanStr(req.body.comment, 1200);
    if (req.body.courseworkStatus !== undefined) patch.courseworkStatus = cleanStr(req.body.courseworkStatus, 80);
    if (req.body.behaviorRemark !== undefined) patch.behaviorRemark = cleanStr(req.body.behaviorRemark, 600);
    if (req.body.questionFeedback !== undefined) patch.questionFeedback = cleanStr(req.body.questionFeedback, 800);
    if (req.body.prevAvg !== undefined) {
      patch.prevAvg = req.body.prevAvg === '' || req.body.prevAvg === null ? null : cleanNum(req.body.prevAvg, 0, 100, 0);
    }
    if (req.body.step3Avg !== undefined) {
      patch.step3Avg = req.body.step3Avg === '' || req.body.step3Avg === null ? null : cleanNum(req.body.step3Avg, 0, 100, 0);
    }
    if (Array.isArray(req.body.competencies)) {
      patch.competencies = req.body.competencies.slice(0, 6).map((c: any) => ({
        name: cleanStr(c?.name, 100),
        weight: cleanStr(c?.weight, 20) || '50%',
        score: c?.score === '' || c?.score === null || c?.score === undefined ? null : cleanNum(c.score, 0, 100, 0),
      })).filter((c: any) => c.name);
    }
    if (req.user.role === 'directeur' && req.body.rankLabel !== undefined) patch.rankLabel = cleanStr(req.body.rankLabel, 40);
    const updated = await db.update(studentSubjectRecords).set(patch).where(eq(studentSubjectRecords.id, rows[0].id)).returning();
    res.json(updated[0]);
  })
);

app.patch(
  '/api/students/:studentId/report',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    const rows = await db.select().from(studentReportMeta).where(eq(studentReportMeta.studentLegacyId, studentId)).limit(1);
    const existing = rows[0];
    const isDir = req.user.role === 'directeur';
    const allowedLevels = ['Exemplaire', 'Satisfaisant', 'À améliorer'];
    const schoolRows = await db.select().from(schoolSettings).limit(1);
    const schoolTerm = schoolRows[0]?.term || 'Étape 2 · 2026–2027';
    const defaultDays = schoolRows[0]?.termSchoolDays || 60;
    const pubStatus = isDir && (req.body.publicationStatus === 'publie' || req.body.publicationStatus === 'brouillon')
      ? req.body.publicationStatus
      : (existing?.publicationStatus || 'brouillon');
    const publishedAt = isDir && req.body.publicationStatus === 'publie' && !existing?.publishedAt
      ? todayDate()
      : (isDir && req.body.publicationStatus === 'brouillon' ? '' : (existing?.publishedAt || ''));

    const values = {
      studentLegacyId: studentId,
      term: (isDir && req.body.term !== undefined) ? cleanStr(req.body.term, 80) : (existing?.term || schoolTerm),
      mention: (isDir && req.body.mention !== undefined) ? cleanStr(req.body.mention, 80) : (existing?.mention || 'En attente de notes'),
      directorComment: (isDir && req.body.directorComment !== undefined) ? cleanStr(req.body.directorComment, 1500) : (existing?.directorComment || ''),
      promotionNote: (isDir && req.body.promotionNote !== undefined) ? cleanStr(req.body.promotionNote, 400) : (existing?.promotionNote || 'Parcours régulier.'),
      firstCommDate: req.body.firstCommDate !== undefined ? cleanStr(req.body.firstCommDate, 20) : (existing?.firstCommDate || ''),
      firstCommSummary: req.body.firstCommSummary !== undefined ? cleanStr(req.body.firstCommSummary, 1500) : (existing?.firstCommSummary || ''),
      firstCommBehavior: allowedLevels.includes(req.body.firstCommBehavior) ? req.body.firstCommBehavior : (existing?.firstCommBehavior || 'Satisfaisant'),
      firstCommAutonomy: allowedLevels.includes(req.body.firstCommAutonomy) ? req.body.firstCommAutonomy : (existing?.firstCommAutonomy || 'Satisfaisant'),
      firstCommParticipation: allowedLevels.includes(req.body.firstCommParticipation) ? req.body.firstCommParticipation : (existing?.firstCommParticipation || 'Satisfaisant'),
      transversalNote: isDir && req.body.transversalNote !== undefined ? cleanStr(req.body.transversalNote, 1000) : (existing?.transversalNote || ''),
      schoolDaysCount: isDir && req.body.schoolDaysCount !== undefined ? Math.max(1, Math.min(200, Math.round(Number(req.body.schoolDaysCount) || defaultDays))) : (existing?.schoolDaysCount ?? defaultDays),
      publicationStatus: pubStatus,
      publishedAt,
      parentAcknowledgedAt: existing?.parentAcknowledgedAt || '',
      updatedAt: todayDate(),
    };
    const updated = await db
      .insert(studentReportMeta)
      .values(values)
      .onConflictDoUpdate({ target: studentReportMeta.studentLegacyId, set: values })
      .returning();
    res.json(updated[0]);
  })
);

app.post(
  '/api/students/:studentId/report/acknowledge',
  requireAuth,
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    if (req.user.role === 'eleve' && req.user.id !== studentId) {
      return res.status(403).json({ error: 'Accès refusé.' });
    }
    const stamp = todayDate();
    const rows = await db.select().from(studentReportMeta).where(eq(studentReportMeta.studentLegacyId, studentId)).limit(1);
    const existing = rows[0];
    const schoolRows = await db.select().from(schoolSettings).limit(1);
    const values = {
      studentLegacyId: studentId,
      term: existing?.term || schoolRows[0]?.term || 'Étape 2 · 2026–2027',
      mention: existing?.mention || 'En attente de notes',
      directorComment: existing?.directorComment || '',
      promotionNote: existing?.promotionNote || 'Parcours régulier.',
      parentAcknowledgedAt: stamp,
      updatedAt: stamp,
    };
    const updated = await db
      .insert(studentReportMeta)
      .values(values)
      .onConflictDoUpdate({
        target: studentReportMeta.studentLegacyId,
        set: { parentAcknowledgedAt: stamp, updatedAt: stamp },
      })
      .returning();
    res.json(updated[0]);
  })
);

// --- Profil utilisateur & gestion établissement (MEQ) ---

app.patch(
  '/api/profile',
  requireAuth,
  asyncRoute(async (req, res) => {
    const patch: Record<string, any> = {};
    if (req.body.name !== undefined) {
      const name = cleanStr(req.body.name, 100);
      if (name.length < 2) return res.status(400).json({ error: 'Le nom doit contenir au moins 2 caractères.' });
      patch.name = name;
      patch.initials = initialsOf(name);
    }
    if (req.body.avatarData !== undefined) {
      const safeAvatar = sanitizeAvatarData(req.body.avatarData);
      if (safeAvatar === null) {
        return res.status(400).json({ error: 'Image invalide (formats acceptés : PNG, JPEG ou WebP, max 250 Ko).' });
      }
      patch.avatarData = safeAvatar;
    }
    if (req.body.phone !== undefined) patch.phone = cleanStr(req.body.phone, 40);
    if (req.body.bio !== undefined) patch.bio = cleanStr(req.body.bio, 500);
    if (req.body.address !== undefined) patch.address = cleanStr(req.body.address, 200);
    if (req.body.birthDate !== undefined) patch.birthDate = cleanStr(req.body.birthDate, 20);
    if (req.body.preferredLanguage !== undefined) patch.preferredLanguage = cleanStr(req.body.preferredLanguage, 30) || 'Français';
    if (req.body.guardianName !== undefined) patch.guardianName = cleanStr(req.body.guardianName, 100);
    if (req.body.guardianPhone !== undefined) patch.guardianPhone = cleanStr(req.body.guardianPhone, 40);
    if (req.body.guardianEmail !== undefined) patch.guardianEmail = cleanStr(req.body.guardianEmail, 120);
    if (req.body.emergencyContact !== undefined) patch.emergencyContact = cleanStr(req.body.emergencyContact, 160);

    if (Object.keys(patch).length === 0) {
      return res.json({ user: sanitizeUser(req.user) });
    }
    const updated = await db
      .update(users)
      .set(patch)
      .where(eq(users.legacyId, req.user.id))
      .returning();
    res.json({ user: sanitizeUser(updated[0]) });
  })
);

app.patch(
  '/api/users/:id/profile',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const targetId = cleanStr(req.params.id, 80);
    const existingRows = await db.select().from(users).where(eq(users.legacyId, targetId)).limit(1);
    if (!existingRows[0]) return res.status(404).json({ error: 'Utilisateur introuvable.' });
    const patch: Record<string, any> = {};
    if (req.body.name !== undefined) {
      const name = cleanStr(req.body.name, 100);
      if (name.length >= 2) {
        patch.name = name;
        patch.initials = initialsOf(name);
      }
    }
    if (req.body.permanentCode !== undefined) patch.permanentCode = cleanStr(req.body.permanentCode, 30).toUpperCase();
    if (req.body.birthDate !== undefined) patch.birthDate = cleanStr(req.body.birthDate, 20);
    if (req.body.grade !== undefined) patch.grade = cleanStr(req.body.grade, 80);
    if (req.body.homeroom !== undefined) patch.homeroom = cleanStr(req.body.homeroom, 60);
    if (req.body.tutor !== undefined) patch.tutor = cleanStr(req.body.tutor, 100);
    if (req.body.subject !== undefined) patch.subject = cleanStr(req.body.subject, 80);
    if (req.body.phone !== undefined) patch.phone = cleanStr(req.body.phone, 40);
    if (req.body.guardianName !== undefined) patch.guardianName = cleanStr(req.body.guardianName, 100);
    if (req.body.guardianPhone !== undefined) patch.guardianPhone = cleanStr(req.body.guardianPhone, 40);
    if (req.body.guardianEmail !== undefined) patch.guardianEmail = cleanStr(req.body.guardianEmail, 120);
    if (req.body.emergencyContact !== undefined) patch.emergencyContact = cleanStr(req.body.emergencyContact, 160);
    const updated = await db.update(users).set(patch).where(eq(users.legacyId, targetId)).returning();
    res.json({ user: sanitizeUser(updated[0]) });
  })
);

app.delete(
  '/api/users/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const targetId = cleanStr(req.params.id, 80);
    if (targetId === req.user.id) return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte direction.' });
    const rows = await db.select().from(users).where(eq(users.legacyId, targetId)).limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Utilisateur introuvable.' });
    await deleteSessionsForUser(targetId);
    await db.delete(users).where(eq(users.legacyId, targetId));
    res.json({ ok: true });
  })
);

function sanitizeLevelsConfig(raw: any): SchoolLevelConfig[] {
  if (!Array.isArray(raw)) return DEFAULT_LEVELS_CONFIG;
  const out: SchoolLevelConfig[] = [];
  raw.slice(0, 12).forEach((lvl, idx) => {
    const name = cleanStr(lvl?.name, 60);
    if (!name) return;
    const id = cleanStr(lvl?.id, 40).replace(/[^a-zA-Z0-9_-]/g, '') || `lvl-${idx + 1}`;
    const cycle = cleanStr(lvl?.cycle, 40) || '2e cycle';
    const levelOrder = Math.max(1, Math.min(12, Math.round(Number(lvl?.levelOrder) || idx + 1)));
    const rawClasses = Array.isArray(lvl?.classes) ? lvl.classes : [];
    const classes: SchoolClassConfig[] = rawClasses.slice(0, 20).map((c: any, cIdx: number) => {
      const fallbackCode = `${levelOrder}${String(cIdx + 1).padStart(2, '0')}`;
      const code = cleanStr(c?.code, 20) || fallbackCode;
      return {
        code,
        label: cleanStr(c?.label, 90) || `${name} — Groupe ${code}`,
        homeroom: cleanStr(c?.homeroom, 30),
        capacity: Math.max(5, Math.min(60, Math.round(Number(c?.capacity) || 30))),
        tutor: cleanStr(c?.tutor, 80),
        program: cleanStr(c?.program, 60) || 'Régulier',
      };
    });
    const classCount = classes.length || Math.max(0, Math.min(20, Math.round(Number(lvl?.classCount) || 0)));
    out.push({ id, name, cycle, levelOrder, classCount, classes });
  });
  return out;
}

function sanitizeSubjectsConfig(raw: any): SchoolSubjectConfig[] {
  if (!Array.isArray(raw)) return DEFAULT_SUBJECTS_CONFIG;
  const out: SchoolSubjectConfig[] = [];
  const hexRe = /^#[0-9a-fA-F]{6}$/;
  raw.slice(0, 40).forEach((s, idx) => {
    const name = cleanStr(s?.name, 80);
    if (!name) return;
    const id = cleanStr(s?.id, 40).replace(/[^a-zA-Z0-9_-]/g, '') || `sub-${idx + 1}`;
    const rawColor = cleanStr(s?.color, 10);
    const passRaw = s?.passMarkOverride;
    const passMarkOverride =
      passRaw !== null && passRaw !== undefined && passRaw !== '' && Number.isFinite(Number(passRaw))
        ? Math.max(50, Math.min(85, Math.round(Number(passRaw))))
        : null;
    out.push({
      id,
      code: cleanStr(s?.code, 24).toUpperCase() || `MAT-${idx + 1}`,
      name,
      shortName: cleanStr(s?.shortName, 30) || name.slice(0, 14),
      department: cleanStr(s?.department, 60) || 'Général',
      cycle: cleanStr(s?.cycle, 40) || '2e cycle',
      credits: Math.max(0, Math.min(20, Number(s?.credits) || 4)),
      weeklyPeriods: Math.max(0, Math.min(20, Math.round(Number(s?.weeklyPeriods) || 4))),
      weightPercent: Math.max(0, Math.min(100, Math.round(Number(s?.weightPercent) || 100))),
      color: hexRe.test(rawColor) ? rawColor : '#1B365D',
      isMandatory: s?.isMandatory !== false,
      passMarkOverride,
      defaultTeacher: cleanStr(s?.defaultTeacher, 80),
    });
  });
  return out;
}

function clampInt(val: any, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanTime(val: any, fallback: string): string {
  const s = cleanStr(val, 10);
  return /^\d{2}:\d{2}$/.test(s) ? s : fallback;
}

function cleanDateStr(val: any, fallback: string): string {
  const s = cleanStr(val, 12);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : fallback;
}

function cleanWebsiteUrl(val: any): string {
  const s = cleanStr(val, 160);
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

app.get(
  '/api/school/settings',
  requireAuth,
  asyncRoute(async (req, res) => {
    const rows = await db.select().from(schoolSettings).where(eq(schoolSettings.id, 1)).limit(1);
    const cur = rows[0];
    if (!cur) return res.status(404).json({ error: 'Paramètres de l’école introuvables.' });
    const safe = { ...DEFAULT_EXTENDED_SCHOOL_SETTINGS, ...cur } as Record<string, any>;
    if (req.user.role !== 'directeur') {
      delete safe.internalNotes;
    }
    res.json(safe);
  })
);

app.patch(
  '/api/school/settings',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const rows = await db.select().from(schoolSettings).where(eq(schoolSettings.id, 1)).limit(1);
    const cur = rows[0];
    if (!cur) return res.status(404).json({ error: 'Paramètres de l’école introuvables.' });
    const b = req.body || {};

    const currentStep = b.currentStep !== undefined ? clampInt(b.currentStep, 1, 3, cur.currentStep) : cur.currentStep;
    const year = b.year !== undefined ? cleanStr(b.year, 30) || cur.year : cur.year;
    const term = b.term !== undefined ? cleanStr(b.term, 60) || `Étape ${currentStep} · ${year}` : `Étape ${currentStep} · ${year}`;

    const step1Weight = b.step1Weight !== undefined ? clampInt(b.step1Weight, 0, 100, cur.step1Weight ?? 20) : (cur.step1Weight ?? 20);
    const step2Weight = b.step2Weight !== undefined ? clampInt(b.step2Weight, 0, 100, cur.step2Weight ?? 20) : (cur.step2Weight ?? 20);
    const step3Weight = b.step3Weight !== undefined ? clampInt(b.step3Weight, 0, 100, cur.step3Weight ?? 60) : (cur.step3Weight ?? 60);
    if (b.step1Weight !== undefined || b.step2Weight !== undefined || b.step3Weight !== undefined) {
      if (step1Weight + step2Weight + step3Weight !== 100) {
        return res.status(400).json({
          error: `La somme des pondérations des 3 étapes doit égaler 100 % (actuellement ${step1Weight + step2Weight + step3Weight} %).`,
        });
      }
    }

    const levelsConfig = b.levelsConfig !== undefined ? sanitizeLevelsConfig(b.levelsConfig) : (cur.levelsConfig || DEFAULT_LEVELS_CONFIG);
    const subjectsConfig = b.subjectsConfig !== undefined ? sanitizeSubjectsConfig(b.subjectsConfig) : (cur.subjectsConfig || DEFAULT_SUBJECTS_CONFIG);
    const levelsCount = b.levelsConfig !== undefined
      ? levelsConfig.length
      : (b.levelsCount !== undefined ? clampInt(b.levelsCount, 1, 12, cur.levelsCount ?? 5) : (cur.levelsCount ?? 5));

    const allowedRounding = ['Entier', '1 décimale', 'Seuil supérieur'];
    const roundingMode = b.roundingMode !== undefined && allowedRounding.includes(String(b.roundingMode))
      ? String(b.roundingMode)
      : (cur.roundingMode || 'Entier');

    const patch = {
      // Identité & coordonnées
      name: b.name !== undefined ? cleanStr(b.name, 100) || cur.name : cur.name,
      city: b.city !== undefined ? cleanStr(b.city, 100) : cur.city,
      year,
      term,
      schoolBoard: b.schoolBoard !== undefined ? cleanStr(b.schoolBoard, 160) : cur.schoolBoard,
      schoolCode: b.schoolCode !== undefined ? cleanStr(b.schoolCode, 30) : cur.schoolCode,
      educationLevel: b.educationLevel !== undefined ? cleanStr(b.educationLevel, 100) : cur.educationLevel,
      address: b.address !== undefined ? cleanStr(b.address, 180) : cur.address,
      postalCode: b.postalCode !== undefined ? cleanStr(b.postalCode, 20) : cur.postalCode,
      phone: b.phone !== undefined ? cleanStr(b.phone, 40) : cur.phone,
      website: b.website !== undefined ? cleanWebsiteUrl(b.website) : cur.website,
      contactEmail: b.contactEmail !== undefined ? cleanStr(b.contactEmail, 120) : cur.contactEmail,
      directorName: b.directorName !== undefined ? cleanStr(b.directorName, 100) : cur.directorName,
      schoolMotto: b.schoolMotto !== undefined ? cleanStr(b.schoolMotto, 160) : cur.schoolMotto,
      defaultLanguage: b.defaultLanguage !== undefined ? cleanStr(b.defaultLanguage, 60) || 'Français' : cur.defaultLanguage,
      timezone: b.timezone !== undefined ? cleanStr(b.timezone, 60) || 'America/Toronto' : cur.timezone,
      // Niveaux, classes & matières
      levelsCount,
      classesPerLevelDefault: b.classesPerLevelDefault !== undefined ? clampInt(b.classesPerLevelDefault, 1, 20, cur.classesPerLevelDefault ?? 2) : (cur.classesPerLevelDefault ?? 2),
      maxStudentsPerClass: b.maxStudentsPerClass !== undefined ? clampInt(b.maxStudentsPerClass, 5, 60, cur.maxStudentsPerClass ?? 32) : (cur.maxStudentsPerClass ?? 32),
      levelsConfig,
      subjectsConfig,
      // Calendrier & horaire
      currentStep,
      schoolDaysPerYear: b.schoolDaysPerYear !== undefined ? clampInt(b.schoolDaysPerYear, 50, 250, cur.schoolDaysPerYear ?? 180) : (cur.schoolDaysPerYear ?? 180),
      termSchoolDays: b.termSchoolDays !== undefined ? clampInt(b.termSchoolDays, 10, 200, cur.termSchoolDays) : cur.termSchoolDays,
      cycleLengthDays: b.cycleLengthDays !== undefined ? clampInt(b.cycleLengthDays, 1, 15, cur.cycleLengthDays ?? 5) : (cur.cycleLengthDays ?? 5),
      periodsPerDay: b.periodsPerDay !== undefined ? clampInt(b.periodsPerDay, 1, 10, cur.periodsPerDay ?? 4) : (cur.periodsPerDay ?? 4),
      periodDurationMinutes: b.periodDurationMinutes !== undefined ? clampInt(b.periodDurationMinutes, 30, 120, cur.periodDurationMinutes ?? 75) : (cur.periodDurationMinutes ?? 75),
      schoolStartTime: b.schoolStartTime !== undefined ? cleanTime(b.schoolStartTime, cur.schoolStartTime || '08:30') : cur.schoolStartTime,
      schoolEndTime: b.schoolEndTime !== undefined ? cleanTime(b.schoolEndTime, cur.schoolEndTime || '15:40') : cur.schoolEndTime,
      lunchStartTime: b.lunchStartTime !== undefined ? cleanTime(b.lunchStartTime, cur.lunchStartTime || '12:00') : cur.lunchStartTime,
      lunchDurationMinutes: b.lunchDurationMinutes !== undefined ? clampInt(b.lunchDurationMinutes, 20, 120, cur.lunchDurationMinutes ?? 60) : (cur.lunchDurationMinutes ?? 60),
      firstCommDeadline: b.firstCommDeadline !== undefined ? cleanDateStr(b.firstCommDeadline, cur.firstCommDeadline || '2026-10-15') : cur.firstCommDeadline,
      step1Deadline: b.step1Deadline !== undefined ? cleanDateStr(b.step1Deadline, cur.step1Deadline || '2026-11-20') : cur.step1Deadline,
      step2Deadline: b.step2Deadline !== undefined ? cleanDateStr(b.step2Deadline, cur.step2Deadline || '2027-03-15') : cur.step2Deadline,
      step3Deadline: b.step3Deadline !== undefined ? cleanDateStr(b.step3Deadline, cur.step3Deadline || '2027-07-10') : cur.step3Deadline,
      // Évaluation & MEQ
      passingMark: b.passingMark !== undefined ? clampInt(b.passingMark, 50, 85, cur.passingMark) : cur.passingMark,
      step1Weight,
      step2Weight,
      step3Weight,
      roundingMode,
      showClassRank: b.showClassRank !== undefined ? Boolean(b.showClassRank) : Boolean(cur.showClassRank),
      showClassStats: b.showClassStats !== undefined ? Boolean(b.showClassStats) : Boolean(cur.showClassStats),
      requireDirectorValidation: b.requireDirectorValidation !== undefined ? Boolean(b.requireDirectorValidation) : Boolean(cur.requireDirectorValidation),
      // Assiduité, conduite & règles pédagogiques
      absenceAlertThreshold: b.absenceAlertThreshold !== undefined ? clampInt(b.absenceAlertThreshold, 1, 50, cur.absenceAlertThreshold ?? 3) : (cur.absenceAlertThreshold ?? 3),
      lateAlertThreshold: b.lateAlertThreshold !== undefined ? clampInt(b.lateAlertThreshold, 1, 50, cur.lateAlertThreshold ?? 4) : (cur.lateAlertThreshold ?? 4),
      negativePointsAlertThreshold: b.negativePointsAlertThreshold !== undefined ? clampInt(b.negativePointsAlertThreshold, 1, 100, cur.negativePointsAlertThreshold ?? 6) : (cur.negativePointsAlertThreshold ?? 6),
      positivePointsBonusLabel: b.positivePointsBonusLabel !== undefined ? cleanStr(b.positivePointsBonusLabel, 100) : cur.positivePointsBonusLabel,
      uniformRequired: b.uniformRequired !== undefined ? Boolean(b.uniformRequired) : Boolean(cur.uniformRequired),
      allowLateSubmissions: b.allowLateSubmissions !== undefined ? Boolean(b.allowLateSubmissions) : Boolean(cur.allowLateSubmissions),
      latePenaltyPerDay: b.latePenaltyPerDay !== undefined ? clampInt(b.latePenaltyPerDay, 0, 50, cur.latePenaltyPerDay ?? 10) : (cur.latePenaltyPerDay ?? 10),
      maxAssignmentWeight: b.maxAssignmentWeight !== undefined ? clampInt(b.maxAssignmentWeight, 5, 100, cur.maxAssignmentWeight ?? 40) : (cur.maxAssignmentWeight ?? 40),
      // Portail, communication, fichiers & sécurité
      allowStudentRegistration: b.allowStudentRegistration !== undefined ? Boolean(b.allowStudentRegistration) : Boolean(cur.allowStudentRegistration),
      allowParentAcknowledgment: b.allowParentAcknowledgment !== undefined ? Boolean(b.allowParentAcknowledgment) : Boolean(cur.allowParentAcknowledgment),
      allowStudentMessagingTeachers: b.allowStudentMessagingTeachers !== undefined ? Boolean(b.allowStudentMessagingTeachers) : Boolean(cur.allowStudentMessagingTeachers),
      allowPrivateCourseQuestions: b.allowPrivateCourseQuestions !== undefined ? Boolean(b.allowPrivateCourseQuestions) : Boolean(cur.allowPrivateCourseQuestions),
      maxUploadSizeMb: b.maxUploadSizeMb !== undefined ? clampInt(b.maxUploadSizeMb, 1, 5, cur.maxUploadSizeMb ?? 5) : (cur.maxUploadSizeMb ?? 5),
      allowedFileFormats: b.allowedFileFormats !== undefined ? cleanStr(b.allowedFileFormats, 160) : cur.allowedFileFormats,
      sessionTimeoutHours: b.sessionTimeoutHours !== undefined ? clampInt(b.sessionTimeoutHours, 1, 720, cur.sessionTimeoutHours ?? 72) : (cur.sessionTimeoutHours ?? 72),
      maintenanceMode: b.maintenanceMode !== undefined ? Boolean(b.maintenanceMode) : Boolean(cur.maintenanceMode),
      reportFooterNote: b.reportFooterNote !== undefined ? cleanStr(b.reportFooterNote, 400) : cur.reportFooterNote,
      internalNotes: b.internalNotes !== undefined ? cleanStr(b.internalNotes, 2000) : cur.internalNotes,
      updatedAt: new Date(),
    };
    const updated = await db.update(schoolSettings).set(patch).where(eq(schoolSettings.id, 1)).returning();
    res.json(updated[0]);
  })
);

// --- Questions & Remarques du cours ---

app.get(
  '/api/questions',
  requireAuth,
  asyncRoute(async (req, res) => {
    const all = await db.select().from(courseQuestions).orderBy(desc(courseQuestions.id));
    const filtered = all.filter((q) => {
      if (!q.isPrivate) return true;
      if (req.user.role === 'directeur') return true;
      if (q.authorId === req.user.id) return true;
      if (req.user.role === 'enseignant' && req.user.subject && q.subject === req.user.subject) return true;
      return false;
    });
    res.json({ questions: filtered });
  })
);

app.post(
  '/api/questions',
  requireAuth,
  asyncRoute(async (req, res) => {
    const subject = cleanStr(req.body.subject, 80);
    const title = cleanStr(req.body.title, 140);
    const question = cleanStr(req.body.question, 2000);
    const kind = ['Question de cours', 'Remarque de cours', 'Question d’évaluation'].includes(req.body.kind)
      ? req.body.kind
      : 'Question de cours';
    if (!subject || !title || !question) {
      return res.status(400).json({ error: 'Matière, titre et message requis.' });
    }
    const inserted = await db
      .insert(courseQuestions)
      .values({
        subject,
        authorId: req.user.id,
        authorName: req.user.name,
        authorRole: req.user.role,
        title,
        question,
        kind,
        isPrivate: Boolean(req.body.isPrivate),
        status: 'ouverte',
        answer: '',
        answeredBy: '',
        answeredAt: '',
        createdAt: nowStamp(),
      })
      .returning();
    res.status(201).json(inserted[0]);
  })
);

app.patch(
  '/api/questions/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(courseQuestions).where(eq(courseQuestions.id, id)).limit(1);
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'Question introuvable.' });
    const canAnswer = req.user.role === 'directeur' || (req.user.role === 'enseignant' && req.user.subject === existing.subject);
    const isAuthor = existing.authorId === req.user.id;
    if (!canAnswer && !isAuthor) return res.status(403).json({ error: 'Permission refusée.' });

    const patch: Record<string, any> = {};
    if (canAnswer && req.body.answer !== undefined) {
      patch.answer = cleanStr(req.body.answer, 2500);
      patch.answeredBy = req.user.name;
      patch.answeredAt = nowStamp();
      if (!req.body.status) patch.status = 'repondue';
    }
    if (req.body.status && ['ouverte', 'repondue', 'resolue'].includes(req.body.status)) {
      if (canAnswer || (isAuthor && req.body.status === 'resolue')) patch.status = req.body.status;
    }
    if (isAuthor && req.body.question !== undefined) patch.question = cleanStr(req.body.question, 2000);
    if (isAuthor && req.body.title !== undefined) patch.title = cleanStr(req.body.title, 140);
    const updated = await db.update(courseQuestions).set(patch).where(eq(courseQuestions.id, id)).returning();
    res.json(updated[0]);
  })
);

app.delete(
  '/api/questions/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(courseQuestions).where(eq(courseQuestions.id, id)).limit(1);
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'Question introuvable.' });
    const canDelete = req.user.role === 'directeur' || existing.authorId === req.user.id || (req.user.role === 'enseignant' && req.user.subject === existing.subject);
    if (!canDelete) return res.status(403).json({ error: 'Permission refusée.' });
    await db.delete(courseQuestions).where(eq(courseQuestions.id, id));
    res.json({ ok: true });
  })
);

// --- Horaire (gestion par la direction) ---

app.post(
  '/api/schedule',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const day = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'].includes(req.body.day) ? req.body.day : 'Lun';
    const period = cleanStr(req.body.period, 20) || 'P1';
    const time = cleanStr(req.body.time, 30) || '08:30–09:45';
    const subject = cleanStr(req.body.subject, 80);
    const room = cleanStr(req.body.room, 30) || '101';
    const teacher = cleanStr(req.body.teacher, 80);
    if (!subject || !teacher) return res.status(400).json({ error: 'Matière et enseignant requis.' });
    const inserted = await db.insert(scheduleSlots).values({ day, period, time, subject, room, teacher }).returning();
    res.status(201).json(inserted[0]);
  })
);

app.delete(
  '/api/schedule/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await db.delete(scheduleSlots).where(eq(scheduleSlots.id, id));
    res.json({ ok: true });
  })
);

// --- Assiduité (mentions classiques) ---

app.post(
  '/api/students/:studentId/attendance',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    const date = cleanStr(req.body.date, 20) || todayDate();
    const period = cleanStr(req.body.period, 20) || 'P1';
    const subject = req.user.role === 'enseignant' ? req.user.subject : cleanStr(req.body.subject, 80);
    const type = cleanStr(req.body.type, 80);
    const note = cleanStr(req.body.note, 300);
    const justified = req.user.role === 'directeur' ? Boolean(req.body.justified) : false;
    if (!studentId || !type) return res.status(400).json({ error: 'Type de mention requis.' });
    const inserted = await db
      .insert(attendanceEntries)
      .values({ studentLegacyId: studentId, date, period, subject, type, note, justified, createdBy: req.user.id })
      .returning();
    res.status(201).json(inserted[0]);
  })
);

app.patch(
  '/api/students/:studentId/attendance/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const updated = await db
      .update(attendanceEntries)
      .set({ justified: Boolean(req.body.justified) })
      .where(eq(attendanceEntries.id, id))
      .returning();
    if (!updated[0]) return res.status(404).json({ error: 'Mention introuvable.' });
    res.json(updated[0]);
  })
);

app.delete(
  '/api/students/:studentId/attendance/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await db.delete(attendanceEntries).where(eq(attendanceEntries.id, id));
    res.json({ ok: true });
  })
);

// --- Système de pointage Assiduité & Comportement (Bons & Mauvais points pondérés) ---

app.get(
  '/api/behavior/rules',
  requireAuth,
  asyncRoute(async (_req, res) => {
    const rules = await getBehaviorRulesFromDb();
    res.json({ rules });
  })
);

app.post(
  '/api/behavior/rules',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const label = cleanStr(req.body.label, 100);
    const polarity = req.body.polarity === 'positive' ? 'positive' : 'negative';
    const points = Math.max(1, Math.min(100, Math.round(Number(req.body.points) || 1)));
    const category = cleanStr(req.body.category, 40) || (polarity === 'positive' ? 'Comportement' : 'Discipline');
    const description = cleanStr(req.body.description, 300);
    if (!label) return res.status(400).json({ error: 'Le nom du critère est requis.' });
    const created = await createBehaviorRuleInDb({
      code: slugifyCode(label),
      label,
      polarity,
      points,
      category,
      description,
    });
    res.status(201).json(created);
  })
);

app.patch(
  '/api/behavior/rules/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const patch: Record<string, any> = {};
    if (req.body.label !== undefined) {
      const label = cleanStr(req.body.label, 100);
      if (!label) return res.status(400).json({ error: 'Le nom du critère est requis.' });
      patch.label = label;
    }
    if (req.body.points !== undefined) {
      const pts = Number(req.body.points);
      if (!Number.isFinite(pts) || pts < 1 || pts > 100) {
        return res.status(400).json({ error: 'La pondération doit être comprise entre 1 et 100 points.' });
      }
      patch.points = Math.round(pts);
    }
    if (req.body.category !== undefined) patch.category = cleanStr(req.body.category, 40);
    if (req.body.description !== undefined) patch.description = cleanStr(req.body.description, 300);
    if (req.body.isActive !== undefined) patch.isActive = Boolean(req.body.isActive);
    if (req.body.polarity === 'positive' || req.body.polarity === 'negative') patch.polarity = req.body.polarity;

    const updated = await updateBehaviorRuleInDb(id, patch);
    if (!updated) return res.status(404).json({ error: 'Critère introuvable.' });
    res.json(updated);
  })
);

app.post(
  '/api/students/:studentId/behavior',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const studentId = cleanStr(req.params.studentId, 80);
    const ruleId = Number(req.body.ruleId);
    const date = cleanStr(req.body.date, 20) || todayDate();
    const period = cleanStr(req.body.period, 30) || 'Journée';
    const subject = req.user.role === 'enseignant' ? req.user.subject : cleanStr(req.body.subject, 80);
    const note = cleanStr(req.body.note, 400);
    const customPoints =
      req.body.customPoints !== undefined && req.body.customPoints !== null && String(req.body.customPoints).trim() !== ''
        ? Number(req.body.customPoints)
        : null;
    const justified = req.user.role === 'directeur' ? Boolean(req.body.justified) : false;

    if (!studentId || !ruleId) return res.status(400).json({ error: 'Élève et critère requis.' });
    const stuRows = await db.select({ legacyId: users.legacyId }).from(users).where(and(eq(users.legacyId, studentId), eq(users.role, 'eleve'))).limit(1);
    if (!stuRows[0]) return res.status(404).json({ error: 'Élève introuvable.' });

    const created = await addBehaviorEntryInDb({
      studentLegacyId: studentId,
      ruleId,
      date,
      period,
      subject,
      note,
      customPoints,
      justified,
      recordedById: req.user.id,
      recordedByName: req.user.name,
    });
    if (!created) return res.status(404).json({ error: 'Critère de pointage introuvable.' });
    res.status(201).json(created);
  })
);

app.patch(
  '/api/students/:studentId/behavior/:entryId',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const entryId = Number(req.params.entryId);
    const updated = await toggleBehaviorJustifiedInDb(entryId, Boolean(req.body.justified));
    if (!updated) return res.status(404).json({ error: 'Entrée de pointage introuvable.' });
    res.json(updated);
  })
);

app.delete(
  '/api/students/:studentId/behavior/:entryId',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const entryId = Number(req.params.entryId);
    const rows = await db.select().from(behaviorEntries).where(eq(behaviorEntries.id, entryId)).limit(1);
    const entry = rows[0];
    if (!entry) return res.status(404).json({ error: 'Entrée de pointage introuvable.' });
    if (req.user.role === 'enseignant' && entry.recordedById !== req.user.id) {
      return res.status(403).json({ error: 'Vous ne pouvez supprimer que vos propres pointages.' });
    }
    await deleteBehaviorEntryInDb(entryId);
    res.json({ ok: true });
  })
);

// --- Devoirs & Travaux ---

const ALLOWED_PRIORITIES = ['Basse', 'Normale', 'Haute', 'Urgente'];
const ALLOWED_STATUSES = ['todo', 'in_progress', 'submitted'];

app.post(
  '/api/assignments',
  requireAuth,
  asyncRoute(async (req, res) => {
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
    const maxScore = maxRaw !== undefined && maxRaw !== null && String(maxRaw).trim() !== '' ? cleanNum(maxRaw, 1, 1000, 100) : null;
    const initStatus = ALLOWED_STATUSES.includes(req.body.status) ? req.body.status : 'todo';
    const rawUrl = cleanStr(req.body.attachmentUrl, 300);
    if (rawUrl && !cleanSafeUrl(rawUrl)) {
      return res.status(400).json({ error: 'Le lien de référence doit commencer par http:// ou https://.' });
    }

    const inserted = await db
      .insert(assignments)
      .values({
        title,
        subject: effectiveSubject,
        groupName: cleanStr(req.body.group, 80) || 'Secondaire 4 — Groupe 401',
        type: cleanStr(req.body.type, 50) || (isSchool ? 'Devoir noté' : 'Tâche personnelle'),
        due,
        dueTime: cleanStr(req.body.dueTime, 10) || '23:59',
        priority: ALLOWED_PRIORITIES.includes(req.body.priority) ? req.body.priority : 'Normale',
        weight: isSchool ? cleanStr(req.body.weight, 25) || '10%' : 'Tâche perso',
        maxScore,
        estimatedMinutes: cleanStr(req.body.estimatedMinutes, 30) || '',
        submissionMode: cleanStr(req.body.submissionMode, 50) || 'Portail en ligne',
        latePolicy: cleanStr(req.body.latePolicy, 60) || 'Accepté avec pénalité',
        attachmentName: cleanStr(req.body.attachmentName, 140) || '',
        attachmentUrl: cleanSafeUrl(rawUrl),
        details: cleanStr(req.body.details, 2000),
        isSchool,
        ownerId: isDirector && isSchool ? null : req.user.id,
        statusByUser: { [req.user.id]: initStatus },
      })
      .returning();

    const row = inserted[0];
    if (req.body.attachmentFileId) {
      const bound = await bindUploadedFileIds(
        [req.body.attachmentFileId],
        req.user,
        'assignment',
        row.id,
        isSchool ? 'public' : 'private'
      );
      if (bound[0]) {
        const updated = await db
          .update(assignments)
          .set({
            attachmentFileId: bound[0].fileId,
            attachmentName: cleanStr(req.body.attachmentName, 140) || bound[0].name,
            attachmentSize: bound[0].size,
            attachmentMime: bound[0].mimeType,
          })
          .where(eq(assignments.id, row.id))
          .returning();
        return res.status(201).json(updated[0]);
      }
    }
    res.status(201).json(row);
  })
);

app.patch(
  '/api/assignments/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(assignments).where(eq(assignments.id, id)).limit(1);
    const item = rows[0];
    if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });

    const canFullEdit =
      req.user.role === 'directeur' ||
      (req.user.role === 'enseignant' && (item.ownerId === req.user.id || (item.isSchool && canEditSubject(req.user, item.subject)))) ||
      (!item.isSchool && item.ownerId === req.user.id);

    if (!item.isSchool && item.ownerId && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
      return res.status(403).json({ error: 'Accès refusé.' });
    }

    const patch: Record<string, any> = {};
    if (req.body.status && ALLOWED_STATUSES.includes(req.body.status)) {
      patch.statusByUser = { ...(item.statusByUser || {}), [req.user.id]: req.body.status };
    }
    if (canFullEdit) {
      if (req.body.title !== undefined) {
        const t = cleanStr(req.body.title, 160);
        if (!t) return res.status(400).json({ error: 'Le titre du devoir est requis.' });
        patch.title = t;
      }
      if (req.body.subject !== undefined) {
        const subj = cleanStr(req.body.subject, 80);
        if (subj) patch.subject = req.user.role === 'enseignant' && item.isSchool && req.user.subject ? req.user.subject : subj;
      }
      if (req.body.group !== undefined) patch.groupName = cleanStr(req.body.group, 80) || item.groupName;
      if (req.body.type !== undefined) patch.type = cleanStr(req.body.type, 50) || item.type;
      if (req.body.due !== undefined && cleanStr(req.body.due, 20)) patch.due = cleanStr(req.body.due, 20);
      if (req.body.dueTime !== undefined) patch.dueTime = cleanStr(req.body.dueTime, 10) || '23:59';
      if (req.body.priority && ALLOWED_PRIORITIES.includes(req.body.priority)) patch.priority = req.body.priority;
      if (req.body.weight !== undefined) patch.weight = cleanStr(req.body.weight, 25) || (item.isSchool ? '10%' : 'Tâche perso');
      if (req.body.maxScore !== undefined) {
        patch.maxScore = req.body.maxScore === null || String(req.body.maxScore).trim() === '' ? null : cleanNum(req.body.maxScore, 1, 1000, 100);
      }
      if (req.body.estimatedMinutes !== undefined) patch.estimatedMinutes = cleanStr(req.body.estimatedMinutes, 30);
      if (req.body.submissionMode !== undefined) patch.submissionMode = cleanStr(req.body.submissionMode, 50);
      if (req.body.latePolicy !== undefined) patch.latePolicy = cleanStr(req.body.latePolicy, 60);
      if (req.body.attachmentName !== undefined) patch.attachmentName = cleanStr(req.body.attachmentName, 140);
      if (req.body.attachmentUrl !== undefined) {
        const rawUrl = cleanStr(req.body.attachmentUrl, 300);
        if (rawUrl && !cleanSafeUrl(rawUrl)) {
          return res.status(400).json({ error: 'Le lien de référence doit commencer par http:// ou https://.' });
        }
        patch.attachmentUrl = cleanSafeUrl(rawUrl);
      }
      if (req.body.attachmentFileId === null || req.body.attachmentFileId === '') {
        if (item.attachmentFileId) {
          await db.delete(uploadedFiles).where(eq(uploadedFiles.id, item.attachmentFileId));
        }
        patch.attachmentFileId = null;
        patch.attachmentSize = '';
        patch.attachmentMime = '';
      } else if (req.body.attachmentFileId !== undefined) {
        const bound = await bindUploadedFileIds(
          [req.body.attachmentFileId],
          req.user,
          'assignment',
          id,
          (patch.isSchool !== undefined ? patch.isSchool : item.isSchool) ? 'public' : 'private'
        );
        if (bound[0]) {
          if (item.attachmentFileId && item.attachmentFileId !== bound[0].fileId) {
            await db.delete(uploadedFiles).where(eq(uploadedFiles.id, item.attachmentFileId));
          }
          patch.attachmentFileId = bound[0].fileId;
          patch.attachmentName = bound[0].name;
          patch.attachmentSize = bound[0].size;
          patch.attachmentMime = bound[0].mimeType;
        }
      }
      if (req.body.details !== undefined) patch.details = cleanStr(req.body.details, 2000);
      if (req.body.isSchool !== undefined && (req.user.role === 'directeur' || req.user.role === 'enseignant')) {
        patch.isSchool = req.body.isSchool !== false && req.body.isSchool !== 'false' && req.body.isSchool !== 'personal';
      }
    }
    const updated = await db.update(assignments).set(patch).where(eq(assignments.id, id)).returning();
    res.json(updated[0]);
  })
);

app.post(
  '/api/assignments/:id/submission',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(assignments).where(eq(assignments.id, id)).limit(1);
    const item = rows[0];
    if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });
    if (!item.isSchool && item.ownerId && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
      return res.status(403).json({ error: 'Accès refusé.' });
    }
    const fileId = Number(req.body.fileId);
    if (!Number.isInteger(fileId) || fileId <= 0) {
      return res.status(400).json({ error: 'Fichier manquant.' });
    }
    const bound = await bindUploadedFileIds([fileId], req.user, 'submission', id, 'private');
    if (!bound[0]) {
      return res.status(400).json({ error: 'Fichier introuvable ou non autorisé.' });
    }
    const curSubs = { ...(item.submissionsByUser || {}) };
    const prev = curSubs[req.user.id];
    if (prev && prev.fileId && prev.fileId !== bound[0].fileId) {
      await db.delete(uploadedFiles).where(eq(uploadedFiles.id, prev.fileId));
    }
    curSubs[req.user.id] = {
      fileId: bound[0].fileId,
      fileName: bound[0].name,
      size: bound[0].size,
      mimeType: bound[0].mimeType,
      submittedAt: nowStamp(),
    };
    const nextStatus = { ...(item.statusByUser || {}), [req.user.id]: 'submitted' };
    const updated = await db
      .update(assignments)
      .set({ submissionsByUser: curSubs, statusByUser: nextStatus })
      .where(eq(assignments.id, id))
      .returning();
    res.json({ submission: curSubs[req.user.id], assignment: updated[0] });
  })
);

app.delete(
  '/api/assignments/:id/submission',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(assignments).where(eq(assignments.id, id)).limit(1);
    const item = rows[0];
    if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });
    const curSubs = { ...(item.submissionsByUser || {}) };
    const existing = curSubs[req.user.id];
    if (existing && existing.fileId) {
      await db.delete(uploadedFiles).where(eq(uploadedFiles.id, existing.fileId));
    }
    delete curSubs[req.user.id];
    await db.update(assignments).set({ submissionsByUser: curSubs }).where(eq(assignments.id, id));
    res.json({ ok: true });
  })
);

app.delete(
  '/api/assignments/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(assignments).where(eq(assignments.id, id)).limit(1);
    const item = rows[0];
    if (!item) return res.status(404).json({ error: 'Devoir introuvable.' });
    const teacherOwns = req.user.role === 'enseignant' && (item.ownerId === req.user.id || canEditSubject(req.user, item.subject));
    if (item.isSchool && req.user.role !== 'directeur' && !teacherOwns) {
      return res.status(403).json({ error: 'Permission insuffisante.' });
    }
    if (!item.isSchool && item.ownerId && item.ownerId !== req.user.id && req.user.role !== 'directeur') {
      return res.status(403).json({ error: 'Permission insuffisante.' });
    }
    await deleteFilesForEntity('assignment', id);
    await deleteFilesForEntity('submission', id);
    await db.delete(assignments).where(eq(assignments.id, id));
    res.json({ ok: true });
  })
);

// --- Agenda & Événements ---

app.post(
  '/api/events',
  requireAuth,
  asyncRoute(async (req, res) => {
    const title = cleanStr(req.body.title, 120);
    const date = cleanStr(req.body.date, 20);
    if (!title || !date) return res.status(400).json({ error: 'Titre et date requis.' });
    const isSchool = req.user.role === 'directeur';
    const inserted = await db
      .insert(events)
      .values({
        title,
        date,
        time: cleanStr(req.body.time, 20) || '12:00',
        place: cleanStr(req.body.place, 60) || 'École HA',
        category: cleanStr(req.body.category, 40) || (isSchool ? 'Examen' : 'Personnel'),
        ownerId: isSchool ? null : req.user.id,
        isSchool,
      })
      .returning();
    res.status(201).json(inserted[0]);
  })
);

app.delete(
  '/api/events/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(events).where(eq(events.id, id)).limit(1);
    const ev = rows[0];
    if (!ev) return res.status(404).json({ error: 'Événement introuvable.' });
    if (ev.isSchool && req.user.role !== 'directeur') return res.status(403).json({ error: 'Permission insuffisante.' });
    if (!ev.isSchool && ev.ownerId !== req.user.id && req.user.role !== 'directeur') return res.status(403).json({ error: 'Permission insuffisante.' });
    await db.delete(events).where(eq(events.id, id));
    res.json({ ok: true });
  })
);

// --- Fichiers réels (upload / téléchargement / aperçu sécurisé) ---

app.post(
  '/api/files',
  requireAuth,
  asyncRoute(async (req, res) => {
    const originalName = sanitizeFileName(req.body.fileName || req.body.name);
    let mimeType = cleanStr(req.body.mimeType, 120).toLowerCase();
    let rawBase64 = String(req.body.contentBase64 || req.body.dataUrl || '').trim();
    if (!rawBase64) return res.status(400).json({ error: 'Contenu du fichier manquant.' });

    const dataUriMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/s);
    if (dataUriMatch) {
      if (!mimeType) mimeType = dataUriMatch[1].toLowerCase().trim();
      rawBase64 = dataUriMatch[2].replace(/\s+/g, '');
    } else {
      rawBase64 = rawBase64.replace(/\s+/g, '');
    }

    if (!ALLOWED_UPLOAD_MIMES[mimeType]) {
      return res.status(400).json({
        error: 'Type de fichier non autorisé. Formats acceptés : PDF, PNG, JPEG, WebP, DOCX, XLSX, PPTX, TXT ou CSV.',
      });
    }
    if (!/^[A-Za-z0-9+/=]+$/.test(rawBase64)) {
      return res.status(400).json({ error: 'Encodage du fichier invalide.' });
    }

    const buf = Buffer.from(rawBase64, 'base64');
    if (buf.length === 0) return res.status(400).json({ error: 'Le fichier est vide.' });
    if (buf.length > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ error: 'Le fichier dépasse la taille maximale autorisée (5 Mo).' });
    }
    if (!verifyMagicBytes(buf, mimeType)) {
      return res.status(400).json({
        error: 'Le contenu réel du fichier ne correspond pas à son format déclaré. Téléversement refusé.',
      });
    }

    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const inserted = await db
      .insert(uploadedFiles)
      .values({
        originalName,
        mimeType,
        sizeBytes: buf.length,
        sha256,
        contentBase64: buf.toString('base64'),
        scope: 'general',
        entityId: null,
        visibility: 'private',
        ownerId: req.user.id,
        ownerName: req.user.name,
      })
      .returning();

    res.status(201).json(fileRowToMeta(inserted[0]));
  })
);

app.get(
  '/api/files/:id/meta',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Identifiant invalide.' });
    const rows = await db.select().from(uploadedFiles).where(eq(uploadedFiles.id, id)).limit(1);
    const fileRow = rows[0];
    if (!fileRow) return res.status(404).json({ error: 'Fichier introuvable.' });
    if (!(await canDownloadUploadedFile(fileRow, req.user))) {
      return res.status(403).json({ error: 'Vous n’avez pas accès à ce fichier.' });
    }
    res.json({ ...fileRowToMeta(fileRow), ownerName: fileRow.ownerName, sha256: fileRow.sha256 });
  })
);

app.get(
  '/api/files/:id/download',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Identifiant invalide.' });
    const rows = await db.select().from(uploadedFiles).where(eq(uploadedFiles.id, id)).limit(1);
    const fileRow = rows[0];
    if (!fileRow) return res.status(404).json({ error: 'Fichier introuvable.' });
    if (!(await canDownloadUploadedFile(fileRow, req.user))) {
      return res.status(403).json({ error: 'Vous n’avez pas accès à ce fichier.' });
    }

    const buf = Buffer.from(fileRow.contentBase64, 'base64');
    const info = ALLOWED_UPLOAD_MIMES[fileRow.mimeType] || { ext: 'DOC', inlineAllowed: false };
    const wantInline = req.query.inline === '1' && info.inlineAllowed;
    const safeAscii = asciiFallbackName(fileRow.originalName);
    const encodedUtf8 = encodeURIComponent(fileRow.originalName);

    res.setHeader('Content-Type', fileRow.mimeType);
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=0, no-store');
    res.setHeader(
      'Content-Disposition',
      `${wantInline ? 'inline' : 'attachment'}; filename="${safeAscii}"; filename*=UTF-8''${encodedUtf8}`
    );
    res.status(200).end(buf);
  })
);

app.delete(
  '/api/files/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(uploadedFiles).where(eq(uploadedFiles.id, id)).limit(1);
    const fileRow = rows[0];
    if (!fileRow) return res.status(404).json({ error: 'Fichier introuvable.' });
    if (fileRow.ownerId !== req.user.id && req.user.role !== 'directeur') {
      return res.status(403).json({ error: 'Permission refusée.' });
    }
    await db.delete(uploadedFiles).where(eq(uploadedFiles.id, id));
    res.json({ ok: true });
  })
);

// --- Ressources ---

app.post(
  '/api/resources',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const title = cleanStr(req.body.title, 160);
    const subject = req.user.role === 'enseignant' ? req.user.subject : cleanStr(req.body.subject, 80);
    if (!title || !subject) return res.status(400).json({ error: 'Titre et matière requis.' });
    const inserted = await db
      .insert(resources)
      .values({
        title,
        subject,
        type: cleanStr(req.body.type, 40) || 'PDF',
        chapter: cleanStr(req.body.chapter, 80),
        url: cleanSafeUrl(req.body.url, 400),
        size: cleanStr(req.body.size, 30) || 'Document',
        description: cleanStr(req.body.description, 400),
        teacher: req.user.name,
        updatedAt: todayDate(),
      })
      .returning();

    const row = inserted[0];
    if (req.body.fileId) {
      const bound = await bindUploadedFileIds([req.body.fileId], req.user, 'resource', row.id, 'public');
      if (bound[0]) {
        const updated = await db
          .update(resources)
          .set({
            fileId: bound[0].fileId,
            fileName: bound[0].name,
            fileMime: bound[0].mimeType,
            size: bound[0].size,
            type: req.body.type ? cleanStr(req.body.type, 40) : bound[0].kind,
          })
          .where(eq(resources.id, row.id))
          .returning();
        return res.status(201).json(updated[0]);
      }
    }
    res.status(201).json(row);
  })
);

app.patch(
  '/api/resources/:id',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(resources).where(eq(resources.id, id)).limit(1);
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'Ressource introuvable.' });
    if (req.user.role === 'enseignant' && existing.subject !== req.user.subject) {
      return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    }
    const patch: Record<string, any> = { updatedAt: todayDate() };
    if (req.body.title !== undefined) patch.title = cleanStr(req.body.title, 160) || existing.title;
    if (req.body.type !== undefined) patch.type = cleanStr(req.body.type, 40) || existing.type;
    if (req.body.chapter !== undefined) patch.chapter = cleanStr(req.body.chapter, 80);
    if (req.body.url !== undefined) patch.url = cleanSafeUrl(req.body.url, 400);
    if (req.body.size !== undefined) patch.size = cleanStr(req.body.size, 30);
    if (req.body.description !== undefined) patch.description = cleanStr(req.body.description, 400);
    if (req.body.fileId === null || req.body.fileId === '') {
      if (existing.fileId) await db.delete(uploadedFiles).where(eq(uploadedFiles.id, existing.fileId));
      patch.fileId = null;
      patch.fileName = '';
      patch.fileMime = '';
    } else if (req.body.fileId !== undefined) {
      const bound = await bindUploadedFileIds([req.body.fileId], req.user, 'resource', id, 'public');
      if (bound[0]) {
        if (existing.fileId && existing.fileId !== bound[0].fileId) {
          await db.delete(uploadedFiles).where(eq(uploadedFiles.id, existing.fileId));
        }
        patch.fileId = bound[0].fileId;
        patch.fileName = bound[0].name;
        patch.fileMime = bound[0].mimeType;
        patch.size = bound[0].size;
      }
    }
    const updated = await db.update(resources).set(patch).where(eq(resources.id, id)).returning();
    res.json(updated[0]);
  })
);

app.delete(
  '/api/resources/:id',
  requireAuth,
  requireRoles('directeur', 'enseignant'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(resources).where(eq(resources.id, id)).limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Ressource introuvable.' });
    if (req.user.role === 'enseignant' && rows[0].subject !== req.user.subject) {
      return res.status(403).json({ error: 'Permission refusée pour cette matière.' });
    }
    await deleteFilesForEntity('resource', id);
    await db.delete(resources).where(eq(resources.id, id));
    res.json({ ok: true });
  })
);

// --- Messagerie ---

app.post(
  '/api/messages',
  requireAuth,
  asyncRoute(async (req, res) => {
    const toId = cleanStr(req.body.toId, 80);
    const subject = cleanStr(req.body.subject, 160);
    const body = cleanStr(req.body.body, 4000);
    if (!toId || !subject || !body) return res.status(400).json({ error: 'Destinataire, objet et message requis.' });
    let toName = 'Tous les élèves';
    let toRole = 'Diffusion générale École HA';
    if (toId !== 'ALL') {
      const targetRows = await db.select().from(users).where(eq(users.legacyId, toId)).limit(1);
      if (!targetRows[0]) return res.status(404).json({ error: 'Destinataire introuvable.' });
      toName = targetRows[0].name;
      toRole = roleLabelFor(targetRows[0]);
    }
    const refLabel = cleanStr(req.body.referenceLabel, 180);
    const rawAttachments = Array.isArray(req.body.attachments) ? req.body.attachments : [];
    const attachments = rawAttachments
      .map((a: any) => ({
        name: cleanStr(a?.name, 140),
        size: cleanStr(a?.size, 30) || 'Document',
        kind: cleanStr(a?.kind, 10) || 'DOC',
      }))
      .filter((a: any) => a.name);

    const inserted = await db
      .insert(messages)
      .values({
        fromId: req.user.id,
        fromName: req.user.name,
        fromRole: roleLabelFor(req.user),
        fromEmail: req.user.email,
        toId,
        toName,
        toRole,
        subject,
        category: cleanStr(req.body.category, 40) || 'Général',
        priority: cleanStr(req.body.priority, 20) || 'Normale',
        date: nowStamp(),
        reference: refLabel ? { type: 'context', label: refLabel } : null,
        body,
        readBy: [req.user.id],
        starredBy: [],
        archivedBy: [],
        replies: [],
        status: 'open',
        attachments,
      })
      .returning();

    const msgRow = inserted[0];
    if (Array.isArray(req.body.fileIds) && req.body.fileIds.length) {
      const bound = await bindUploadedFileIds(
        req.body.fileIds,
        req.user,
        'message',
        msgRow.id,
        toId === 'ALL' ? 'public' : 'participants'
      );
      if (bound.length) {
        const updated = await db
          .update(messages)
          .set({ attachments: bound })
          .where(eq(messages.id, msgRow.id))
          .returning();
        return res.status(201).json(updated[0]);
      }
    }
    res.status(201).json(msgRow);
  })
);

app.post(
  '/api/messages/:id/reply',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const body = cleanStr(req.body.body, 3000);
    const hasFiles = Array.isArray(req.body.fileIds) && req.body.fileIds.length > 0;
    if (!body && !hasFiles) return res.status(400).json({ error: 'Réponse vide.' });
    const rows = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
    const msg = rows[0];
    if (!msg || !canAccessMessage(msg, req.user)) return res.status(404).json({ error: 'Message introuvable.' });
    const bound = hasFiles
      ? await bindUploadedFileIds(
          req.body.fileIds,
          req.user,
          'message',
          id,
          msg.toId === 'ALL' ? 'public' : 'participants'
        )
      : [];
    const replyEntry: any = {
      id: Date.now(),
      fromId: req.user.id,
      from: req.user.name,
      fromRole: roleLabelFor(req.user),
      date: nowStamp(),
      body: body || (bound.length ? 'Pièce(s) jointe(s) ajoutée(s).' : ''),
      attachments: bound,
    };
    const replies = [...(msg.replies || []), replyEntry];
    const updated = await db
      .update(messages)
      .set({ replies, readBy: [req.user.id] })
      .where(eq(messages.id, id))
      .returning();
    res.json(updated[0]);
  })
);

app.patch(
  '/api/messages/:id/status',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
    if (!rows[0] || !canAccessMessage(rows[0], req.user)) return res.status(404).json({ error: 'Message introuvable.' });
    const status = ['open', 'pending', 'resolved'].includes(req.body.status) ? req.body.status : 'open';
    const updated = await db.update(messages).set({ status }).where(eq(messages.id, id)).returning();
    res.json(updated[0]);
  })
);

app.patch(
  '/api/messages/:id/read',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
    const msg = rows[0];
    if (!msg || !canAccessMessage(msg, req.user)) return res.status(404).json({ error: 'Message introuvable.' });
    const cur = new Set(msg.readBy || []);
    const markRead = req.body.read !== undefined ? Boolean(req.body.read) : !cur.has(req.user.id);
    if (markRead) cur.add(req.user.id);
    else cur.delete(req.user.id);
    await db.update(messages).set({ readBy: [...cur] }).where(eq(messages.id, id));
    res.json({ ok: true, read: markRead });
  })
);

app.patch(
  '/api/messages/:id/star',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
    const msg = rows[0];
    if (!msg || !canAccessMessage(msg, req.user)) return res.status(404).json({ error: 'Message introuvable.' });
    const cur = new Set(msg.starredBy || []);
    if (cur.has(req.user.id)) cur.delete(req.user.id);
    else cur.add(req.user.id);
    await db.update(messages).set({ starredBy: [...cur] }).where(eq(messages.id, id));
    res.json({ ok: true });
  })
);

app.patch(
  '/api/messages/:id/archive',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(messages).where(eq(messages.id, id)).limit(1);
    const msg = rows[0];
    if (!msg || !canAccessMessage(msg, req.user)) return res.status(404).json({ error: 'Message introuvable.' });
    const cur = new Set(msg.archivedBy || []);
    if (cur.has(req.user.id)) cur.delete(req.user.id);
    else cur.add(req.user.id);
    await db.update(messages).set({ archivedBy: [...cur] }).where(eq(messages.id, id));
    res.json({ ok: true });
  })
);

// --- Notes personnelles ---

app.post(
  '/api/notes',
  requireAuth,
  asyncRoute(async (req, res) => {
    const title = cleanStr(req.body.title, 120);
    const content = cleanStr(req.body.content, 2000);
    if (!title || !content) return res.status(400).json({ error: 'Titre et contenu requis.' });
    const inserted = await db
      .insert(personalNotes)
      .values({ title, tag: cleanStr(req.body.tag, 30) || 'Général', content, pinned: false, updatedAt: todayDate(), ownerId: req.user.id })
      .returning();
    res.status(201).json(inserted[0]);
  })
);

app.patch(
  '/api/notes/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(personalNotes).where(and(eq(personalNotes.id, id), eq(personalNotes.ownerId, req.user.id))).limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Note introuvable.' });
    const patch: Record<string, any> = { updatedAt: todayDate() };
    if (req.body.title !== undefined) patch.title = cleanStr(req.body.title, 120) || rows[0].title;
    if (req.body.tag !== undefined) patch.tag = cleanStr(req.body.tag, 30) || rows[0].tag;
    if (req.body.content !== undefined) patch.content = cleanStr(req.body.content, 2000) || rows[0].content;
    const updated = await db.update(personalNotes).set(patch).where(eq(personalNotes.id, id)).returning();
    res.json(updated[0]);
  })
);

app.patch(
  '/api/notes/:id/pin',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(personalNotes).where(and(eq(personalNotes.id, id), eq(personalNotes.ownerId, req.user.id))).limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Note introuvable.' });
    const updated = await db.update(personalNotes).set({ pinned: !rows[0].pinned }).where(eq(personalNotes.id, id)).returning();
    res.json(updated[0]);
  })
);

app.delete(
  '/api/notes/:id',
  requireAuth,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await db.delete(personalNotes).where(and(eq(personalNotes.id, id), eq(personalNotes.ownerId, req.user.id)));
    res.json({ ok: true });
  })
);

// --- Communiqués ---

app.post(
  '/api/announcements',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const title = cleanStr(req.body.title, 160);
    const body = cleanStr(req.body.body, 3000);
    if (!title || !body) return res.status(400).json({ error: 'Titre et contenu requis.' });
    const inserted = await db
      .insert(announcements)
      .values({
        title,
        body,
        category: cleanStr(req.body.category, 40) || 'Vie scolaire',
        priority: cleanStr(req.body.priority, 20) || 'Normale',
        author: req.user.name,
        date: todayDate(),
        attachments: [],
      })
      .returning();

    const row = inserted[0];
    if (Array.isArray(req.body.fileIds) && req.body.fileIds.length) {
      const bound = await bindUploadedFileIds(req.body.fileIds, req.user, 'announcement', row.id, 'public');
      if (bound.length) {
        const updated = await db
          .update(announcements)
          .set({ attachments: bound })
          .where(eq(announcements.id, row.id))
          .returning();
        return res.status(201).json(updated[0]);
      }
    }
    res.status(201).json(row);
  })
);

app.patch(
  '/api/announcements/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const rows = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
    if (!rows[0]) return res.status(404).json({ error: 'Communiqué introuvable.' });
    const patch: Record<string, any> = {};
    if (req.body.title !== undefined) patch.title = cleanStr(req.body.title, 160) || rows[0].title;
    if (req.body.body !== undefined) patch.body = cleanStr(req.body.body, 3000) || rows[0].body;
    if (req.body.category !== undefined) patch.category = cleanStr(req.body.category, 40) || rows[0].category;
    if (req.body.priority !== undefined) patch.priority = cleanStr(req.body.priority, 20) || rows[0].priority;
    if (Array.isArray(req.body.keepFileIds) || Array.isArray(req.body.fileIds)) {
      const keepIds = new Set(Array.isArray(req.body.keepFileIds) ? req.body.keepFileIds.map(Number) : (rows[0].attachments || []).map((a: any) => Number(a.fileId)));
      const existingAtts = Array.isArray(rows[0].attachments) ? rows[0].attachments : [];
      const kept = existingAtts.filter((a: any) => keepIds.has(Number(a.fileId)));
      const removed = existingAtts.filter((a: any) => a.fileId && !keepIds.has(Number(a.fileId)));
      for (const rem of removed) {
        if (rem.fileId) await db.delete(uploadedFiles).where(eq(uploadedFiles.id, Number(rem.fileId)));
      }
      const added = Array.isArray(req.body.fileIds) && req.body.fileIds.length
        ? await bindUploadedFileIds(req.body.fileIds, req.user, 'announcement', id, 'public')
        : [];
      const seen = new Set<number>();
      patch.attachments = [...kept, ...added].filter((a: any) => {
        const fid = Number(a.fileId);
        if (!fid || seen.has(fid)) return false;
        seen.add(fid);
        return true;
      });
    }
    const updated = await db.update(announcements).set(patch).where(eq(announcements.id, id)).returning();
    res.json(updated[0]);
  })
);

app.delete(
  '/api/announcements/:id',
  requireAuth,
  requireRole('directeur'),
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    await deleteFilesForEntity('announcement', id);
    await db.delete(announcements).where(eq(announcements.id, id));
    res.json({ ok: true });
  })
);

// --- Gestionnaire d'erreurs JSON global ---

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Format de requête invalide.' });
    return;
  }
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ error: err instanceof Error && err.message ? err.message : 'Erreur serveur interne.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Plix Portail (Cloud SQL PostgreSQL) running on http://0.0.0.0:${PORT}`);
});
