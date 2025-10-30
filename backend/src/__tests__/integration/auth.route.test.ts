import request from 'supertest';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import authRoutes from '../../routes/auth.route';
import UserModel from '../../models/user.model';
import RoleModel from '../../models/roles-permission.model';
import AccountModel from '../../models/account.model';
import WorkspaceModel from '../../models/workspace.model';
import { Roles } from '../../enums/role.enum';
import cookieSession from 'express-session';
import passport from 'passport';
import '../../config/passport.config';

describe('Auth Integration Tests', () => {
  let app: express.Application;
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    // Setup in-memory MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Setup Express app
    app = express();
    app.use(express.json());
    app.use(
      cookieSession({
        secret: 'test-secret-key',
        resave: false,
        saveUninitialized: false,
        cookie: {
          maxAge: 24 * 60 * 60 * 1000,
        },
        name: 'session',
      })
    );
    app.use(passport.initialize());
    app.use(passport.session());
    app.use('/api/auth', authRoutes);

    // Seed roles
    await RoleModel.create([
      {
        name: Roles.OWNER,
        permissions: ['workspace:delete', 'workspace:update'],
      },
      {
        name: Roles.ADMIN,
        permissions: ['project:create'],
      },
      {
        name: Roles.MEMBER,
        permissions: ['task:create'],
      },
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  afterEach(async () => {
    // Clear all collections except roles
    await UserModel.deleteMany({});
    await AccountModel.deleteMany({});
    await WorkspaceModel.deleteMany({});
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'SecurePass123!',
          name: 'New User',
        })
        .expect(201);

      expect(response.body.message).toBe('User created successfully');

      // Verify user exists in database
      const user = await UserModel.findOne({ email: 'newuser@example.com' });
      expect(user).toBeTruthy();
      expect(user?.name).toBe('New User');

      // Verify account exists
      const account = await AccountModel.findOne({ providerId: 'newuser@example.com' });
      expect(account).toBeTruthy();

      // Verify workspace was created
      const workspace = await WorkspaceModel.findOne({ owner: user?._id });
      expect(workspace).toBeTruthy();
    });

    it('should return 400 if email already exists', async () => {
      // Register first user
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'Password123!',
          name: 'First User',
        });

      // Try to register with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'duplicate@example.com',
          password: 'Password123!',
          name: 'Second User',
        })
        .expect(400);

      expect(response.body.message).toContain('Email already exists');
    });

    it('should return 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Password123!',
          name: 'User',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if password is missing', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          name: 'User',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if name is missing', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should hash the password before storing', async () => {
      const plainPassword = 'PlainPassword123!';

      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'hashtest@example.com',
          password: plainPassword,
          name: 'Hash Test',
        });

      const user = await UserModel.findOne({ email: 'hashtest@example.com' });
      expect(user?.password).toBeDefined();
      expect(user?.password).not.toBe(plainPassword);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Register a user for login tests
      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'loginuser@example.com',
          password: 'LoginPass123!',
          name: 'Login User',
        });
    });

    it('should login successfully with correct credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password: 'LoginPass123!',
        })
        .expect(200);

      expect(response.body.message).toBe('Logged in successfully');
      expect(response.body.user).toHaveProperty('email', 'loginuser@example.com');
      expect(response.body.user).toHaveProperty('name', 'Login User');
      expect(response.body.user).not.toHaveProperty('password');

      // Verify session cookie is set
      expect(response.headers['set-cookie']).toBeDefined();
    });

    it('should return 404 for non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
        .expect(404);

      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should return 401 for incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should return 400 if email is missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          password: 'Password123!',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 if password is missing', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
        })
        .expect(400);

      expect(response.body).toHaveProperty('message');
    });

    it('should set session cookie on successful login', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password: 'LoginPass123!',
        });

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(Array.isArray(cookies)).toBe(true);
      expect(cookies.some((cookie: string) => cookie.startsWith('session='))).toBe(true);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      // First login
      const loginResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'logoutuser@example.com',
          password: 'LogoutPass123!',
          name: 'Logout User',
        });

      const cookies = loginResponse.headers['set-cookie'];

      // Then logout
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies)
        .expect(200);

      expect(response.body.message).toBe('Logged out successfully');
    });
  });

  describe('GET /api/auth/session', () => {
    it('should return user session if logged in', async () => {
      // Register and login
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'sessionuser@example.com',
          password: 'SessionPass123!',
          name: 'Session User',
        });

      const cookies = registerResponse.headers['set-cookie'];

      // Check session
      const response = await request(app)
        .get('/api/auth/session')
        .set('Cookie', cookies)
        .expect(200);

      expect(response.body.user).toHaveProperty('email', 'sessionuser@example.com');
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should return 401 if not logged in', async () => {
      const response = await request(app)
        .get('/api/auth/session')
        .expect(401);

      expect(response.body.message).toContain('Unauthorized');
    });
  });

  describe('Complete Registration and Login Flow', () => {
    it('should complete full auth flow: register → login → check session → logout', async () => {
      // Step 1: Register
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'flowtest@example.com',
          password: 'FlowTest123!',
          name: 'Flow Test User',
        })
        .expect(201);

      expect(registerResponse.body.message).toBe('User created successfully');

      // Step 2: Login
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'flowtest@example.com',
          password: 'FlowTest123!',
        })
        .expect(200);

      const cookies = loginResponse.headers['set-cookie'];
      expect(loginResponse.body.user.email).toBe('flowtest@example.com');

      // Step 3: Check session
      const sessionResponse = await request(app)
        .get('/api/auth/session')
        .set('Cookie', cookies)
        .expect(200);

      expect(sessionResponse.body.user.email).toBe('flowtest@example.com');

      // Step 4: Logout
      const logoutResponse = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookies)
        .expect(200);

      expect(logoutResponse.body.message).toBe('Logged out successfully');

      // Step 5: Verify session is cleared
      await request(app)
        .get('/api/auth/session')
        .set('Cookie', cookies)
        .expect(401);
    });
  });
});
