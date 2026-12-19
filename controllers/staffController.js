const Staff = require('../schema/staff');
const createCrudController = require('./crudFactory');

module.exports = createCrudController(Staff, ['department']);
