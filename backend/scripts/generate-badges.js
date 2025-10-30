#!/usr/bin/env node

/**
 * Generate coverage badges for README
 * Reads from coverage/coverage-summary.json and creates badge markdown
 */

const fs = require('fs');
const path = require('path');

const COVERAGE_FILE = path.join(__dirname, '..', 'coverage', 'coverage-summary.json');
const BADGES_FILE = path.join(__dirname, '..', 'coverage', 'badges.md');

// Badge color thresholds
function getColor(percentage) {
  if (percentage >= 80) return 'brightgreen';
  if (percentage >= 60) return 'yellow';
  if (percentage >= 40) return 'orange';
  return 'red';
}

function generateBadge(label, value, color) {
  return `![${label}](https://img.shields.io/badge/${label}-${value}%25-${color})`;
}

try {
  if (!fs.existsSync(COVERAGE_FILE)) {
    console.error('❌ Coverage file not found. Run tests first: npm test');
    process.exit(1);
  }

  const coverage = JSON.parse(fs.readFileSync(COVERAGE_FILE, 'utf8'));
  const total = coverage.total;

  const statements = total.statements.pct;
  const branches = total.branches.pct;
  const functions = total.functions.pct;
  const lines = total.lines.pct;

  const badges = [
    generateBadge('Statements', statements.toFixed(2), getColor(statements)),
    generateBadge('Branches', branches.toFixed(2), getColor(branches)),
    generateBadge('Functions', functions.toFixed(2), getColor(functions)),
    generateBadge('Lines', lines.toFixed(2), getColor(lines)),
  ].join(' ');

  const markdown = `## Test Coverage\n\n${badges}\n\n### Detailed Coverage\n\n| Metric | Coverage |\n|--------|----------|\n| Statements | ${statements.toFixed(2)}% |\n| Branches | ${branches.toFixed(2)}% |\n| Functions | ${functions.toFixed(2)}% |\n| Lines | ${lines.toFixed(2)}% |\n`;

  fs.writeFileSync(BADGES_FILE, markdown);

  console.log('✅ Coverage badges generated successfully!');
  console.log(`\nCoverage Summary:`);
  console.log(`  Statements: ${statements.toFixed(2)}%`);
  console.log(`  Branches:   ${branches.toFixed(2)}%`);
  console.log(`  Functions:  ${functions.toFixed(2)}%`);
  console.log(`  Lines:      ${lines.toFixed(2)}%`);
  console.log(`\nBadges saved to: ${BADGES_FILE}`);
} catch (error) {
  console.error('❌ Error generating badges:', error.message);
  process.exit(1);
}
