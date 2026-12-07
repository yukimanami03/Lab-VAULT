// Creates (or reports an existing) admin account.
//   npm run create-admin
//   npm run create-admin -- --username admin --name "Engr. Marco Villanueva" --title "Lead Lab Custodian"
// The password is asked in the terminal (hidden). For non-interactive use: --password "your password"
const readline = require('readline');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { pool, query } = require('../src/config/db');
const { USERNAME_PATTERN, PERSON_NAME_PATTERN, readPassword } = require('../src/utils/validators');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const next = argv[i + 1];
      args[argv[i].slice(2)] = next && !next.startsWith('--') ? (i += 1, next) : true;
    }
  }
  return args;
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (!hidden) {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
      return;
    }
    process.stdout.write(question);
    rl._writeToOutput = () => {}; // do not echo what is typed
    rl.question('', (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

async function main() {
  const args = parseArgs(process.argv);

  const username = typeof args.username === 'string' ? args.username : (await ask('Username [admin]: ')) || 'admin';
  const fullName = typeof args.name === 'string' ? args.name : await ask('Full name: ');
  const positionTitle = typeof args.title === 'string' ? args.title : (await ask('Position title [Lead Lab Custodian]: ')) || 'Lead Lab Custodian';

  let password = typeof args.password === 'string' ? args.password : null;
  if (password === null) {
    password = await ask(`Password (min ${env.passwordMinLength} characters): `, { hidden: true });
    const again = await ask('Confirm password: ', { hidden: true });
    if (password !== again) throw new Error('Passwords do not match.');
  }

  const errors = {};
  if (!USERNAME_PATTERN.test(username)) errors.username = 'Username may only contain letters, numbers, dots, dashes and underscores (3-50 characters)';
  if (fullName.length < 2 || !PERSON_NAME_PATTERN.test(fullName)) errors.fullName = 'Enter a valid full name';
  readPassword(password, errors, 'password', 'Password');
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors).join('\n'));
  }

  const existing = await query('SELECT 1 FROM admin_account WHERE username = ?', [username]);
  if (existing.length > 0) throw new Error(`An admin with username "${username}" already exists.`);

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  await query(
    'INSERT INTO admin_account (username, full_name, position_title, password_hash) VALUES (?, ?, ?, ?)',
    [username, fullName, positionTitle, passwordHash]
  );
  console.log(`Admin "${username}" created. You can now log in at POST /api/auth/admin/login`);
}

main()
  .catch((err) => {
    console.error(`\nCould not create admin:\n${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
