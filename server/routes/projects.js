const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { checkProjectAccess, requireRole } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/projects
// @desc    Get all projects for the user's organizations
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search, sortBy = 'created_at', sortOrder = 'desc' } = req.query;
    const offset = (page - 1) * limit;

    // Build dynamic query
    let whereConditions = ['pm.user_id = $1'];
    let queryParams = [req.user.id];
    let paramIndex = 2;

    if (status) {
      whereConditions.push(`p.status = $${paramIndex}`);
      queryParams.push(status);
      paramIndex++;
    }

    if (search) {
      whereConditions.push(`(p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');
    const validSortColumns = ['created_at', 'updated_at', 'name', 'due_date', 'status'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
    const order = sortOrder.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const projectsQuery = `
      SELECT
        p.id, p.name, p.description, p.status, p.priority,
        p.start_date, p.due_date, p.budget,
        p.created_at, p.updated_at,
        u.first_name || ' ' || u.last_name as created_by_name,
        pm.role as user_role,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks t
         JOIN task_statuses ts2 ON t.status_id = ts2.id
         WHERE t.project_id = p.id AND ts2.name = 'Done') as completed_tasks,
        (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as member_count
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      JOIN users u ON p.created_by = u.id
      WHERE ${whereClause}
      GROUP BY p.id, u.first_name, u.last_name, pm.role
      ORDER BY p.${sortColumn} ${order}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    queryParams.push(parseInt(limit), offset);
    const result = await pool.query(projectsQuery, queryParams);

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(DISTINCT p.id) as total
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE ${whereClause}
    `;
    
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);

    // Calculate progress for each project
    const projects = result.rows.map(project => {
      const progress = project.total_tasks > 0 
        ? Math.round((project.completed_tasks / project.total_tasks) * 100) 
        : 0;
      
      return {
        ...project,
        progress,
        createdByName: project.created_by_name,
        userRole: project.user_role,
        totalTasks: project.total_tasks,
        completedTasks: project.completed_tasks,
        memberCount: project.member_count
      };
    });

    res.json({
      success: true,
      data: {
        projects,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          itemsPerPage: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get projects error:', error);
    throw new Error('Failed to fetch projects');
  }
});

// @route   GET /api/projects/:id
// @desc    Get single project with details
// @access  Private
router.get('/:id', checkProjectAccess, async (req, res) => {
  try {
    const projectId = req.params.id;

    // Get project details with creator info
    const projectQuery = `
      SELECT 
        p.id, p.name, p.description, p.status, p.priority,
        p.start_date, p.due_date, p.budget,
        p.created_at, p.updated_at,
        creator.first_name || ' ' || creator.last_name as created_by_name
      FROM projects p
      JOIN users creator ON p.created_by = creator.id
      WHERE p.id = $1
    `;
    
    const projectResult = await pool.query(projectQuery, [projectId]);
    const project = projectResult.rows[0];

    if (!project) {
      throw new NotFoundError('Project not found');
    }

    // Get project members
    const membersQuery = `
      SELECT 
        u.id, u.first_name, u.last_name, u.email, u.avatar_url,
        pm.role, pm.added_at
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = $1
      ORDER BY pm.added_at
    `;
    
    const membersResult = await pool.query(membersQuery, [projectId]);
    const members = membersResult.rows.map(member => ({
      ...member,
      fullName: `${member.first_name} ${member.last_name}`
    }));

    // Get task statistics
    const statsQuery = `
      SELECT 
        ts.id, ts.name, ts.color, ts.order_position,
        COUNT(t.id) as task_count
      FROM task_statuses ts
      LEFT JOIN tasks t ON ts.id = t.status_id
      WHERE ts.project_id = $1
      GROUP BY ts.id, ts.name, ts.color, ts.order_position
      ORDER BY ts.order_position
    `;
    
    const statsResult = await pool.query(statsQuery, [projectId]);
    const taskStats = statsResult.rows;

    res.json({
      success: true,
      data: {
        project: {
          ...project,
          createdByName: project.created_by_name
        },
        members,
        taskStats
      }
    });

  } catch (error) {
    console.error('Get project error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to fetch project');
  }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', 
  body('name').trim().isLength({ min: 2, max: 255 }).withMessage('Project name must be between 2 and 255 characters'),
  body('description').optional().trim().isLength({ max: 2000 }).withMessage('Description must be less than 2000 characters'),
  body('status').optional().isIn(['active', 'completed', 'archived', 'paused']).withMessage('Invalid status'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('startDate').optional().isISO8601().withMessage('Start date must be a valid date'),
  body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const {
        name,
        description,
        status = 'active',
        priority = 'medium',
        startDate,
        dueDate,
        budget,
        organizationId
      } = req.body;

      // For now, create a default organization if not provided
      let orgId = organizationId;
      if (!orgId) {
        const defaultOrgQuery = `
          INSERT INTO organizations (name, description)
          VALUES ('My Organization', 'Default organization')
          RETURNING id
        `;
        const orgResult = await pool.query(defaultOrgQuery);
        orgId = orgResult.rows[0].id;
      }

      // Create the project
      const insertProjectQuery = `
        INSERT INTO projects (
          organization_id, name, description, status, priority,
          start_date, due_date, budget, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id, name, description, status, priority, created_at
      `;
      
      const projectResult = await pool.query(insertProjectQuery, [
        orgId,
        name,
        description,
        status,
        priority,
        startDate || null,
        dueDate || null,
        budget || null,
        req.user.id
      ]);

      const project = projectResult.rows[0];

      // Add creator as project owner
      const addMemberQuery = `
        INSERT INTO project_members (project_id, user_id, role)
        VALUES ($1, $2, 'owner')
      `;
      await pool.query(addMemberQuery, [project.id, req.user.id]);

      // Add creator to organization if not already a member
      const addOrgMemberQuery = `
        INSERT INTO organization_members (organization_id, user_id, role, joined_at)
        VALUES ($1, $2, 'admin', NOW())
        ON CONFLICT (organization_id, user_id) DO NOTHING
      `;
      await pool.query(addOrgMemberQuery, [orgId, req.user.id]);

      res.status(201).json({
        success: true,
        message: 'Project created successfully',
        data: { project }
      });

    } catch (error) {
      console.error('Create project error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to create project');
    }
  }
);

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private
router.put('/:id', checkProjectAccess, async (req, res) => {
  try {
    // Check if user has permission to update (owner or manager)
    if (!['owner', 'manager'].includes(req.project.project_role)) {
      return res.status(403).json({
        error: 'Insufficient permissions to update project',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const projectId = req.params.id;
    const {
      name,
      description,
      status,
      priority,
      startDate,
      dueDate,
      budget
    } = req.body;

    // Build dynamic update query
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updateFields.push(`name = $${paramIndex}`);
      updateValues.push(name);
      paramIndex++;
    }
    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex}`);
      updateValues.push(description);
      paramIndex++;
    }
    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex}`);
      updateValues.push(status);
      paramIndex++;
    }
    if (priority !== undefined) {
      updateFields.push(`priority = $${paramIndex}`);
      updateValues.push(priority);
      paramIndex++;
    }
    if (startDate !== undefined) {
      updateFields.push(`start_date = $${paramIndex}`);
      updateValues.push(startDate);
      paramIndex++;
    }
    if (dueDate !== undefined) {
      updateFields.push(`due_date = $${paramIndex}`);
      updateValues.push(dueDate);
      paramIndex++;
    }
    if (budget !== undefined) {
      updateFields.push(`budget = $${paramIndex}`);
      updateValues.push(budget);
      paramIndex++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No fields to update',
        code: 'NO_UPDATE_FIELDS'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(projectId);

    const updateQuery = `
      UPDATE projects 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, name, description, status, priority, start_date, due_date, budget, updated_at
    `;

    const result = await pool.query(updateQuery, updateValues);
    const updatedProject = result.rows[0];

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: { project: updatedProject }
    });

  } catch (error) {
    console.error('Update project error:', error);
    throw new Error('Failed to update project');
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete project
// @access  Private
router.delete('/:id', checkProjectAccess, async (req, res) => {
  try {
    // Only project owner can delete
    if (req.project.project_role !== 'owner') {
      return res.status(403).json({
        error: 'Only project owner can delete project',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const projectId = req.params.id;

    // Check if project has active tasks
    const tasksQuery = 'SELECT COUNT(*) as task_count FROM tasks WHERE project_id = $1';
    const tasksResult = await pool.query(tasksQuery, [projectId]);
    
    if (parseInt(tasksResult.rows[0].task_count) > 0) {
      return res.status(400).json({
        error: 'Cannot delete project with existing tasks',
        code: 'PROJECT_HAS_TASKS'
      });
    }

    // Delete the project (cascade will handle related records)
    const deleteQuery = 'DELETE FROM projects WHERE id = $1 RETURNING id';
    const result = await pool.query(deleteQuery, [projectId]);

    if (result.rows.length === 0) {
      throw new NotFoundError('Project not found');
    }

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Delete project error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to delete project');
  }
});

// @route   POST /api/projects/:id/members
// @desc    Add member to project
// @access  Private
router.post('/:id/members', checkProjectAccess, async (req, res) => {
  try {
    // Only project owner or manager can add members
    if (!['owner', 'manager'].includes(req.project.project_role)) {
      return res.status(403).json({
        error: 'Insufficient permissions to add members',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const projectId = req.params.id;
    const { userId, role = 'member' } = req.body;

    if (!userId) {
      throw new ValidationError('User ID is required');
    }

    const validRoles = ['owner', 'manager', 'member', 'viewer'];
    if (!validRoles.includes(role)) {
      throw new ValidationError('Invalid role');
    }

    // Check if user is already a member
    const existingMemberQuery = 'SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2';
    const existingMember = await pool.query(existingMemberQuery, [projectId, userId]);
    
    if (existingMember.rows.length > 0) {
      throw new ConflictError('User is already a member of this project');
    }

    // Check if user exists
    const userQuery = 'SELECT id, first_name, last_name, email FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [userId]);
    
    if (userResult.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = userResult.rows[0];

    // Add member to project
    const addMemberQuery = `
      INSERT INTO project_members (project_id, user_id, role)
      VALUES ($1, $2, $3)
      RETURNING id, role, added_at
    `;
    
    const result = await pool.query(addMemberQuery, [projectId, userId, role]);
    const member = result.rows[0];

    res.status(201).json({
      success: true,
      message: 'Member added successfully',
      data: {
        member: {
          ...member,
          user: {
            id: user.id,
            firstName: user.first_name,
            lastName: user.last_name,
            email: user.email
          }
        }
      }
    });

  } catch (error) {
    console.error('Add project member error:', error);
    if (error.name === 'ValidationError' || error.name === 'ConflictError' || error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to add member');
  }
});

// @route   DELETE /api/projects/:id/members/:userId
// @desc    Remove member from project
// @access  Private
router.delete('/:id/members/:userId', checkProjectAccess, async (req, res) => {
  try {
    const projectId = req.params.id;
    const { userId: memberUserId } = req.params;
    const currentUserId = req.user.id;

    // Only project owner, manager, or the member themselves can remove members
    const canRemove = req.project.project_role === 'owner' || 
                     req.project.project_role === 'manager' || 
                     memberUserId === currentUserId;

    if (!canRemove) {
      return res.status(403).json({
        error: 'Insufficient permissions to remove member',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Cannot remove project owner
    const memberQuery = 'SELECT role FROM project_members WHERE project_id = $1 AND user_id = $2';
    const memberResult = await pool.query(memberQuery, [projectId, memberUserId]);
    
    if (memberResult.rows.length === 0) {
      throw new NotFoundError('Member not found');
    }

    if (memberResult.rows[0].role === 'owner') {
      throw new ConflictError('Cannot remove project owner');
    }

    // Remove member
    const removeMemberQuery = 'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2';
    await pool.query(removeMemberQuery, [projectId, memberUserId]);

    res.json({
      success: true,
      message: 'Member removed successfully'
    });

  } catch (error) {
    console.error('Remove project member error:', error);
    if (error.name === 'NotFoundError' || error.name === 'ConflictError') {
      throw error;
    }
    throw new Error('Failed to remove member');
  }
});

module.exports = router;