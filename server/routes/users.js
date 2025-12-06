const express = require('express');
const { body, query, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { requireRole } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (admin only)
// @access  Private (Admin)
router.get('/', 
  requireRole(['admin']),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().trim().isLength({ min: 1 }).withMessage('Search term cannot be empty'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { page = 1, limit = 20, search, status = 'active' } = req.query;
      const offset = (page - 1) * limit;

      let whereConditions = ['1=1'];
      let queryParams = [];
      let paramIndex = 1;

      if (search) {
        whereConditions.push(`(
          first_name ILIKE $${paramIndex} OR 
          last_name ILIKE $${paramIndex} OR 
          email ILIKE $${paramIndex}
        )`);
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      if (status) {
        whereConditions.push(`status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }

      const whereClause = whereConditions.join(' AND ');

      // Get users
      const usersQuery = `
        SELECT 
          id, email, first_name, last_name, avatar_url, role, status,
          timezone, created_at, last_login_at
        FROM users
        WHERE ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(parseInt(limit), offset);
      const result = await pool.query(usersQuery, queryParams);

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM users
        WHERE ${whereClause}
      `;
      
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
      const total = parseInt(countResult.rows[0].total);

      const users = result.rows.map(user => ({
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        fullName: `${user.first_name} ${user.last_name}`,
        avatarUrl: user.avatar_url,
        role: user.role,
        status: user.status,
        timezone: user.timezone,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at
      }));

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total,
            itemsPerPage: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Get users error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to fetch users');
    }
  }
);

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Users can only view their own profile unless they're admin
    if (id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    const userQuery = `
      SELECT 
        id, email, first_name, last_name, avatar_url, role, status,
        timezone, created_at, last_login_at
      FROM users 
      WHERE id = $1
    `;
    
    const result = await pool.query(userQuery, [id]);
    
    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Get user statistics if viewing own profile or admin
    let stats = null;
    if (id === req.user.id || req.user.role === 'admin') {
      const statsQuery = `
        SELECT 
          (SELECT COUNT(*) FROM projects p 
           JOIN project_members pm ON p.id = pm.project_id 
           WHERE pm.user_id = $1) as total_projects,
          (SELECT COUNT(*) FROM tasks t 
           WHERE t.assigned_to = $1) as assigned_tasks,
          (SELECT COUNT(*) FROM tasks t 
           JOIN task_statuses ts ON t.status_id = ts.id
           WHERE t.assigned_to = $1 AND ts.name = 'Done') as completed_tasks,
          (SELECT COALESCE(SUM(actual_hours), 0) FROM tasks t 
           WHERE t.assigned_to = $1) as total_hours_worked
      `;
      
      const statsResult = await pool.query(statsQuery, [id]);
      stats = statsResult.rows[0];
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          fullName: `${user.first_name} ${user.last_name}`,
          avatarUrl: user.avatar_url,
          role: user.role,
          status: user.status,
          timezone: user.timezone,
          createdAt: user.created_at,
          lastLoginAt: user.last_login_at
        },
        ...(stats && { stats })
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to fetch user');
  }
});

// @route   PUT /api/users/:id
// @desc    Update user profile
// @access  Private
router.put('/:id',
  body('firstName').optional().trim().isLength({ min: 2, max: 100 }).withMessage('First name must be between 2 and 100 characters'),
  body('lastName').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Last name must be between 2 and 100 characters'),
  body('timezone').optional().isString().withMessage('Timezone must be a string'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { id } = req.params;

      // Users can only update their own profile unless they're admin
      if (id !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({
          error: 'Access denied',
          code: 'ACCESS_DENIED'
        });
      }

      const { firstName, lastName, timezone } = req.body;

      // Build dynamic update query
      const updateFields = [];
      const updateValues = [];
      let paramIndex = 1;

      if (firstName !== undefined) {
        updateFields.push(`first_name = $${paramIndex}`);
        updateValues.push(firstName);
        paramIndex++;
      }
      if (lastName !== undefined) {
        updateFields.push(`last_name = $${paramIndex}`);
        updateValues.push(lastName);
        paramIndex++;
      }
      if (timezone !== undefined) {
        updateFields.push(`timezone = $${paramIndex}`);
        updateValues.push(timezone);
        paramIndex++;
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          error: 'No fields to update',
          code: 'NO_UPDATE_FIELDS'
        });
      }

      updateFields.push(`updated_at = NOW()`);
      updateValues.push(id);

      const updateQuery = `
        UPDATE users 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING id, email, first_name, last_name, avatar_url, role, timezone, updated_at
      `;

      const result = await pool.query(updateQuery, updateValues);
      const updatedUser = result.rows[0];

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            firstName: updatedUser.first_name,
            lastName: updatedUser.last_name,
            fullName: `${updatedUser.first_name} ${updatedUser.last_name}`,
            avatarUrl: updatedUser.avatar_url,
            role: updatedUser.role,
            timezone: updatedUser.timezone,
            updatedAt: updatedUser.updated_at
          }
        }
      });

    } catch (error) {
      console.error('Update user error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to update user');
    }
  }
);

// @route   PUT /api/users/:id/password
// @desc    Change user password
// @access  Private
router.put('/:id/password',
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;

      // Users can only change their own password
      if (id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          code: 'ACCESS_DENIED'
        });
      }

      // Get current password hash
      const userQuery = 'SELECT password_hash FROM users WHERE id = $1';
      const userResult = await pool.query(userQuery, [id]);
      
      if (userResult.rows.length === 0) {
        throw new NotFoundError('User not found');
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);
      if (!isValidPassword) {
        return res.status(400).json({
          error: 'Current password is incorrect',
          code: 'INVALID_CURRENT_PASSWORD'
        });
      }

      // Hash new password
      const saltRounds = 12;
      const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      const updateQuery = `
        UPDATE users 
        SET password_hash = $1, updated_at = NOW()
        WHERE id = $2
      `;
      
      await pool.query(updateQuery, [newPasswordHash, id]);

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      console.error('Change password error:', error);
      if (error.name === 'ValidationError' || error.name === 'NotFoundError') {
        throw error;
      }
      throw new Error('Failed to change password');
    }
  }
);

// @route   PUT /api/users/:id/avatar
// @desc    Update user avatar
// @access  Private
router.put('/:id/avatar', async (req, res) => {
  try {
    const { id } = req.params;
    const { avatarUrl } = req.body;

    // Users can only update their own avatar
    if (id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        code: 'ACCESS_DENIED'
      });
    }

    if (!avatarUrl) {
      throw new ValidationError('Avatar URL is required');
    }

    // Update avatar
    const updateQuery = `
      UPDATE users 
      SET avatar_url = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, first_name, last_name, avatar_url, updated_at
    `;
    
    const result = await pool.query(updateQuery, [avatarUrl, id]);
    const updatedUser = result.rows[0];

    res.json({
      success: true,
      message: 'Avatar updated successfully',
      data: {
        user: {
          id: updatedUser.id,
          firstName: updatedUser.first_name,
          lastName: updatedUser.last_name,
          fullName: `${updatedUser.first_name} ${updatedUser.last_name}`,
          avatarUrl: updatedUser.avatar_url,
          updatedAt: updatedUser.updated_at
        }
      }
    });

  } catch (error) {
    console.error('Update avatar error:', error);
    if (error.name === 'ValidationError') {
      throw error;
    }
    throw new Error('Failed to update avatar');
  }
});

// @route   POST /api/users/search
// @desc    Search users for assignment
// @access  Private
router.post('/search', async (req, res) => {
  try {
    const { query: searchQuery, limit = 10 } = req.body;

    if (!searchQuery || !searchQuery.trim()) {
      return res.status(400).json({
        error: 'Search query is required',
        code: 'SEARCH_QUERY_REQUIRED'
      });
    }

    const searchQuery_clean = searchQuery.trim();
    const usersQuery = `
      SELECT 
        id, first_name, last_name, email, avatar_url, role
      FROM users
      WHERE status = 'active' AND (
        first_name ILIKE $1 OR 
        last_name ILIKE $1 OR 
        email ILIKE $1
      )
      ORDER BY first_name, last_name
      LIMIT $2
    `;
    
    const result = await pool.query(usersQuery, [`%${searchQuery_clean}%`, parseInt(limit)]);

    const users = result.rows.map(user => ({
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      fullName: `${user.first_name} ${user.last_name}`,
      email: user.email,
      avatarUrl: user.avatar_url,
      role: user.role
    }));

    res.json({
      success: true,
      data: { users }
    });

  } catch (error) {
    console.error('Search users error:', error);
    throw new Error('Failed to search users');
  }
});

// @route   PUT /api/users/:id/status
// @desc    Update user status (admin only)
// @access  Private (Admin)
router.put('/:id/status',
  requireRole(['admin']),
  body('status').isIn(['active', 'inactive']).withMessage('Status must be active or inactive'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { id } = req.params;
      const { status } = req.body;

      // Cannot deactivate self
      if (id === req.user.id && status === 'inactive') {
        return res.status(400).json({
          error: 'Cannot deactivate your own account',
          code: 'CANNOT_DEACTIVATE_SELF'
        });
      }

      // Update status
      const updateQuery = `
        UPDATE users 
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, first_name, last_name, email, status, updated_at
      `;
      
      const result = await pool.query(updateQuery, [status, id]);
      
      if (result.rows.length === 0) {
        throw new NotFoundError('User not found');
      }

      const updatedUser = result.rows[0];

      res.json({
        success: true,
        message: `User ${status === 'active' ? 'activated' : 'deactivated'} successfully`,
        data: {
          user: {
            id: updatedUser.id,
            firstName: updatedUser.first_name,
            lastName: updatedUser.last_name,
            email: updatedUser.email,
            status: updatedUser.status,
            updatedAt: updatedUser.updated_at
          }
        }
      });

    } catch (error) {
      console.error('Update user status error:', error);
      if (error.name === 'ValidationError' || error.name === 'NotFoundError') {
        throw error;
      }
      throw new Error('Failed to update user status');
    }
  }
);

module.exports = router;