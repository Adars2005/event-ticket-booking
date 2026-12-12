/**
 * Prints every registered user with their signup timestamp.
 * Usage (from anywhere): node backend/scripts/check-users.js
 * Optional: node backend/scripts/check-users.js path/to/other.db
 */
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const file = process.argv[2] ?? path.join(__dirname, '..', 'data', 'booking.db');
const db = new DatabaseSync(file, { readOnly: true });

const users = db
  .prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at')
  .all();

console.log(`Total users: ${users.length}\n`);
users.forEach((user, index) => {
  const signedUp = new Date(user.created_at);
  console.log(`${index + 1}. ${user.name}`);
  console.log(`   email: ${user.email}`);
  console.log(`   role:  ${user.role}`);
  console.log(`   signed up: ${signedUp.toLocaleString()} (local) / ${user.created_at} (UTC)\n`);
});

db.close();
