const Student = require('../schema/student');
const createCrudController = require('./crudFactory');

module.exports = createCrudController(Student, ['department', 'parent', 'mentor']);
