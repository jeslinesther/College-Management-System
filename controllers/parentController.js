const Parent = require('../schema/parent');
const createCrudController = require('./crudFactory');

module.exports = createCrudController(Parent, ['students']);
