const { query } = require('../../config/db');
const AppError = require('../../utils/AppError');
const { EQUIPMENT_SELECT, buildEquipmentFilter } = require('../../utils/sql');
const { getPagination, pageMeta } = require('../../utils/pagination');
const { mapEquipment } = require('../../utils/mappers');
const { attachSpecs } = require('../../utils/specs');

async function listCatalog(params) {
  const { page, limit, offset } = getPagination(params, { defaultLimit: 12 });
  const { where, params: sqlParams } = buildEquipmentFilter({ search: params.search, categoryId: params.categoryId });

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM (${EQUIPMENT_SELECT} ${where}) AS matched`, sqlParams);
  const rows = await query(
    `${EQUIPMENT_SELECT} ${where} ORDER BY c.category_name, e.name LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  const items = await attachSpecs(rows.map(mapEquipment));
  return { items, pagination: pageMeta(total, { page, limit }) };
}

async function getCatalogItem(equipmentId) {
  const rows = await query(`${EQUIPMENT_SELECT} WHERE e.equipment_id = ? AND e.is_active = 1`, [equipmentId]);
  if (rows.length === 0) throw AppError.notFound('Equipment not found');
  const [item] = await attachSpecs([mapEquipment(rows[0])]);
  return item;
}

module.exports = { listCatalog, getCatalogItem };
