-- Project Management Dashboard Database Initialization
-- This script sets up the database with initial data for development

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Run the main schema
\i schema.sql

-- Insert sample data for development

-- Sample organization
INSERT INTO organizations (id, name, description, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000001', 'Acme Corporation', 'A sample organization for demonstration purposes', NOW(), NOW());

-- Sample users
INSERT INTO users (id, email, password_hash, first_name, last_name, role, status, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000001', 'admin@acme.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewlBPj8YL8vHM4x6', 'Admin', 'User', 'admin', 'active', NOW(), NOW()),
('00000000-0000-0000-0000-000000000002', 'manager@acme.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewlBPj8YL8vHM4x6', 'Manager', 'User', 'manager', 'active', NOW(), NOW()),
('00000000-0000-0000-0000-000000000003', 'member@acme.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewlBPj8YL8vHM4x6', 'Member', 'User', 'member', 'active', NOW(), NOW());

-- Add users to organization
INSERT INTO organization_members (organization_id, user_id, role, status, joined_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'owner', 'active', NOW()),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'admin', 'active', NOW()),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'member', 'active', NOW());

-- Sample projects
INSERT INTO projects (id, organization_id, name, description, status, priority, start_date, due_date, created_by, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Website Redesign', 'Complete redesign of the company website', 'active', 'high', '2024-01-01', '2024-03-31', '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Mobile App Development', 'Develop a mobile application for iOS and Android', 'active', 'urgent', '2024-02-01', '2024-06-30', '00000000-0000-0000-0000-000000000002', NOW(), NOW()),
('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Marketing Campaign Q1', 'Q1 marketing campaign for product launch', 'active', 'medium', '2024-01-15', '2024-03-31', '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- Add project members
INSERT INTO project_members (project_id, user_id, role, added_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'owner', NOW()),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'manager', NOW()),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'member', NOW()),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'owner', NOW()),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003', 'member', NOW()),
('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'owner', NOW()),
('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 'manager', NOW());

-- Sample tasks (these will be created automatically with the trigger, but let's add some specific ones)
-- Website Redesign Project Tasks
INSERT INTO tasks (id, project_id, status_id, title, description, priority, assigned_to, created_by, due_date, position, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000001' AND name = 'To Do'), 'Design Homepage', 'Create wireframes and mockups for the new homepage', 'high', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '2024-02-15', 1, NOW(), NOW()),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000001' AND name = 'In Progress'), 'Implement Navigation', 'Develop responsive navigation menu', 'medium', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '2024-02-20', 1, NOW(), NOW()),
('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000001' AND name = 'Review'), 'User Testing', 'Conduct usability testing with focus groups', 'high', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '2024-02-25', 1, NOW(), NOW()),
('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000001' AND name = 'Done'), 'Project Setup', 'Set up development environment and version control', 'low', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '2024-01-15', 1, NOW(), NOW());

-- Mobile App Development Project Tasks
INSERT INTO tasks (id, project_id, status_id, title, description, priority, assigned_to, created_by, due_date, position, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000002' AND name = 'To Do'), 'App Architecture Design', 'Design the overall application architecture and technology stack', 'urgent', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', '2024-02-10', 1, NOW(), NOW()),
('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000002', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000002' AND name = 'In Progress'), 'User Authentication', 'Implement user login and registration functionality', 'high', '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '2024-02-28', 1, NOW(), NOW());

-- Marketing Campaign Project Tasks
INSERT INTO tasks (id, project_id, status_id, title, description, priority, assigned_to, created_by, due_date, position, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000003', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000003' AND name = 'To Do'), 'Market Research', 'Conduct market research and competitor analysis', 'medium', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '2024-02-05', 1, NOW(), NOW()),
('00000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000003', (SELECT id FROM task_statuses WHERE project_id = '00000000-0000-0000-0000-000000000003' AND name = 'In Progress'), 'Content Creation', 'Create marketing content and promotional materials', 'high', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '2024-02-20', 1, NOW(), NOW());

-- Sample comments
INSERT INTO task_comments (task_id, user_id, content, created_at, updated_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Great start on the homepage design! Let''s schedule a review meeting.', NOW(), NOW()),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Navigation is looking good. Consider adding a mobile hamburger menu.', NOW(), NOW()),
('00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000002', 'Authentication flow is complete. Ready for testing.', NOW(), NOW());

-- Sample activity logs
INSERT INTO activity_logs (project_id, task_id, user_id, action, description, created_at) VALUES
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'created_task', 'Created task: Design Homepage', NOW() - INTERVAL '3 days'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'created_task', 'Created task: Implement Navigation', NOW() - INTERVAL '2 days'),
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'completed_task', 'Completed task: Project Setup', NOW() - INTERVAL '5 days'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', 'created_task', 'Created task: App Architecture Design', NOW() - INTERVAL '1 day'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000003', 'created_task', 'Created task: User Authentication', NOW() - INTERVAL '1 day');

-- Sample notifications
INSERT INTO notifications (user_id, title, message, type, created_at) VALUES
('00000000-0000-0000-0000-000000000001', 'Welcome to Project Dashboard!', 'Your account has been created successfully. Get started by exploring your projects.', 'account_created', NOW()),
('00000000-0000-0000-0000-000000000001', 'New Task Assigned', 'You have been assigned to task "Design Homepage" in Website Redesign project.', 'task_assigned', NOW() - INTERVAL '2 hours'),
('00000000-0000-0000-0000-000000000002', 'Project Update Required', 'The "Website Redesign" project needs your attention. Several tasks are pending review.', 'project_update', NOW() - INTERVAL '1 hour'),
('00000000-0000-0000-0000-000000000003', 'Task Completed', 'Task "Project Setup" has been completed by Admin User.', 'task_completed', NOW() - INTERVAL '3 hours');

-- Create indexes for better performance (already done in schema, but good to have for reference)
-- Additional sample data queries for testing

-- Update sequence counters to avoid conflicts
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('organizations_id_seq', (SELECT MAX(id) FROM organizations));
SELECT setval('projects_id_seq', (SELECT MAX(id) FROM projects));
SELECT setval('tasks_id_seq', (SELECT MAX(id) FROM tasks));

-- Print initialization summary
SELECT 'Database initialized successfully!' as status;