#!/usr/bin/env node

/**
 * Syncs allowed emails from .env into the isAllowedUser() email lists of
 * firestore.rules and storage.rules. Run before `firebase deploy` of the
 * rules when adding users.
 *
 * Usage: node scripts/sync-firestore-rules.js
 */

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
const ruleFiles = [
  path.join(__dirname, '..', 'firestore.rules'),
  path.join(__dirname, '..', 'storage.rules'),
];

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
const allowedEmails = (allowedEmailsEnv ?? '')
  .split(',')
  .map(e => e.trim())
  .filter(Boolean);
if (allowedEmails.length === 0) {
  console.error('Set NEXT_PUBLIC_ALLOWED_EMAILS in .env or the environment');
  process.exit(1);
}

const emailsList = allowedEmails.map(e => `        '${e}'`).join(',\n');
const emailListPattern =
  /function isAllowedUser\(\) \{\s*return request\.auth\.token\.email in \[[\s\S]*?\];\s*\}/;

for (const ruleFile of ruleFiles) {
  const rules = fs.readFileSync(ruleFile, 'utf8');
  const nextBlock = rules.replace(emailListPattern, match =>
    match.replace(/in \[[\s\S]*?\];/, `in [\n${emailsList}\n      ];`)
  );

  if (!rules.match(emailListPattern)) {
    console.error(
      `Could not find isAllowedUser() email list in ${path.basename(ruleFile)}`
    );
    process.exit(1);
  }

  if (nextBlock === rules) {
    console.log(
      `${path.basename(ruleFile)} already has ${allowedEmails.length} allowed emails`
    );
    console.log('   Emails:', allowedEmails.join(', '));
    continue;
  }

  fs.writeFileSync(ruleFile, nextBlock, 'utf8');
  console.log(
    `Updated ${path.basename(ruleFile)} with ${allowedEmails.length} allowed emails`
  );
  console.log('   Emails:', allowedEmails.join(', '));
}
console.log('   Run: firebase deploy --only firestore:rules,storage:rules');
