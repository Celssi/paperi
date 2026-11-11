#!/usr/bin/env node

/**
 * Syncs allowed emails from .env into firestore.rules isAllowedUser().
 * Run before `firebase deploy --only firestore:rules` when adding users.
 *
 * Usage: node scripts/sync-firestore-rules.js
 */

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
const rulesPath = path.join(__dirname, '..', 'firestore.rules');

try {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const match = line.match(/^NEXT_PUBLIC_ALLOWED_EMAILS=(.+)$/);
    if (match) {
      process.env.NEXT_PUBLIC_ALLOWED_EMAILS = match[1]
        .trim()
        .replace(/^["']|["']$/g, '');
      break;
    }
  }
} catch {
  // .env may not exist
}

const allowedEmailsEnv = process.env.NEXT_PUBLIC_ALLOWED_EMAILS;
const allowedEmails = allowedEmailsEnv
  ? allowedEmailsEnv
      .split(',')
      .map(e => e.trim())
      .filter(Boolean)
  : ['lauri.mukkala.fi@gmail.com', 'henna.ahlqvist@gmail.com'];

const emailsList = allowedEmails.map(e => `        '${e}'`).join(',\n');
const nextBlock = `function isAllowedUser() {
      return request.auth.token.email in [
${emailsList}
      ];
    }`;

const rules = fs.readFileSync(rulesPath, 'utf8');
const emailListPattern =
  /function isAllowedUser\(\) \{\s*return request\.auth\.token\.email in \[[\s\S]*?\];\s*\}/;

if (!rules.match(emailListPattern)) {
  console.error('Could not find isAllowedUser() email list in firestore.rules');
  process.exit(1);
}

const updated = rules.replace(emailListPattern, nextBlock);
if (updated === rules) {
  console.log(
    `firestore.rules already has ${allowedEmails.length} allowed emails`
  );
  console.log('   Emails:', allowedEmails.join(', '));
  process.exit(0);
}

fs.writeFileSync(rulesPath, updated, 'utf8');
console.log(
  `Updated firestore.rules with ${allowedEmails.length} allowed emails`
);
console.log('   Emails:', allowedEmails.join(', '));
console.log('   Run: firebase deploy --only firestore:rules');
