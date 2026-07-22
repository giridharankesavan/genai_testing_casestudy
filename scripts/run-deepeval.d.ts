export interface DeepEvalResult {
  status: string;
  language?: string;
  relevancy?: number;
  faithfulness?: number;
  relevancy_passed?: boolean;
  faithfulness_passed?: boolean;
  error?: string;
}

export declare function runDeepEval(payload: {
  prompt: string;
  response: string;
  expected?: string;
  language?: string;
}): DeepEvalResult;
