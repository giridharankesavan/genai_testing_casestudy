import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / 'reports' / 'deepeval-results.json'


def run_evaluation(prompt: str, response: str, expected: str, language: str) -> Dict[str, Any]:
    try:
        from deepeval.test_case import LLMTestCase
        from deepeval.metrics import AnswerRelevancyMetric, FaithfulnessMetric
    except Exception as exc:
        return {
            'status': 'error',
            'error': f'DeepEval import failed: {exc}',
            'relevancy': 0.0,
            'faithfulness': 0.0,
        }

    try:
        test_case = LLMTestCase(input=prompt, actual_output=response, expected_output=expected)
        relevancy_metric = AnswerRelevancyMetric(threshold=0.7)
        faithfulness_metric = FaithfulnessMetric(threshold=0.7)

        relevancy_metric.measure(test_case)
        faithfulness_metric.measure(test_case)

        return {
            'status': 'ok',
            'language': language,
            'relevancy': float(getattr(relevancy_metric, 'score', 0.0) or 0.0),
            'faithfulness': float(getattr(faithfulness_metric, 'score', 0.0) or 0.0),
            'relevancy_passed': bool(getattr(relevancy_metric, 'success', False)),
            'faithfulness_passed': bool(getattr(faithfulness_metric, 'success', False)),
        }
    except Exception as exc:
        return {
            'status': 'error',
            'error': str(exc),
            'relevancy': 0.0,
            'faithfulness': 0.0,
        }


def main() -> int:
    payload_path = os.environ.get('DEEPEVAL_PAYLOAD')
    if not payload_path:
        print('DEEPEVAL_PAYLOAD is not set')
        return 1

    payload = json.loads(Path(payload_path).read_text(encoding='utf-8-sig'))
    result = run_evaluation(
        payload['prompt'],
        payload['response'],
        payload.get('expected', ''),
        payload.get('language', 'en'),
    )

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, indent=2), encoding='utf-8')
    print(json.dumps(result))
    return 0


if __name__ == '__main__':
    sys.exit(main())
