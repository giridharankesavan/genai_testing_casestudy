export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
}

// OpenAI provider implementation (requires OPENAI_API_KEY)
import axios from 'axios';

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private apiKey: string;
  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async embed(text: string): Promise<number[]> {
    if (!this.apiKey) throw new Error('OPENAI_API_KEY not configured');
    const resp = await axios.post(
      'https://api.openai.com/v1/embeddings',
      { input: text, model: 'text-embedding-3-small' },
      { headers: { Authorization: `Bearer ${this.apiKey}` } }
    );
    return resp.data.data[0].embedding as number[];
  }
}

// Local TF-IDF provider as a fallback (uses 'natural')
import natural from 'natural';

export class LocalTfIdfProvider implements EmbeddingProvider {
  private tfidf = new natural.TfIdf();

  async embed(text: string): Promise<number[]> {
    // For a single document, return TF vector over tokens
    const tokens = text.toLowerCase().split(/\W+/).filter(Boolean);
    const freq: Record<string, number> = {};
    tokens.forEach((t) => (freq[t] = (freq[t] || 0) + 1));
    const terms = Object.keys(freq).sort();
    return terms.map((t) => freq[t]);
  }
}

export function cosine(a: number[], b: number[]) {
  const min = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < min; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}
