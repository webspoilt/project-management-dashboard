const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { checkProjectAccess, checkTaskAccess } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/tasks
// @desc    Get tasks for a project
// @access  Private
router.get('/project/:projectId', checkProjectAccess, async (req, res) => {
  try {
    const projectId = req.params.projectId;
    const { status, assignedTo, priority, search } = req.query;

    // Build dynamic query
    let whereConditions = ['t.project_id = $1'];
    let queryParams = [projectId];
    let paramIndex = 2;

    if (status) {
      whereConditions.push(`ts.name = $${paramIndex}`);
      queryParams.push(status);
      paramIndex++;
    }

    if (assignedTo) {
      whereConditions.push(`t.assigned_to = $${paramIndex}`);
      queryParams.push(assignedTo);
      paramIndex++;
    }

    if (priority) {
      whereConditions.push(`t.priority = $${paramIndex}`);
      queryParams.push(priority);
      paramIndex++;
    }

    if (search) {
      whereConditions.push(`(t.title ILIKE $${paramIndex} OR t.description ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    const tasksQuery = `
      SELECT 
        t.id, t.title, t.description, t.priority, t.due_date,
        t.estimated_hours, t.actual_hours, t.position, t.created_at, t.updated_at,
        ts.id as status_id, ts.name as status_name, ts.color as status_color, ts.order_position,
        assignee.id as assignee_id,
        assignee.first_name || ' ' || assignee.last_name as assignee_name,
        assignee.avatar_url as assignee_avatar,
        creator.first_name || ' ' || creator.last_name as creator_name,
        (SELECT COUNT(*) FROM task_comments WHERE task_id = t.id) as comment_count,
        (SELECT COUNT(*) FROM task_attachments WHERE task_id = t.id) as attachment_count
      FROM tasks t
      JOIN task_statuses ts ON t.status_id = ts.id
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      JOIN users creator ON t.created_by = creator.id
      WHERE ${whereClause}
      ORDER BY ts.order_position, t.position
    `;

    const result = await pool.query(tasksQuery, queryParams);

    // Group tasks by status
    const tasksByStatus = {};
    result.rows.forEach(task => {
      const statusName = task.status_name;
      if (!tasksByStatus[statusName]) {
        tasksByStatus[statusName] = {
          statusId: task.status_id,
          statusName: task.status_name,
          statusColor: task.status_color,
          orderPosition: task.order_position,
          tasks: []
        };
      }
      
      tasksByStatus[statusName].tasks.push({
        id: task.id,
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.due_date,
        estimatedHours: task.estimated_hours,
        actualHours: task.actual_hours,
        position: task.position,
        createdAt: task.created_at,
        updatedAt: task.updated_at,
        assignee: task.assignee_id ? {
          id: task.assignee_id,
          name: task.assignee_name,
          avatarUrl: task.assignee_avatar
        } : null,
        creator: task.creator_name,
        commentCount: task.comment_count,
        attachmentCount: task.attachment_count
      });
    });

    // Sort statuses by order position
    const sortedStatuses = Object.values(tasksByStatus).sort((a, b) => a.orderPosition - b.orderPosition);

    res.json({
      success: true,
      data: {
        projectId,
        statuses: sortedStatuses
      }
    });

  } catch (error) {
    console.error('Get tasks error:', error);
    throw new Error('Failed to fetch tasks');
  }
});

// @route   GET /api/tasks/:id
// @desc    Get single task with full details
// @access  Private
router.get('/:id', checkTaskAccess, async (req, res) => {
  try {
    const taskId = req.params.id;

    // Get task details
    const taskQuery = `
      SELECT 
        t.id, t.title, t.description, t.priority, t.due_date,
        t.estimated_hours, t.actual_hours, t.position, t.created_at, t.updated_at,
        ts.id as status_id, ts.name as status_name, ts.color as status_color,
        p.id as project_id, p.name as project_name,
        assignee.id as assignee_id,
        assignee.first_name || ' ' || assignee.last_name as assignee_name,
        assignee.email as assignee_email,
        assignee.avatar_url as assignee_avatar,
        creator.id as creator_id,
        creator.first_name || ' ' || creator.last_name as creator_name
      FROM tasks t
      JOIN task_statuses ts ON t.status_id = ts.id
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users assignee ON t.assigned_to = assignee.id
      JOIN users creator ON t.created_by = creator.id
      WHERE t.id = $1
    `;
    
    const taskResult = await pool.query(taskQuery, [taskId]);
    const task = taskResult.rows[0];

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Get task comments
    const commentsQuery = `
      SELECT 
        tc.id, tc.content, tc.created_at, tc.updated_at,
        u.first_name || ' ' || u.last_name as author_name,
        u.avatar_url as author_avatar
      FROM task_comments tc
      JOIN users u ON tc.user_id = u.id
      WHERE tc.task_id = $1
      ORDER BY tc.created_at DESC
    `;
    
    const commentsResult = await pool.query(commentsQuery, [taskId]);
    const comments = commentsResult.rows.map(comment => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
      author: {
        name: comment.author_name,
        avatarUrl: comment.author_avatar
      }
    }));

    // Get task attachments
    const attachmentsQuery = `
      SELECT 
        id, file_name, file_path, file_size, file_type, created_at
      FROM task_attachments
      WHERE task_id = $1
      ORDER BY created_at DESC
    `;
    
    const attachmentsResult = await pool.query(attachmentsQuery, [taskId]);

    res.json({
      success: true,
      data: {
        task: {
          id: task.id,
          title: task.title,
          description: task.description,
          priority: task.priority,
          dueDate: task.due_date,
          estimatedHours: task.estimated_hours,
          actualHours: task.actual_hours,
          position: task.position,
          createdAt: task.created_at,
          updatedAt: task.updated_at,
          status: {
            id: task.status_id,
            name: task.status_name,
            color: task.status_color
          },
          project: {
            id: task.project_id,
            name: task.project_name
          },
          assignee: task.assignee_id ? {
            id: task.assignee_id,
            name: task.assignee_name,
            email: task.assignee_email,
            avatarUrl: task.assignee_avatar
          } : null,
          creator: {
            id: task.creator_id,
            name: task.creator_name
          },
          comments,
          attachments: attachmentsResult.rows
        }
      }
    });

  } catch (error) {
    console.error('Get task error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to fetch task');
  }
});

// @route   POST /api/tasks
// @desc    Create a new task
// @access  Private
router.post('/',
  body('projectId').isUUID().withMessage('Valid project ID is required'),
  body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Task title is required and must be less than 255 characters'),
  body('description').optional().trim().isLength({ max: 2000 }).withMessage('Description must be less than 2000 characters'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('assignedTo').optional().isUUID().withMessage('Invalid assignee ID'),
  body('statusId').optional().isUUID().withMessage('Invalid status ID'),
  body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date'),
  body('estimatedHours').optional().isFloat({ min: 0, max: 1000 }).withMessage('Estimated hours must be between 0 and 1000'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const {
        projectId,
        title,
        description,
        priority = 'medium',
        assignedTo,
        statusId,
        dueDate,
        estimatedHours
      } = req.body;

      // Get default status if not provided
      let taskStatusId = statusId;
      if (!taskStatusId) {
        const defaultStatusQuery = `
          SELECT id FROM task_statuses 
          WHERE project_id = $1 AND order_position = 1
        `;
        const defaultStatusResult = await pool.query(defaultStatusQuery, [projectId]);
        
        if (defaultStatusResult.rows.length === 0) {
          throw new NotFoundError('Default task status not found');
        }
        
        taskStatusId = defaultStatusResult.rows[0].id;
      }

      // Get next position in the status column
      const positionQuery = `
        SELECT COALESCE(MAX(position), 0) + 1 as next_position
        FROM tasks 
        WHERE status_id = $1
      `;
      
      const positionResult = await pool.query(positionQuery, [taskStatusId]);
      const nextPosition = positionResult.rows[0].next_position;

      // Create the task
      const insertTaskQuery = `
        INSERT INTO tasks (
          project_id, status_id, title, description, priority,
          assigned_to, due_date, estimated_hours, position, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id, title, created_at
      `;
      
      const taskResult = await pool.query(insertTaskQuery, [
        projectId,
        taskStatusId,
        title,
        description,
        priority,
        assignedTo || null,
        dueDate || null,
        estimatedHours || null,
        nextPosition,
        req.user.id
      ]);

      const task = taskResult.rows[0];

      // Log activity
      const activityQuery = `
        INSERT INTO activity_logs (project_id, task_id, user_id, action, description)
        VALUES ($1, $2, $3, $4, $5)
      `;
      
      await pool.query(activityQuery, [
        projectId,
        task.id,
        req.user.id,
        'created_task',
        `Created task: ${title}`
      ]);

      // Emit real-time update
      const io = req.app.get('io');
      if (io) {
        io.to(`project_${projectId}`).emit('task_created', {
          taskId: task.id,
          task: {
            id: task.id,
            title: task.title,
            statusId: taskStatusId
          },
          userId: req.user.id,
          timestamp: new Date().toISOString()
        });
      }

      res.status(201).json({
        success: true,
        message: 'Task created successfully',
        data: { task: { id: task.id, title: task.title } }
      });

    } catch (error) {
      console.error('Create task error:', error);
      if (error.name === 'ValidationError' || error.name === 'NotFoundError') {
        throw error;
      }
      throw new Error('Failed to create task');
    }
  }
);

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private
router.put('/:id', checkTaskAccess, async (req, res) => {
  try {
    const taskId = req.params.id;
    const {
      title,
      description,
      priority,
      assignedTo,
      dueDate,
      estimatedHours
    } = req.body;

    // Build dynamic update query
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex}`);
      updateValues.push(title);
      paramIndex++;
    }
    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex}`);
      updateValues.push(description);
      paramIndex++;
    }
    if (priority !== undefined) {
      updateFields.push(`priority = $${paramIndex}`);
      updateValues.push(priority);
      paramIndex++;
    }
    if (assignedTo !== undefined) {
      updateFields.push(`assigned_to = $${paramIndex}`);
      updateValues.push(assignedTo || null);
      paramIndex++;
    }
    if (dueDate !== undefined) {
      updateFields.push(`due_date = $${paramIndex}`);
      updateValues.push(dueDate || null);
      paramIndex++;
    }
    if (estimatedHours !== undefined) {
      updateFields.push(`estimated_hours = $${paramIndex}`);
      updateValues.push(estimatedHours || null);
      paramIndex++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No fields to update',
        code: 'NO_UPDATE_FIELDS'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(taskId);

    const updateQuery = `
      UPDATE tasks 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, title, description, priority, assigned_to, due_date, estimated_hours, updated_at
    `;

    const result = await pool.query(updateQuery, updateValues);
    const updatedTask = result.rows[0];

    // Log activity
    const activityQuery = `
      INSERT INTO activity_logs (project_id, task_id, user_id, action, description)
      VALUES ($1, $2, $3, $4, $5)
    `;
    
    await pool.query(activityQuery, [
      req.task.project_id,
      taskId,
      req.user.id,
      'updated_task',
      `Updated task: ${updatedTask.title}`
    ]);

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`project_${req.task.project_id}`).emit('task_updated', {
        taskId: taskId,
        updates: updateFields.filter(f => !f.includes('updated_at')).map(f => f.split(' ')[0]),
        userId: req.user.id,
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task: updatedTask }
    });

  } catch (error) {
    console.error('Update task error:', error);
    throw new Error('Failed to update task');
  }
});

// @route   PUT /api/tasks/:id/move
// @desc    Move task to different status/position (for drag & drop)
// @access  Private
router.put('/:id/move', checkTaskAccess, async (req, res) => {
  try {
    const taskId = req.params.id;
    const { newStatusId, newPosition } = req.body;

    if (!newStatusId) {
      throw new ValidationError('New status ID is required');
    }

    // Get the current task
    const currentTaskQuery = 'SELECT status_id, position, project_id FROM tasks WHERE id = $1';
    const currentTaskResult = await pool.query(currentTaskQuery, [taskId]);
    const currentTask = currentTaskResult.rows[0];

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // If moving to a different status, reorder tasks in both columns
      if (currentTask.status_id !== newStatusId) {
        // Remove task from old status column
        await client.query(
          'UPDATE tasks SET position = position - 1 WHERE status_id = $1 AND position > $2',
          [currentTask.status_id, currentTask.position]
        );

        // Shift tasks in new status column to make room
        await client.query(
          'UPDATE tasks SET position = position + 1 WHERE status_id = $1 AND position >= $2',
          [newStatusId, newPosition]
        );

        // Move task to new position
        await client.query(
          'UPDATE tasks SET status_id = $1, position = $2, updated_at = NOW() WHERE id = $3',
          [newStatusId, newPosition, taskId]
        );
      } else {
        // Same column, just reorder
        await client.query(
          'UPDATE tasks SET position = $1, updated_at = NOW() WHERE id = $2',
          [newPosition, taskId]
        );
      }

      await client.query('COMMIT');

      // Emit real-time update
      const io = req.app.get('io');
      if (io) {
        io.to(`project_${currentTask.project_id}`).emit('task_moved', {
          taskId: taskId,
          newStatusId: newStatusId,
          newPosition: newPosition,
          oldStatusId: currentTask.status_id,
          userId: req.user.id,
          timestamp: new Date().toISOString()
        });
      }

      res.json({
        success: true,
        message: 'Task moved successfully'
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Move task error:', error);
    if (error.name === 'ValidationError') {
      throw error;
    }
    throw new Error('Failed to move task');
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private
router.delete('/:id', checkTaskAccess, async (req, res) => {
  try {
    const taskId = req.params.id;

    // Get task details before deletion
    const taskQuery = 'SELECT status_id, position, project_id, title FROM tasks WHERE id = $1';
    const taskResult = await pool.query(taskQuery, [taskId]);
    const task = taskResult.rows[0];

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Delete task (cascade will handle comments, attachments, etc.)
      await client.query('DELETE FROM tasks WHERE id = $1', [taskId]);

      // Reorder remaining tasks in the column
      await client.query(
        'UPDATE tasks SET position = position - 1 WHERE status_id = $1 AND position > $2',
        [task.status_id, task.position]
      );

      await client.query('COMMIT');

      // Log activity
      const activityQuery = `
        INSERT INTO activity_logs (project_id, user_id, action, description)
        VALUES ($1, $2, $3, $4)
      `;
      
      await pool.query(activityQuery, [
        task.project_id,
        req.user.id,
        'deleted_task',
        `Deleted task: ${task.title}`
      ]);

      // Emit real-time update
      const io = req.app.get('io');
      if (io) {
        io.to(`project_${task.project_id}`).emit('task_deleted', {
          taskId: taskId,
          userId: req.user.id,
          timestamp: new Date().toISOString()
        });
      }

      res.json({
        success: true,
        message: 'Task deleted successfully'
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Delete task error:', error);
    throw new Error('Failed to delete task');
  }
});

// @route   POST /api/tasks/:id/comments
// @desc    Add comment to task
// @access  Private
router.post('/:id/comments', checkTaskAccess, async (req, res) => {
  try {
    const taskId = req.params.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      throw new ValidationError('Comment content is required');
    }

    // Create comment
    const insertCommentQuery = `
      INSERT INTO task_comments (task_id, user_id, content)
      VALUES ($1, $2, $3)
      RETURNING id, content, created_at, updated_at
    `;
    
    const commentResult = await pool.query(insertCommentQuery, [taskId, req.user.id, content.trim()]);
    const comment = commentResult.rows[0];

    // Get comment author info
    const authorQuery = `
      SELECT first_name || ' ' || last_name as name, avatar_url as avatar_url
      FROM users WHERE id = $1
    `;
    
    const authorResult = await pool.query(authorQuery, [req.user.id]);
    const author = authorResult.rows[0];

    // Log activity
    const activityQuery = `
      INSERT INTO activity_logs (project_id, task_id, user_id, action, description)
      VALUES ($1, $2, $3, $4, $5)
    `;
    
    await pool.query(activityQuery, [
      req.task.project_id,
      taskId,
      req.user.id,
      'added_comment',
      'Added a comment to a task'
    ]);

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`project_${req.task.project_id}`).emit('comment_added', {
        taskId: taskId,
        comment: {
          id: comment.id,
          content: comment.content,
          createdAt: comment.created_at,
          author: author
        },
        userId: req.user.id,
        timestamp: new Date().toISOString()
      });
    }

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: {
        comment: {
          id: comment.id,
          content: comment.content,
          createdAt: comment.created_at,
          updatedAt: comment.updated_at,
          author: author
        }
      }
    });

  } catch (error) {
    console.error('Add comment error:', error);
    if (error.name === 'ValidationError') {
      throw error;
    }
    throw new Error('Failed to add comment');
  }
});

module.exports = router;