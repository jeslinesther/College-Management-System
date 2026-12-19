const createCrudRouter = require('./createCrudRouter');
const studentController = require('../controllers/studentController');

module.exports = createCrudRouter(studentController);
