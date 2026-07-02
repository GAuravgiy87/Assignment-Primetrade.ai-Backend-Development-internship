const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/auth');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../../controllers/taskController');

const router = express.Router();

router.use(authenticate); // every task route requires a valid JWT

const STATUS_VALUES = ['pending', 'in_progress', 'completed'];

/**
 * @openapi
 * /api/v1/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: List tasks (own tasks for users, all tasks for admins)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, in_progress, completed] }
 *     responses:
 *       200: { description: List of tasks }
 *   post:
 *     tags: [Tasks]
 *     summary: Create a task
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               status: { type: string, enum: [pending, in_progress, completed] }
 *     responses:
 *       201: { description: Task created }
 */
router
  .route('/')
  .get(
    [
      query('page').optional().isInt({ min: 1 }),
      query('limit').optional().isInt({ min: 1, max: 100 }),
      query('status').optional().isIn(STATUS_VALUES),
    ],
    validate,
    getTasks
  )
  .post(
    [
      body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
      body('description').optional().trim().isLength({ max: 2000 }),
      body('status').optional().isIn(STATUS_VALUES),
    ],
    validate,
    createTask
  );

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a single task by ID
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Task found }
 *       404: { description: Task not found }
 *   put:
 *     tags: [Tasks]
 *     summary: Update a task
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Task updated }
 *       404: { description: Task not found }
 *   delete:
 *     tags: [Tasks]
 *     summary: Delete a task
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Task deleted }
 *       404: { description: Task not found }
 */
router
  .route('/:id')
  .get([param('id').isUUID()], validate, getTaskById)
  .put(
    [
      param('id').isUUID(),
      body('title').optional().trim().notEmpty().isLength({ max: 200 }),
      body('description').optional().trim().isLength({ max: 2000 }),
      body('status').optional().isIn(STATUS_VALUES),
    ],
    validate,
    updateTask
  )
  .delete([param('id').isUUID()], validate, deleteTask);

module.exports = router;
