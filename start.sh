#!/bin/bash

echo "========================================"
echo "     ProjectS 개발 환경 시작"
echo "========================================"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 에러 발생 시 스크립트 중단
set -e

echo
echo -e "${BLUE}[1/5] Docker 환경 확인 중...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker가 설치되지 않았습니다. Docker를 설치해주세요.${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose가 설치되지 않았습니다. Docker Compose를 설치해주세요.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Docker 확인 완료${NC}"

echo
echo -e "${BLUE}[2/5] 환경변수 파일 확인 중...${NC}"
if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        echo -e "${YELLOW}📋 .env.example을 .env로 복사 중...${NC}"
        cp .env.example .env
        echo -e "${YELLOW}⚠️  .env 파일을 수정하여 올바른 설정값을 입력해주세요.${NC}"
    else
        echo -e "${RED}❌ .env.example 파일이 없습니다.${NC}"
        exit 1
    fi
fi
echo -e "${GREEN}✅ 환경변수 파일 확인 완료${NC}"

echo
echo -e "${BLUE}[3/5] Docker 컨테이너 빌드 및 시작 중...${NC}"
docker-compose up -d --build

echo
echo -e "${BLUE}[4/5] 서비스 상태 확인 중...${NC}"
sleep 10

echo -e "${BLUE}🔍 PostgreSQL 상태 확인...${NC}"
if docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL 준비 완료${NC}"
else
    echo -e "${YELLOW}⚠️  PostgreSQL이 아직 준비되지 않았습니다.${NC}"
fi

echo -e "${BLUE}🔍 Redis 상태 확인...${NC}"
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Redis 준비 완료${NC}"
else
    echo -e "${YELLOW}⚠️  Redis가 아직 준비되지 않았습니다.${NC}"
fi

echo
echo -e "${BLUE}[5/5] 서비스 URL 정보${NC}"
echo "========================================"
echo -e "🌐 프론트엔드:     ${GREEN}http://localhost${NC}"
echo -e "🔧 백엔드 API:     ${GREEN}http://localhost:8080/api${NC}"
echo -e "⚡ 실시간 서버:     ${GREEN}http://localhost:3000${NC}"
echo -e "🤖 AI 서비스:      ${GREEN}http://localhost:8002${NC}"
echo -e "📊 API 문서:       ${GREEN}http://localhost:8080/swagger-ui.html${NC}"
echo -e "📈 AI API 문서:    ${GREEN}http://localhost:8002/docs${NC}"
echo "========================================"

echo
echo -e "${GREEN}✅ ProjectS가 성공적으로 시작되었습니다!${NC}"
echo -e "${YELLOW}💡 모든 서비스가 완전히 준비되려면 1-2분 정도 소요될 수 있습니다.${NC}"
echo
echo -e "서비스를 중지하려면: ${BLUE}docker-compose down${NC}"
echo -e "로그를 확인하려면: ${BLUE}docker-compose logs -f${NC}"
echo

# 스크립트 실행 권한 설정 안내
if [ ! -x "$0" ]; then
    echo -e "${YELLOW}💡 스크립트 실행 권한을 설정하려면: chmod +x start.sh${NC}"
fi