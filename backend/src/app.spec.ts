import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { AppModule } from './app.module';
import * as http from 'http';

describe('SkillMap Backend Integration', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let baseUrl: string;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-skillmap';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-skillmap';
    process.env.ADMIN_EMAIL = 'admin@skillmap.test';
    process.env.ADMIN_PASSWORD = 'AdminPassword123!';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    await app.listen(0);
    const address = app.getHttpServer().address();
    baseUrl = `http://127.0.0.1:${address.port}/api`;
  }, 60000);

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  async function req(path: string, method = 'GET', body?: any, token?: string) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  it('registers student, blocks admin route for student, creates learning path, lesson, test, and project', async () => {
    // 1. Register student
    const reg = await req('/auth/register', 'POST', {
      fullName: 'Test Student',
      email: 'student@skillmap.test',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.data.user.role).toBe('STUDENT');
    const token = reg.data.accessToken;

    // 2. Student cannot access Admin endpoint
    const adminBlocked = await req('/admin/overview', 'GET', undefined, token);
    expect(adminBlocked.status).toBe(403);

    // 3. Interests seeded & selectable
    const interests = await req('/interests', 'GET');
    expect(interests.status).toBe(200);
    expect(interests.data.length).toBeGreaterThanOrEqual(18);

    const selectInt = await req(
      '/interests/select',
      'POST',
      { selectedInterests: ['Programming', 'Web Development'] },
      token,
    );
    expect(selectInt.status).toBe(201);

    // 4. Create personalized learning path & open lesson & generate test
    const pathRes = await req(
      '/learning/paths',
      'POST',
      {
        subject: 'Frontend Development',
        learningGoal: 'Build React apps',
        knowledgeLevel: 'Beginner',
        language: 'en',
      },
      token,
    );
    expect(pathRes.status).toBe(201);
    const lessonId = pathRes.data.lessons[0]._id;

    const lessonRes = await req(`/lessons/${lessonId}?lang=en`, 'GET', undefined, token);
    expect(lessonRes.status).toBe(200);
    expect(lessonRes.data.lesson.theoreticalExplanation.length).toBeGreaterThan(20);

    const testGen = await req('/assessments/generate', 'POST', { lessonId, questionCount: 5 }, token);
    expect(testGen.status).toBe(201);
    expect(testGen.data.questions.length).toBe(5);

    // 5. Create project & analyze
    const proj = await req(
      '/projects',
      'POST',
      { title: 'My First App', description: 'Built with React and TypeScript', technologies: ['React'] },
      token,
    );
    expect(proj.status).toBe(201);

    const analyze = await req(`/projects/${proj.data._id}/analyze`, 'POST', {}, token);
    expect(analyze.status).toBe(201);
    expect(analyze.data.review.qualityScore).toBeGreaterThan(0);

    // 6. Configured Admin can log in and view overview
    const adminLogin = await req('/auth/login', 'POST', {
      email: 'admin@skillmap.test',
      password: 'AdminPassword123!',
    });
    expect(adminLogin.status).toBe(201);
    expect(adminLogin.data.user.role).toBe('ADMIN');

    const overview = await req('/admin/overview', 'GET', undefined, adminLogin.data.accessToken);
    expect(overview.status).toBe(200);
    expect(overview.data.totalUsers).toBeGreaterThanOrEqual(2);
  }, 30000);
});
