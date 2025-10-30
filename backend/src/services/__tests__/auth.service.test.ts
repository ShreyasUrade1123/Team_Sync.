import mongoose from 'mongoose';
import { registerUserService, verifyUserService, loginOrCreateAccountService } from '../auth.service';
import UserModel from '../../models/user.model';
import AccountModel from '../../models/account.model';
import WorkspaceModel from '../../models/workspace.model';
import RoleModel from '../../models/roles-permission.model';
import MemberModel from '../../models/member.model';
import { Roles } from '../../enums/role.enum';
import { ProviderEnum } from '../../enums/account-provider.enum';
import { BadRequestException, NotFoundException, UnauthorizedException } from '../../utils/appError';

describe('Auth Service', () => {
  beforeEach(async () => {
    // Seed roles before each test
    await RoleModel.create([
      {
        name: Roles.OWNER,
        permissions: ['workspace:delete', 'workspace:update', 'project:create', 'project:delete'],
      },
      {
        name: Roles.ADMIN,
        permissions: ['project:create', 'project:update', 'task:create'],
      },
      {
        name: Roles.MEMBER,
        permissions: ['task:create', 'task:update'],
      },
    ]);
  });

  describe('registerUserService', () => {
    it('should successfully register a new user with all related entities', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      const result = await registerUserService(userData);

      // Verify user was created
      const user = await UserModel.findById(result.userId);
      expect(user).toBeTruthy();
      expect(user?.email).toBe(userData.email);
      expect(user?.name).toBe(userData.name);
      expect(user?.password).toBeDefined(); // Password should be hashed
      expect(user?.password).not.toBe(userData.password); // Should not be plain text

      // Verify account was created
      const account = await AccountModel.findOne({ userId: result.userId });
      expect(account).toBeTruthy();
      expect(account?.provider).toBe(ProviderEnum.EMAIL);
      expect(account?.providerId).toBe(userData.email);

      // Verify workspace was created
      const workspace = await WorkspaceModel.findById(result.workspaceId);
      expect(workspace).toBeTruthy();
      expect(workspace?.name).toBe('My Workspace');
      expect(workspace?.owner.toString()).toBe(result.userId.toString());

      // Verify member was created with OWNER role
      const member = await MemberModel.findOne({ userId: result.userId }).populate('role');
      expect(member).toBeTruthy();
      expect(member?.workspaceId.toString()).toBe(result.workspaceId.toString());
      expect((member?.role as any).name).toBe(Roles.OWNER);

      // Verify user's currentWorkspace was set
      expect(user?.currentWorkspace?.toString()).toBe(result.workspaceId.toString());
    });

    it('should throw BadRequestException if email already exists', async () => {
      const userData = {
        email: 'duplicate@example.com',
        name: 'User One',
        password: 'Password123!',
      };

      // Create first user
      await registerUserService(userData);

      // Try to create duplicate
      await expect(registerUserService(userData)).rejects.toThrow(BadRequestException);
      await expect(registerUserService(userData)).rejects.toThrow('Email already exists');
    });

    it('should throw NotFoundException if OWNER role does not exist', async () => {
      // Delete all roles
      await RoleModel.deleteMany({});

      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      await expect(registerUserService(userData)).rejects.toThrow(NotFoundException);
      await expect(registerUserService(userData)).rejects.toThrow('Owner role not found');
    });

    it('should rollback transaction on failure', async () => {
      // Delete roles to force failure mid-transaction
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      await RoleModel.deleteMany({});

      try {
        await registerUserService(userData);
      } catch (error) {
        // Transaction should have rolled back
        const user = await UserModel.findOne({ email: userData.email });
        const account = await AccountModel.findOne({ providerId: userData.email });
        const workspace = await WorkspaceModel.findOne({ name: 'My Workspace' });

        expect(user).toBeNull();
        expect(account).toBeNull();
        expect(workspace).toBeNull();
      }
    });

    it('should hash the password before saving', async () => {
      const userData = {
        email: 'password-test@example.com',
        name: 'Password Test',
        password: 'PlainTextPassword123!',
      };

      const result = await registerUserService(userData);
      const user = await UserModel.findById(result.userId);

      expect(user?.password).toBeDefined();
      expect(user?.password).not.toBe(userData.password);
      expect(user?.password?.length).toBeGreaterThan(userData.password.length);
    });
  });

  describe('verifyUserService', () => {
    let testUser: any;
    const testPassword = 'TestPassword123!';

    beforeEach(async () => {
      // Create a test user for login tests
      const result = await registerUserService({
        email: 'verify@example.com',
        name: 'Verify User',
        password: testPassword,
      });
      testUser = await UserModel.findById(result.userId);
    });

    it('should successfully verify user with correct credentials', async () => {
      const result = await verifyUserService({
        email: 'verify@example.com',
        password: testPassword,
      });

      expect(result).toBeTruthy();
      expect(result.email).toBe('verify@example.com');
      expect(result.name).toBe('Verify User');
      expect(result.password).toBeUndefined(); // Password should be omitted
    });

    it('should throw NotFoundException if account does not exist', async () => {
      await expect(
        verifyUserService({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
      ).rejects.toThrow(NotFoundException);

      await expect(
        verifyUserService({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
      ).rejects.toThrow('Invalid email or password');
    });

    it('should throw UnauthorizedException if password is incorrect', async () => {
      await expect(
        verifyUserService({
          email: 'verify@example.com',
          password: 'WrongPassword123!',
        })
      ).rejects.toThrow(UnauthorizedException);

      await expect(
        verifyUserService({
          email: 'verify@example.com',
          password: 'WrongPassword123!',
        })
      ).rejects.toThrow('Invalid email or password');
    });

    it('should throw NotFoundException if user is deleted but account exists', async () => {
      // Delete the user but keep the account
      await UserModel.findByIdAndDelete(testUser._id);

      await expect(
        verifyUserService({
          email: 'verify@example.com',
          password: testPassword,
        })
      ).rejects.toThrow(NotFoundException);

      await expect(
        verifyUserService({
          email: 'verify@example.com',
          password: testPassword,
        })
      ).rejects.toThrow('User not found for the given account');
    });

    it('should handle different providers correctly', async () => {
      // Test with explicit EMAIL provider
      const result = await verifyUserService({
        email: 'verify@example.com',
        password: testPassword,
        provider: ProviderEnum.EMAIL,
      });

      expect(result).toBeTruthy();
      expect(result.email).toBe('verify@example.com');
    });
  });

  describe('loginOrCreateAccountService', () => {
    it('should create a new user for OAuth login if user does not exist', async () => {
      const oauthData = {
        provider: ProviderEnum.GOOGLE,
        providerId: 'google-12345',
        displayName: 'OAuth User',
        email: 'oauth@example.com',
        picture: 'https://example.com/avatar.jpg',
      };

      const result = await loginOrCreateAccountService(oauthData);

      expect(result.user).toBeTruthy();
      expect(result.user.email).toBe(oauthData.email);
      expect(result.user.name).toBe(oauthData.displayName);
      expect(result.user.profilePicture).toBe(oauthData.picture);

      // Verify account was created
      const account = await AccountModel.findOne({ providerId: oauthData.providerId });
      expect(account).toBeTruthy();
      expect(account?.provider).toBe(ProviderEnum.GOOGLE);

      // Verify workspace was created
      const workspace = await WorkspaceModel.findOne({ owner: result.user._id });
      expect(workspace).toBeTruthy();

      // Verify member with OWNER role
      const member = await MemberModel.findOne({ userId: result.user._id }).populate('role');
      expect(member).toBeTruthy();
      expect((member?.role as any).name).toBe(Roles.OWNER);
    });

    it('should return existing user if email already exists', async () => {
      // Create a user first
      const userData = {
        email: 'existing@example.com',
        name: 'Existing User',
        password: 'Password123!',
      };
      await registerUserService(userData);

      // Try OAuth login with same email
      const oauthData = {
        provider: ProviderEnum.GOOGLE,
        providerId: 'google-67890',
        displayName: 'OAuth User',
        email: 'existing@example.com',
      };

      const result = await loginOrCreateAccountService(oauthData);

      expect(result.user).toBeTruthy();
      expect(result.user.email).toBe('existing@example.com');
      expect(result.user.name).toBe('Existing User'); // Should keep original name

      // Should not create duplicate workspace
      const workspaces = await WorkspaceModel.find({ owner: result.user._id });
      expect(workspaces.length).toBe(1);
    });

    it('should handle OAuth without email', async () => {
      const oauthData = {
        provider: ProviderEnum.GOOGLE,
        providerId: 'google-noemail',
        displayName: 'No Email User',
      };

      const result = await loginOrCreateAccountService(oauthData);

      expect(result.user).toBeTruthy();
      expect(result.user.name).toBe(oauthData.displayName);
    });

    it('should rollback on failure during OAuth account creation', async () => {
      // Delete roles to cause failure
      await RoleModel.deleteMany({});

      const oauthData = {
        provider: ProviderEnum.GOOGLE,
        providerId: 'google-fail',
        displayName: 'Fail User',
        email: 'fail@example.com',
      };

      try {
        await loginOrCreateAccountService(oauthData);
      } catch (error) {
        // Verify rollback
        const user = await UserModel.findOne({ email: 'fail@example.com' });
        const account = await AccountModel.findOne({ providerId: 'google-fail' });

        expect(user).toBeNull();
        expect(account).toBeNull();
      }
    });

    it('should handle provider without profile picture', async () => {
      const oauthData = {
        provider: ProviderEnum.GOOGLE,
        providerId: 'google-no-pic',
        displayName: 'No Picture User',
        email: 'nopic@example.com',
      };

      const result = await loginOrCreateAccountService(oauthData);

      expect(result.user).toBeTruthy();
      expect(result.user.profilePicture).toBeNull();
    });
  });
});
