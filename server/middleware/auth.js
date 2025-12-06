const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'TOKEN_MISSING'
    });
  }

  try {
    // Verify the JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists and is active
    const userQuery = `
      SELECT id, email, first_name, last_name, avatar_url, role, status
      FROM users 
      WHERE id = $1 AND status = 'active'
    `;
    const userResult = await pool.query(userQuery, [decoded.userId]);
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        error: 'Invalid token - user not found or inactive',
        code: 'TOKEN_INVALID'
      });
    }

    // Add user info to request object
    req.user = userResult.rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({ 
        error: 'Invalid token',
        code: 'TOKEN_INVALID'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(403).json({ 
        error: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    console.error('Token verification error:', error);
    return res.status(500).json({ 
      error: 'Token verification failed',
      code: 'TOKEN_VERIFICATION_ERROR'
    });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    const userRole = req.user.role;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required: allowedRoles,
        current: userRole
      });
    }
    
    next();
  };
};

const checkProjectAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    const userId = req.user.id;

    // Check if user is a member of the project
    const accessQuery = `
      SELECT p.id, p.name, p.organization_id, pm.role as project_role
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE p.id = $1 AND pm.user_id = $2
    `;
    
    const result = await pool.query(accessQuery, [projectId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(403).json({ 
        error: 'Access denied to this project',
        code: 'PROJECT_ACCESS_DENIED'
      });
    }

    req.project = result.rows[0];
    next();
  } catch (error) {
    console.error('Project access check error:', error);
    res.status(500).json({ 
      error: 'Failed to verify project access',
      code: 'ACCESS_CHECK_ERROR'
    });
  }
};

const checkTaskAccess = async (req, res, next) => {
  try {
    const taskId = req.params.taskId || req.params.id;
    const userId = req.user.id;

    // Check if user has access to the task through their project membership
    const accessQuery = `
      SELECT t.id, t.title, t.project_id, p.name as project_name, pm.role as project_role
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      JOIN project_members pm ON p.id = pm.project_id
      WHERE t.id = $1 AND pm.user_id = $2
    `;
    
    const result = await pool.query(accessQuery, [taskId, userId]);
    
    if (result.rows.length === 0) {
      return res.status(403).json({ 
        error: 'Access denied to this task',
        code: 'TASK_ACCESS_DENIED'
      });
    }

    req.task = result.rows[0];
    next();
  } catch (error) {
    console.error('Task access check error:', error);
    res.status(500).json({ 
      error: 'Failed to verify task access',
      code: 'ACCESS_CHECK_ERROR'
    });
  }
};

module.exports = {
  authenticateToken,
  requireRole,
  checkProjectAccess,
  checkTaskAccess
};