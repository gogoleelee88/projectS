# ProjectS - 지능형 프로젝트 관리 & 화상회의 플랫폼

AI 회의 요약과 업무 자동 분배 기능을 갖춘 통합 협업 플랫폼

## 🚀 주요 기능

### 📋 프로젝트 관리
- **칸반 보드**: 드래그앤드롭으로 업무 진행 상황 관리
- **대시보드**: 프로젝트 개요, 진행률, 팀원 활동 한눈에 보기
- **캘린더**: 마감일 기준 업무 일정 관리
- **실시간 협업**: 팀원 간 즉시 업데이트 동기화

### 🎥 화상회의 시스템
- **WebRTC 화상통화**: P2P 고품질 영상/음성 통화
- **실시간 음성인식**: 회의 중 자동 자막 생성
- **화면 공유**: 프레젠테이션 및 작업 공유
- **회의 녹화**: 자동 녹화 및 다운로드

### 🤖 AI 지능형 기능
- **회의 자동 요약**: AI가 회의 내용을 핵심만 요약
- **업무 자동 생성**: 회의에서 논의된 액션 아이템을 자동으로 태스크 생성
- **우선순위 추천**: 업무 중요도 자동 분류
- **마감일 알림**: 스마트 알림 시스템

## 🏗️ 기술 스택

### Backend
- **Java Spring Boot**: REST API 서버
- **PostgreSQL**: 데이터베이스
- **Spring Security**: 인증/권한 관리
- **JPA/Hibernate**: ORM

### Frontend
- **React 18**: 사용자 인터페이스
- **TypeScript**: 타입 안전성
- **Tailwind CSS**: 스타일링
- **Socket.io Client**: 실시간 통신

### Real-time Services
- **Node.js**: WebRTC 시그널링 서버
- **Socket.io**: 실시간 양방향 통신
- **Express**: API 서버

### AI Services
- **Python FastAPI**: AI 모델 서빙
- **OpenAI API**: 회의 요약 및 업무 분석
- **Whisper**: 음성-텍스트 변환

## 📁 프로젝트 구조

```
projectS/
├── backend/                # Java Spring Boot API 서버
├── frontend/              # React 프론트엔드
├── realtime-server/       # Node.js WebRTC 서버
├── ai-service/           # Python AI 서비스
├── database/             # DB 스키마 & 마이그레이션
└── docs/                # 문서
```

## 🚀 실행 방법

### 1. 데이터베이스 설정
```bash
# PostgreSQL 실행 후
psql -U postgres
CREATE DATABASE projects_db;
```

### 2. 백엔드 실행
```bash
cd backend
./mvnw spring-boot:run
```

### 3. 프론트엔드 실행
```bash
cd frontend
npm install
npm start
```

### 4. 실시간 서버 실행
```bash
cd realtime-server
npm install
npm start
```

### 5. AI 서비스 실행
```bash
cd ai-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8002
```

## 🌟 핵심 차별화 기능

1. **회의-업무 연동**: 화상회의에서 나온 액션 아이템이 자동으로 프로젝트 태스크가 됨
2. **AI 회의 요약**: 긴 회의를 핵심 포인트만 간추려서 요약
3. **스마트 업무 분배**: AI가 팀원의 역량과 일정을 고려해 업무 할당 추천
4. **통합 플랫폼**: 별도 앱 설치 없이 브라우저에서 모든 기능 이용

## 🎯 사용 시나리오

1. **회의 시작**: 프로젝트 내에서 바로 화상회의 시작
2. **실시간 기록**: 회의 중 음성인식으로 자동 회의록 생성
3. **AI 분석**: 회의 종료 후 AI가 핵심 내용 요약 및 액션 아이템 추출
4. **자동 태스크화**: 추출된 액션 아이템이 자동으로 프로젝트 보드에 태스크로 생성
5. **알림 발송**: 담당자에게 새 업무 배정 알림

---

**🏢 기업용 협업 도구의 미래를 제시하는 통합 플랫폼**