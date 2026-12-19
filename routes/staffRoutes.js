const createCrudRouter = require('./createCrudRouter');
const staffController = require('../controllers/staffController');

module.exports = createCrudRouter(staffController);
