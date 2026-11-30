/**
 * catalog.service.js
 * Business logic for the services catalog and the services offered by each
 * store or technician.
 */
const serviceRepo = require('../repository/service.repository');
const sucursalRepo = require('../repository/sucursal.repository');
const AppError = require('../utils/AppError');

// ─── Catalog ──────────────────────────────────────────────────────────────────

const getCatalog = (filters) => serviceRepo.listCatalog(filters);

const getCategories = () => serviceRepo.listCategories();

const getServiceById = async (id) => {
    const service = await serviceRepo.findById(id);
    if (!service) throw new AppError('Servicio no encontrado.', 404);
    return service;
};

/**
 * Creates a service in the catalog. Admin services are marked as "general";
 * technicians and stores create their own custom services.
 */
const createService = async (user, { name, description, category, is_general }) => {
    if (!['admin', 'tech', 'store'].includes(user.role)) {
        throw new AppError('No tienes permisos para crear servicios.', 403);
    }
    const cleanName = (name || '').trim();
    if (!cleanName) throw new AppError('El nombre del servicio es obligatorio.', 400);

    const existing = await serviceRepo.findByName(cleanName);
    if (existing) return existing;

    const id = await serviceRepo.create({
        name: cleanName,
        description,
        category,
        isGeneral: user.role === 'admin' ? is_general !== false : false,
        createdBy: user.id,
    });
    return serviceRepo.findById(id);
};

const updateService = async (user, id, fields) => {
    const service = await serviceRepo.findById(id);
    if (!service) throw new AppError('Servicio no encontrado.', 404);
    if (user.role !== 'admin' && service.created_by !== user.id) {
        throw new AppError('No autorizado para editar este servicio.', 403);
    }
    const allowed = ['name', 'description', 'category', 'is_active', 'is_general'];
    const data = {};
    for (const key of allowed) {
        if (fields[key] !== undefined) data[key] = fields[key];
    }
    if (Object.keys(data).length === 0) throw new AppError('No hay campos para actualizar.', 400);
    await serviceRepo.update(id, data);
};

const deleteService = async (user, id) => {
    const service = await serviceRepo.findById(id);
    if (!service) throw new AppError('Servicio no encontrado.', 404);
    if (user.role !== 'admin' && service.created_by !== user.id) {
        throw new AppError('No autorizado para eliminar este servicio.', 403);
    }
    await serviceRepo.remove(id);
};

/**
 * Resolves a service from either an existing catalog id or a new name.
 * If the name already exists it is reused, so custom services never duplicate.
 */
const resolveService = async (user, { service_id, name, description, category }) => {
    if (service_id) {
        const existing = await serviceRepo.findById(service_id);
        if (!existing) throw new AppError('El servicio seleccionado no existe.', 404);
        return existing.id;
    }
    const cleanName = (name || '').trim();
    if (!cleanName) throw new AppError('Selecciona un servicio o escribe uno nuevo.', 400);

    const byName = await serviceRepo.findByName(cleanName);
    if (byName) return byName.id;

    return serviceRepo.create({
        name: cleanName,
        description,
        category,
        isGeneral: false,
        createdBy: user.id,
    });
};

// ─── Store services ───────────────────────────────────────────────────────────

const getStoreServices = (storeId) => serviceRepo.getStoreServices(storeId);

const addStoreService = async (user, storeId, payload) => {
    const store = await sucursalRepo.findById(storeId);
    if (!store) throw new AppError('Sucursal no encontrada.', 404);
    const owns = await sucursalRepo.ownsStore(store.id, user.id);
    if (!owns && user.role !== 'admin') throw new AppError('No autorizado para esta sucursal.', 403);

    const serviceId = await resolveService(user, payload);
    await serviceRepo.addStoreService(store.id, serviceId);
    return serviceRepo.getStoreServices(store.id);
};

const removeStoreService = async (user, storeId, serviceId) => {
    const store = await sucursalRepo.findById(storeId);
    if (!store) throw new AppError('Sucursal no encontrada.', 404);
    const owns = await sucursalRepo.ownsStore(store.id, user.id);
    if (!owns && user.role !== 'admin') throw new AppError('No autorizado para esta sucursal.', 403);

    await serviceRepo.removeStoreService(store.id, serviceId);
};

// ─── Technician services ──────────────────────────────────────────────────────

const getTechnicianServices = (technicianId) => serviceRepo.getTechnicianServices(technicianId);

const addTechnicianService = async (user, technicianId, payload) => {
    const targetId = Number(technicianId);
    const isSelf = targetId === Number(user.id);
    if (!isSelf && user.role !== 'admin') throw new AppError('No autorizado para este técnico.', 403);
    if (!(await serviceRepo.isTechnician(targetId))) throw new AppError('Técnico no encontrado.', 404);

    const serviceId = await resolveService(user, payload);
    await serviceRepo.addTechnicianService(targetId, serviceId);
    return serviceRepo.getTechnicianServices(targetId);
};

const removeTechnicianService = async (user, technicianId, serviceId) => {
    const targetId = Number(technicianId);
    const isSelf = targetId === Number(user.id);
    if (!isSelf && user.role !== 'admin') throw new AppError('No autorizado para este técnico.', 403);
    await serviceRepo.removeTechnicianService(targetId, serviceId);
};

module.exports = {
    getCatalog, getCategories, getServiceById, createService, updateService, deleteService,
    getStoreServices, addStoreService, removeStoreService,
    getTechnicianServices, addTechnicianService, removeTechnicianService,
};
