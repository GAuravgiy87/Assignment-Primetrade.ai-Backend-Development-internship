const { Task } = require('../models');
const ApiError = require('../utils/ApiError');

// Admins can see/manage every task; regular users only their own.
function scopeToOwner(req) {
  return req.user.role === 'admin' ? {} : { userId: req.user.id };
}

async function createTask(req, res, next) {
  try {
    const { title, description, status } = req.body;
    const task = await Task.create({
      title,
      description,
      status,
      userId: req.user.id,
    });
    res.status(201).json({ success: true, message: 'Task created', data: { task } });
  } catch (err) {
    next(err);
  }
}

async function getTasks(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = (page - 1) * limit;

    const where = { ...scopeToOwner(req) };
    if (req.query.status) where.status = req.query.status;

    const { rows, count } = await Task.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: {
        tasks: rows,
        pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({ where: { id: req.params.id, ...scopeToOwner(req) } });
    if (!task) throw new ApiError(404, 'Task not found');
    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await Task.findOne({ where: { id: req.params.id, ...scopeToOwner(req) } });
    if (!task) throw new ApiError(404, 'Task not found');

    const { title, description, status } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (status !== undefined) task.status = status;

    await task.save();
    res.status(200).json({ success: true, message: 'Task updated', data: { task } });
  } catch (err) {
    next(err);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOne({ where: { id: req.params.id, ...scopeToOwner(req) } });
    if (!task) throw new ApiError(404, 'Task not found');

    await task.destroy();
    res.status(200).json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createTask, getTasks, getTaskById, updateTask, deleteTask };
