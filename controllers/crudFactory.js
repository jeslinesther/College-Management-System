const mongoose = require('mongoose');

/**
 * Maps Mongoose/MongoDB errors to appropriate HTTP status codes.
 */
function handleError(res, error) {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({
      message: 'Duplicate value for a unique field',
      fields: error.keyValue,
    });
  }
  return res.status(500).json({ message: error.message || 'Internal server error' });
}

function applyPopulate(query, populateFields) {
  return populateFields.length > 0 ? query.populate(populateFields) : query;
}

/**
 * Creates standard CRUD request handlers for a Mongoose model.
 * @param {import('mongoose').Model} Model
 * @param {string[]} [populateFields=[]]
 */
function createCrudController(Model, populateFields = []) {
  const modelLabel = Model.modelName;

  async function create(req, res) {
    try {
      const doc = await Model.create(req.body);
      return res.status(201).json(doc);
    } catch (error) {
      return handleError(res, error);
    }
  }

  async function getAll(req, res) {
    try {
      const docs = await applyPopulate(Model.find(), populateFields);
      return res.status(200).json(docs);
    } catch (error) {
      return handleError(res, error);
    }
  }

  async function getById(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: `Invalid ${modelLabel} ID` });
    }
    try {
      const doc = await applyPopulate(Model.findById(req.params.id), populateFields);
      if (!doc) {
        return res.status(404).json({ message: `${modelLabel} not found` });
      }
      return res.status(200).json(doc);
    } catch (error) {
      return handleError(res, error);
    }
  }

  async function update(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: `Invalid ${modelLabel} ID` });
    }
    try {
      const doc = await applyPopulate(
        Model.findByIdAndUpdate(req.params.id, req.body, {
          new: true,
          runValidators: true,
        }),
        populateFields
      );
      if (!doc) {
        return res.status(404).json({ message: `${modelLabel} not found` });
      }
      return res.status(200).json(doc);
    } catch (error) {
      return handleError(res, error);
    }
  }

  async function remove(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: `Invalid ${modelLabel} ID` });
    }
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) {
        return res.status(404).json({ message: `${modelLabel} not found` });
      }
      return res.status(200).json({ message: `${modelLabel} deleted successfully` });
    } catch (error) {
      return handleError(res, error);
    }
  }

  return { create, getAll, getById, update, remove };
}

module.exports = createCrudController;
