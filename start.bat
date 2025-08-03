@echo off
echo ========================================
echo     ProjectS 개발 환경 시작
echo ========================================

echo.
echo [1/5] Docker 환경 확인 중...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker가 설치되지 않았습니다. Docker Desktop을 설치해주세요.
    pause
    exit /b 1
)
echo ✅ Docker 확인 완료

echo.
echo [2/5] 환경변수 파일 확인 중...
if not exist .env (
    if exist .env.example (
        echo 📋 .env.example을 .env로 복사 중...
        copy .env.example .env >nul
        echo ⚠️  .env 파일을 수정하여 올바른 설정값을 입력해주세요.
    ) else (
        echo ❌ .env.example 파일이 없습니다.
        pause
        exit /b 1
    )
)
echo ✅ 환경변수 파일 확인 완료

echo.
echo [3/5] Docker 컨테이너 빌드 및 시작 중...
docker-compose up -d --build
if %errorlevel% neq 0 (
    echo ❌ Docker 컨테이너 시작에 실패했습니다.
    pause
    exit /b 1
)

echo.
echo [4/5] 서비스 상태 확인 중...
timeout /t 10 /nobreak >nul

echo 🔍 PostgreSQL 상태 확인...
docker-compose exec postgres pg_isready -U postgres >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ PostgreSQL 준비 완료
) else (
    echo ⚠️  PostgreSQL이 아직 준비되지 않았습니다.
)

echo 🔍 Redis 상태 확인...
docker-compose exec redis redis-cli ping >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Redis 준비 완료
) else (
    echo ⚠️  Redis가 아직 준비되지 않았습니다.
)

echo.
echo [5/5] 서비스 URL 정보
echo ========================================
echo 🌐 프론트엔드:     http://localhost
echo 🔧 백엔드 API:     http://localhost:8080/api
echo ⚡ 실시간 서버:     http://localhost:3000
echo 🤖 AI 서비스:      http://localhost:8002
echo 📊 API 문서:       http://localhost:8080/swagger-ui.html
echo 📈 AI API 문서:    http://localhost:8002/docs
echo ========================================

echo.
echo ✅ ProjectS가 성공적으로 시작되었습니다!
echo 💡 모든 서비스가 완전히 준비되려면 1-2분 정도 소요될 수 있습니다.
echo.
echo 서비스를 중지하려면: docker-compose down
echo 로그를 확인하려면: docker-compose logs -f
echo.

pause