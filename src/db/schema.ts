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

import {
  DEFAULT_LEVELS_CONFIG,
  DEFAULT_SUBJECTS_CONFIG,
  type SchoolLevelConfig,
  type SchoolSubjectConfig,
} from '../lib/school-defaults';

export const schoolSettings = pgTable('school_settings', {
  id: integer('id').primaryKey(),
  // 1. Identité & coordonnées officielles
  name: text('name').notNull(),
  term: text('term').notNull(),
  year: text('year').notNull(),
  city: text('city').notNull(),
  schoolBoard: text('school_board').default('Centre de services scolaire de Montréal — Réseau secondaire'),
  schoolCode: text('school_code').default('660-401'),
  educationLevel: text('education_level').default('Secondaire — 2e cycle (4e secondaire)'),
  address: text('address').default('1250, rue Saint-Urbain'),
  postalCode: text('postal_code').default('H2X 2W5'),
  phone: text('phone').default('514-555-0190'),
  website: text('website').default('https://ecoleha.qc.ca'),
  contactEmail: text('contact_email').default('direction@ecoleha.qc.ca'),
  directorName: text('director_name').default('Direction — École HA'),
  schoolMotto: text('school_motto').default('Rigueur, curiosité et respect'),
  defaultLanguage: text('default_language').default('Français'),
  timezone: text('timezone').default('America/Toronto'),
  // 2. Niveaux, classes et matières (éditeurs détaillés)
  levelsCount: integer('levels_count').notNull().default(5),
  classesPerLevelDefault: integer('classes_per_level_default').notNull().default(2),
  maxStudentsPerClass: integer('max_students_per_class').notNull().default(32),
  levelsConfig: jsonb('levels_config').$type<SchoolLevelConfig[]>().notNull().default(DEFAULT_LEVELS_CONFIG),
  subjectsConfig: jsonb('subjects_config').$type<SchoolSubjectConfig[]>().notNull().default(DEFAULT_SUBJECTS_CONFIG),
  // 3. Calendrier scolaire & grille horaire
  currentStep: integer('current_step').notNull().default(2),
  schoolDaysPerYear: integer('school_days_per_year').notNull().default(180),
  termSchoolDays: integer('term_school_days').notNull().default(60),
  cycleLengthDays: integer('cycle_length_days').notNull().default(5),
  periodsPerDay: integer('periods_per_day').notNull().default(4),
  periodDurationMinutes: integer('period_duration_minutes').notNull().default(75),
  schoolStartTime: text('school_start_time').default('08:30'),
  schoolEndTime: text('school_end_time').default('15:40'),
  lunchStartTime: text('lunch_start_time').default('12:00'),
  lunchDurationMinutes: integer('lunch_duration_minutes').notNull().default(60),
  firstCommDeadline: text('first_comm_deadline').default('2026-10-15'),
  step1Deadline: text('step1_deadline').default('2026-11-20'),
  step2Deadline: text('step2_deadline').default('2027-03-15'),
  step3Deadline: text('step3_deadline').default('2027-07-10'),
  // 4. Évaluation & conformité MEQ
  passingMark: integer('passing_mark').notNull().default(60),
  step1Weight: integer('step1_weight').notNull().default(20),
  step2Weight: integer('step2_weight').notNull().default(20),
  step3Weight: integer('step3_weight').notNull().default(60),
  roundingMode: text('rounding_mode').default('Entier'),
  showClassRank: boolean('show_class_rank').notNull().default(false),
  showClassStats: boolean('show_class_stats').notNull().default(true),
  requireDirectorValidation: boolean('require_director_validation').notNull().default(true),
  // 5. Assiduité, conduite & règles pédagogiques
  absenceAlertThreshold: integer('absence_alert_threshold').notNull().default(3),
  lateAlertThreshold: integer('late_alert_threshold').notNull().default(4),
  negativePointsAlertThreshold: integer('negative_points_alert_threshold').notNull().default(6),
  positivePointsBonusLabel: text('positive_points_bonus_label').default('Tableau d’honneur conduite'),
  uniformRequired: boolean('uniform_required').notNull().default(true),
  allowLateSubmissions: boolean('allow_late_submissions').notNull().default(true),
  latePenaltyPerDay: integer('late_penalty_per_day').notNull().default(10),
  maxAssignmentWeight: integer('max_assignment_weight').notNull().default(40),
  // 6. Portail, communication, fichiers & sécurité
  allowStudentRegistration: boolean('allow_student_registration').notNull().default(true),
  allowParentAcknowledgment: boolean('allow_parent_acknowledgment').notNull().default(true),
  allowStudentMessagingTeachers: boolean('allow_student_messaging_teachers').notNull().default(true),
  allowPrivateCourseQuestions: boolean('allow_private_course_questions').notNull().default(true),
  maxUploadSizeMb: integer('max_upload_size_mb').notNull().default(5),
  allowedFileFormats: text('allowed_file_formats').default('PDF, PNG, JPEG, WebP, DOCX, XLSX, PPTX, TXT, CSV'),
  sessionTimeoutHours: integer('session_timeout_hours').notNull().default(72),
  maintenanceMode: boolean('maintenance_mode').notNull().default(false),
  reportFooterNote: text('report_footer_note').default('Document officiel conforme au Régime pédagogique du ministère de l’Éducation du Québec (MEQ).'),
  internalNotes: text('internal_notes').default(''),
  schemaVersion: integer('schema_version').notNull().default(4),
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
