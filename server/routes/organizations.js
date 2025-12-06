const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { requireRole } = require('../middleware/auth');
const { ValidationError, NotFoundError, ConflictError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/organizations
// @desc    Get user's organizations
// @access  Private
router.get('/', async (req, res) => {
  try {
    const organizationsQuery = `
      SELECT 
        o.id, o.name, o.description, o.logo_url, o.created_at, o.updated_at,
        om.role as user_role, om.status as membership_status,
        (SELECT COUNT(*) FROM projects p WHERE p.organization_id = o.id) as project_count,
        (SELECT COUNT(*) FROM organization_members om2 WHERE om2.organization_id = o.id AND om2.status = 'active') as member_count
      FROM organizations o
      JOIN organization_members om ON o.id = om.organization_id
      WHERE om.user_id = $1 AND om.status = 'active'
      ORDER BY o.created_at DESC
    `;
    
    const result = await pool.query(organizationsQuery, [req.user.id]);

    const organizations = result.rows.map(org => ({
      id: org.id,
      name: org.name,
      description: org.description,
      logoUrl: org.logo_url,
      createdAt: org.created_at,
      updatedAt: org.updated_at,
      userRole: org.user_role,
      membershipStatus: org.membership_status,
      projectCount: org.project_count,
      memberCount: org.member_count
    }));

    res.json({
      success: true,
      data: { organizations }
    });

  } catch (error) {
    console.error('Get organizations error:', error);
    throw new Error('Failed to fetch organizations');
  }
});

// @route   GET /api/organizations/:id
// @desc    Get single organization with details
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user is a member of the organization
    const membershipQuery = `
      SELECT role, status FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const membershipResult = await pool.query(membershipQuery, [id, req.user.id]);
    
    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    const userRole = membershipResult.rows[0].role;

    // Get organization details
    const orgQuery = `
      SELECT id, name, description, logo_url, created_at, updated_at
      FROM organizations 
      WHERE id = $1
    `;
    
    const orgResult = await pool.query(orgQuery, [id]);
    
    if (orgResult.rows.length === 0) {
      throw new NotFoundError('Organization not found');
    }

    const organization = orgResult.rows[0];

    // Get organization members (limited info for non-admins)
    let membersQuery;
    if (['owner', 'admin'].includes(userRole)) {
      membersQuery = `
        SELECT 
          u.id, u.first_name, u.last_name, u.email, u.avatar_url, u.status,
          om.role, om.joined_at, om.invited_at
        FROM organization_members om
        JOIN users u ON om.user_id = u.id
        WHERE om.organization_id = $1
        ORDER BY om.joined_at DESC
      `;
    } else {
      // Regular members can only see active members
      membersQuery = `
        SELECT 
          u.id, u.first_name, u.last_name, u.avatar_url,
          om.role
        FROM organization_members om
        JOIN users u ON om.user_id = u.id
        WHERE om.organization_id = $1 AND om.status = 'active'
        ORDER BY om.joined_at DESC
      `;
    }
    
    const membersResult = await pool.query(membersQuery, [id]);
    const members = membersResult.rows.map(member => ({
      id: member.id,
      firstName: member.first_name,
      lastName: member.last_name,
      fullName: `${member.first_name} ${member.last_name}`,
      email: member.email,
      avatarUrl: member.avatar_url,
      role: member.role,
      status: member.status,
      joinedAt: member.joined_at,
      invitedAt: member.invited_at
    }));

    // Get organization statistics
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM projects WHERE organization_id = $1) as total_projects,
        (SELECT COUNT(*) FROM tasks t 
         JOIN projects p ON t.project_id = p.id 
         WHERE p.organization_id = $1) as total_tasks,
        (SELECT COUNT(*) FROM tasks t 
         JOIN projects p ON t.project_id = p.id 
         JOIN task_statuses ts ON t.status_id = ts.id
         WHERE p.organization_id = $1 AND ts.name = 'Done') as completed_tasks
    `;
    
    const statsResult = await pool.query(statsQuery, [id]);
    const stats = statsResult.rows[0];

    res.json({
      success: true,
      data: {
        organization: {
          id: organization.id,
          name: organization.name,
          description: organization.description,
          logoUrl: organization.logo_url,
          createdAt: organization.created_at,
          updatedAt: organization.updated_at
        },
        userRole,
        members,
        stats: {
          totalProjects: parseInt(stats.total_projects),
          totalTasks: parseInt(stats.total_tasks),
          completedTasks: parseInt(stats.completed_tasks)
        }
      }
    });

  } catch (error) {
    console.error('Get organization error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to fetch organization');
  }
});

// @route   POST /api/organizations
// @desc    Create a new organization
// @access  Private
router.post('/',
  body('name').trim().isLength({ min: 2, max: 255 }).withMessage('Organization name must be between 2 and 255 characters'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const { name, description } = req.body;

      // Create organization
      const insertOrgQuery = `
        INSERT INTO organizations (name, description)
        VALUES ($1, $2)
        RETURNING id, name, description, created_at
      `;
      
      const orgResult = await pool.query(insertOrgQuery, [name, description]);
      const organization = orgResult.rows[0];

      // Add creator as organization owner
      const addOwnerQuery = `
        INSERT INTO organization_members (organization_id, user_id, role, status, joined_at)
        VALUES ($1, $2, 'owner', 'active', NOW())
      `;
      
      await pool.query(addOwnerQuery, [organization.id, req.user.id]);

      res.status(201).json({
        success: true,
        message: 'Organization created successfully',
        data: { organization }
      });

    } catch (error) {
      console.error('Create organization error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to create organization');
    }
  }
);

// @route   PUT /api/organizations/:id
// @desc    Update organization
// @access  Private (Owner/Admin only)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, logoUrl } = req.body;

    // Check if user is owner or admin
    const roleQuery = `
      SELECT role FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const roleResult = await pool.query(roleQuery, [id, req.user.id]);
    
    if (roleResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    if (!['owner', 'admin'].includes(roleResult.rows[0].role)) {
      return res.status(403).json({
        error: 'Insufficient permissions to update organization',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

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
    if (logoUrl !== undefined) {
      updateFields.push(`logo_url = $${paramIndex}`);
      updateValues.push(logoUrl);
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
      UPDATE organizations 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, name, description, logo_url, updated_at
    `;

    const result = await pool.query(updateQuery, updateValues);
    const updatedOrg = result.rows[0];

    res.json({
      success: true,
      message: 'Organization updated successfully',
      data: { organization: updatedOrg }
    });

  } catch (error) {
    console.error('Update organization error:', error);
    throw new Error('Failed to update organization');
  }
});

// @route   POST /api/organizations/:id/members
// @desc    Invite user to organization
// @access  Private (Owner/Admin only)
router.post('/:id/members', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, role = 'member' } = req.body;

    // Check permissions
    const roleQuery = `
      SELECT role FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const roleResult = await pool.query(roleQuery, [id, req.user.id]);
    
    if (roleResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    if (!['owner', 'admin'].includes(roleResult.rows[0].role)) {
      return res.status(403).json({
        error: 'Insufficient permissions to invite members',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    const validRoles = ['owner', 'admin', 'member'];
    if (!validRoles.includes(role)) {
      throw new ValidationError('Invalid role');
    }

    // Find user by email
    const userQuery = 'SELECT id, first_name, last_name, email, status FROM users WHERE email = $1';
    const userResult = await pool.query(userQuery, [email]);
    
    if (userResult.rows.length === 0) {
      throw new NotFoundError('User not found. They need to register first.');
    }

    const user = userResult.rows[0];

    if (user.status !== 'active') {
      throw new ConflictError('Cannot invite inactive user');
    }

    // Check if user is already a member
    const existingMemberQuery = `
      SELECT status FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2
    `;
    
    const existingMember = await pool.query(existingMemberQuery, [id, user.id]);
    
    if (existingMember.rows.length > 0) {
      if (existingMember.rows[0].status === 'active') {
        throw new ConflictError('User is already a member of this organization');
      } else {
        // Reactivate membership
        const reactivateQuery = `
          UPDATE organization_members 
          SET status = 'active', role = $1, joined_at = NOW()
          WHERE organization_id = $2 AND user_id = $3
        `;
        await pool.query(reactivateQuery, [role, id, user.id]);
      }
    } else {
      // Add new member
      const addMemberQuery = `
        INSERT INTO organization_members (organization_id, user_id, role, status, invited_at, joined_at)
        VALUES ($1, $2, $3, 'active', NOW(), NOW())
      `;
      await pool.query(addMemberQuery, [id, user.id, role]);
    }

    res.json({
      success: true,
      message: 'User invited to organization successfully',
      data: {
        member: {
          user: {
            id: user.id,
            firstName: user.first_name,
            lastName: user.last_name,
            email: user.email
          },
          role: role
        }
      }
    });

  } catch (error) {
    console.error('Invite organization member error:', error);
    if (error.name === 'ValidationError' || error.name === 'NotFoundError' || error.name === 'ConflictError') {
      throw error;
    }
    throw new Error('Failed to invite member');
  }
});

// @route   PUT /api/organizations/:id/members/:userId
// @desc    Update member role
// @access  Private (Owner/Admin only)
router.put('/:id/members/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;
    const { role } = req.body;

    // Check permissions
    const roleQuery = `
      SELECT role FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const roleResult = await pool.query(roleQuery, [id, req.user.id]);
    
    if (roleResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    const currentUserRole = roleResult.rows[0].role;

    // Only owner can change roles, and cannot change own role
    if (currentUserRole !== 'owner') {
      return res.status(403).json({
        error: 'Only organization owner can change member roles',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        error: 'Cannot change your own role',
        code: 'CANNOT_CHANGE_OWN_ROLE'
      });
    }

    const validRoles = ['owner', 'admin', 'member'];
    if (!validRoles.includes(role)) {
      throw new ValidationError('Invalid role');
    }

    // Update member role
    const updateRoleQuery = `
      UPDATE organization_members 
      SET role = $1
      WHERE organization_id = $2 AND user_id = $3
      RETURNING role
    `;
    
    const result = await pool.query(updateRoleQuery, [role, id, userId]);
    
    if (result.rows.length === 0) {
      throw new NotFoundError('Member not found');
    }

    res.json({
      success: true,
      message: 'Member role updated successfully',
      data: { role: result.rows[0].role }
    });

  } catch (error) {
    console.error('Update member role error:', error);
    if (error.name === 'ValidationError' || error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to update member role');
  }
});

// @route   DELETE /api/organizations/:id/members/:userId
// @desc    Remove member from organization
// @access  Private
router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;

    // Check if user is member and get their role
    const memberQuery = `
      SELECT role, status FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2
    `;
    
    const memberResult = await pool.query(memberQuery, [id, userId]);
    
    if (memberResult.rows.length === 0) {
      throw new NotFoundError('Member not found');
    }

    const member = memberResult.rows[0];
    const currentUserRole = member.role;

    // Check permissions
    const currentUserMemberQuery = `
      SELECT role FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const currentUserMemberResult = await pool.query(currentUserMemberQuery, [id, req.user.id]);
    
    if (currentUserMemberResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    const currentUserRole = currentUserMemberResult.rows[0].role;

    // Determine if current user can remove this member
    const canRemove = userId === req.user.id || // Users can remove themselves
                     currentUserRole === 'owner' || // Owner can remove anyone
                     (currentUserRole === 'admin' && !['owner', 'admin'].includes(currentUserRole)); // Admin can remove non-admins

    if (!canRemove) {
      return res.status(403).json({
        error: 'Insufficient permissions to remove this member',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Cannot remove the last owner
    if (currentUserRole === 'member' && member.role === 'owner') {
      // Check if this is the only owner
      const ownerCountQuery = `
        SELECT COUNT(*) as owner_count
        FROM organization_members 
        WHERE organization_id = $1 AND role = 'owner' AND status = 'active'
      `;
      
      const ownerCountResult = await pool.query(ownerCountQuery, [id]);
      
      if (parseInt(ownerCountResult.rows[0].owner_count) === 1) {
        return res.status(400).json({
          error: 'Cannot remove the last organization owner',
          code: 'CANNOT_REMOVE_LAST_OWNER'
        });
      }
    }

    // Remove member
    const removeMemberQuery = `
      DELETE FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2
    `;
    
    await pool.query(removeMemberQuery, [id, userId]);

    res.json({
      success: true,
      message: 'Member removed successfully'
    });

  } catch (error) {
    console.error('Remove organization member error:', error);
    if (error.name === 'NotFoundError') {
      throw error;
    }
    throw new Error('Failed to remove member');
  }
});

// @route   DELETE /api/organizations/:id
// @desc    Delete organization
// @access  Private (Owner only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user is the owner
    const ownerQuery = `
      SELECT role FROM organization_members 
      WHERE organization_id = $1 AND user_id = $2 AND status = 'active'
    `;
    
    const ownerResult = await pool.query(ownerQuery, [id, req.user.id]);
    
    if (ownerResult.rows.length === 0) {
      return res.status(403).json({
        error: 'Access denied to this organization',
        code: 'ACCESS_DENIED'
      });
    }

    if (ownerResult.rows[0].role !== 'owner') {
      return res.status(403).json({
        error: 'Only organization owner can delete organization',
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Check if organization has projects
    const projectsQuery = 'SELECT COUNT(*) as project_count FROM projects WHERE organization_id = $1';
    const projectsResult = await pool.query(projectsQuery, [id]);
    
    if (parseInt(projectsResult.rows[0].project_count) > 0) {
      return res.status(400).json({
        error: 'Cannot delete organization with existing projects',
        code: 'ORGANIZATION_HAS_PROJECTS'
      });
    }

    // Delete organization (cascade will handle members)
    const deleteQuery = 'DELETE FROM organizations WHERE id = $1';
    await pool.query(deleteQuery, [id]);

    res.json({
      success: true,
      message: 'Organization deleted successfully'
    });

  } catch (error) {
    console.error('Delete organization error:', error);
    throw new Error('Failed to delete organization');
  }
});

module.exports = router;