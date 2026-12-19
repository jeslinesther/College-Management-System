const createCrudRouter = require('./createCrudRouter');
const parentController = require('../controllers/parentController');

module.exports = createCrudRouter(parentController);
