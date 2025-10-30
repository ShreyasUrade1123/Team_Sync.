/// <reference types="cypress" />

describe('Authentication Flow - Registration', () => {
  beforeEach(() => {
    // Clear cookies and local storage before each test
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.visit('/register');
  });

  it('should display registration form', () => {
    cy.url().should('include', '/register');
    cy.contains(/sign up|register/i).should('be.visible');
    cy.get('input[name="email"], input[type="email"]').should('be.visible');
    cy.get('input[name="password"], input[type="password"]').should('be.visible');
    cy.get('input[name="name"], input[placeholder*="name" i]').should('be.visible');
  });

  it('should register a new user successfully', () => {
    const timestamp = Date.now();
    const testEmail = `testuser${timestamp}@example.com`;

    // Fill in the registration form
    cy.get('input[name="email"], input[type="email"]').first().type(testEmail);
    cy.get('input[name="password"], input[type="password"]').first().type('TestPassword123!');
    cy.get('input[name="name"], input[placeholder*="name" i]').type('Test User');

    // Submit the form
    cy.get('button[type="submit"]').click();

    // Should redirect to login or dashboard after successful registration
    cy.url().should('not.include', '/register');

    // Should see success message or be on dashboard
    cy.url().should('match', /\/(login|dashboard|workspace)/);
  });

  it('should show validation error for invalid email', () => {
    cy.get('input[name="email"], input[type="email"]').first().type('invalid-email');
    cy.get('input[name="password"], input[type="password"]').first().type('TestPassword123!');
    cy.get('input[name="name"], input[placeholder*="name" i]').type('Test User');

    cy.get('button[type="submit"]').click();

    // Should show validation error
    cy.contains(/invalid.*email|email.*invalid/i, { timeout: 5000 }).should('be.visible');
  });

  it('should show validation error for weak password', () => {
    cy.get('input[name="email"], input[type="email"]').first().type('test@example.com');
    cy.get('input[name="password"], input[type="password"]').first().type('123');
    cy.get('input[name="name"], input[placeholder*="name" i]').type('Test User');

    cy.get('button[type="submit"]').click();

    // Should show password validation error
    cy.contains(/password|weak|short/i, { timeout: 5000 }).should('be.visible');
  });

  it('should show error for duplicate email', () => {
    const timestamp = Date.now();
    const testEmail = `duplicate${timestamp}@example.com`;

    // Register first user via API
    cy.register(testEmail, 'TestPassword123!', 'First User');

    // Try to register again with same email via UI
    cy.visit('/register');
    cy.get('input[name="email"], input[type="email"]').first().type(testEmail);
    cy.get('input[name="password"], input[type="password"]').first().type('TestPassword123!');
    cy.get('input[name="name"], input[placeholder*="name" i]').type('Second User');

    cy.get('button[type="submit"]').click();

    // Should show duplicate email error
    cy.contains(/email.*exists|already.*registered/i, { timeout: 5000 }).should('be.visible');
  });

  it('should navigate to login page from register page', () => {
    // Look for login link
    cy.contains(/already.*account|sign in|log in/i).click();

    cy.url().should('include', '/login');
  });
});

describe('Authentication Flow - Login', () => {
  const testEmail = `logintest${Date.now()}@example.com`;
  const testPassword = 'LoginTest123!';

  before(() => {
    // Register a test user
    cy.register(testEmail, testPassword, 'Login Test User');
  });

  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.visit('/login');
  });

  it('should display login form', () => {
    cy.url().should('include', '/login');
    cy.contains(/sign in|log in/i).should('be.visible');
    cy.get('input[name="email"], input[type="email"]').should('be.visible');
    cy.get('input[name="password"], input[type="password"]').should('be.visible');
  });

  it('should login successfully with correct credentials', () => {
    cy.get('input[name="email"], input[type="email"]').type(testEmail);
    cy.get('input[name="password"], input[type="password"]').type(testPassword);

    cy.get('button[type="submit"]').click();

    // Should redirect to dashboard after successful login
    cy.url({ timeout: 10000 }).should('not.include', '/login');
    cy.url().should('match', /\/(dashboard|workspace|home)/);
  });

  it('should show error for invalid email', () => {
    cy.get('input[name="email"], input[type="email"]').type('nonexistent@example.com');
    cy.get('input[name="password"], input[type="password"]').type('SomePassword123!');

    cy.get('button[type="submit"]').click();

    // Should show error message
    cy.contains(/invalid.*credentials|incorrect.*password|user.*not.*found/i, { timeout: 5000 }).should('be.visible');
  });

  it('should show error for incorrect password', () => {
    cy.get('input[name="email"], input[type="email"]').type(testEmail);
    cy.get('input[name="password"], input[type="password"]').type('WrongPassword123!');

    cy.get('button[type="submit"]').click();

    // Should show error message
    cy.contains(/invalid.*credentials|incorrect.*password/i, { timeout: 5000 }).should('be.visible');
  });

  it('should navigate to register page from login page', () => {
    cy.contains(/don't.*account|sign up|register/i).click();

    cy.url().should('include', '/register');
  });

  it('should show validation error for empty fields', () => {
    cy.get('button[type="submit"]').click();

    // Should show required field errors
    cy.contains(/required|cannot.*empty/i, { timeout: 5000 }).should('be.visible');
  });
});

describe('Authentication Flow - Logout', () => {
  const testEmail = `logouttest${Date.now()}@example.com`;
  const testPassword = 'LogoutTest123!';

  before(() => {
    // Register a test user
    cy.register(testEmail, testPassword, 'Logout Test User');
  });

  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
  });

  it('should logout successfully', () => {
    // Login first
    cy.visit('/login');
    cy.get('input[name="email"], input[type="email"]').type(testEmail);
    cy.get('input[name="password"], input[type="password"]').type(testPassword);
    cy.get('button[type="submit"]').click();

    // Wait for redirect to dashboard
    cy.url({ timeout: 10000 }).should('not.include', '/login');

    // Find and click logout button (may be in a dropdown or header)
    cy.contains(/log out|sign out/i, { timeout: 10000 }).click({ force: true });

    // Should redirect to login page
    cy.url({ timeout: 10000 }).should('match', /\/(login|home|\/)/);
  });
});

describe('Complete Authentication Flow', () => {
  it('should complete full flow: register → login → access protected page → logout', () => {
    const timestamp = Date.now();
    const testEmail = `fullflow${timestamp}@example.com`;
    const testPassword = 'FullFlow123!';
    const testName = 'Full Flow User';

    // Step 1: Register
    cy.visit('/register');
    cy.get('input[name="email"], input[type="email"]').first().type(testEmail);
    cy.get('input[name="password"], input[type="password"]').first().type(testPassword);
    cy.get('input[name="name"], input[placeholder*="name" i]').type(testName);
    cy.get('button[type="submit"]').click();

    // Wait for registration to complete
    cy.url({ timeout: 10000 }).should('not.include', '/register');

    // Step 2: Login (if redirected to login page)
    cy.url().then((url) => {
      if (url.includes('/login')) {
        cy.get('input[name="email"], input[type="email"]').type(testEmail);
        cy.get('input[name="password"], input[type="password"]').type(testPassword);
        cy.get('button[type="submit"]').click();
      }
    });

    // Step 3: Access dashboard/protected page
    cy.url({ timeout: 10000 }).should('match', /\/(dashboard|workspace)/);

    // Step 4: Verify user is authenticated
    cy.contains(testName, { timeout: 10000 }).should('be.visible');

    // Step 5: Logout
    cy.contains(/log out|sign out/i, { timeout: 10000 }).click({ force: true });

    // Step 6: Verify redirected to login/home
    cy.url({ timeout: 10000 }).should('match', /\/(login|home|^\/(?!workspace|dashboard))/);
  });
});
