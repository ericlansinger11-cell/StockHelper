import { Platform } from "react-native";

const getBaseUrl = (): string => {
  if (Platform.OS === "web") {
    return "/api";
  }
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) {
    return `https://${domain}/api`;
  }
  return "/api";
};

async function apiFetch<T>(path: string, params?: Record<string, string>): Promise<T> {
  const base = getBaseUrl();
  const url = new URL(`${base}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface StockQuote {
  ticker: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
  marketCap: number | null;
  marketCapFormatted?: string;
  pe: number | null;
  eps: number | null;
  dividendYield: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  sector: string | null;
  industry: string | null;
  website: string | null;
  description: string | null;
  currency: string;
  beta: number | null;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  timeStr?: string;
  sentiment: "positive" | "negative" | "neutral";
  isMajor: boolean;
}

export interface SearchResult {
  ticker: string;
  name: string;
  exchange: string;
  sector: string | null;
}

export const stockApi = {
  getQuote: (ticker: string) =>
    apiFetch<StockQuote>("/stocks/quote", { ticker }),

  getNews: (ticker: string) =>
    apiFetch<{ ticker: string; articles: NewsArticle[] }>("/stocks/news", { ticker }),

  search: (q: string) =>
    apiFetch<{ results: SearchResult[] }>("/stocks/search", { q }),
};
