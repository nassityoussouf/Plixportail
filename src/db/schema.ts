import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const schoolSettings = pgTable('school_settings', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  term: text('term').notNull(),
  year: text('year').notNull(),
  city: text('city').notNull(),
  schoolBoard: text('school_board').default('Centre de services scolaire de Montréal — Réseau secondaire'),
  schoolCode: text('school_code').default('660-401'),
  educationLevel: text('education_level').default('Secondaire — 2e cycle (4e secondaire)'),
  passingMark: integer('passing_mark').notNull().default(60),
  currentStep: integer('current_step').notNull().default(2),
  termSchoolDays: integer('term_school_days').notNull().default(60),
  firstCommDeadline: text('first_comm_deadline').default('2026-10-15'),
  step1Deadline: text('step1_deadline').default('2026-11-20'),
  step2Deadline: text('step2_deadline').default('2027-03-15'),
  step3Deadline: text('step3_deadline').default('2027-07-10'),
  schemaVersion: integer('schema_version').notNull().default(3),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  legacyId: text('legacy_id').notNull().unique(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull(), // 'directeur' | 'enseignant' | 'eleve'
  title: text('title'),
  subject: text('subject'),
  grade: text('grade'),
  cycle: text('cycle'),
  homeroom: text('homeroom'),
  tutor: text('tutor'),
  code: text('code'),
  initials: text('initials'),
  passwordHash: text('password_hash'),
  // Profil enrichi & dossier MEQ
  avatarData: text('avatar_data'),
  phone: text('phone'),
  bio: text('bio'),
  address: text('address'),
  birthDate: text('birth_date'),
  permanentCode: text('permanent_code'),
  guardianName: text('guardian_name'),
  guardianPhone: text('guardian_phone'),
  guardianEmail: text('guardian_email'),
  emergencyContact: text('emergency_contact'),
  preferredLanguage: text('preferred_language').default('Français'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  token: text('token').primaryKey(),
  userLegacyId: text('user_legacy_id')
    .notNull()
    .references(() => users.legacyId, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const gradebookTests = pgTable('gradebook_tests', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  title: text('title').notNull(),
  type: text('type').notNull(),
  date: text('date').notNull(),
  maxScore: doublePrecision('max_score').notNull().default(20),
  weight: text('weight').notNull().default('15%'),
  createdBy: text('created_by'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studentSubjectRecords = pgTable(
  'student_subject_records',
  {
    id: serial('id').primaryKey(),
    studentLegacyId: text('student_legacy_id')
      .notNull()
      .references(() => users.legacyId, { onDelete: 'cascade' }),
    subject: text('subject').notNull(),
    code: text('code'),
    teacher: text('teacher'),
    credits: text('credits'),
    weightTerm: text('weight_term'),
    prevAvg: doublePrecision('prev_avg'),
    avg: doublePrecision('avg'),
    step3Avg: doublePrecision('step3_avg'),
    classAvg: doublePrecision('class_avg'),
    classMin: doublePrecision('class_min'),
    classMax: doublePrecision('class_max'),
    rankLabel: text('rank_label'),
    comment: text('comment'),
    courseworkStatus: text('coursework_status'),
    behaviorRemark: text('behavior_remark'),
    questionFeedback: text('question_feedback'),
    competencies: jsonb('competencies').$type<Array<{ name: string; weight: string; score: number | null }>>().notNull().default([]),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('student_subject_unique_idx').on(table.studentLegacyId, table.subject),
  ]
);

export const studentGradeItems = pgTable('student_grade_items', {
  id: serial('id').primaryKey(),
  studentLegacyId: text('student_legacy_id')
    .notNull()
    .references(() => users.legacyId, { onDelete: 'cascade' }),
  subject: text('subject').notNull(),
  testId: integer('test_id'),
  title: text('title').notNull(),
  type: text('type').notNull(),
  date: text('date').notNull(),
  rawScore: doublePrecision('raw_score'),
  maxScore: doublePrecision('max_score').default(20),
  score: doublePrecision('score'),
  weight: text('weight').notNull().default('15%'),
  teacherNote: text('teacher_note'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studentReportMeta = pgTable('student_report_meta', {
  studentLegacyId: text('student_legacy_id')
    .primaryKey()
    .references(() => users.legacyId, { onDelete: 'cascade' }),
  term: text('term'),
  mention: text('mention'),
  directorComment: text('director_comment'),
  promotionNote: text('promotion_note'),
  // Conformité MEQ — Première communication (<= 15 oct., sans notes chiffrées)
  firstCommDate: text('first_comm_date'),
  firstCommSummary: text('first_comm_summary'),
  firstCommBehavior: text('first_comm_behavior').default('Satisfaisant'),
  firstCommAutonomy: text('first_comm_autonomy').default('Satisfaisant'),
  firstCommParticipation: text('first_comm_participation').default('Satisfaisant'),
  // Compétences transversales & publication officielle
  transversalNote: text('transversal_note'),
  schoolDaysCount: integer('school_days_count').default(60),
  publicationStatus: text('publication_status').default('brouillon'), // 'brouillon' | 'publie'
  publishedAt: text('published_at'),
  parentAcknowledgedAt: text('parent_acknowledged_at'),
  updatedAt: text('updated_at'),
});

export const attendanceEntries = pgTable('attendance_entries', {
  id: serial('id').primaryKey(),
  studentLegacyId: text('student_legacy_id')
    .notNull()
    .references(() => users.legacyId, { onDelete: 'cascade' }),
  date: text('date').notNull(),
  period: text('period').notNull().default('P1'),
  subject: text('subject'),
  type: text('type').notNull(),
  note: text('note'),
  justified: boolean('justified').notNull().default(false),
  createdBy: text('created_by'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const behaviorRules = pgTable('behavior_rules', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  label: text('label').notNull(),
  polarity: text('polarity').notNull(), // 'positive' | 'negative'
  points: integer('points').notNull(),
  category: text('category').notNull().default('Comportement'),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const behaviorEntries = pgTable('behavior_entries', {
  id: serial('id').primaryKey(),
  studentLegacyId: text('student_legacy_id')
    .notNull()
    .references(() => users.legacyId, { onDelete: 'cascade' }),
  ruleId: integer('rule_id').references(() => behaviorRules.id, { onDelete: 'set null' }),
  ruleCode: text('rule_code').notNull(),
  ruleLabel: text('rule_label').notNull(),
  polarity: text('polarity').notNull(), // 'positive' | 'negative'
  pointsDelta: integer('points_delta').notNull(),
  date: text('date').notNull(),
  period: text('period').notNull().default('Journée'),
  subject: text('subject'),
  note: text('note'),
  justified: boolean('justified').notNull().default(false),
  recordedById: text('recorded_by_id'),
  recordedByName: text('recorded_by_name'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const courseQuestions = pgTable('course_questions', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  authorId: text('author_id').notNull(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull(),
  title: text('title').notNull(),
  question: text('question').notNull(),
  kind: text('kind').notNull().default('Question de cours'), // 'Question de cours' | 'Remarque de cours' | 'Question d’évaluation'
  isPrivate: boolean('is_private').notNull().default(false),
  status: text('status').notNull().default('ouverte'), // 'ouverte' | 'repondue' | 'resolue'
  answer: text('answer'),
  answeredBy: text('answered_by'),
  answeredAt: text('answered_at'),
  createdAt: text('created_at').notNull(),
});

export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  groupName: text('group_name').default('Secondaire 4 — Groupe 401'),
  type: text('type').default('Devoir noté'),
  due: text('due').notNull(),
  dueTime: text('due_time').default('23:59'),
  priority: text('priority').notNull().default('Normale'),
  weight: text('weight').default('10%'),
  maxScore: doublePrecision('max_score'),
  estimatedMinutes: text('estimated_minutes').default(''),
  submissionMode: text('submission_mode').default('Portail en ligne'),
  latePolicy: text('late_policy').default('Accepté avec pénalité'),
  attachmentName: text('attachment_name').default(''),
  attachmentUrl: text('attachment_url').default(''),
  attachmentFileId: integer('attachment_file_id'),
  attachmentSize: text('attachment_size').default(''),
  attachmentMime: text('attachment_mime').default(''),
  submissionsByUser: jsonb('submissions_by_user').$type<Record<string, { fileId: number; fileName: string; size: string; mimeType: string; submittedAt: string }>>().notNull().default({}),
  details: text('details').default(''),
  isSchool: boolean('is_school').notNull().default(true),
  ownerId: text('owner_id'),
  statusByUser: jsonb('status_by_user').$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow(),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  fromId: text('from_id').notNull(),
  fromName: text('from_name').notNull(),
  fromRole: text('from_role'),
  fromEmail: text('from_email'),
  toId: text('to_id').notNull(),
  toName: text('to_name').notNull(),
  toRole: text('to_role'),
  subject: text('subject').notNull(),
  category: text('category').default('Général'),
  priority: text('priority').default('Normale'),
  date: text('date').notNull(),
  reference: jsonb('reference').$type<{ type: string; label: string } | null>(),
  body: text('body').notNull(),
  readBy: jsonb('read_by').$type<string[]>().notNull().default([]),
  starredBy: jsonb('starred_by').$type<string[]>().notNull().default([]),
  archivedBy: jsonb('archived_by').$type<string[]>().notNull().default([]),
  replies: jsonb('replies').$type<Array<{ id: number; fromId: string; from: string; fromRole?: string; date: string; body: string }>>().notNull().default([]),
  status: text('status').notNull().default('open'),
  attachments: jsonb('attachments').$type<Array<{ fileId?: number; name: string; size?: string; sizeBytes?: number; kind?: string; mimeType?: string }>>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const resources = pgTable('resources', {
  id: serial('id').primaryKey(),
  subject: text('subject').notNull(),
  title: text('title').notNull(),
  type: text('type').notNull(),
  chapter: text('chapter').default(''),
  url: text('url').default(''),
  updatedAt: text('updated_at').notNull(),
  teacher: text('teacher').notNull(),
  size: text('size').default('Document'),
  description: text('description').default(''),
  fileId: integer('file_id'),
  fileName: text('file_name').default(''),
  fileMime: text('file_mime').default(''),
});

export const scheduleSlots = pgTable('schedule_slots', {
  id: serial('id').primaryKey(),
  day: text('day').notNull(),
  period: text('period').notNull(),
  time: text('time').notNull(),
  subject: text('subject').notNull(),
  room: text('room').notNull(),
  teacher: text('teacher').notNull(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  date: text('date').notNull(),
  time: text('time').default(''),
  title: text('title').notNull(),
  place: text('place').default(''),
  category: text('category').default('Échéance'),
  ownerId: text('owner_id'),
  isSchool: boolean('is_school').notNull().default(true),
});

export const personalNotes = pgTable('personal_notes', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  tag: text('tag').default('Général'),
  content: text('content').notNull(),
  pinned: boolean('pinned').notNull().default(false),
  updatedAt: text('updated_at').notNull(),
  ownerId: text('owner_id').notNull(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  date: text('date').notNull(),
  author: text('author').notNull(),
  category: text('category').default('Vie scolaire'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  priority: text('priority').default('Normale'),
  attachments: jsonb('attachments').$type<Array<{ fileId?: number; name: string; size?: string; sizeBytes?: number; kind?: string; mimeType?: string }>>().notNull().default([]),
});

export const uploadedFiles = pgTable('uploaded_files', {
  id: serial('id').primaryKey(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  sha256: text('sha256').notNull(),
  contentBase64: text('content_base64').notNull(),
  scope: text('scope').notNull().default('general'), // 'announcement' | 'message' | 'resource' | 'assignment' | 'submission'
  entityId: integer('entity_id'),
  visibility: text('visibility').notNull().default('public'), // 'public' | 'participants' | 'staff' | 'private'
  ownerId: text('owner_id').notNull(),
  ownerName: text('owner_name').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
