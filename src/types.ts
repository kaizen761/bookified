export interface Book {
  id: string;
  title: string;
  author?: string;
  text: string;
  numpages?: number;
  uploadDate: number;
  summary?: BookSummary;
  insights?: BookInsights;
  chunks?: { text: string; embedding: number[] }[];
}

export interface BookSummary {
  shortSummary: string;
  detailedSummary: string;
  keyIdeas: string[];
}

export interface BookInsights {
  themes: string[];
  quotes: { quote: string; context: string }[];
  characters: { name: string; role: string; description: string }[];
  takeaways: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
}
