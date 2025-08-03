from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from typing import List, Optional
import asyncio
from loguru import logger

from ...schemas.meeting import (
    MeetingAnalysisRequest,
    MeetingAnalysisResponse,
    ActionItemRequest,
    ActionItemResponse,
    SummaryRequest,
    SummaryResponse,
    TaskGenerationRequest,
    TaskGenerationResponse
)
from ...services.meeting_analyzer import MeetingAnalyzer
from ...services.task_generator import TaskGenerator
from ...core.auth import get_current_user
from ...models.user import User

router = APIRouter()

@router.post("/analyze", response_model=MeetingAnalysisResponse)
async def analyze_meeting(
    request: MeetingAnalysisRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    meeting_analyzer: MeetingAnalyzer = Depends()
):
    """
    회의 내용을 종합적으로 분석합니다.
    - 요약 생성
    - 액션 아이템 추출
    - 감정 분석
    - 참여도 분석
    """
    try:
        logger.info(f"Starting meeting analysis for meeting {request.meeting_id}")
        
        # 회의 분석 실행
        analysis = await meeting_analyzer.analyze_meeting(
            transcript=request.transcript,
            meeting_id=request.meeting_id,
            participants=request.participants,
            meeting_title=request.meeting_title,
            meeting_agenda=request.meeting_agenda
        )
        
        # 백그라운드에서 추가 처리 (백엔드 서버로 결과 전송)
        background_tasks.add_task(
            send_analysis_to_backend,
            analysis,
            request.meeting_id
        )
        
        return MeetingAnalysisResponse(
            meeting_id=analysis.meeting_id,
            summary=analysis.summary,
            action_items=analysis.action_items,
            sentiment_analysis=analysis.sentiment_analysis,
            key_decisions=analysis.key_decisions,
            participation_analysis=analysis.participation_analysis,
            insights=analysis.insights,
            analyzed_at=analysis.analyzed_at
        )
        
    except Exception as e:
        logger.error(f"Error analyzing meeting {request.meeting_id}: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"회의 분석 중 오류가 발생했습니다: {str(e)}"
        )

@router.post("/summarize", response_model=SummaryResponse)
async def summarize_meeting(
    request: SummaryRequest,
    current_user: User = Depends(get_current_user),
    meeting_analyzer: MeetingAnalyzer = Depends()
):
    """
    회의 내용을 요약합니다.
    """
    try:
        logger.info(f"Generating summary for meeting {request.meeting_id}")
        
        summary = await meeting_analyzer._generate_summary(
            transcript=request.transcript,
            meeting_title=request.meeting_title or "",
            meeting_agenda=request.meeting_agenda or ""
        )
        
        return SummaryResponse(
            meeting_id=request.meeting_id,
            summary=summary.summary,
            key_points=summary.key_points,
            decisions=summary.decisions,
            next_steps=summary.next_steps
        )
        
    except Exception as e:
        logger.error(f"Error generating summary: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"요약 생성 중 오류가 발생했습니다: {str(e)}"
        )

@router.post("/extract-actions", response_model=List[ActionItemResponse])
async def extract_action_items(
    request: ActionItemRequest,
    current_user: User = Depends(get_current_user),
    meeting_analyzer: MeetingAnalyzer = Depends()
):
    """
    회의에서 액션 아이템을 추출합니다.
    """
    try:
        logger.info(f"Extracting action items for meeting {request.meeting_id}")
        
        action_items = await meeting_analyzer._extract_action_items(
            transcript=request.transcript,
            participants=request.participants
        )
        
        return [
            ActionItemResponse(
                task=item.task,
                assignee=item.assignee,
                due_date=item.due_date,
                priority=item.priority,
                description=item.description,
                status=item.status
            )
            for item in action_items
        ]
        
    except Exception as e:
        logger.error(f"Error extracting action items: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"액션 아이템 추출 중 오류가 발생했습니다: {str(e)}"
        )

@router.post("/generate-tasks", response_model=TaskGenerationResponse)
async def generate_tasks_from_meeting(
    request: TaskGenerationRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    task_generator: TaskGenerator = Depends()
):
    """
    회의 내용을 바탕으로 프로젝트 태스크를 자동 생성합니다.
    """
    try:
        logger.info(f"Generating tasks for meeting {request.meeting_id}")
        
        # 액션 아이템 추출
        meeting_analyzer = MeetingAnalyzer()
        action_items = await meeting_analyzer._extract_action_items(
            transcript=request.transcript,
            participants=request.participants
        )
        
        # 태스크 생성
        generated_tasks = await task_generator.generate_tasks_from_action_items(
            action_items=action_items,
            project_id=request.project_id,
            meeting_id=request.meeting_id,
            priority_weights=request.priority_weights
        )
        
        # 백그라운드에서 백엔드 서버로 태스크 전송
        background_tasks.add_task(
            send_tasks_to_backend,
            generated_tasks,
            request.project_id,
            request.meeting_id
        )
        
        return TaskGenerationResponse(
            meeting_id=request.meeting_id,
            project_id=request.project_id,
            generated_tasks=generated_tasks,
            total_tasks=len(generated_tasks)
        )
        
    except Exception as e:
        logger.error(f"Error generating tasks: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"태스크 생성 중 오류가 발생했습니다: {str(e)}"
        )

@router.post("/sentiment-analysis")
async def analyze_meeting_sentiment(
    request: dict,
    current_user: User = Depends(get_current_user),
    meeting_analyzer: MeetingAnalyzer = Depends()
):
    """
    회의의 감정과 분위기를 분석합니다.
    """
    try:
        transcript = request.get("transcript", "")
        if not transcript:
            raise HTTPException(status_code=400, detail="transcript is required")
        
        sentiment = await meeting_analyzer._analyze_sentiment(transcript)
        
        return {
            "sentiment_analysis": sentiment,
            "meeting_id": request.get("meeting_id"),
            "analyzed_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error analyzing sentiment: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"감정 분석 중 오류가 발생했습니다: {str(e)}"
        )

@router.post("/insights")
async def generate_meeting_insights(
    request: dict,
    current_user: User = Depends(get_current_user),
    meeting_analyzer: MeetingAnalyzer = Depends()
):
    """
    회의에 대한 인사이트를 생성합니다.
    """
    try:
        transcript = request.get("transcript", "")
        participants = request.get("participants", [])
        
        if not transcript:
            raise HTTPException(status_code=400, detail="transcript is required")
        
        insights = await meeting_analyzer._generate_insights(transcript, participants)
        
        return {
            "insights": insights,
            "meeting_id": request.get("meeting_id"),
            "analyzed_at": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Error generating insights: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"인사이트 생성 중 오류가 발생했습니다: {str(e)}"
        )

# 백그라운드 태스크 함수들

async def send_analysis_to_backend(analysis, meeting_id: int):
    """분석 결과를 백엔드 서버로 전송"""
    try:
        import httpx
        from ...core.config import settings
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.BACKEND_URL}/api/meetings/{meeting_id}/ai-analysis",
                json={
                    "summary": analysis.summary.dict() if analysis.summary else None,
                    "action_items": [item.dict() for item in analysis.action_items],
                    "sentiment_analysis": analysis.sentiment_analysis,
                    "key_decisions": analysis.key_decisions,
                    "participation_analysis": analysis.participation_analysis,
                    "insights": analysis.insights
                },
                headers={"Authorization": f"Bearer {settings.BACKEND_API_KEY}"}
            )
            
            if response.status_code == 200:
                logger.info(f"Successfully sent analysis to backend for meeting {meeting_id}")
            else:
                logger.error(f"Failed to send analysis to backend: {response.status_code}")
                
    except Exception as e:
        logger.error(f"Error sending analysis to backend: {e}")

async def send_tasks_to_backend(tasks, project_id: int, meeting_id: int):
    """생성된 태스크를 백엔드 서버로 전송"""
    try:
        import httpx
        from ...core.config import settings
        
        async with httpx.AsyncClient() as client:
            for task in tasks:
                response = await client.post(
                    f"{settings.BACKEND_URL}/api/tasks",
                    json={
                        "title": task.title,
                        "description": task.description,
                        "project_id": project_id,
                        "priority": task.priority,
                        "estimated_hours": task.estimated_hours,
                        "source_meeting_id": meeting_id,
                        "is_ai_generated": True,
                        "assignee_email": task.assignee if task.assignee else None
                    },
                    headers={"Authorization": f"Bearer {settings.BACKEND_API_KEY}"}
                )
                
                if response.status_code != 200:
                    logger.error(f"Failed to create task: {response.status_code}")
            
            logger.info(f"Successfully sent {len(tasks)} tasks to backend")
            
    except Exception as e:
        logger.error(f"Error sending tasks to backend: {e}")