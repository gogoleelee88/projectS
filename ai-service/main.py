from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import os
import logging
from loguru import logger

# Internal imports
from app.core.config import settings
from app.core.database import engine, Base
from app.api.v1 import api_router
from app.services.ai_service import AIService
from app.services.speech_service import SpeechService
from app.services.meeting_analyzer import MeetingAnalyzer
from app.middleware.auth import AuthMiddleware
from app.middleware.rate_limit import RateLimitMiddleware

# AI 서비스 전역 인스턴스
ai_service = None
speech_service = None
meeting_analyzer = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 시작/종료 시 실행되는 코드"""
    global ai_service, speech_service, meeting_analyzer
    
    # 시작 시 초기화
    logger.info("Starting ProjectS AI Service...")
    
    # 데이터베이스 테이블 생성
    Base.metadata.create_all(bind=engine)
    
    # AI 서비스 초기화
    ai_service = AIService()
    speech_service = SpeechService()
    meeting_analyzer = MeetingAnalyzer()
    
    # AI 모델 초기화 (백그라운드에서 실행)
    await ai_service.initialize_models()
    await speech_service.initialize_whisper()
    
    logger.info("AI Service initialized successfully")
    
    yield
    
    # 종료 시 정리
    logger.info("Shutting down AI Service...")
    if ai_service:
        await ai_service.cleanup()
    if speech_service:
        await speech_service.cleanup()

app = FastAPI(
    title="ProjectS AI Service",
    description="AI 기반 회의 요약, 음성 인식, 업무 분배 서비스",
    version="1.0.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 커스텀 미들웨어 추가
app.add_middleware(AuthMiddleware)
app.add_middleware(RateLimitMiddleware)

# API 라우터 등록
app.include_router(api_router, prefix="/api/v1")

# 헬스 체크 엔드포인트
@app.get("/health")
async def health_check():
    """서비스 상태 확인"""
    try:
        # AI 서비스 상태 확인
        ai_status = await ai_service.health_check() if ai_service else False
        speech_status = await speech_service.health_check() if speech_service else False
        
        return {
            "status": "healthy" if ai_status and speech_status else "degraded",
            "services": {
                "ai_service": "healthy" if ai_status else "unhealthy",
                "speech_service": "healthy" if speech_status else "unhealthy"
            },
            "version": "1.0.0",
            "timestamp": os.environ.get("BUILD_TIMESTAMP", "unknown")
        }
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "error": str(e)
            }
        )

@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "ProjectS AI Service",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

# AI 서비스 의존성 주입
async def get_ai_service():
    if not ai_service:
        raise HTTPException(status_code=503, detail="AI Service not initialized")
    return ai_service

async def get_speech_service():
    if not speech_service:
        raise HTTPException(status_code=503, detail="Speech Service not initialized")
    return speech_service

async def get_meeting_analyzer():
    if not meeting_analyzer:
        raise HTTPException(status_code=503, detail="Meeting Analyzer not initialized")
    return meeting_analyzer

# 전역 예외 처리기
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Global exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )

# 로깅 설정
if not settings.DEBUG:
    # 프로덕션 환경에서는 INFO 레벨만 출력
    logger.remove()
    logger.add(
        "logs/ai-service.log",
        rotation="500 MB",
        retention="10 days",
        level="INFO",
        format="{time:YYYY-MM-DD HH:mm:ss} | {level} | {message}"
    )

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8002,
        reload=settings.DEBUG,
        log_level="info" if settings.DEBUG else "warning"
    )