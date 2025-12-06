const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { ValidationError, NotFoundError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/notifications
// @desc    Get user notifications
// @access  Private
router.get('/', 
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('unreadOnly').optional().isBoolean().withMessage('unreadOnly must be a boolean'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { page = 1, limit = 20, unreadOnly = false } = req.query;
      const offset = (page - 1) * limit;

      // Build query based on unreadOnly flag
      let whereClause = 'user_id = $1';
      let queryParams = [req.user.id];
      let paramIndex = 2;

      if (unreadOnly) {
        whereClause += ' AND is_read = FALSE';
      }

      // Get notifications
      const notificationsQuery = `
        SELECT 
          id, title, message, type, is_read, action_url, created_at
        FROM notifications
        WHERE ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(parseInt(limit), offset);
      const result = await pool.query(notificationsQuery, queryParams);

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM notifications
        WHERE ${whereClause}
      `;
      
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
      const total = parseInt(countResult.rows[0].total);

      // Get unread count
      const unreadCountQuery = `
        SELECT COUNT(*) as unread_count
        FROM notifications
        WHERE user_id = $1 AND is_read = FALSE
      `;
      
      const unreadResult = await pool.query(unreadCountQuery, [req.user.id]);
      const unreadCount = parseInt(unreadResult.rows[0].unread_count);

      const notifications = result.rows.map(notification => ({
        id: notification.id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        isRead: notification.is_read,
        actionUrl: notification.action_url,
        createdAt: notification.created_at
      }));

      res.json({
        success: true,
        data: {
          notifications,
          unreadCount,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total,
            itemsPerPage: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Get notifications error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to fetch notifications');
    }
  }
);

// @route   GET /api/notifications/:id
// @desc    Get single notification
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const notificationQuery = `
      SELECT 
        id, title, message, type, is_read, action_url, created_at
      FROM notifications
      WHERE id = $1 AND user_id = $2
    `;
    
    const result = await pool.query(notificationQuery, [id, req.user.id]);
    
    if (result.rows.length === 0) {
      throw new NotFoundError('Notification not found');
    }

    const notification = result.rows[0];

    // Mark as read if it's currently unread
    if (!notification.is_read) {
      await pool.query(
        'UPDATE notifications SET is_read = TRUE WHERE id = $1',
        [id]
      );
    }

    res.json({
      success: true,
      data: {
        notification: {
          id: notification.id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          isRead: true,
          actionUrl: notification.action_url,
          createdAt: notification.created_at
        }
      }
    });

  } catch (error) {
    console.error('Get notification error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to fetch notification');
  }
});

// @route   PUT /api/notifications/:id/read
// @desc    Mark notification as read
// @access  Private
router.put('/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if notification exists and belongs to user
    const notificationQuery = 'SELECT is_read FROM notifications WHERE id = $1 AND user_id = $2';
    const notificationResult = await pool.query(notificationQuery, [id, req.user.id]);
    
    if (notificationResult.rows.length === 0) {
      throw new NotFoundError('Notification not found');
    }

    // Mark as read
    const updateQuery = `
      UPDATE notifications 
      SET is_read = TRUE 
      WHERE id = $1 AND user_id = $2
    `;
    
    await pool.query(updateQuery, [id, req.user.id]);

    res.json({
      success: true,
      message: 'Notification marked as read'
    });

  } catch (error) {
    console.error('Mark notification read error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to mark notification as read');
  }
});

// @route   PUT /api/notifications/mark-all-read
// @desc    Mark all notifications as read
// @access  Private
router.put('/mark-all-read', async (req, res) => {
  try {
    const updateQuery = `
      UPDATE notifications 
      SET is_read = TRUE 
      WHERE user_id = $1 AND is_read = FALSE
    `;
    
    const result = await pool.query(updateQuery, [req.user.id]);
    const updatedCount = result.rowCount;

    res.json({
      success: true,
      message: `${updatedCount} notifications marked as read`
    });

  } catch (error) {
    console.error('Mark all notifications read error:', error);
    throw new Error('Failed to mark all notifications as read');
  }
});

// @route   DELETE /api/notifications/:id
// @desc    Delete notification
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if notification exists and belongs to user
    const notificationQuery = 'SELECT id FROM notifications WHERE id = $1 AND user_id = $2';
    const notificationResult = await pool.query(notificationQuery, [id, req.user.id]);
    
    if (notificationResult.rows.length === 0) {
      throw new NotFoundError('Notification not found');
    }

    // Delete notification
    const deleteQuery = 'DELETE FROM notifications WHERE id = $1 AND user_id = $2';
    await pool.query(deleteQuery, [id, req.user.id]);

    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });

  } catch (error) {
    console.error('Delete notification error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to delete notification');
  }
});

// @route   DELETE /api/notifications/clear-read
// @desc    Clear all read notifications
// @access  Private
router.delete('/clear-read', async (req, res) => {
  try {
    const deleteQuery = 'DELETE FROM notifications WHERE user_id = $1 AND is_read = TRUE';
    const result = await pool.query(deleteQuery, [req.user.id]);
    const deletedCount = result.rowCount;

    res.json({
      success: true,
      message: `${deletedCount} read notifications cleared`
    });

  } catch (error) {
    console.error('Clear read notifications error:', error);
    throw new Error('Failed to clear read notifications');
  }
});

// @route   GET /api/notifications/unread-count
// @desc    Get unread notification count
// @access  Private
router.get('/unread-count', async (req, res) => {
  try {
    const countQuery = `
      SELECT COUNT(*) as unread_count
      FROM notifications
      WHERE user_id = $1 AND is_read = FALSE
    `;
    
    const result = await pool.query(countQuery, [req.user.id]);
    const unreadCount = parseInt(result.rows[0].unread_count);

    res.json({
      success: true,
      data: { unreadCount }
    });

  } catch (error) {
    console.error('Get unread count error:', error);
    throw new Error('Failed to get unread notification count');
  }
});

// Helper function to create notifications (to be used by other routes)
const createNotification = async (userId, title, message, type, actionUrl = null) => {
  try {
    const insertQuery = `
      INSERT INTO notifications (user_id, title, message, type, action_url)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `;
    
    const result = await pool.query(insertQuery, [userId, title, message, type, actionUrl]);
    return result.rows[0].id;
  } catch (error) {
    console.error('Create notification error:', error);
    throw error;
  }
};

// Helper function to create notifications for multiple users
const createBulkNotification = async (userIds, title, message, type, actionUrl = null) => {
  try {
    const notifications = userIds.map(userId => [userId, title, message, type, actionUrl]);
    
    const insertQuery = `
      INSERT INTO notifications (user_id, title, message, type, action_url)
      SELECT unnest($1::uuid[]), unnest($2::text[]), unnest($3::text[]), unnest($4::text[]), unnest($5::text[])
    `;
    
    const userIdsArray = notifications.map(n => n[0]);
    const titlesArray = notifications.map(n => n[1]);
    const messagesArray = notifications.map(n => n[2]);
    const typesArray = notifications.map(n => n[3]);
    const actionUrlsArray = notifications.map(n => n[4]);
    
    const result = await pool.query(insertQuery, [
      userIdsArray, 
      titlesArray, 
      messagesArray, 
      typesArray, 
      actionUrlsArray
    ]);
    
    return result.rowCount;
  } catch (error) {
    console.error('Create bulk notification error:', error);
    throw error;
  }
};

// Export helper functions for use in other modules
router.createNotification = createNotification;
router.createBulkNotification = createBulkNotification;

module.exports = router;