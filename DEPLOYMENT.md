# ProjectS 배포 가이드

## 🚀 빠른 시작

### Windows 환경
```bash
# 1. 프로젝트 클론
git clone <repository-url> projectS
cd projectS

# 2. 환경변수 설정
copy .env.example .env
# .env 파일을 편집하여 필요한 값들을 설정

# 3. 서비스 시작
start.bat
```

### Linux/Mac 환경
```bash
# 1. 프로젝트 클론
git clone <repository-url> projectS
cd projectS

# 2. 스크립트 실행 권한 설정
chmod +x start.sh

# 3. 환경변수 설정
cp .env.example .env
# .env 파일을 편집하여 필요한 값들을 설정

# 4. 서비스 시작
./start.sh
```

## 📋 사전 요구사항

- **Docker** 20.10+
- **Docker Compose** 2.0+
- **Node.js** 18+ (로컬 개발용)
- **Java** 17+ (로컬 개발용)
- **Python** 3.11+ (로컬 개발용)

## 🔧 환경변수 설정

`.env` 파일에서 다음 값들을 설정해주세요:

### 필수 설정
```env
# OpenAI API (AI 기능 사용을 위해 필수)
OPENAI_API_KEY=your-openai-api-key

# 이메일 설정 (알림 기능을 위해 필요)
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password

# JWT 시크릿 (보안을 위해 변경 권장)
JWT_SECRET=your-secure-jwt-secret-key-here
```

### 선택 설정
```env
# 데이터베이스 (기본값 사용 가능)
DB_PASSWORD=your-secure-password

# CORS 설정 (프로덕션 환경에서 변경)
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

## 🌐 서비스 접속 URL

서비스 시작 후 다음 URL로 접속할 수 있습니다:

| 서비스 | URL | 설명 |
|--------|-----|------|
| **메인 애플리케이션** | http://localhost | React 프론트엔드 |
| **백엔드 API** | http://localhost:8080/api | Spring Boot REST API |
| **실시간 서버** | http://localhost:3000 | WebRTC + Socket.io |
| **AI 서비스** | http://localhost:8002 | Python FastAPI |
| **API 문서** | http://localhost:8080/swagger-ui.html | Swagger UI |
| **AI API 문서** | http://localhost:8002/docs | FastAPI 문서 |

## 👤 기본 계정

시스템에는 다음 기본 계정이 설정되어 있습니다:

| 계정 | 이메일 | 비밀번호 | 권한 |
|------|--------|----------|------|
| 관리자 | admin@projects.com | admin123 | 전체 관리 |
| 일반 사용자 | user@projects.com | user123 | 일반 사용 |

## 🔍 서비스 상태 확인

### 전체 서비스 상태
```bash
docker-compose ps
```

### 로그 확인
```bash
# 전체 로그
docker-compose logs -f

# 특정 서비스 로그
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f realtime-server
docker-compose logs -f ai-service
```

### 헬스체크
```bash
# 백엔드 상태
curl http://localhost:8080/api/health

# AI 서비스 상태  
curl http://localhost:8002/health

# 실시간 서버 상태
curl http://localhost:3000/health
```

## 🛠️ 개발 환경 설정

### 로컬 개발 (개별 서비스)

#### 백엔드 (Spring Boot)
```bash
cd backend
./mvnw spring-boot:run
```

#### 프론트엔드 (React)
```bash
cd frontend
npm install
npm start
```

#### 실시간 서버 (Node.js)
```bash
cd realtime-server
npm install
npm run dev
```

#### AI 서비스 (Python)
```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8002
```

### IDE 설정

#### VS Code
```json
// .vscode/launch.json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Backend Debug",
            "type": "java",
            "request": "launch",
            "mainClass": "com.projects.ProjectsApplication",
            "projectName": "backend"
        }
    ]
}
```

#### IntelliJ IDEA
- Spring Boot 프로젝트로 `backend` 폴더 열기
- Run Configuration: `ProjectsApplication` 클래스 실행

## 📊 모니터링

### Docker 컨테이너 리소스 사용량
```bash
docker stats
```

### 데이터베이스 접속
```bash
# PostgreSQL 접속
docker-compose exec postgres psql -U postgres -d projects_db

# Redis 접속
docker-compose exec redis redis-cli
```

## 🔄 업데이트 및 재시작

### 서비스 재시작
```bash
# 전체 재시작
docker-compose restart

# 특정 서비스만 재시작
docker-compose restart backend
```

### 코드 변경 후 리빌드
```bash
# 전체 리빌드
docker-compose up -d --build

# 특정 서비스만 리빌드
docker-compose up -d --build backend
```

### 데이터 초기화
```bash
# 볼륨 포함 전체 정리 (데이터 삭제됨)
docker-compose down -v
docker-compose up -d --build
```

## 🚨 문제 해결

### 포트 충돌
다른 서비스가 포트를 사용 중인 경우:
```bash
# 포트 사용 확인 (Windows)
netstat -ano | findstr :8080

# 포트 사용 확인 (Linux/Mac)
lsof -i :8080
```

### 메모리 부족
Docker Desktop 메모리 할당량 증가:
- Docker Desktop 설정 > Resources > Memory를 8GB 이상으로 설정

### 빌드 실패
캐시 없이 다시 빌드:
```bash
docker-compose build --no-cache
docker system prune -f
```

### 데이터베이스 연결 오류
```bash
# PostgreSQL 컨테이너 재시작
docker-compose restart postgres

# 초기화 스크립트 재실행
docker-compose exec postgres psql -U postgres -d projects_db -f /docker-entrypoint-initdb.d/init.sql
```

## 📦 백업 및 복원

### 데이터베이스 백업
```bash
docker-compose exec postgres pg_dump -U postgres projects_db > backup.sql
```

### 데이터베이스 복원
```bash
docker-compose exec -T postgres psql -U postgres projects_db < backup.sql
```

## 🔒 보안 고려사항

1. **프로덕션 환경에서는 기본 비밀번호 변경 필수**
2. **HTTPS 설정 (리버스 프록시 사용 권장)**
3. **방화벽 설정으로 필요한 포트만 열기**
4. **정기적인 보안 업데이트**
5. **로그 모니터링 및 이상 행동 탐지**

## 📞 지원

문제가 발생하거나 질문이 있으시면:
1. 로그를 확인해보세요 (`docker-compose logs -f`)
2. GitHub Issues에 문제를 등록해주세요
3. 개발팀에 연락해주세요

---

**🎉 ProjectS를 사용해주셔서 감사합니다!**