import { OpenAIEmbeddingProvider, LocalTfIdfProvider, EmbeddingProvider, cosine } from './embeddingProvider';

export interface ResponseValidationRules {
  minLength?: number;
  maxLength?: number;
  allowHtml?: boolean;
  maxRepeatedWords?: number;
  forbidPromptLeakage?: boolean;
}

export interface ResponseValidationResult {
  exists: boolean;
  length: number;
  language: 'en' | 'ar' | null;
  isLanguageMatch: boolean;
  hasHtml: boolean;
  brokenFormatting: boolean;
  repeatedWords: string[];
  promptLeakage: boolean;
  hallucinationIndicators: string[];
  semanticSimilarity?: number;
  relevanceScore?: number;
  cleanedText: string;
  issues: string[];
}

export class ResponseValidator {
  private provider: EmbeddingProvider;
  private hallucinationIndicators = [
    'as a language model',
    "i don't have access",
    'i cannot browse',
    'i am unable to',
    'i have no way of',
    'i cannot verify',
    'sorry',
  ];

  constructor(apiKey?: string) {
    if (apiKey) {
      this.provider = new OpenAIEmbeddingProvider(apiKey);
    } else {
      this.provider = new LocalTfIdfProvider();
    }
  }

  detectLanguage(text: string): 'en' | 'ar' | null {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const arabic = /[\u0600-\u06FF]/.test(trimmed);
    const english = /[A-Za-z]/.test(trimmed);
    if (arabic && !english) return 'ar';
    if (english && !arabic) return 'en';
    if (arabic && english) return 'ar';
    return null;
  }

  private normalizeText(text: string) {
    return text.replace(/\s+/g, ' ').trim();
  }

  private checkBrokenFormatting(text: string) {
    const openParens = (text.match(/\(/g) || []).length;
    const closeParens = (text.match(/\)/g) || []).length;
    const openBrackets = (text.match(/\[/g) || []).length;
    const closeBrackets = (text.match(/\]/g) || []).length;
    const quotes = (text.match(/\"/g) || []).length;
    return openParens !== closeParens || openBrackets !== closeBrackets || quotes % 2 !== 0;
  }

  private findRepeatedWords(text: string) {
    const words = text.toLowerCase().split(/\W+/).filter(Boolean);
    const frequency: Record<string, number> = {};
    words.forEach((word) => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    return Object.keys(frequency).filter((word) => frequency[word] > 6).slice(0, 10);
  }

  private hasPromptLeakage(response: string, prompt?: string) {
    if (!prompt || !response) return false;
    const snippet = prompt.trim().slice(0, 50).toLowerCase();
    return snippet.length > 0 && response.toLowerCase().includes(snippet);
  }

  async validate(response: string, prompt?: string, expected?: string, expectedLanguage?: 'en' | 'ar'): Promise<ResponseValidationResult> {
    const cleanedText = this.normalizeText(response);
    const language = this.detectLanguage(cleanedText);
    const isLanguageMatch = expectedLanguage ? language === expectedLanguage : true;
    const hasHtml = /<[^>]+>/.test(cleanedText);
    const brokenFormatting = this.checkBrokenFormatting(cleanedText);
    const repeatedWords = this.findRepeatedWords(cleanedText);
    const promptLeakage = this.hasPromptLeakage(cleanedText, prompt);
    const hallucinationIndicators = this.hallucinationIndicators.filter((indicator) => cleanedText.toLowerCase().includes(indicator));

    const result: ResponseValidationResult = {
      exists: cleanedText.length > 0,
      length: cleanedText.length,
      language,
      isLanguageMatch,
      hasHtml,
      brokenFormatting,
      repeatedWords,
      promptLeakage,
      hallucinationIndicators,
      cleanedText,
      issues: [],
    };

    if (prompt && prompt.length > 10) {
      try {
        const a = await this.provider.embed(cleanedText);
        const b = await this.provider.embed(prompt);
        result.relevanceScore = cosine(a, b);
      } catch {
        // ignore embedding failures in fallback
      }
    }

    if (expected && expected.length > 10) {
      try {
        const a = await this.provider.embed(cleanedText);
        const b = await this.provider.embed(expected);
        result.semanticSimilarity = cosine(a, b);
      } catch {
        // ignore embedding failures in fallback
      }
    }

    if (!result.exists) result.issues.push('Response is empty or whitespace only');
    if (!result.isLanguageMatch) result.issues.push('Detected language does not match expected language');
    if (result.hasHtml) result.issues.push('Response contains raw HTML/markup');
    if (result.brokenFormatting) result.issues.push('Response contains unbalanced formatting characters');
    if (result.repeatedWords.length > 0) result.issues.push('Response contains repeated word patterns');
    if (result.promptLeakage) result.issues.push('Response appears to leak the prompt text');
    if (result.hallucinationIndicators.length > 0) result.issues.push('Response contains low-confidence or hallucination indicators');

    return result;
  }
}
