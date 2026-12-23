export interface SchoolClassConfig {
  code: string;
  label: string;
  homeroom: string;
  capacity: number;
  tutor: string;
  program: string;
}

export interface SchoolLevelConfig {
  id: string;
  name: string;
  cycle: string;
  levelOrder: number;
  classCount: number;
  classes: SchoolClassConfig[];
}

export interface SchoolSubjectConfig {
  id: string;
  code: string;
  name: string;
  shortName: string;
  department: string;
  cycle: string;
  credits: number;
  weeklyPeriods: number;
  weightPercent: number;
  color: string;
  isMandatory: boolean;
  passMarkOverride: number | null;
  defaultTeacher: string;
}

export const DEFAULT_LEVELS_CONFIG: SchoolLevelConfig[] = [
  {
    id: 'lvl-sec1',
    name: 'Secondaire 1',
    cycle: '1er cycle',
    levelOrder: 1,
    classCount: 2,
    classes: [
      { code: '101', label: 'Secondaire 1 — Groupe 101', homeroom: '101', capacity: 28, tutor: '', program: 'Régulier' },
      { code: '102', label: 'Secondaire 1 — Groupe 102', homeroom: '102', capacity: 28, tutor: '', program: 'Enrichi' },
    ],
  },
  {
    id: 'lvl-sec2',
    name: 'Secondaire 2',
    cycle: '1er cycle',
    levelOrder: 2,
    classCount: 2,
    classes: [
      { code: '201', label: 'Secondaire 2 — Groupe 201', homeroom: '108', capacity: 30, tutor: '', program: 'Régulier' },
      { code: '202', label: 'Secondaire 2 — Groupe 202', homeroom: '110', capacity: 30, tutor: '', program: 'Enrichi' },
    ],
  },
  {
    id: 'lvl-sec3',
    name: 'Secondaire 3',
    cycle: '2e cycle',
    levelOrder: 3,
    classCount: 2,
    classes: [
      { code: '301', label: 'Secondaire 3 — Groupe 301', homeroom: '201', capacity: 30, tutor: '', program: 'Régulier' },
      { code: '302', label: 'Secondaire 3 — Groupe 302', homeroom: '202', capacity: 30, tutor: '', program: 'Sciences' },
    ],
  },
  {
    id: 'lvl-sec4',
    name: 'Secondaire 4',
    cycle: '2e cycle',
    levelOrder: 4,
    classCount: 2,
    classes: [
      { code: '401', label: 'Secondaire 4 — Groupe 401', homeroom: '204', capacity: 32, tutor: '', program: 'Sciences naturelles (SN)' },
      { code: '402', label: 'Secondaire 4 — Groupe 402', homeroom: '206', capacity: 30, tutor: '', program: 'Régulier' },
    ],
  },
  {
    id: 'lvl-sec5',
    name: 'Secondaire 5',
    cycle: '2e cycle',
    levelOrder: 5,
    classCount: 2,
    classes: [
      { code: '501', label: 'Secondaire 5 — Groupe 501', homeroom: '301', capacity: 30, tutor: '', program: 'Sciences naturelles (SN)' },
      { code: '502', label: 'Secondaire 5 — Groupe 502', homeroom: '303', capacity: 30, tutor: '', program: 'Régulier' },
    ],
  },
];

export const DEFAULT_SUBJECTS_CONFIG: SchoolSubjectConfig[] = [
  {
    id: 'sub-mat',
    code: 'MAT-406',
    name: 'Mathématiques SN',
    shortName: 'Maths SN',
    department: 'Mathématiques',
    cycle: '2e cycle',
    credits: 6,
    weeklyPeriods: 6,
    weightPercent: 100,
    color: '#1B365D',
    isMandatory: true,
    passMarkOverride: null,
    defaultTeacher: '',
  },
  {
    id: 'sub-fra',
    code: 'FRA-406',
    name: 'Français',
    shortName: 'Français',
    department: 'Langues',
    cycle: '2e cycle',
    credits: 6,
    weeklyPeriods: 6,
    weightPercent: 100,
    color: '#2B5B84',
    isMandatory: true,
    passMarkOverride: null,
    defaultTeacher: '',
  },
  {
    id: 'sub-sct',
    code: 'SCT-404',
    name: 'Sciences & Tech.',
    shortName: 'Sciences',
    department: 'Sciences et technologie',
    cycle: '2e cycle',
    credits: 4,
    weeklyPeriods: 4,
    weightPercent: 100,
    color: '#1E6B45',
    isMandatory: true,
    passMarkOverride: null,
    defaultTeacher: '',
  },
  {
    id: 'sub-his',
    code: 'HQC-404',
    name: 'Histoire du Québec',
    shortName: 'Histoire',
    department: 'Univers social',
    cycle: '2e cycle',
    credits: 4,
    weeklyPeriods: 4,
    weightPercent: 100,
    color: '#8C5A1E',
    isMandatory: true,
    passMarkOverride: null,
    defaultTeacher: '',
  },
  {
    id: 'sub-ang',
    code: 'ANG-404',
    name: 'Anglais enrichi',
    shortName: 'Anglais',
    department: 'Langues',
    cycle: '2e cycle',
    credits: 4,
    weeklyPeriods: 4,
    weightPercent: 100,
    color: '#6C3D5E',
    isMandatory: true,
    passMarkOverride: null,
    defaultTeacher: '',
  },
];

export const DEFAULT_EXTENDED_SCHOOL_SETTINGS = {
  address: '1250, rue Saint-Urbain',
  postalCode: 'H2X 2W5',
  phone: '514-555-0190',
  website: 'https://ecoleha.qc.ca',
  contactEmail: 'direction@ecoleha.qc.ca',
  directorName: 'Direction — École HA',
  schoolMotto: 'Rigueur, curiosité et respect',
  defaultLanguage: 'Français',
  timezone: 'America/Toronto',
  levelsCount: 5,
  classesPerLevelDefault: 2,
  maxStudentsPerClass: 32,
  levelsConfig: DEFAULT_LEVELS_CONFIG,
  subjectsConfig: DEFAULT_SUBJECTS_CONFIG,
  schoolDaysPerYear: 180,
  cycleLengthDays: 5,
  periodsPerDay: 4,
  periodDurationMinutes: 75,
  schoolStartTime: '08:30',
  schoolEndTime: '15:40',
  lunchStartTime: '12:00',
  lunchDurationMinutes: 60,
  step1Weight: 20,
  step2Weight: 20,
  step3Weight: 60,
  roundingMode: 'Entier',
  showClassRank: false,
  showClassStats: true,
  requireDirectorValidation: true,
  absenceAlertThreshold: 3,
  lateAlertThreshold: 4,
  negativePointsAlertThreshold: 6,
  positivePointsBonusLabel: 'Tableau d’honneur conduite',
  uniformRequired: true,
  allowLateSubmissions: true,
  latePenaltyPerDay: 10,
  maxAssignmentWeight: 40,
  allowStudentRegistration: true,
  allowParentAcknowledgment: true,
  allowStudentMessagingTeachers: true,
  allowPrivateCourseQuestions: true,
  maxUploadSizeMb: 5,
  allowedFileFormats: 'PDF, PNG, JPEG, WebP, DOCX, XLSX, PPTX, TXT, CSV',
  sessionTimeoutHours: 72,
  maintenanceMode: false,
  reportFooterNote: 'Document officiel conforme au Régime pédagogique du ministère de l’Éducation du Québec (MEQ).',
  internalNotes: '',
};
