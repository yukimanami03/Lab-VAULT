// Fills the database with the demo students and requests shown in the LabVault screenshots.
// For local testing only. Run labvault_schema.sql first (it creates the 3 demo equipment items).
//   npm run create-admin   (optional, so "reviewed by" can be filled in)
//   npm run seed-demo
// Every demo student gets the password:  student123
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { pool, withTransaction } = require('../src/config/db');

if (env.nodeEnv === 'production') {
  console.error('Refusing to seed demo data when NODE_ENV=production.');
  process.exit(1);
}

const pad = (n) => String(n).padStart(2, '0');
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const STUDENTS = [
  ['2023-0001', 'BSCS', 3, 'A', 'Ashley Jude Rusel'],
  ['2024-00142', 'BSCS', 3, 'A', 'Andrea Mae Santos'],
  ['2024-00289', 'BSIT', 2, 'B', 'Rafael Cruz'],
  ['2023-01054', 'BSCPE', 4, 'A', 'Katrina Lim'],
  ['2023-00877', 'BSIT', 3, 'C', 'Jericho Mendoza'],
];

// [request id, student, asset code, qty, status id, borrow offset (days), due offset (days), purpose]
const REQUESTS = [
  [1019, '2024-00142', 'LAB-AV-01', 2, 5, -12, -10, 'Student org general assembly presentation'],
  [1021, '2024-00142', 'LAB-NET-05', 1, 4, -14, -11, 'Static routing and firewall lab checkoff'],
  [1028, '2023-00877', 'LAB-MCU-04', 3, 3, -10, -4, 'Smart irrigation sensor node assembly'],
  [1031, '2024-00289', 'LAB-NET-05', 2, 3, -7, -2, 'OSPF multi-area routing simulation'],
  [1036, '2023-01054', 'LAB-AV-01', 1, 3, -2, 2, 'CS department seminar workshop projection'],
  [1039, '2024-00142', 'LAB-AV-01', 1, 2, 0, 5, 'Capstone defense dry-run presentation in Lab 201'],
  [1041, '2024-00142', 'LAB-MCU-04', 1, 1, 0, 3, 'CS302 Embedded IoT sensor prototype demo'],
  [1042, '2024-00289', 'LAB-NET-05', 1, 1, 0, 2, 'CCNA VLAN trunking laboratory exercise with Group 4'],
];

async function main() {
  await withTransaction(async (conn) => {
    const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM student_account');
    if (Number(total) > 0) throw new Error('The database already has students. Seeding is only for an empty database.');

    const [programRows] = await conn.query("SELECT program_id, program_code FROM program WHERE program_code IN ('BSCS', 'BSIT', 'BSCPE')");
    const programs = Object.fromEntries(programRows.map((r) => [r.program_code, r.program_id]));
    const [equipmentRows] = await conn.query('SELECT equipment_id, asset_code FROM equipment');
    const equipment = Object.fromEntries(equipmentRows.map((r) => [r.asset_code, r.equipment_id]));
    for (const code of ['LAB-MCU-04', 'LAB-NET-05', 'LAB-AV-01']) {
      if (!equipment[code]) throw new Error(`Equipment ${code} is missing. Run labvault_schema.sql first.`);
    }

    const [admins] = await conn.query('SELECT admin_id FROM admin_account ORDER BY admin_id LIMIT 1');
    const adminId = admins.length ? admins[0].admin_id : null;

    const passwordHash = await bcrypt.hash('student123', env.bcryptRounds);
    for (const [studentId, programCode, yearLevel, section, fullName] of STUDENTS) {
      await conn.query(
        `INSERT INTO student_account (student_id, program_id, year_level, section, full_name, password_hash, agreed_terms)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [studentId, programs[programCode], yearLevel, section, fullName, passwordHash]
      );
    }

    for (const [id, studentId, assetCode, quantity, statusId, borrowOffset, dueOffset, purpose] of REQUESTS) {
      const borrowDate = day(borrowOffset);
      const reviewed = statusId !== 1;
      const borrowed = statusId === 3 || statusId === 4;
      await conn.query(
        `INSERT INTO borrow_request
           (request_id, student_id, equipment_id, quantity, purpose, status_id, requested_at, borrow_date, due_date,
            reviewed_by, reviewed_at, borrowed_at, returned_at, returned_condition_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, studentId, equipment[assetCode], quantity, purpose, statusId,
          `${day(borrowOffset - 1)} 08:00:00`, borrowDate, day(dueOffset),
          reviewed ? adminId : null,
          reviewed ? `${borrowDate} 08:30:00` : null,
          borrowed ? `${borrowDate} 09:00:00` : null,
          statusId === 4 ? `${day(dueOffset)} 10:00:00` : null,
          statusId === 4 ? 1 : null,
        ]
      );
    }

    await conn.query(
      'INSERT INTO student_block (student_id, reason, blocked_by) VALUES (?, ?, ?)',
      ['2023-00877', 'Unreturned equipment past due date (Arduino Uno R4 WiFi Kit)', adminId]
    );
    await conn.query('INSERT INTO waitlist (student_id, equipment_id) VALUES (?, ?)', ['2023-01054', equipment['LAB-MCU-04']]);
  });
  console.log('Demo data added: 5 students (password: student123), 8 requests, 1 block, 1 waitlist entry.');
}

main()
  .catch((err) => {
    console.error(`Seeding failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
