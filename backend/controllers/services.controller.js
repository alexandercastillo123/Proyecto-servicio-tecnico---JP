const Respuesta = require('../utils/Respuesta');
const asyncHandler = require('../utils/asyncHandler');
const catalogService = require('../services/catalog.service');

// ─── Catalog ──────────────────────────────────────────────────────────────────

const getCatalog = asyncHandler(async (req, res) => {
    const data = await catalogService.getCatalog(req.query);
    res.json(Respuesta.ok(data, 'Catálogo de servicios obtenido con éxito.'));
});

const getCategories = asyncHandler(async (req, res) => {
    const data = await catalogService.getCategories();
    res.json(Respuesta.ok(data, 'Categorías de servicios obtenidas.'));
});

const getServiceById = asyncHandler(async (req, res) => {
    const data = await catalogService.getServiceById(req.params.id);
    res.json(Respuesta.ok(data, 'Éxito'));
});

const createService = asyncHandler(async (req, res) => {
    const data = await catalogService.createService(req.user, req.body);
    res.status(201).json(Respuesta.ok(data, 'Servicio registrado correctamente.', 201));
});

const updateService = asyncHandler(async (req, res) => {
    await catalogService.updateService(req.user, req.params.id, req.body);
    res.json(Respuesta.ok(null, 'Servicio actualizado correctamente.'));
});

const deleteService = asyncHandler(async (req, res) => {
    await catalogService.deleteService(req.user, req.params.id);
    res.json(Respuesta.ok(null, 'Servicio eliminado correctamente.'));
});

// ─── Store services ───────────────────────────────────────────────────────────

const getStoreServices = asyncHandler(async (req, res) => {
    const data = await catalogService.getStoreServices(req.params.storeId);
    res.json(Respuesta.ok(data, 'Servicios de la sucursal obtenidos.'));
});

const addStoreService = asyncHandler(async (req, res) => {
    const data = await catalogService.addStoreService(req.user, req.params.storeId, req.body);
    res.status(201).json(Respuesta.ok(data, 'Servicio agregado a la sucursal.', 201));
});

const removeStoreService = asyncHandler(async (req, res) => {
    await catalogService.removeStoreService(req.user, req.params.storeId, req.params.serviceId);
    res.json(Respuesta.ok(null, 'Servicio retirado de la sucursal.'));
});

// ─── Technician services ──────────────────────────────────────────────────────

const getTechnicianServices = asyncHandler(async (req, res) => {
    const data = await catalogService.getTechnicianServices(req.params.technicianId);
    res.json(Respuesta.ok(data, 'Servicios del técnico obtenidos.'));
});

const addTechnicianService = asyncHandler(async (req, res) => {
    const data = await catalogService.addTechnicianService(req.user, req.params.technicianId, req.body);
    res.status(201).json(Respuesta.ok(data, 'Servicio agregado al técnico.', 201));
});

const removeTechnicianService = asyncHandler(async (req, res) => {
    await catalogService.removeTechnicianService(req.user, req.params.technicianId, req.params.serviceId);
    res.json(Respuesta.ok(null, 'Servicio retirado del técnico.'));
});

module.exports = {
    getCatalog, getCategories, getServiceById, createService, updateService, deleteService,
    getStoreServices, addStoreService, removeStoreService,
    getTechnicianServices, addTechnicianService, removeTechnicianService,
};
