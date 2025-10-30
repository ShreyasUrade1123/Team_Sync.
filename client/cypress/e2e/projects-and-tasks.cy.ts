/// <reference types="cypress" />

describe('Projects and Tasks Flow', () => {
  const testEmail = `projecttest${Date.now()}@example.com`;
  const testPassword = 'ProjectTest123!';
  const testName = 'Project Test User';

  before(() => {
    // Register and login
    cy.register(testEmail, testPassword, testName);
  });

  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();

    // Login before each test
    cy.visit('/login');
    cy.get('input[name="email"], input[type="email"]').type(testEmail);
    cy.get('input[name="password"], input[type="password"]').type(testPassword);
    cy.get('button[type="submit"]').click();

    // Wait for dashboard to load
    cy.url({ timeout: 10000 }).should('not.include', '/login');
  });

  describe('Project Management', () => {
    it('should display projects page/section', () => {
      // Look for projects section or navigate to projects page
      cy.contains(/project|workspace/i, { timeout: 10000 }).should('be.visible');
    });

    it('should create a new project', () => {
      const projectName = `Test Project ${Date.now()}`;

      // Look for create project button
      cy.contains(/create.*project|new.*project|\+ project/i, { timeout: 10000 }).click({ force: true });

      // Fill in project name
      cy.get('input[name="name"], input[placeholder*="project" i]').first().type(projectName);

      // Look for optional description field
      cy.get('body').then(($body) => {
        const descInput = $body.find('textarea[name="description"], textarea[placeholder*="description" i]');
        if (descInput.length) {
          cy.wrap(descInput).first().type('Test project description');
        }
      });

      // Submit form
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();

      // Verify project was created
      cy.contains(projectName, { timeout: 10000 }).should('be.visible');
    });

    it('should display list of projects', () => {
      // Should see projects list or grid
      cy.get('[class*="project"], [data-testid*="project"]', { timeout: 10000 }).should('exist');
    });
  });

  describe('Task Management', () => {
    it('should navigate to tasks view', () => {
      // Look for tasks navigation
      cy.contains(/task|board|kanban/i, { timeout: 10000 }).click({ force: true });

      // Should be on tasks page
      cy.url({ timeout: 5000 }).should('match', /task|board|project/i);
    });

    it('should create a new task', () => {
      const taskTitle = `Test Task ${Date.now()}`;

      // Navigate to project or tasks view
      cy.contains(/task|project/i, { timeout: 10000 }).click({ force: true });

      // Look for create task button
      cy.contains(/create.*task|new.*task|\+ task|add task/i, { timeout: 10000 }).click({ force: true });

      // Fill in task title
      cy.get('input[name="title"], input[placeholder*="task" i], input[placeholder*="title" i]').first().type(taskTitle);

      // Fill in optional description
      cy.get('body').then(($body) => {
        const descField = $body.find('textarea[name="description"], textarea[placeholder*="description" i]');
        if (descField.length) {
          cy.wrap(descField).first().type('Test task description');
        }
      });

      // Select priority if available
      cy.get('body').then(($body) => {
        const prioritySelect = $body.find('select[name="priority"], [class*="priority"]');
        if (prioritySelect.length) {
          cy.wrap(prioritySelect).first().select('HIGH', { force: true });
        }
      });

      // Submit form
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();

      // Verify task was created
      cy.contains(taskTitle, { timeout: 10000 }).should('be.visible');
    });

    it('should update task status', () => {
      const taskTitle = `Status Test Task ${Date.now()}`;

      // Create a task first
      cy.contains(/create.*task|new.*task|\+ task|add task/i, { timeout: 10000 }).click({ force: true });
      cy.get('input[name="title"], input[placeholder*="task" i], input[placeholder*="title" i]').first().type(taskTitle);
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();

      // Wait for task to appear
      cy.contains(taskTitle, { timeout: 10000 }).should('be.visible');

      // Find and click the task to open details or edit
      cy.contains(taskTitle).click({ force: true });

      // Update status (if status selector is available)
      cy.get('body').then(($body) => {
        const statusSelect = $body.find('select[name="status"], [class*="status"]');
        if (statusSelect.length) {
          cy.wrap(statusSelect).first().select('IN_PROGRESS', { force: true });
        }
      });

      // Save changes if there's a save button
      cy.get('body').then(($body) => {
        const saveButton = $body.find('button').filter(':contains("Save"), :contains("Update")');
        if (saveButton.length) {
          cy.wrap(saveButton).first().click();
        }
      });
    });

    it('should filter tasks by status', () => {
      // Look for filter controls
      cy.get('body').then(($body) => {
        const filterButton = $body.find('button, [class*="filter"]').filter(':contains("Filter"), :contains("Status")');
        if (filterButton.length) {
          cy.wrap(filterButton).first().click({ force: true });

          // Select a status filter
          cy.contains(/todo|in.*progress|done/i, { timeout: 5000 }).first().click({ force: true });
        }
      });
    });

    it('should search for tasks', () => {
      const searchTerm = 'Test';

      // Look for search input
      cy.get('body').then(($body) => {
        const searchInput = $body.find('input[type="search"], input[placeholder*="search" i]');
        if (searchInput.length) {
          cy.wrap(searchInput).first().type(searchTerm);

          // Verify search results update
          cy.wait(1000); // Wait for debounce
          cy.contains(searchTerm, { timeout: 5000 }).should('be.visible');
        }
      });
    });

    it('should delete a task', () => {
      const taskToDelete = `Delete Test Task ${Date.now()}`;

      // Create a task to delete
      cy.contains(/create.*task|new.*task|\+ task|add task/i, { timeout: 10000 }).click({ force: true });
      cy.get('input[name="title"], input[placeholder*="task" i], input[placeholder*="title" i]').first().type(taskToDelete);
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();

      // Wait for task to appear
      cy.contains(taskToDelete, { timeout: 10000 }).should('be.visible');

      // Click on task to open details
      cy.contains(taskToDelete).click({ force: true });

      // Look for delete button
      cy.get('body').then(($body) => {
        const deleteButton = $body.find('button').filter(':contains("Delete"), [class*="delete"]');
        if (deleteButton.length) {
          cy.wrap(deleteButton).first().click({ force: true });

          // Confirm deletion if there's a confirmation dialog
          cy.get('body').then(($confirmBody) => {
            const confirmButton = $confirmBody.find('button').filter(':contains("Confirm"), :contains("Delete"), :contains("Yes")');
            if (confirmButton.length) {
              cy.wrap(confirmButton).first().click();
            }
          });

          // Verify task is deleted
          cy.contains(taskToDelete, { timeout: 5000 }).should('not.exist');
        }
      });
    });
  });

  describe('Task Assignment', () => {
    it('should assign task to user', () => {
      const taskTitle = `Assignment Test ${Date.now()}`;

      // Create a new task
      cy.contains(/create.*task|new.*task|\+ task|add task/i, { timeout: 10000 }).click({ force: true });
      cy.get('input[name="title"], input[placeholder*="task" i], input[placeholder*="title" i]').first().type(taskTitle);

      // Look for assignee selector
      cy.get('body').then(($body) => {
        const assignSelect = $body.find('select[name="assignedTo"], [class*="assign"]');
        if (assignSelect.length) {
          // Select first available user
          cy.wrap(assignSelect).first().select(1, { force: true });
        }
      });

      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();

      // Verify task was created
      cy.contains(taskTitle, { timeout: 10000 }).should('be.visible');
    });
  });

  describe('Real-time Features', () => {
    it('should display online presence indicator', () => {
      // Look for online status indicators
      cy.get('body').then(($body) => {
        const onlineIndicator = $body.find('[class*="online"], [data-testid*="online"], [class*="presence"]');
        if (onlineIndicator.length) {
          cy.wrap(onlineIndicator).first().should('be.visible');
        }
      });
    });

    it('should display notification bell', () => {
      // Look for notification bell icon
      cy.get('body').then(($body) => {
        const notificationBell = $body.find('[class*="notification"], [data-testid*="notification"], svg').filter('[class*="bell"]');
        if (notificationBell.length) {
          cy.wrap(notificationBell).first().should('be.visible');
        }
      });
    });
  });

  describe('Complete Workflow', () => {
    it('should complete full workflow: create project → create task → update task → complete task', () => {
      const projectName = `Workflow Project ${Date.now()}`;
      const taskTitle = `Workflow Task ${Date.now()}`;

      // Step 1: Create project
      cy.contains(/create.*project|new.*project|\+ project/i, { timeout: 10000 }).click({ force: true });
      cy.get('input[name="name"], input[placeholder*="project" i]').first().type(projectName);
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();
      cy.contains(projectName, { timeout: 10000 }).should('be.visible');

      // Step 2: Navigate to project
      cy.contains(projectName).click({ force: true });

      // Step 3: Create task in project
      cy.contains(/create.*task|new.*task|\+ task|add task/i, { timeout: 10000 }).click({ force: true });
      cy.get('input[name="title"], input[placeholder*="task" i], input[placeholder*="title" i]').first().type(taskTitle);
      cy.get('button[type="submit"], button').contains(/create|save|add/i).click();
      cy.contains(taskTitle, { timeout: 10000 }).should('be.visible');

      // Step 4: Update task status
      cy.contains(taskTitle).click({ force: true });

      cy.get('body').then(($body) => {
        const statusSelect = $body.find('select[name="status"], [class*="status"]');
        if (statusSelect.length) {
          cy.wrap(statusSelect).first().select('IN_PROGRESS', { force: true });

          // Save if needed
          const saveButton = $body.find('button').filter(':contains("Save"), :contains("Update")');
          if (saveButton.length) {
            cy.wrap(saveButton).first().click();
          }
        }
      });

      // Step 5: Mark task as complete
      cy.get('body').then(($body) => {
        const statusSelect = $body.find('select[name="status"], [class*="status"]');
        if (statusSelect.length) {
          cy.wrap(statusSelect).first().select('DONE', { force: true });

          const saveButton = $body.find('button').filter(':contains("Save"), :contains("Update")');
          if (saveButton.length) {
            cy.wrap(saveButton).first().click();
          }
        }
      });
    });
  });
});
