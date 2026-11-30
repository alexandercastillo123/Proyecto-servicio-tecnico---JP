/**
 * service.repository.js
 * Single Responsibility: ALL SQL queries for the services catalog and the
 * services offered by each store (sucursal) or technician.
 */
const { pool } = require('../config/database');

// ─── Catalog ──────────────────────────────────────────────────────────────────

const CATALOG_SELECT = `
    SELECT s.*,
        (SELECT COUNT(*) FROM sucursal_services ss WHERE ss.service_id = s.id) AS stores_count,
        (SELECT COUNT(*) FROM technician_services ts WHERE ts.service_id = s.id) AS technicians_count
    FROM services s
    WHERE s.is_active = TRUE
`;

const listCatalog = async ({ search, category } = {}) => {
    let sql = CATALOG_SELECT;
    const params = [];
    if (search) {
        sql += ' AND (s.name LIKE ? OR s.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
    }
    if (category && category !== 'all') {
        sql += ' AND s.category = ?';
        params.push(category);
    }
    sql += ' ORDER BY s.is_general DESC, s.name ASC';
    const [rows] = await pool.query(sql, params);
    return rows;
};

const listCategories = async () => {
    const [rows] = await pool.query(
        `SELECT category, COUNT(*) AS total FROM services
         WHERE is_active = TRUE AND category IS NOT NULL AND category <> ''
         GROUP BY category ORDER BY category ASC`
    );
    return rows;
};

const findById = async (id) => {
    const [rows] = await pool.query('SELECT * FROM services WHERE id = ? AND is_active = TRUE', [id]);
    return rows[0] || null;
};

const findByName = async (name) => {
    const [rows] = await pool.query('SELECT * FROM services WHERE LOWER(name) = LOWER(?)', [name]);
    return rows[0] || null;
};

const create = async ({ name, description, category, isGeneral = false, createdBy = null }) => {
    const [result] = await pool.query(
        `INSERT INTO services (name, description, category, is_general, created_by)
         VALUES (?, ?, ?, ?, ?)`,
        [name, description || null, category || null, isGeneral, createdBy]
    );
    return result.insertId;
};

const update = async (id, fields) => {
    const PROTECTED = new Set(['id', 'created_at', 'created_by']);
    const keys = Object.keys(fields).filter((k) => !PROTECTED.has(k));
    if (keys.length === 0) return;
    const updates = keys.map((k) => `${k} = ?`);
    const params = keys.map((k) => fields[k]);
    await pool.query(`UPDATE services SET ${updates.join(', ')} WHERE id = ?`, [...params, id]);
};

const remove = async (id) => {
    await pool.query('DELETE FROM services WHERE id = ?', [id]);
};

// ─── Store services ───────────────────────────────────────────────────────────

const getStoreServices = async (storeId) => {
    const [rows] = await pool.query(
        `SELECT s.id, s.name, s.description, s.category, s.is_general, ss.created_at AS assigned_at
         FROM sucursal_services ss
         JOIN services s ON ss.service_id = s.id
         WHERE ss.sucursal_id = ? AND s.is_active = TRUE
         ORDER BY s.name ASC`,
        [storeId]
    );
    return rows;
};

const addStoreService = async (storeId, serviceId) => {
    await pool.query(
        `INSERT INTO sucursal_services (sucursal_id, service_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE service_id = VALUES(service_id)`,
        [storeId, serviceId]
    );
};

const removeStoreService = async (storeId, serviceId) => {
    await pool.query('DELETE FROM sucursal_services WHERE sucursal_id = ? AND service_id = ?', [storeId, serviceId]);
};

// ─── Technician services ──────────────────────────────────────────────────────

const getTechnicianServices = async (technicianId) => {
    const [rows] = await pool.query(
        `SELECT s.id, s.name, s.description, s.category, s.is_general, ts.created_at AS assigned_at
         FROM technician_services ts
         JOIN services s ON ts.service_id = s.id
         WHERE ts.technician_id = ? AND s.is_active = TRUE
         ORDER BY s.name ASC`,
        [technicianId]
    );
    return rows;
};

const addTechnicianService = async (technicianId, serviceId) => {
    await pool.query(
        `INSERT INTO technician_services (technician_id, service_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE service_id = VALUES(service_id)`,
        [technicianId, serviceId]
    );
};

const removeTechnicianService = async (technicianId, serviceId) => {
    await pool.query('DELETE FROM technician_services WHERE technician_id = ? AND service_id = ?', [technicianId, serviceId]);
};

const isTechnician = async (userId) => {
    const [rows] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'tech'", [userId]);
    return rows.length > 0;
};

module.exports = {
    listCatalog, listCategories, findById, findByName, create, update, remove,
    getStoreServices, addStoreService, removeStoreService,
    getTechnicianServices, addTechnicianService, removeTechnicianService, isTechnician,
};
