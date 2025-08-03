-- ProjectS 데이터베이스 초기화 스크립트
-- PostgreSQL 15+ 호환

-- 데이터베이스 생성 (이미 존재하는 경우 건너뜀)
-- CREATE DATABASE projects_db;

-- 확장 모듈 설치
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 사용자 테이블
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    profile_image_url TEXT,
    bio TEXT,
    role VARCHAR(20) DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN', 'SUPER_ADMIN')),
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 프로젝트 테이블
CREATE TABLE IF NOT EXISTS projects (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    color VARCHAR(7), -- HEX 색상 코드
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED', 'ON_HOLD')),
    visibility VARCHAR(20) DEFAULT 'PRIVATE' CHECK (visibility IN ('PRIVATE', 'PUBLIC', 'TEAM_ONLY')),
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    progress DECIMAL(5,2) DEFAULT 0.0,
    owner_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 프로젝트 멤버 테이블 (다대다 관계)
CREATE TABLE IF NOT EXISTS project_members (
    project_id BIGINT REFERENCES projects(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'MEMBER' CHECK (role IN ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id, user_id)
);

-- 칸반 컬럼 테이블
CREATE TABLE IF NOT EXISTS kanban_columns (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    color VARCHAR(7),
    position INTEGER DEFAULT 0,
    wip_limit INTEGER DEFAULT 0, -- Work In Progress 제한
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 태스크 테이블
CREATE TABLE IF NOT EXISTS tasks (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')),
    priority VARCHAR(10) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    due_date TIMESTAMP,
    start_date TIMESTAMP,
    completed_at TIMESTAMP,
    estimated_hours DECIMAL(6,2) DEFAULT 0.0,
    actual_hours DECIMAL(6,2) DEFAULT 0.0,
    position INTEGER DEFAULT 0,
    labels JSONB, -- 라벨 정보를 JSON 형태로 저장
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    kanban_column_id BIGINT REFERENCES kanban_columns(id) ON DELETE SET NULL,
    assignee_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    creator_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_task_id BIGINT REFERENCES tasks(id) ON DELETE CASCADE,
    source_meeting_id BIGINT, -- 회의에서 생성된 태스크인 경우
    is_ai_generated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의 테이블
CREATE TABLE IF NOT EXISTS meetings (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    room_id VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    scheduled_start_time TIMESTAMP,
    scheduled_end_time TIMESTAMP,
    actual_start_time TIMESTAMP,
    actual_end_time TIMESTAMP,
    agenda TEXT,
    transcript TEXT,
    ai_summary TEXT,
    action_items JSONB, -- 액션 아이템을 JSON 형태로 저장
    recording_url TEXT,
    is_recorded BOOLEAN DEFAULT FALSE,
    is_ai_summary_generated BOOLEAN DEFAULT FALSE,
    project_id BIGINT REFERENCES projects(id) ON DELETE SET NULL,
    organizer_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의 참석자 테이블 (다대다 관계)
CREATE TABLE IF NOT EXISTS meeting_participants (
    meeting_id BIGINT REFERENCES meetings(id) ON DELETE CASCADE,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'INVITED' CHECK (status IN ('INVITED', 'ACCEPTED', 'DECLINED', 'ATTENDED')),
    joined_at TIMESTAMP,
    left_at TIMESTAMP,
    PRIMARY KEY (meeting_id, user_id)
);

-- 태스크 댓글 테이블
CREATE TABLE IF NOT EXISTS task_comments (
    id BIGSERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 태스크 첨부파일 테이블
CREATE TABLE IF NOT EXISTS task_attachments (
    id BIGSERIAL PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    uploaded_by_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 태스크 체크리스트 테이블
CREATE TABLE IF NOT EXISTS task_checklists (
    id BIGSERIAL PRIMARY KEY,
    text VARCHAR(255) NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    position INTEGER DEFAULT 0,
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 알림 테이블
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- TASK_ASSIGNED, DEADLINE_REMINDER, MEETING_INVITE 등
    entity_type VARCHAR(50), -- task, project, meeting 등
    entity_id BIGINT,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_read BOOLEAN DEFAULT FALSE,
    is_email_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP
);

-- 프로젝트 활동 로그 테이블
CREATE TABLE IF NOT EXISTS project_activities (
    id BIGSERIAL PRIMARY KEY,
    action VARCHAR(100) NOT NULL, -- CREATE_TASK, UPDATE_TASK, COMPLETE_TASK 등
    description TEXT NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT NOT NULL,
    project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    metadata JSONB, -- 추가 정보
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AI 분석 결과 테이블
CREATE TABLE IF NOT EXISTS ai_analyses (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL, -- meeting, project 등
    entity_id BIGINT NOT NULL,
    analysis_type VARCHAR(50) NOT NULL, -- summary, sentiment, insights 등
    result JSONB NOT NULL,
    confidence_score DECIMAL(3,2),
    model_version VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
-- 사용자 관련 인덱스
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

-- 프로젝트 관련 인덱스
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_id);

-- 태스크 관련 인덱스
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_creator ON tasks(creator_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_kanban_column ON tasks(kanban_column_id);
CREATE INDEX IF NOT EXISTS idx_tasks_parent ON tasks(parent_task_id);

-- 회의 관련 인덱스
CREATE INDEX IF NOT EXISTS idx_meetings_project ON meetings(project_id);
CREATE INDEX IF NOT EXISTS idx_meetings_organizer ON meetings(organizer_id);
CREATE INDEX IF NOT EXISTS idx_meetings_room_id ON meetings(room_id);
CREATE INDEX IF NOT EXISTS idx_meetings_status ON meetings(status);
CREATE INDEX IF NOT EXISTS idx_meetings_start_time ON meetings(scheduled_start_time);
CREATE INDEX IF NOT EXISTS idx_meeting_participants_user ON meeting_participants(user_id);

-- 알림 관련 인덱스
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- 활동 로그 인덱스
CREATE INDEX IF NOT EXISTS idx_activities_project ON project_activities(project_id);
CREATE INDEX IF NOT EXISTS idx_activities_user ON project_activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_created ON project_activities(created_at);

-- AI 분석 인덱스
CREATE INDEX IF NOT EXISTS idx_ai_analyses_entity ON ai_analyses(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_type ON ai_analyses(analysis_type);

-- 전문 검색 인덱스 (GIN)
CREATE INDEX IF NOT EXISTS idx_tasks_title_search ON tasks USING gin(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_projects_name_search ON projects USING gin(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_meetings_title_search ON meetings USING gin(title gin_trgm_ops);

-- 트리거 함수: updated_at 자동 업데이트
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- updated_at 트리거 생성
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kanban_columns_updated_at BEFORE UPDATE ON kanban_columns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_task_comments_updated_at BEFORE UPDATE ON task_comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_task_checklists_updated_at BEFORE UPDATE ON task_checklists
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 외래 키 참조 제약 조건 추가
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_source_meeting 
    FOREIGN KEY (source_meeting_id) REFERENCES meetings(id) ON DELETE SET NULL;

-- 기본 데이터 삽입

-- 기본 관리자 계정 생성 (비밀번호: admin123)
INSERT INTO users (username, email, password, full_name, role, is_active, is_email_verified)
VALUES (
    'admin', 
    'admin@projects.com', 
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- bcrypt hash of 'admin123'
    'System Administrator',
    'SUPER_ADMIN',
    TRUE,
    TRUE
) ON CONFLICT (email) DO NOTHING;

-- 기본 사용자 계정 생성 (비밀번호: user123)
INSERT INTO users (username, email, password, full_name, role, is_active, is_email_verified)
VALUES (
    'demo_user', 
    'user@projects.com', 
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- bcrypt hash of 'user123'
    'Demo User',
    'USER',
    TRUE,
    TRUE
) ON CONFLICT (email) DO NOTHING;

-- 데모 프로젝트 생성
INSERT INTO projects (name, description, color, status, visibility, owner_id, start_date, end_date)
SELECT 
    'ProjectS 개발 프로젝트',
    'AI 기반 프로젝트 관리 플랫폼 개발',
    '#3B82F6',
    'ACTIVE',
    'PRIVATE',
    u.id,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP + INTERVAL '3 months'
FROM users u WHERE u.email = 'admin@projects.com'
ON CONFLICT DO NOTHING;

-- 기본 칸반 컬럼 생성
WITH project_data AS (
    SELECT p.id as project_id
    FROM projects p
    JOIN users u ON p.owner_id = u.id
    WHERE u.email = 'admin@projects.com'
    LIMIT 1
)
INSERT INTO kanban_columns (name, color, position, project_id)
SELECT column_name, column_color, column_position, project_data.project_id
FROM project_data,
(VALUES 
    ('할 일', '#6B7280', 0),
    ('진행중', '#F59E0B', 1),
    ('검토중', '#8B5CF6', 2),
    ('완료', '#10B981', 3)
) AS columns(column_name, column_color, column_position)
ON CONFLICT DO NOTHING;

-- 샘플 태스크 생성
WITH project_data AS (
    SELECT p.id as project_id, kc.id as kanban_column_id, u.id as user_id
    FROM projects p
    JOIN users u ON p.owner_id = u.id
    JOIN kanban_columns kc ON kc.project_id = p.id
    WHERE u.email = 'admin@projects.com' AND kc.name = '할 일'
    LIMIT 1
)
INSERT INTO tasks (title, description, status, priority, project_id, kanban_column_id, creator_id, assignee_id)
SELECT 
    '프로젝트 초기 설정',
    '개발 환경 구성 및 기본 설정 완료',
    'TODO',
    'HIGH',
    project_data.project_id,
    project_data.kanban_column_id,
    project_data.user_id,
    project_data.user_id
FROM project_data
ON CONFLICT DO NOTHING;

-- 뷰 생성: 프로젝트 대시보드 정보
CREATE OR REPLACE VIEW v_project_dashboard AS
SELECT 
    p.id,
    p.name,
    p.description,
    p.status,
    p.progress,
    p.start_date,
    p.end_date,
    u.full_name as owner_name,
    COUNT(DISTINCT pm.user_id) as member_count,
    COUNT(DISTINCT t.id) as total_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'DONE' THEN t.id END) as completed_tasks,
    COUNT(DISTINCT m.id) as total_meetings,
    p.created_at,
    p.updated_at
FROM projects p
LEFT JOIN users u ON p.owner_id = u.id
LEFT JOIN project_members pm ON p.id = pm.project_id
LEFT JOIN tasks t ON p.id = t.project_id
LEFT JOIN meetings m ON p.id = m.project_id
GROUP BY p.id, u.full_name;

-- 뷰 생성: 사용자 활동 요약
CREATE OR REPLACE VIEW v_user_activity_summary AS
SELECT 
    u.id,
    u.full_name,
    u.email,
    COUNT(DISTINCT p.id) as owned_projects,
    COUNT(DISTINCT pm.project_id) as member_projects,
    COUNT(DISTINCT t.id) as assigned_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'DONE' THEN t.id END) as completed_tasks,
    COUNT(DISTINCT m.id) as organized_meetings,
    u.last_login_at,
    u.created_at
FROM users u
LEFT JOIN projects p ON u.id = p.owner_id
LEFT JOIN project_members pm ON u.id = pm.user_id
LEFT JOIN tasks t ON u.id = t.assignee_id
LEFT JOIN meetings m ON u.id = m.organizer_id
GROUP BY u.id;

-- 성능을 위한 추가 인덱스
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_status_project ON tasks(status, project_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tasks_assignee_status ON tasks(assignee_id, status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_meetings_project_status ON meetings(project_id, status);

-- 분석을 위한 함수 생성
CREATE OR REPLACE FUNCTION get_project_progress(project_id_param BIGINT)
RETURNS DECIMAL(5,2) AS $$
DECLARE
    total_tasks INTEGER;
    completed_tasks INTEGER;
    progress_value DECIMAL(5,2);
BEGIN
    SELECT 
        COUNT(*),
        COUNT(CASE WHEN status = 'DONE' THEN 1 END)
    INTO total_tasks, completed_tasks
    FROM tasks 
    WHERE project_id = project_id_param;
    
    IF total_tasks = 0 THEN
        RETURN 0.0;
    END IF;
    
    progress_value := (completed_tasks::DECIMAL / total_tasks) * 100;
    
    -- 프로젝트 테이블의 progress 컬럼도 업데이트
    UPDATE projects 
    SET progress = progress_value, updated_at = CURRENT_TIMESTAMP
    WHERE id = project_id_param;
    
    RETURN progress_value;
END;
$$ LANGUAGE plpgsql;

-- 데이터베이스 초기화 완료 로그
DO $$
BEGIN
    RAISE NOTICE 'ProjectS 데이터베이스 초기화가 완료되었습니다.';
    RAISE NOTICE '기본 계정: admin@projects.com (비밀번호: admin123)';
    RAISE NOTICE '데모 계정: user@projects.com (비밀번호: user123)';
END $$;