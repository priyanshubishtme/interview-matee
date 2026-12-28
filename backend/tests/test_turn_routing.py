import asyncio
import pathlib
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.models import InterviewConfig, NextTurnRequest, QuestionPlanItem, ResumeProfile
from app.services.interviewer import decide_next_turn


class TurnRoutingTests(unittest.IsolatedAsyncioTestCase):
    async def test_slow_provider_uses_prepared_followup(self):
        async def slow_provider(*_args):
            await asyncio.sleep(10)

        question = QuestionPlanItem(
            id="q1", order=1, category="technical", text="Explain caching",
            source_evidence="Practice", max_followups=1,
        )
        request = NextTurnRequest(
            session_id="test", config=InterviewConfig(role="Engineer"),
            resume=ResumeProfile(), plan=[question], current_question_index=0,
            history=[], latest_answer="I used a cache for repeated requests",
        )
        with patch("app.services.interviewer.generate_json", slow_provider), patch(
            "app.services.interviewer.TURN_ROUTING_TIMEOUT_SECONDS", 0.01
        ):
            response = await decide_next_turn(request)
        self.assertEqual(response.action, "followup")
        self.assertTrue(response.is_followup)
