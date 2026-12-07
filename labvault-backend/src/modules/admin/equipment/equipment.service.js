const { query, withTransaction } = require('../../../config/db');
const AppError = require('../../../utils/AppError');
const { EQUIPMENT_SELECT, buildEquipmentFilter } = require('../../../utils/sql');
const { getPagination, pageMeta } = require('../../../utils/pagination');
const { mapEquipment } = require('../../../utils/mappers');
const { attachSpecs, parseSpecs } = require('../../../utils/specs');
const { ACTIONS, logAction } = require('../../../utils/audit');
const { removeStoredImage } = require('../../../middleware/upload');
const { readString, readInt, readBoolean, isHttpUrl, throwIfErrors } = require('../../../utils/validators');

const ASSET_CODE_PATTERN = /^[A-Za-z0-9-]+$/;

async function listEquipment(params) {
  const { page, limit, offset } = getPagination(params);
  const { where, params: sqlParams } = buildEquipmentFilter({ search: params.search, categoryId: params.categoryId });

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM (${EQUIPMENT_SELECT} ${where}) AS matched`, sqlParams);
  const rows = await query(
    `${EQUIPMENT_SELECT} ${where} ORDER BY c.category_name, e.name LIMIT ? OFFSET ?`,
    [...sqlParams, limit, offset]
  );
  const items = await attachSpecs(rows.map(mapEquipment));
  return { items, pagination: pageMeta(total, { page, limit }) };
}

async function getEquipment(equipmentId) {
  const rows = await query(`${EQUIPMENT_SELECT} WHERE e.equipment_id = ? AND e.is_active = 1`, [equipmentId]);
  if (rows.length === 0) throw AppError.notFound('Equipment not found');
  const [item] = await attachSpecs([mapEquipment(rows[0])]);
  return item;
}

// Reads the add / edit form. When `partial` is true (edit) only the fields that were sent are checked.
function readEquipmentInput(body, { partial }) {
  const errors = {};
  const input = {};
  const wants = (field) => !partial || body[field] !== undefined;

  if (wants('assetCode')) {
    const value = readString(body, 'assetCode', errors, { label: 'Asset code', min: 3, max: 20 });
    if (value && !ASSET_CODE_PATTERN.test(value)) errors.assetCode = 'Asset code may only contain letters, numbers and dashes';
    else if (value) input.assetCode = value.toUpperCase();
  }
  if (wants('name')) {
    const value = readString(body, 'name', errors, { label: 'Equipment name', min: 2, max: 120 });
    if (value) input.name = value;
  }
  if (wants('categoryId')) {
    const value = readInt(body, 'categoryId', errors, { label: 'Category' });
    if (value) input.categoryId = value;
  }
  if (wants('totalUnits')) {
    const value = readInt(body, 'totalUnits', errors, { label: 'Total quantity', min: partial ? 0 : 1, max: 100000 });
    if (value !== null) input.totalUnits = value;
  }
  if (wants('conditionId')) {
    const value = readInt(body, 'conditionId', errors, { label: 'Condition', min: 1, max: 4, optional: !partial });
    input.conditionId = value === null ? 1 : value; // new equipment defaults to Good
  }
  if (wants('storageLocation')) {
    const value = readString(body, 'storageLocation', errors, { label: 'Storage location', min: 2, max: 120 });
    if (value) input.storageLocation = value;
  }
  if (body.specifications !== undefined) input.specs = parseSpecs(body.specifications);

  const imageUrl = readString(body, 'imageUrl', errors, { label: 'Image URL', max: 255, optional: true });
  if (imageUrl && !isHttpUrl(imageUrl)) errors.imageUrl = 'Image URL must start with http:// or https://';
  else if (imageUrl) input.imageUrl = imageUrl;

  input.removePhoto = readBoolean(body.removePhoto);
  throwIfErrors(errors);
  return input;
}

async function assertCategoryExists(conn, categoryId) {
  const [rows] = await conn.query('SELECT 1 FROM category WHERE category_id = ?', [categoryId]);
  if (rows.length === 0) throw AppError.badRequest('Please fix the highlighted fields', { categoryId: 'Category does not exist' });
}

// Storage locations are shared: reuse an existing name or create it.
async function findOrCreateLocation(conn, name) {
  const [result] = await conn.query(
    'INSERT INTO location (location_name) VALUES (?) ON DUPLICATE KEY UPDATE location_id = LAST_INSERT_ID(location_id)',
    [name]
  );
  return result.insertId;
}

async function replaceSpecs(conn, equipmentId, specs) {
  await conn.query('DELETE FROM equipment_spec WHERE equipment_id = ?', [equipmentId]);
  if (specs.length > 0) {
    await conn.query(
      'INSERT INTO equipment_spec (equipment_id, spec_text, sort_order) VALUES ?',
      [specs.map((text, index) => [equipmentId, text, index + 1])]
    );
  }
}

async function createEquipment(adminId, body, uploadedPath) {
  const input = readEquipmentInput(body, { partial: false });
  const imagePath = uploadedPath || input.imageUrl || null;

  const equipmentId = await withTransaction(async (conn) => {
    await assertCategoryExists(conn, input.categoryId);
    const locationId = await findOrCreateLocation(conn, input.storageLocation);

    let result;
    try {
      [result] = await conn.query(
        `INSERT INTO equipment (asset_code, name, category_id, location_id, condition_id, total_units, image_path)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [input.assetCode, input.name, input.categoryId, locationId, input.conditionId, input.totalUnits, imagePath]
      );
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') throw AppError.badRequest('Please fix the highlighted fields', { assetCode: 'Asset code is already used' });
      throw err;
    }
    await replaceSpecs(conn, result.insertId, input.specs || []);
    await logAction(conn, {
      adminId, action: ACTIONS.CREATE_EQUIPMENT, entityType: 'equipment', entityId: result.insertId,
      details: `Added ${input.assetCode} - ${input.name} (${input.totalUnits} units)`,
    });
    return result.insertId;
  });
  return getEquipment(equipmentId);
}

async function updateEquipment(adminId, equipmentId, body, uploadedPath) {
  const input = readEquipmentInput(body, { partial: true });
  let oldImageToDelete = null;

  await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT equipment_id, image_path FROM equipment WHERE equipment_id = ? AND is_active = 1 FOR UPDATE',
      [equipmentId]
    );
    if (rows.length === 0) throw AppError.notFound('Equipment not found');

    if (input.totalUnits !== undefined) {
      const [[held]] = await conn.query(
        `SELECT COALESCE(SUM(quantity), 0) AS units FROM borrow_request
         WHERE equipment_id = ? AND status_id IN (2, 3)`,
        [equipmentId]
      );
      if (input.totalUnits < Number(held.units)) {
        throw AppError.conflict(`Total quantity cannot be lower than the ${held.units} unit(s) currently approved or borrowed`);
      }
    }
    if (input.categoryId !== undefined) await assertCategoryExists(conn, input.categoryId);

    const sets = [];
    const values = [];
    const assign = (column, value) => {
      sets.push(`${column} = ?`);
      values.push(value);
    };
    if (input.assetCode !== undefined) assign('asset_code', input.assetCode);
    if (input.name !== undefined) assign('name', input.name);
    if (input.categoryId !== undefined) assign('category_id', input.categoryId);
    if (input.totalUnits !== undefined) assign('total_units', input.totalUnits);
    if (input.conditionId !== undefined) assign('condition_id', input.conditionId);
    if (input.storageLocation !== undefined) assign('location_id', await findOrCreateLocation(conn, input.storageLocation));

    const currentImage = rows[0].image_path;
    if (uploadedPath) {
      assign('image_path', uploadedPath);
      oldImageToDelete = currentImage;
    } else if (input.imageUrl) {
      assign('image_path', input.imageUrl);
      oldImageToDelete = currentImage;
    } else if (input.removePhoto) {
      assign('image_path', null);
      oldImageToDelete = currentImage;
    }

    if (sets.length > 0) {
      try {
        await conn.query(`UPDATE equipment SET ${sets.join(', ')} WHERE equipment_id = ?`, [...values, equipmentId]);
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') throw AppError.badRequest('Please fix the highlighted fields', { assetCode: 'Asset code is already used' });
        throw err;
      }
    }
    if (input.specs !== undefined) await replaceSpecs(conn, equipmentId, input.specs);

    const changed = Object.keys(input).filter((key) => input[key] !== undefined && input[key] !== false);
    await logAction(conn, {
      adminId, action: ACTIONS.EDIT_EQUIPMENT, entityType: 'equipment', entityId: equipmentId,
      details: `Edited: ${[...changed, ...(uploadedPath ? ['photo'] : [])].join(', ') || 'no changes'}`,
    });
  });

  await removeStoredImage(oldImageToDelete); // after commit, so a failed update never loses the old photo
  return getEquipment(equipmentId);
}

// Equipment that was never borrowed is deleted for good; equipment with history is only hidden,
// so old requests and reports keep working.
async function deleteEquipment(adminId, equipmentId) {
  let imageToDelete = null;
  const mode = await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      'SELECT equipment_id, asset_code, name, image_path FROM equipment WHERE equipment_id = ? AND is_active = 1 FOR UPDATE',
      [equipmentId]
    );
    if (rows.length === 0) throw AppError.notFound('Equipment not found');

    const [[open]] = await conn.query(
      'SELECT COUNT(*) AS total FROM borrow_request WHERE equipment_id = ? AND status_id IN (1, 2, 3)',
      [equipmentId]
    );
    if (Number(open.total) > 0) {
      throw AppError.conflict('This equipment still has pending, approved or borrowed requests. Resolve them first.');
    }

    const [[history]] = await conn.query('SELECT COUNT(*) AS total FROM borrow_request WHERE equipment_id = ?', [equipmentId]);
    let result;
    if (Number(history.total) === 0) {
      await conn.query('DELETE FROM waitlist WHERE equipment_id = ?', [equipmentId]);
      await conn.query('DELETE FROM equipment WHERE equipment_id = ?', [equipmentId]); // specs are removed by ON DELETE CASCADE
      imageToDelete = rows[0].image_path;
      result = 'deleted';
    } else {
      await conn.query('DELETE FROM waitlist WHERE equipment_id = ?', [equipmentId]);
      await conn.query('UPDATE equipment SET is_active = 0 WHERE equipment_id = ?', [equipmentId]);
      result = 'hidden';
    }
    await logAction(conn, {
      adminId, action: ACTIONS.DELETE_EQUIPMENT, entityType: 'equipment', entityId: equipmentId,
      details: `${result === 'deleted' ? 'Deleted' : 'Hidden (has history)'}: ${rows[0].asset_code} - ${rows[0].name}`,
    });
    return result;
  });

  await removeStoredImage(imageToDelete);
  return mode;
}

module.exports = { listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment };
