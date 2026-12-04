/**
 * Demo data shown ONLY to 2-Day Trial (demo) accounts so the portal isn't empty.
 * Normal / permanent logins are never seeded; if a user adds nothing, they see nothing.
 */

const DEMO_STUDENTS = [
  {
    id: 'demo_stu_1',
    name: 'DEMO Student',
    fatherName: 'Demo Guardian',
    email: 'demo.student@our-service.pk',
    batch: '10th Science',
    phone: '03000000000',
    absentCount: 1,
    todayAttendance: 'Present',
  },
  {
    id: 'demo_stu_2',
    name: 'Demo Student 2',
    fatherName: 'Demo Guardian 2',
    email: 'demo.student2@our-service.pk',
    batch: '9th Math',
    phone: '03000000001',
    absentCount: 0,
    todayAttendance: 'Present',
  },
];

const DEMO_BATCHES = [
  {
    id: 'demo_bat_1',
    name: '10th Science',
    teacherId: 'demo_tch_1',
    teacher: 'Demo Teacher',
    schedule: 'Mon-Sat 9am-11am',
    fee: 1500,
  },
  {
    id: 'demo_bat_2',
    name: '9th Math',
    teacherId: 'demo_tch_1',
    teacher: 'Demo Teacher',
    schedule: 'Mon-Sat 11am-1pm',
    fee: 1200,
  },
];

const DEMO_TEACHERS = [
  {
    id: 'demo_tch_1',
    name: 'Demo Teacher',
    subject: 'Science',
    phone: '03000000002',
    email: 'demo.teacher@our-service.pk',
    salary: 50000,
  },
];

const DEMO_CHALLANS = [
  {
    id: 'demo_fee_1',
    studentId: 'demo_stu_1',
    studentName: 'DEMO Student',
    month: 'Demo Month',
    amount: 1500,
    dueDate: '',
    status: 'Pending',
  },
];

const DEMO_TESTS = [
  {
    id: 'demo_tst_1',
    title: 'Demo Test',
    subject: 'Science',
    studentId: 'demo_stu_1',
    studentName: 'DEMO Student',
    obtainedMarks: 45,
    totalMarks: 50,
    grade: 'A+',
  },
];

const DEMO_SYLLABUS = [
  {
    id: 'demo_syl_1',
    subject: 'Science',
    chapter: 'Demo Chapter',
    topic: 'Demo Topic',
    completed: true,
  },
  {
    id: 'demo_syl_2',
    subject: 'Science',
    chapter: 'Demo Chapter',
    topic: 'Pending Topic',
    completed: false,
  },
];

const DEMO_DOUBTS = [
  {
    id: 'demo_dbt_1',
    subject: 'Science',
    question: 'This is a demo doubt question.',
    askedBy: 'DEMO Student',
    reply: 'Demo reply.',
  },
];

const DEMO_LEAVES = [
  {
    id: 'demo_lv_1',
    teacherId: 'demo_tch_1',
    teacherName: 'Demo Teacher',
    date: '',
    reason: 'Demo leave request',
    status: 'Pending',
  },
];

function isEmptyArr(v: unknown): boolean {
  return !Array.isArray(v) || v.length === 0;
}

/**
 * Seeds demo data into EMPTY arrays of a trial workspace. Never overwrites
 * anything the user already added, and never touches non-trial workspaces.
 */
export async function ensureTrialDemoSeed(doc: any, isTrial: boolean): Promise<void> {
  if (!doc || !isTrial) return;

  const fields: Array<[string, unknown[]]> = [
    ['students', DEMO_STUDENTS],
    ['batches', DEMO_BATCHES],
    ['teachers', DEMO_TEACHERS],
    ['challans', DEMO_CHALLANS],
    ['tests', DEMO_TESTS],
    ['syllabus', DEMO_SYLLABUS],
    ['doubts', DEMO_DOUBTS],
    ['leaves', DEMO_LEAVES],
  ];

  let changed = false;
  for (const [field, seed] of fields) {
    if (isEmptyArr(doc[field])) {
      doc[field] = JSON.parse(JSON.stringify(seed));
      doc.markModified?.(field);
      changed = true;
    }
  }

  if (changed && typeof doc.save === 'function') {
    await doc.save().catch(() => {});
  }
}
