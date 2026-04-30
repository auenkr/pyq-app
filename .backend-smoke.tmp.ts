import { eq } from 'drizzle-orm';
import { createDb, users, exams } from './packages/db/src/index.ts';
import { appRouter } from './apps/api/src/router.ts';
import { readFile } from 'node:fs/promises';

const db = createDb();
const suffix = Date.now().toString(36);
const password = 'SmokeTest123!';
const clientUsername = `smoke_client_${suffix}`;
const adminUsername = `smoke_admin_${suffix}`;
const examName = `Smoke Exam ${suffix}`;
const createdIds: { examId?: string; clientId?: string; adminId?: string } = {};

async function createUser(username: string, role: 'admin' | 'client') {
  const [user] = await db.insert(users).values({
    username,
    email: `${username}@example.com`,
    passwordHash: await Bun.password.hash(password),
    role,
    emailVerified: true
  }).returning();
  return user;
}

try {
  const client = await createUser(clientUsername, 'client');
  const admin = await createUser(adminUsername, 'admin');
  createdIds.clientId = client.id;
  createdIds.adminId = admin.id;

  const publicCaller = appRouter.createCaller({ db, user: null });
  const clientLogin = await publicCaller.auth.login({ username: clientUsername, password });
  const adminLogin = await publicCaller.auth.login({ username: adminUsername, password });
  console.log(`login.client.role=${clientLogin.user.role}`);
  console.log(`login.admin.role=${adminLogin.user.role}`);

  const adminCaller = appRouter.createCaller({
    db,
    user: {
      id: admin.id,
      username: admin.username,
      email: admin.email,
      role: 'admin',
      emailVerified: true
    }
  });

  const exam = await adminCaller.admin.createExam({ name: examName });
  createdIds.examId = exam.id;
  const set = await adminCaller.admin.createQuestionSet({ examId: exam.id, year: 2026, setCode: 'SMOKE' });
  console.log(`admin.createQuestionSet=${set.id}`);

  const image = await readFile('/tmp/pyq-gemma-smoke.png');
  const upload = await adminCaller.admin.uploadQuestionImages({
    questionSetId: set.id,
    language: 'english',
    images: [{ filename: 'pyq-gemma-smoke.png', contentType: 'image/png', base64: image.toString('base64') }]
  });
  console.log(`admin.uploadQuestionImages=${upload.status}`);

  try {
    const extracted = await adminCaller.admin.runOcrImport({ importId: upload.id });
    console.log(`gemma.extracted.count=${extracted.questions.length}`);
    console.log(`gemma.first.question=${extracted.questions[0]?.questionText?.slice(0, 80) ?? 'none'}`);
  } catch (error) {
    console.log(`gemma.extraction.error=${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  }
} finally {
  if (createdIds.examId) await db.delete(exams).where(eq(exams.id, createdIds.examId));
  if (createdIds.clientId) await db.delete(users).where(eq(users.id, createdIds.clientId));
  if (createdIds.adminId) await db.delete(users).where(eq(users.id, createdIds.adminId));
}
