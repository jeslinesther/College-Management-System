const Department = require('../schema/department');
const createCrudController = require('./crudFactory');

module.exports = createCrudController(Department, ['headOfDepartment']);
