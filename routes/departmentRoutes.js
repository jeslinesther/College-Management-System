const createCrudRouter = require('./createCrudRouter');
const departmentController = require('../controllers/departmentController');

module.exports = createCrudRouter(departmentController);
