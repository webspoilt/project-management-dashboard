const express = require('express');
const { query, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { checkProjectAccess } = require('../middleware/auth');
const { ValidationError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/analytics/dashboard
// @desc    Get overall dashboard analytics
// @access  Private
router.get('/dashboard', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's projects with basic stats
    const projectsQuery = `
      SELECT 
        p.id, p.name, p.status, p.priority, p.due_date,
        p.created_at, p.updated_at,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks t 
         JOIN task_statuses ts ON t.status_id = ts.id
         WHERE t.project_id = p.id AND ts.name = 'Done') as completed_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.assigned_to = $1) as my_tasks
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      WHERE pm.user_id = $1
      ORDER BY p.updated_at DESC
      LIMIT 10
    `;
    
    const projectsResult = await pool.query(projectsQuery, [userId]);
    const recentProjects = projectsResult.rows.map(project => {
      const progress = project.total_tasks > 0 
        ? Math.round((project.completed_tasks / project.total_tasks) * 100) 
        : 0;
      
      return {
        id: project.id,
        name: project.name,
        status: project.status,
        priority: project.priority,
        dueDate: project.due_date,
        createdAt: project.created_at,
        updatedAt: project.updated_at,
        progress,
        totalTasks: parseInt(project.total_tasks),
        completedTasks: parseInt(project.completed_tasks),
        myTasks: parseInt(project.my_tasks)
      };
    });

    // Get overall statistics
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM project_members WHERE user_id = $1) as total_projects,
        (SELECT COUNT(*) FROM tasks WHERE assigned_to = $1) as assigned_tasks,
        (SELECT COUNT(*) FROM tasks t 
         JOIN task_statuses ts ON t.status_id = ts.id
         WHERE t.assigned_to = $1 AND ts.name = 'Done') as completed_tasks,
        (SELECT COUNT(*) FROM tasks t 
         WHERE t.assigned_to = $1 AND t.due_date < CURRENT_DATE 
         AND NOT EXISTS (SELECT 1 FROM task_statuses ts WHERE ts.id = t.status_id AND ts.name = 'Done')) as overdue_tasks,
        (SELECT COALESCE(SUM(actual_hours), 0) FROM tasks WHERE assigned_to = $1) as total_hours_worked
    `;
    
    const statsResult = await pool.query(statsQuery, [userId]);
    const stats = statsResult.rows[0];

    // Get task status distribution
    const statusDistributionQuery = `
      SELECT 
        ts.name, ts.color, COUNT(t.id) as task_count
      FROM task_statuses ts
      LEFT JOIN tasks t ON ts.id = t.status_id
      WHERE ts.project_id IN (
        SELECT project_id FROM project_members WHERE user_id = $1
      )
      GROUP BY ts.id, ts.name, ts.color
      ORDER BY ts.order_position
    `;
    
    const statusResult = await pool.query(statusDistributionQuery, [userId]);
    const statusDistribution = statusResult.rows.map(row => ({
      status: row.name,
      color: row.color,
      count: parseInt(row.task_count)
    }));

    // Get recent activity
    const activityQuery = `
      SELECT 
        al.id, al.action, al.description, al.created_at,
        p.name as project_name,
        u.first_name || ' ' || u.last_name as user_name
      FROM activity_logs al
      JOIN projects p ON al.project_id = p.id
      JOIN users u ON al.user_id = u.id
      WHERE al.project_id IN (
        SELECT project_id FROM project_members WHERE user_id = $1
      )
      ORDER BY al.created_at DESC
      LIMIT 10
    `;
    
    const activityResult = await pool.query(activityQuery, [userId]);
    const recentActivity = activityResult.rows.map(activity => ({
      id: activity.id,
      action: activity.action,
      description: activity.description,
      projectName: activity.project_name,
      userName: activity.user_name,
      createdAt: activity.created_at
    }));

    res.json({
      success: true,
      data: {
        stats: {
          totalProjects: parseInt(stats.total_projects),
          assignedTasks: parseInt(stats.assigned_tasks),
          completedTasks: parseInt(stats.completed_tasks),
          overdueTasks: parseInt(stats.overdue_tasks),
          totalHoursWorked: parseFloat(stats.total_hours_worked)
        },
        recentProjects,
        statusDistribution,
        recentActivity
      }
    });

  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    throw new Error('Failed to fetch dashboard analytics');
  }
});

// @route   GET /api/analytics/project/:projectId
// @desc    Get project-specific analytics
// @access  Private
router.get('/project/:projectId', checkProjectAccess, async (req, res) => {
  try {
    const projectId = req.params.projectId;

    // Get project overview
    const overviewQuery = `
      SELECT 
        p.id, p.name, p.status, p.priority, p.start_date, p.due_date,
        p.created_at, p.updated_at,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks,
        (SELECT COUNT(*) FROM tasks t 
         JOIN task_statuses ts ON t.status_id = ts.id
         WHERE t.project_id = p.id AND ts.name = 'Done') as completed_tasks,
        (SELECT COUNT(*) FROM project_members WHERE project_id = p.id) as team_size,
        (SELECT COALESCE(SUM(t.actual_hours), 0) FROM tasks t WHERE t.project_id = p.id) as total_hours
      FROM projects p
      WHERE p.id = $1
    `;
    
    const overviewResult = await pool.query(overviewQuery, [projectId]);
    const overview = overviewResult.rows[0];

    const progress = overview.total_tasks > 0 
      ? Math.round((overview.completed_tasks / overview.total_tasks) * 100) 
      : 0;

    // Get task status breakdown
    const statusBreakdownQuery = `
      SELECT 
        ts.id, ts.name, ts.color, ts.order_position,
        COUNT(t.id) as task_count,
        COUNT(t.id) * 100.0 / NULLIF((
          SELECT COUNT(*) FROM tasks t2 WHERE t2.project_id = $1
        ), 0) as percentage
      FROM task_statuses ts
      LEFT JOIN tasks t ON ts.id = t.status_id AND t.project_id = $1
      WHERE ts.project_id = $1
      GROUP BY ts.id, ts.name, ts.color, ts.order_position
      ORDER BY ts.order_position
    `;
    
    const statusResult = await pool.query(statusBreakdownQuery, [projectId]);
    const statusBreakdown = statusResult.rows.map(row => ({
      id: row.id,
      name: row.name,
      color: row.color,
      orderPosition: row.order_position,
      count: parseInt(row.task_count),
      percentage: Math.round(parseFloat(row.percentage) || 0)
    }));

    // Get team member performance
    const teamPerformanceQuery = `
      SELECT 
        u.id, u.first_name, u.last_name, u.avatar_url,
        COUNT(t.id) as assigned_tasks,
        COUNT(CASE WHEN ts.name = 'Done' THEN 1 END) as completed_tasks,
        COALESCE(SUM(t.actual_hours), 0) as total_hours
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      LEFT JOIN tasks t ON t.assigned_to = u.id AND t.project_id = $1
      LEFT JOIN task_statuses ts ON t.status_id = ts.id
      WHERE pm.project_id = $1 AND pm.status = 'active'
      GROUP BY u.id, u.first_name, u.last_name, u.avatar_url
      ORDER BY assigned_tasks DESC
    `;
    
    const teamResult = await pool.query(teamPerformanceQuery, [projectId]);
    const teamPerformance = teamResult.rows.map(member => ({
      id: member.id,
      firstName: member.first_name,
      lastName: member.last_name,
      fullName: `${member.first_name} ${member.last_name}`,
      avatarUrl: member.avatar_url,
      assignedTasks: parseInt(member.assigned_tasks),
      completedTasks: parseInt(member.completed_tasks),
      totalHours: parseFloat(member.total_hours)
    }));

    // Get task priority distribution
    const priorityDistributionQuery = `
      SELECT 
        priority, COUNT(*) as task_count
      FROM tasks
      WHERE project_id = $1
      GROUP BY priority
    `;
    
    const priorityResult = await pool.query(priorityDistributionQuery, [projectId]);
    const priorityDistribution = priorityResult.rows.map(row => ({
      priority: row.priority,
      count: parseInt(row.task_count)
    }));

    // Get weekly activity (last 7 days)
    const weeklyActivityQuery = `
      SELECT 
        DATE_TRUNC('day', created_at) as date,
        COUNT(*) as activities
      FROM activity_logs
      WHERE project_id = $1 
      AND created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY DATE_TRUNC('day', created_at)
      ORDER BY date
    `;
    
    const weeklyResult = await pool.query(weeklyActivityQuery, [projectId]);
    const weeklyActivity = weeklyResult.rows.map(row => ({
      date: row.date.toISOString().split('T')[0],
      activities: parseInt(row.activities)
    }));

    // Calculate days remaining
    const daysRemaining = overview.due_date 
      ? Math.max(0, Math.ceil((new Date(overview.due_date) - new Date()) / (1000 * 60 * 60 * 24)))
      : null;

    res.json({
      success: true,
      data: {
        overview: {
          id: overview.id,
          name: overview.name,
          status: overview.status,
          priority: overview.priority,
          startDate: overview.start_date,
          dueDate: overview.due_date,
          createdAt: overview.created_at,
          updatedAt: overview.updated_at,
          progress,
          totalTasks: parseInt(overview.total_tasks),
          completedTasks: parseInt(overview.completed_tasks),
          teamSize: parseInt(overview.team_size),
          totalHours: parseFloat(overview.total_hours),
          daysRemaining
        },
        statusBreakdown,
        teamPerformance,
        priorityDistribution,
        weeklyActivity
      }
    });

  } catch (error) {
    console.error('Get project analytics error:', error);
    throw new Error('Failed to fetch project analytics');
  }
});

// @route   GET /api/analytics/burndown/:projectId
// @desc    Get burndown chart data for a project
// @access  Private
router.get('/burndown/:projectId', 
  checkProjectAccess,
  query('startDate').optional().isISO8601().withMessage('Start date must be a valid date'),
  query('endDate').optional().isISO8601().withMessage('End date must be a valid date'),
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', errors.array());
      }

      const projectId = req.params.projectId;
      const { startDate, endDate } = req.query;

      // Default to project start date and due date if not provided
      let queryStartDate = startDate;
      let queryEndDate = endDate;

      if (!queryStartDate || !queryEndDate) {
        const projectDatesQuery = `
          SELECT start_date, due_date FROM projects WHERE id = $1
        `;
        const datesResult = await pool.query(projectDatesQuery, [projectId]);
        
        if (datesResult.rows.length > 0) {
          queryStartDate = queryStartDate || datesResult.rows[0].start_date;
          queryEndDate = queryEndDate || datesResult.rows[0].due_date;
        }
      }

      if (!queryStartDate || !queryEndDate) {
        return res.status(400).json({
          error: 'Start date and end date are required',
          code: 'DATES_REQUIRED'
        });
      }

      // Generate date range (daily)
      const dateRange = [];
      const start = new Date(queryStartDate);
      const end = new Date(queryEndDate);
      
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dateRange.push(d.toISOString().split('T')[0]);
      }

      // Get total tasks count
      const totalTasksQuery = 'SELECT COUNT(*) as total FROM tasks WHERE project_id = $1';
      const totalResult = await pool.query(totalTasksQuery, [projectId]);
      const totalTasks = parseInt(totalResult.rows[0].total);

      // Get completed tasks by date
      const completedTasksQuery = `
        SELECT 
          DATE(al.created_at) as completed_date,
          COUNT(DISTINCT al.task_id) as completed_count
        FROM activity_logs al
        WHERE al.project_id = $1 
        AND al.action = 'completed_task'
        AND al.created_at >= $2
        AND al.created_at <= $3
        GROUP BY DATE(al.created_at)
        ORDER BY completed_date
      `;
      
      const completedResult = await pool.query(completedTasksQuery, [
        projectId, 
        queryStartDate, 
        queryEndDate + ' 23:59:59'
      ]);

      // Calculate burndown data
      const burndownData = [];
      let cumulativeCompleted = 0;
      
      for (const date of dateRange) {
        // Find completed tasks for this date
        const completedOnDate = completedResult.rows.find(row => 
          row.completed_date.toISOString().split('T')[0] === date
        );
        
        if (completedOnDate) {
          cumulativeCompleted += parseInt(completedOnDate.completed_count);
        }
        
        const remainingTasks = totalTasks - cumulativeCompleted;
        const idealRemaining = totalTasks - Math.round((totalTasks / (dateRange.length - 1)) * dateRange.indexOf(date));
        
        burndownData.push({
          date,
          remainingTasks: Math.max(0, remainingTasks),
          idealRemaining: Math.max(0, idealRemaining)
        });
      }

      res.json({
        success: true,
        data: {
          projectId,
          startDate: queryStartDate,
          endDate: queryEndDate,
          totalTasks,
          burndownData
        }
      });

    } catch (error) {
      console.error('Get burndown chart error:', error);
      if (error.name === 'ValidationError') {
        throw error;
      }
      throw new Error('Failed to generate burndown chart');
    }
  }
);

// @route   GET /api/analytics/productivity
// @desc    Get user productivity analytics
// @access  Private
router.get('/productivity', async (req, res) => {
  try {
    const userId = req.user.id;
    const { timeframe = '30' } = req.query; // days

    // Get productivity data for the last N days
    const daysBack = parseInt(timeframe);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    // Get tasks completed over time
    const tasksCompletedQuery = `
      SELECT 
        DATE(al.created_at) as date,
        COUNT(*) as tasks_completed
      FROM activity_logs al
      WHERE al.user_id = $1 
      AND al.action = 'completed_task'
      AND al.created_at >= $2
      GROUP BY DATE(al.created_at)
      ORDER BY date
    `;
    
    const tasksResult = await pool.query(tasksCompletedQuery, [userId, startDate]);

    // Get hours worked over time
    const hoursWorkedQuery = `
      SELECT 
        DATE(te.start_time) as date,
        SUM(te.duration_minutes) / 60.0 as hours_worked
      FROM time_entries te
      WHERE te.user_id = $1 
      AND te.start_time >= $2
      AND te.end_time IS NOT NULL
      GROUP BY DATE(te.start_time)
      ORDER BY date
    `;
    
    const hoursResult = await pool.query(hoursWorkedQuery, [userId, startDate]);

    // Get current week's productivity
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    const currentWeekQuery = `
      SELECT 
        COUNT(CASE WHEN al.action = 'completed_task' THEN 1 END) as tasks_completed,
        COALESCE(SUM(te.duration_minutes) / 60.0, 0) as hours_worked
      FROM activity_logs al
      LEFT JOIN time_entries te ON te.user_id = al.user_id 
        AND DATE(te.start_time) = DATE(al.created_at)
      WHERE al.user_id = $1 
      AND al.created_at >= $2
    `;
    
    const currentWeekResult = await pool.query(currentWeekQuery, [userId, currentWeekStart]);
    const currentWeek = currentWeekResult.rows[0];

    // Get top performing projects
    const topProjectsQuery = `
      SELECT 
        p.id, p.name,
        COUNT(CASE WHEN al.action = 'completed_task' THEN 1 END) as tasks_completed,
        COALESCE(SUM(t.actual_hours), 0) as total_hours
      FROM projects p
      JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN tasks t ON t.project_id = p.id AND t.assigned_to = $1
      LEFT JOIN activity_logs al ON al.project_id = p.id AND al.user_id = $1 AND al.action = 'completed_task'
      WHERE pm.user_id = $1
      GROUP BY p.id, p.name
      HAVING COUNT(CASE WHEN al.action = 'completed_task' THEN 1 END) > 0
      ORDER BY tasks_completed DESC
      LIMIT 5
    `;
    
    const topProjectsResult = await pool.query(topProjectsQuery, [userId]);
    const topProjects = topProjectsResult.rows.map(project => ({
      id: project.id,
      name: project.name,
      tasksCompleted: parseInt(project.tasks_completed),
      totalHours: parseFloat(project.total_hours)
    }));

    // Generate daily data for chart
    const dailyData = [];
    for (let d = new Date(startDate); d <= new Date(); d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      
      const tasksData = tasksResult.rows.find(row => 
        row.date.toISOString().split('T')[0] === dateStr
      );
      
      const hoursData = hoursResult.rows.find(row => 
        row.date.toISOString().split('T')[0] === dateStr
      );
      
      dailyData.push({
        date: dateStr,
        tasksCompleted: parseInt(tasksData?.tasks_completed || 0),
        hoursWorked: parseFloat(hoursData?.hours_worked || 0)
      });
    }

    res.json({
      success: true,
      data: {
        timeframe: daysBack,
        dailyData,
        currentWeek: {
          tasksCompleted: parseInt(currentWeek.tasks_completed),
          hoursWorked: parseFloat(currentWeek.hours_worked)
        },
        topProjects
      }
    });

  } catch (error) {
    console.error('Get productivity analytics error:', error);
    throw new Error('Failed to fetch productivity analytics');
  }
});

// @route   GET /api/analytics/time-tracking
// @desc    Get time tracking analytics
// @access  Private
router.get('/time-tracking', async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate } = req.query;

    // Default to last 30 days if no date range provided
    const defaultStartDate = new Date();
    defaultStartDate.setDate(defaultStartDate.getDate() - 30);
    
    const queryStartDate = startDate || defaultStartDate.toISOString().split('T')[0];
    const queryEndDate = endDate || new Date().toISOString().split('T')[0];

    // Get time entries
    const timeEntriesQuery = `
      SELECT 
        te.id, te.description, te.start_time, te.end_time, te.duration_minutes,
        t.title as task_title,
        p.name as project_name
      FROM time_entries te
      JOIN tasks t ON te.task_id = t.id
      JOIN projects p ON t.project_id = p.id
      WHERE te.user_id = $1
      AND DATE(te.start_time) >= $2
      AND DATE(te.start_time) <= $3
      AND te.end_time IS NOT NULL
      ORDER BY te.start_time DESC
    `;
    
    const entriesResult = await pool.query(timeEntriesQuery, [userId, queryStartDate, queryEndDate]);
    const timeEntries = entriesResult.rows.map(entry => ({
      id: entry.id,
      description: entry.description,
      startTime: entry.start_time,
      endTime: entry.end_time,
      durationMinutes: parseInt(entry.duration_minutes),
      taskTitle: entry.task_title,
      projectName: entry.project_name
    }));

    // Get time by project
    const timeByProjectQuery = `
      SELECT 
        p.id, p.name,
        COALESCE(SUM(te.duration_minutes), 0) as total_minutes,
        COUNT(te.id) as entry_count
      FROM projects p
      JOIN tasks t ON t.project_id = p.id
      LEFT JOIN time_entries te ON te.task_id = t.id 
        AND te.user_id = $1
        AND DATE(te.start_time) >= $2
        AND DATE(te.start_time) <= $3
        AND te.end_time IS NOT NULL
      WHERE EXISTS (
        SELECT 1 FROM project_members pm 
        WHERE pm.project_id = p.id AND pm.user_id = $1
      )
      GROUP BY p.id, p.name
      HAVING SUM(te.duration_minutes) > 0
      ORDER BY total_minutes DESC
    `;
    
    const projectTimeResult = await pool.query(timeByProjectQuery, [userId, queryStartDate, queryEndDate]);
    const timeByProject = projectTimeResult.rows.map(project => ({
      id: project.id,
      name: project.name,
      totalMinutes: parseInt(project.total_minutes),
      totalHours: Math.round((parseInt(project.total_minutes) / 60) * 100) / 100,
      entryCount: parseInt(project.entry_count)
    }));

    // Calculate totals
    const totalMinutes = timeEntries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
    const totalHours = Math.round((totalMinutes / 60) * 100) / 100;
    const averageSessionLength = timeEntries.length > 0 
      ? Math.round((totalMinutes / timeEntries.length) * 100) / 100 
      : 0;

    res.json({
      success: true,
      data: {
        dateRange: {
          startDate: queryStartDate,
          endDate: queryEndDate
        },
        summary: {
          totalEntries: timeEntries.length,
          totalMinutes,
          totalHours,
          averageSessionLength
        },
        timeEntries,
        timeByProject
      }
    });

  } catch (error) {
    console.error('Get time tracking analytics error:', error);
    throw new Error('Failed to fetch time tracking analytics');
  }
});

module.exports = router;