/// <reference types="cypress" />

// ***********************************************
// This file is used to create custom Cypress commands
// and overwrite existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to login via API
       * @example cy.login('test@example.com', 'Password123!')
       */
      login(email: string, password: string): Chainable<void>;

      /**
       * Custom command to register a new user via API
       * @example cy.register('test@example.com', 'Password123!', 'Test User')
       */
      register(email: string, password: string, name: string): Chainable<void>;

      /**
       * Custom command to logout via API
       * @example cy.logout()
       */
      logout(): Chainable<void>;

      /**
       * Custom command to get by data-testid
       * @example cy.getByTestId('submit-button')
       */
      getByTestId(testId: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}

// Login command
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('API_URL') || 'http://localhost:8000/api'}/auth/login`,
    body: { email, password },
    failOnStatusCode: false,
  }).then((response) => {
    expect(response.status).to.eq(200);
  });
});

// Register command
Cypress.Commands.add('register', (email: string, password: string, name: string) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('API_URL') || 'http://localhost:8000/api'}/auth/register`,
    body: { email, password, name },
    failOnStatusCode: false,
  });
});

// Logout command
Cypress.Commands.add('logout', () => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('API_URL') || 'http://localhost:8000/api'}/auth/logout`,
    failOnStatusCode: false,
  });
});

// Get by test ID
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`);
});

export {};
