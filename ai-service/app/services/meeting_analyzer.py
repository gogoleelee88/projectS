import asyncio
import re
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import json

import openai
from loguru import logger
from transformers import pipeline
import nltk
from nltk.tokenize import sent_tokenize
import spacy

from ..core.config import settings
from ..models.meeting import MeetingAnalysis, ActionItem, MeetingSummary

class MeetingAnalyzer:
    """회의 분석 및 요약을 담당하는 클래스"""
    
    def __init__(self):
        self.openai_client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.sentiment_analyzer = None
        self.nlp = None
        self.action_item_extractor = None
        
    async def initialize_models(self):
        """AI 모델들을 초기화합니다"""
        try:
            logger.info("Initializing meeting analysis models...")
            
            # 감정 분석 모델 로드
            self.sentiment_analyzer = pipeline(
                "sentiment-analysis",
                model="cardiffnlp/twitter-roberta-base-sentiment-latest",
                return_all_scores=True
            )
            
            # 한국어 NLP 모델 로드
            try:
                self.nlp = spacy.load("ko_core_news_sm")
            except OSError:
                logger.warning("Korean spaCy model not found, using English model")
                self.nlp = spacy.load("en_core_web_sm")
            
            # NLTK 데이터 다운로드
            nltk.download('punkt', quiet=True)
            
            logger.info("Meeting analysis models initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize models: {e}")
            raise

    async def analyze_meeting(
        self, 
        transcript: str, 
        meeting_id: int,
        participants: List[str],
        meeting_title: str = "",
        meeting_agenda: str = ""
    ) -> MeetingAnalysis:
        """회의 전체 분석을 수행합니다"""
        
        try:
            logger.info(f"Starting meeting analysis for meeting {meeting_id}")
            
            # 병렬로 여러 분석 수행
            tasks = [
                self._generate_summary(transcript, meeting_title, meeting_agenda),
                self._extract_action_items(transcript, participants),
                self._analyze_sentiment(transcript),
                self._extract_key_decisions(transcript),
                self._analyze_participation(transcript, participants),
                self._generate_insights(transcript, participants)
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # 결과 처리
            summary = results[0] if not isinstance(results[0], Exception) else None
            action_items = results[1] if not isinstance(results[1], Exception) else []
            sentiment = results[2] if not isinstance(results[2], Exception) else {"overall": "neutral"}
            key_decisions = results[3] if not isinstance(results[3], Exception) else []
            participation = results[4] if not isinstance(results[4], Exception) else {}
            insights = results[5] if not isinstance(results[5], Exception) else {}
            
            # 분석 결과 생성
            analysis = MeetingAnalysis(
                meeting_id=meeting_id,
                transcript=transcript,
                summary=summary,
                action_items=action_items,
                sentiment_analysis=sentiment,
                key_decisions=key_decisions,
                participation_analysis=participation,
                insights=insights,
                analyzed_at=datetime.now()
            )
            
            logger.info(f"Meeting analysis completed for meeting {meeting_id}")
            return analysis
            
        except Exception as e:
            logger.error(f"Error analyzing meeting {meeting_id}: {e}")
            raise

    async def _generate_summary(
        self, 
        transcript: str, 
        meeting_title: str = "", 
        meeting_agenda: str = ""
    ) -> MeetingSummary:
        """OpenAI를 사용하여 회의 요약을 생성합니다"""
        
        try:
            system_prompt = """
            당신은 회의 요약 전문가입니다. 다음 회의 내용을 분석하여 간결하고 명확한 요약을 제공해주세요.
            
            요약에는 다음 항목들이 포함되어야 합니다:
            1. 주요 논의 사항 (3-5개)
            2. 핵심 결정 사항
            3. 중요한 의견 및 우려사항
            4. 다음 단계 계획
            
            요약은 업무용으로 사용되므로 전문적이고 구체적으로 작성해주세요.
            """
            
            user_prompt = f"""
            회의 제목: {meeting_title}
            회의 안건: {meeting_agenda}
            
            회의 내용:
            {transcript}
            
            위 회의 내용을 바탕으로 전문적인 요약을 작성해주세요.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=1500,
                temperature=0.3
            )
            
            summary_text = response.choices[0].message.content
            
            # 요약을 구조화된 형태로 파싱
            summary = self._parse_summary(summary_text)
            
            return summary
            
        except Exception as e:
            logger.error(f"Error generating summary: {e}")
            return MeetingSummary(
                summary="요약 생성 중 오류가 발생했습니다.",
                key_points=[],
                decisions=[],
                next_steps=[]
            )

    async def _extract_action_items(
        self, 
        transcript: str, 
        participants: List[str]
    ) -> List[ActionItem]:
        """회의에서 액션 아이템을 추출합니다"""
        
        try:
            system_prompt = """
            회의 내용에서 액션 아이템(할 일, 과제)을 추출해주세요.
            각 액션 아이템은 다음 정보를 포함해야 합니다:
            - 작업 내용 (구체적이고 실행 가능한 형태로)
            - 담당자 (회의 참석자 중)
            - 마감일 (언급된 경우)
            - 우선순위 (high/medium/low)
            
            JSON 형태로 응답해주세요:
            [
                {
                    "task": "작업 내용",
                    "assignee": "담당자",
                    "due_date": "YYYY-MM-DD 또는 null",
                    "priority": "high/medium/low",
                    "description": "상세 설명"
                }
            ]
            """
            
            user_prompt = f"""
            참석자: {', '.join(participants)}
            
            회의 내용:
            {transcript}
            
            위 회의에서 액션 아이템을 추출해주세요.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=1000,
                temperature=0.2
            )
            
            try:
                action_items_data = json.loads(response.choices[0].message.content)
                action_items = []
                
                for item in action_items_data:
                    action_item = ActionItem(
                        task=item.get("task", ""),
                        assignee=item.get("assignee", ""),
                        due_date=item.get("due_date"),
                        priority=item.get("priority", "medium"),
                        description=item.get("description", ""),
                        status="pending"
                    )
                    action_items.append(action_item)
                
                return action_items
                
            except json.JSONDecodeError:
                logger.warning("Failed to parse action items JSON, using fallback method")
                return self._fallback_extract_action_items(transcript, participants)
                
        except Exception as e:
            logger.error(f"Error extracting action items: {e}")
            return []

    async def _analyze_sentiment(self, transcript: str) -> Dict[str, Any]:
        """회의의 전반적인 감정과 분위기를 분석합니다"""
        
        try:
            if not self.sentiment_analyzer:
                return {"overall": "neutral", "confidence": 0.0}
            
            # 텍스트를 문장 단위로 분할
            sentences = sent_tokenize(transcript)
            
            sentiments = []
            for sentence in sentences[:50]:  # 처음 50문장만 분석
                if len(sentence.strip()) > 10:  # 의미있는 문장만
                    result = self.sentiment_analyzer(sentence)
                    sentiments.append(result[0])
            
            # 전체 감정 분석 결과 계산
            positive_count = sum(1 for s in sentiments if s[0]['label'] == 'POSITIVE' and s[0]['score'] > 0.6)
            negative_count = sum(1 for s in sentiments if s[0]['label'] == 'NEGATIVE' and s[0]['score'] > 0.6)
            neutral_count = len(sentiments) - positive_count - negative_count
            
            total = len(sentiments)
            if total == 0:
                return {"overall": "neutral", "confidence": 0.0}
            
            # 전체 감정 결정
            if positive_count / total > 0.6:
                overall = "positive"
                confidence = positive_count / total
            elif negative_count / total > 0.4:
                overall = "negative"
                confidence = negative_count / total
            else:
                overall = "neutral"
                confidence = neutral_count / total
            
            return {
                "overall": overall,
                "confidence": confidence,
                "breakdown": {
                    "positive": positive_count / total,
                    "negative": negative_count / total,
                    "neutral": neutral_count / total
                }
            }
            
        except Exception as e:
            logger.error(f"Error analyzing sentiment: {e}")
            return {"overall": "neutral", "confidence": 0.0}

    async def _extract_key_decisions(self, transcript: str) -> List[str]:
        """회의에서 내려진 주요 결정사항을 추출합니다"""
        
        try:
            # 결정 관련 키워드 패턴
            decision_patterns = [
                r'결정.*?[\.!]',
                r'결론.*?[\.!]',
                r'합의.*?[\.!]',
                r'확정.*?[\.!]',
                r'채택.*?[\.!]',
                r'승인.*?[\.!]'
            ]
            
            decisions = []
            for pattern in decision_patterns:
                matches = re.findall(pattern, transcript, re.IGNORECASE)
                decisions.extend(matches)
            
            # 중복 제거 및 정리
            unique_decisions = list(set(decisions))
            
            # OpenAI로 추가 분석
            if unique_decisions:
                system_prompt = "다음 텍스트에서 명확한 결정사항만 추출하여 정리해주세요. 각 결정사항은 한 줄로 요약해주세요."
                
                response = await self.openai_client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": "\n".join(unique_decisions)}
                    ],
                    max_tokens=500,
                    temperature=0.2
                )
                
                refined_decisions = response.choices[0].message.content.split('\n')
                return [d.strip() for d in refined_decisions if d.strip()]
            
            return unique_decisions
            
        except Exception as e:
            logger.error(f"Error extracting key decisions: {e}")
            return []

    async def _analyze_participation(
        self, 
        transcript: str, 
        participants: List[str]
    ) -> Dict[str, Any]:
        """참석자별 참여도를 분석합니다"""
        
        try:
            participation_analysis = {}
            
            for participant in participants:
                # 각 참석자의 발언 횟수와 분량 계산
                participant_mentions = transcript.count(participant)
                
                # 단순한 분석 (향후 더 정교한 분석으로 개선 가능)
                if participant_mentions > 0:
                    participation_analysis[participant] = {
                        "mention_count": participant_mentions,
                        "estimated_speaking_time": participant_mentions * 2,  # 추정
                        "participation_level": self._calculate_participation_level(participant_mentions)
                    }
                else:
                    participation_analysis[participant] = {
                        "mention_count": 0,
                        "estimated_speaking_time": 0,
                        "participation_level": "low"
                    }
            
            return participation_analysis
            
        except Exception as e:
            logger.error(f"Error analyzing participation: {e}")
            return {}

    async def _generate_insights(
        self, 
        transcript: str, 
        participants: List[str]
    ) -> Dict[str, Any]:
        """회의에 대한 인사이트를 생성합니다"""
        
        try:
            system_prompt = """
            회의 내용을 분석하여 다음과 같은 인사이트를 제공해주세요:
            1. 회의의 효율성 평가
            2. 팀 역학 관계 분석
            3. 개선 제안사항
            4. 향후 주의사항
            
            JSON 형태로 응답해주세요.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": transcript}
                ],
                max_tokens=800,
                temperature=0.4
            )
            
            try:
                insights = json.loads(response.choices[0].message.content)
                return insights
            except json.JSONDecodeError:
                return {"summary": response.choices[0].message.content}
                
        except Exception as e:
            logger.error(f"Error generating insights: {e}")
            return {}

    def _parse_summary(self, summary_text: str) -> MeetingSummary:
        """요약 텍스트를 구조화된 형태로 파싱합니다"""
        
        try:
            # 간단한 파싱 로직 (향후 더 정교하게 개선 가능)
            lines = summary_text.split('\n')
            
            summary = MeetingSummary(
                summary=summary_text,
                key_points=[],
                decisions=[],
                next_steps=[]
            )
            
            current_section = None
            for line in lines:
                line = line.strip()
                if not line:
                    continue
                
                if '논의' in line or '사항' in line:
                    current_section = 'key_points'
                elif '결정' in line or '결론' in line:
                    current_section = 'decisions'
                elif '다음' in line or '계획' in line:
                    current_section = 'next_steps'
                elif line.startswith('-') or line.startswith('•'):
                    if current_section == 'key_points':
                        summary.key_points.append(line[1:].strip())
                    elif current_section == 'decisions':
                        summary.decisions.append(line[1:].strip())
                    elif current_section == 'next_steps':
                        summary.next_steps.append(line[1:].strip())
            
            return summary
            
        except Exception as e:
            logger.error(f"Error parsing summary: {e}")
            return MeetingSummary(summary=summary_text, key_points=[], decisions=[], next_steps=[])

    def _fallback_extract_action_items(
        self, 
        transcript: str, 
        participants: List[str]
    ) -> List[ActionItem]:
        """액션 아이템 추출 대체 방법"""
        
        action_keywords = ['해야', '할 것', '담당', '책임', '과제', '숙제', '진행']
        action_items = []
        
        sentences = sent_tokenize(transcript)
        for sentence in sentences:
            if any(keyword in sentence for keyword in action_keywords):
                # 간단한 액션 아이템 생성
                action_item = ActionItem(
                    task=sentence.strip(),
                    assignee="",
                    priority="medium",
                    description="",
                    status="pending"
                )
                action_items.append(action_item)
        
        return action_items[:10]  # 최대 10개로 제한

    def _calculate_participation_level(self, mention_count: int) -> str:
        """참여도 레벨을 계산합니다"""
        if mention_count >= 10:
            return "high"
        elif mention_count >= 5:
            return "medium"
        else:
            return "low"

    async def health_check(self) -> bool:
        """서비스 상태를 확인합니다"""
        try:
            if not self.openai_client:
                return False
            
            # 간단한 테스트 요청
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": "Hello"}],
                max_tokens=5
            )
            
            return response is not None
            
        except Exception:
            return False