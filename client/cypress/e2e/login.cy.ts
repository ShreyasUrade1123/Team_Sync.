// Sample Cypress E2E test
describe("Login Flow", () => {
  it("should display login page", () => {
    cy.visit("/login");
    cy.contains("Login").should("be.visible");
  });

  it("should navigate to workspace after successful login", () => {
    cy.visit("/login");
    // Add your login test logic here
  });
});
