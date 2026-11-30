const express = require('express');
const router = express.Router();
const servicesController = require('../controllers/services.controller');
const { authenticate } = require('../middleware/auth');

/**
 * @route   GET /api/services/categories
 * @desc    List service categories
 * @access  Public
 */
router.get('/categories', servicesController.getCategories);

/**
 * @route   GET /api/services
 * @desc    List the services catalog (optional ?search= &category=)
 * @access  Public
 */
router.get('/', servicesController.getCatalog);

/**
 * @route   POST /api/services
 * @desc    Create a service in the catalog (admin creates general services)
 * @access  Private (admin, tech, store)
 */
router.post('/', authenticate, servicesController.createService);

// ─── Services offered by a store ──────────────────────────────────────────────

router.get('/store/:storeId', servicesController.getStoreServices);
router.post('/store/:storeId', authenticate, servicesController.addStoreService);
router.delete('/store/:storeId/:serviceId', authenticate, servicesController.removeStoreService);

// ─── Services offered by a technician ─────────────────────────────────────────

router.get('/technician/:technicianId', servicesController.getTechnicianServices);
router.post('/technician/:technicianId', authenticate, servicesController.addTechnicianService);
router.delete('/technician/:technicianId/:serviceId', authenticate, servicesController.removeTechnicianService);

/**
 * @route   PUT /api/services/:id
 * @desc    Update a service
 * @access  Private (admin or creator)
 */
router.put('/:id', authenticate, servicesController.updateService);

/**
 * @route   DELETE /api/services/:id
 * @desc    Delete a service
 * @access  Private (admin or creator)
 */
router.delete('/:id', authenticate, servicesController.deleteService);

/**
 * @route   GET /api/services/:id
 * @desc    Get a service detail
 * @access  Public
 */
router.get('/:id', servicesController.getServiceById);

module.exports = router;
