const { query } = require('../../config/db');

async function listPrograms() {
  const rows = await query(
    `SELECT p.program_id, p.program_code, p.program_name, d.department_id, d.department_name
     FROM program p JOIN department d ON d.department_id = p.department_id
     ORDER BY d.department_name, p.program_code`
  );
  return rows.map((row) => ({
    id: row.program_id,
    code: row.program_code,
    name: row.program_name,
    department: { id: row.department_id, name: row.department_name },
  }));
}

async function listCategories() {
  const rows = await query('SELECT category_id, category_name FROM category ORDER BY category_name');
  return rows.map((row) => ({ id: row.category_id, name: row.category_name }));
}

async function listConditions() {
  const rows = await query('SELECT condition_id, condition_name FROM equipment_condition ORDER BY condition_id');
  return rows.map((row) => ({ id: row.condition_id, name: row.condition_name }));
}

async function listLocations() {
  const rows = await query('SELECT location_id, location_name FROM location ORDER BY location_name');
  return rows.map((row) => ({ id: row.location_id, name: row.location_name }));
}

async function listStatuses() {
  const rows = await query('SELECT status_id, status_name FROM request_status ORDER BY status_id');
  return rows.map((row) => ({ id: row.status_id, name: row.status_name }));
}

module.exports = { listPrograms, listCategories, listConditions, listLocations, listStatuses };
