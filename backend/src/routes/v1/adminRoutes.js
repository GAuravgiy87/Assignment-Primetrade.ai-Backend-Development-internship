const express = require('express');
const authenticate = require('../../middleware/auth');
const authorize = require('../../middleware/role');
const { User, Task } = require('../../models');

const router = express.Router();

/**
 * @openapi
 * /api/v1/admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: List all users (admin only)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: List of users }
 *       403: { description: Forbidden - admin role required }
 */
router.get('/users', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const users = await User.findAll({ include: [{ model: Task, attributes: ['id'] }] });
    res.status(200).json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
