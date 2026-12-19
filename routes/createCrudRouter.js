const express = require('express');

/**
 * Mounts standard CRUD routes (POST, GET, GET/:id, PUT/:id, DELETE/:id) for a controller.
 */
function createCrudRouter(controller) {
  const router = express.Router();

  router.post('/', controller.create);
  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.put('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}

module.exports = createCrudRouter;
