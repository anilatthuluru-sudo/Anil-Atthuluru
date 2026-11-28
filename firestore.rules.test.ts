import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const activePath = fs.existsSync(rulesPath) ? rulesPath : draftPath;
const rulesSource = fs.readFileSync(activePath, 'utf8');

test('Dirty Dozen #1-12 static rule guards exist and enforce Eight Pillars', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2'/);
  // Default deny catch-all
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  // Email verified guard
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  // Bootstrapped admin guard
  assert.match(rulesSource, /anilatthuluru@gmail\.com/);
  // Path variable ID poisoning guard
  assert.match(rulesSource, /function isValidId\(id\)/);
  // Shadow field prevention (hasAll + hasOnly)
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
  // Bounded array guard on skills
  assert.match(rulesSource, /data\.skills is list && data\.skills\.size\(\) <= 24/);
  // Parent existence relational check
  assert.match(rulesSource, /exists\(\/databases\/\$\(database\)\/documents\/portfolios\/\$\(portfolioId\)\)/);
  // Temporal integrity
  assert.match(rulesSource, /request\.time/);
  // Terminal state lock on inquiries
  assert.match(rulesSource, /existing\(\)\.status != 'archived'/);
  // PII split collection isolation
  assert.match(rulesSource, /match \/portfolioPrivate\/\{userId\}/);
  // Admin collection write lockdown
  assert.match(rulesSource, /match \/admins\/\{userId\}[\s\S]*allow create, update, delete: if false;/);
});
