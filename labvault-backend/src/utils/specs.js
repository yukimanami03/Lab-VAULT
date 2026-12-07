const { query } = require('../config/db');
const AppError = require('./AppError');

// Add a `specs: [...]` array to each mapped equipment item (one extra query for the whole list).
async function attachSpecs(items) {
  if (items.length === 0) return items;
  const rows = await query(
    'SELECT equipment_id, spec_text FROM equipment_spec WHERE equipment_id IN (?) ORDER BY sort_order, spec_id',
    [items.map((item) => item.id)]
  );
  const byEquipment = new Map();
  for (const row of rows) {
    if (!byEquipment.has(row.equipment_id)) byEquipment.set(row.equipment_id, []);
    byEquipment.get(row.equipment_id).push(row.spec_text);
  }
  for (const item of items) item.specs = byEquipment.get(item.id) || [];
  return items;
}

// Accepts an array, or one text such as "Core i7 · 16GB RAM · 512GB SSD" (also split on | ; and new lines).
function parseSpecs(input) {
  const parts = Array.isArray(input) ? input : String(input ?? '').split(/[·|;\n]/);
  const specs = parts.map((part) => String(part).trim()).filter(Boolean);
  if (specs.length > 20) throw AppError.badRequest('Please list at most 20 specifications', { specifications: 'Too many specifications' });
  if (specs.some((spec) => spec.length > 120)) {
    throw AppError.badRequest('Each specification must be at most 120 characters', { specifications: 'A specification is too long' });
  }
  return specs;
}

module.exports = { attachSpecs, parseSpecs };
