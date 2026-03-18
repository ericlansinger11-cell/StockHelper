import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { stockApi } from "@/services/api";

export type Sentiment = "positive" | "negative" | "neutral";
export type Rating = "buy" | "hold" | "sell";

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  url: string;
  sentiment: Sentiment;
  summary: string;
  isMajor?: boolean;
}

export interface Recommendation {
  rating: Rating;
  confidence: number;
  reasons: string[];
  updatedAt: string;
}

export interface Holding {
  id: string;
  ticker: string;
  name: string;
  quantity: number;
  costBasis: number;
  currentPrice: number;
  sector: string;
  change: number;
  changePercent: number;
  news: NewsItem[];
  recommendation: Recommendation;
  marketCap: string;
  pe: number | null;
  eps: number | null;
  dividendYield: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  beta: number | null;
  description: string | null;
  website: string | null;
  industry: string | null;
  lastRefreshed?: number;
}

export interface BudgetAllocation {
  ticker: string;
  name: string;
  suggestedShares: number;
  currentPrice: number;
  rationale: string;
  action: "buy" | "trim" | "hold";
}

export interface Budget {
  amount: number;
  recurring: "none" | "monthly" | "weekly";
  maxPerPosition: number;
  cashBuffer: number;
}

interface PortfolioContextValue {
  holdings: Holding[];
  budget: Budget;
  addHolding: (holding: Omit<Holding, "id">) => void;
  updateHolding: (id: string, updates: Partial<Holding>) => void;
  removeHolding: (id: string) => void;
  setBudget: (budget: Budget) => void;
  refreshHolding: (id: string) => Promise<void>;
  refreshAll: () => Promise<void>;
  isRefreshing: boolean;
  totalValue: number;
  totalCost: number;
  totalPnL: number;
  totalPnLPercent: number;
  riskScore: number;
  suggestions: BudgetAllocation[];
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const STORAGE_KEY = "@insightrail:holdings_v3";
const BUDGET_KEY = "@insightrail:budget";

const MOCK_NEWS_DEFAULT: NewsItem[] = [
  {
    id: "n_default_1",
    title: "Market update: Mixed signals from Fed",
    source: "Bloomberg",
    time: "1h ago",
    url: "https://finance.yahoo.com",
    sentiment: "neutral",
    summary: "Federal Reserve signals cautious approach to rate decisions.",
  },
];

const SAMPLE_HOLDINGS: Omit<Holding, "id">[] = [
  {
    ticker: "AAPL",
    name: "Apple Inc.",
    quantity: 10,
    costBasis: 145.0,
    currentPrice: 189.5,
    sector: "Technology",
    change: 2.4,
    changePercent: 1.28,
    news: MOCK_NEWS_DEFAULT,
    recommendation: {
      rating: "buy",
      confidence: 78,
      reasons: [
        "Strong earnings beat and positive momentum",
        "Services revenue growing at 16% YoY",
        "Fits well within your long-term risk profile",
      ],
      updatedAt: "Loading...",
    },
    marketCap: "$2.9T",
    pe: 29.4,
    eps: null,
    dividendYield: 0.52,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    beta: null,
    description: null,
    website: null,
    industry: null,
  },
  {
    ticker: "MSFT",
    name: "Microsoft Corp.",
    quantity: 5,
    costBasis: 280.0,
    currentPrice: 415.2,
    sector: "Technology",
    change: -3.1,
    changePercent: -0.74,
    news: MOCK_NEWS_DEFAULT,
    recommendation: {
      rating: "hold",
      confidence: 61,
      reasons: [
        "Strong AI tailwinds with Azure growth",
        "Valuation near fair value at current price",
        "Position size at recommended allocation",
      ],
      updatedAt: "Loading...",
    },
    marketCap: "$3.1T",
    pe: 34.8,
    eps: null,
    dividendYield: 0.71,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    beta: null,
    description: null,
    website: null,
    industry: null,
  },
  {
    ticker: "NVDA",
    name: "NVIDIA Corp.",
    quantity: 3,
    costBasis: 550.0,
    currentPrice: 875.3,
    sector: "Semiconductors",
    change: 18.5,
    changePercent: 2.16,
    news: MOCK_NEWS_DEFAULT,
    recommendation: {
      rating: "buy",
      confidence: 85,
      reasons: [
        "AI infrastructure demand remains exceptionally strong",
        "Data center revenue up 409% year-over-year",
        "Technical momentum and institutional buying signal strength",
      ],
      updatedAt: "Loading...",
    },
    marketCap: "$2.1T",
    pe: 65.2,
    eps: null,
    dividendYield: 0.03,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    beta: null,
    description: null,
    website: null,
    industry: null,
  },
  {
    ticker: "INTC",
    name: "Intel Corp.",
    quantity: 20,
    costBasis: 48.0,
    currentPrice: 31.2,
    sector: "Semiconductors",
    change: -0.8,
    changePercent: -2.5,
    news: MOCK_NEWS_DEFAULT,
    recommendation: {
      rating: "sell",
      confidence: 72,
      reasons: [
        "Market share losses accelerating to AMD and ARM",
        "Revenue guidance cut signals deepening challenges",
        "Overconcentrated in underperforming semiconductor sector",
      ],
      updatedAt: "Loading...",
    },
    marketCap: "$132B",
    pe: null,
    eps: null,
    dividendYield: 1.1,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    beta: null,
    description: null,
    website: null,
    industry: null,
  },
];

function deriveRecommendation(
  costBasis: number,
  quote: { price: number; pe: number | null; changePercent: number; beta: number | null }
): Recommendation {
  const returnPct = ((quote.price - costBasis) / costBasis) * 100;
  const momentum = quote.changePercent;
  let rating: Rating = "hold";
  let confidence = 55;
  const reasons: string[] = [];

  if (returnPct < -20) {
    rating = "sell";
    confidence = Math.min(80, 55 + Math.abs(returnPct));
    reasons.push(`Down ${Math.abs(returnPct).toFixed(1)}% from your cost basis — consider cutting losses`);
    if (momentum < -1) reasons.push("Negative price momentum continues");
    reasons.push("Review your position sizing and risk exposure");
  } else if (returnPct < -10) {
    rating = "sell";
    confidence = 60;
    reasons.push(`Position is ${Math.abs(returnPct).toFixed(1)}% below your entry price`);
    reasons.push("Weakness persists relative to entry point");
    reasons.push("Consider reducing position to manage risk");
  } else if (returnPct > 30 && quote.pe && quote.pe > 40) {
    rating = "hold";
    confidence = 63;
    reasons.push(`Up ${returnPct.toFixed(1)}% from cost basis — strong gains, consider trimming`);
    reasons.push("High P/E suggests elevated valuation risk");
    reasons.push("Diversification may be warranted");
  } else if (returnPct > 15) {
    rating = "hold";
    confidence = 58;
    reasons.push(`Up ${returnPct.toFixed(1)}% — solid gain, momentum still intact`);
    reasons.push("Monitor support levels for signs of reversal");
    reasons.push("Consider partial profit-taking if overweight");
  } else if (returnPct < 5) {
    rating = "buy";
    confidence = 65;
    reasons.push("Entry price is near current levels — favorable risk/reward");
    if (momentum > 0) reasons.push("Price action shows positive near-term momentum");
    reasons.push("Potential to add at current valuation");
  } else {
    rating = "hold";
    confidence = 55;
    reasons.push("Performing in line with expectations");
    reasons.push("No major catalyst to trigger action at this time");
    reasons.push("Monitor next earnings report for direction");
  }

  if (quote.beta && quote.beta > 1.5) {
    reasons.push(`High beta (${quote.beta.toFixed(1)}) means amplified volatility — size position accordingly`);
  }

  return {
    rating,
    confidence,
    reasons: reasons.slice(0, 3),
    updatedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
}

function formatMarketCapStr(cap: number | null | undefined, formatted?: string): string {
  if (formatted) return formatted;
  if (!cap) return "N/A";
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(1)}T`;
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(1)}B`;
  return `$${(cap / 1e6).toFixed(0)}M`;
}

function computeRiskScore(holdings: Holding[]): number {
  if (holdings.length === 0) return 0;
  const sectors = new Set(holdings.map((h) => h.sector));
  const diversification = Math.min(sectors.size / 5, 1);
  const sellCount = holdings.filter((h) => h.recommendation.rating === "sell").length;
  const riskPenalty = sellCount / holdings.length;
  const avgBeta =
    holdings.reduce((s, h) => s + (h.beta ?? 1), 0) / holdings.length;
  const base = 5 - diversification * 2 + riskPenalty * 2 + (avgBeta - 1) * 1.5;
  return Math.min(10, Math.max(1, Math.round(base)));
}

function computeSuggestions(holdings: Holding[], budget: Budget): BudgetAllocation[] {
  if (budget.amount <= 0 || holdings.length === 0) return [];
  const buys = holdings.filter((h) => h.recommendation.rating === "buy");
  if (buys.length === 0) return [];
  const perHolding = Math.min(
    budget.amount / buys.length,
    budget.maxPerPosition || budget.amount
  );
  return buys.map((h) => ({
    ticker: h.ticker,
    name: h.name,
    suggestedShares: Math.max(1, Math.floor(perHolding / h.currentPrice)),
    currentPrice: h.currentPrice,
    rationale: h.recommendation.reasons[0],
    action: "buy" as const,
  }));
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [budget, setBudgetState] = useState<Budget>({
    amount: 500,
    recurring: "monthly",
    maxPerPosition: 200,
    cashBuffer: 100,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshingRef = useRef(false);

  const persist = useCallback(async (updated: Holding[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const fetchAndApplyQuote = useCallback(async (holding: Holding): Promise<Holding> => {
    try {
      const [quoteRes, newsRes] = await Promise.allSettled([
        stockApi.getQuote(holding.ticker),
        stockApi.getNews(holding.ticker),
      ]);

      const quote = quoteRes.status === "fulfilled" ? quoteRes.value : null;
      const newsData = newsRes.status === "fulfilled" ? newsRes.value : null;

      const updatedPrice = quote?.price ?? holding.currentPrice;
      const rec = quote
        ? deriveRecommendation(holding.costBasis, {
            price: quote.price,
            pe: quote.pe,
            changePercent: quote.changePercent,
            beta: quote.beta ?? null,
          })
        : holding.recommendation;

      const news: NewsItem[] = (newsData?.articles ?? []).map((a) => ({
        id: a.id,
        title: a.title,
        source: a.source,
        time: a.timeStr ?? a.publishedAt,
        url: a.url,
        sentiment: a.sentiment,
        summary: a.summary,
        isMajor: a.isMajor,
      }));

      return {
        ...holding,
        currentPrice: updatedPrice,
        change: quote?.change ?? holding.change,
        changePercent: quote?.changePercent ?? holding.changePercent,
        name: quote?.name ?? holding.name,
        sector: quote?.sector ?? holding.sector,
        industry: quote?.industry ?? holding.industry,
        marketCap: formatMarketCapStr(quote?.marketCap, (quote as any)?.marketCapFormatted),
        pe: quote?.pe ?? holding.pe,
        eps: quote?.eps ?? holding.eps ?? null,
        dividendYield: quote?.dividendYield ?? holding.dividendYield,
        fiftyTwoWeekHigh: quote?.fiftyTwoWeekHigh ?? holding.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: quote?.fiftyTwoWeekLow ?? holding.fiftyTwoWeekLow,
        beta: quote?.beta ?? holding.beta,
        description: quote?.description ?? holding.description,
        website: quote?.website ?? holding.website,
        news: news.length > 0 ? news : holding.news,
        recommendation: rec,
        lastRefreshed: Date.now(),
      };
    } catch {
      return holding;
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        let initial: Holding[] = [];
        if (raw) {
          initial = JSON.parse(raw);
        } else {
          initial = SAMPLE_HOLDINGS.map((h, i) => ({
            ...h,
            id: `holding_${i}_${Date.now()}`,
          }));
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        }
        setHoldings(initial);

        // Refresh all from live data in background
        if (!refreshingRef.current) {
          refreshingRef.current = true;
          const refreshed = await Promise.all(initial.map(fetchAndApplyQuote));
          setHoldings(refreshed);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed));
          refreshingRef.current = false;
        }
      } catch {
        // ignore
      }
    })();
  }, [fetchAndApplyQuote]);

  const refreshHolding = useCallback(
    async (id: string) => {
      setHoldings((prev) => {
        const holding = prev.find((h) => h.id === id);
        if (!holding) return prev;
        fetchAndApplyQuote(holding).then((updated) => {
          setHoldings((curr) => {
            const next = curr.map((h) => (h.id === id ? updated : h));
            persist(next);
            return next;
          });
        });
        return prev;
      });
    },
    [fetchAndApplyQuote, persist]
  );

  const refreshAll = useCallback(async () => {
    if (refreshingRef.current) return;
    setIsRefreshing(true);
    refreshingRef.current = true;
    setHoldings((prev) => {
      Promise.all(prev.map(fetchAndApplyQuote)).then((refreshed) => {
        setHoldings(refreshed);
        persist(refreshed);
        setIsRefreshing(false);
        refreshingRef.current = false;
      });
      return prev;
    });
  }, [fetchAndApplyQuote, persist]);

  const addHolding = useCallback(
    async (holding: Omit<Holding, "id">) => {
      const base: Holding = {
        ...holding,
        id: `holding_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };
      setHoldings((prev) => {
        const updated = [...prev, base];
        persist(updated);
        return updated;
      });
      // Background refresh the new holding
      const enriched = await fetchAndApplyQuote(base);
      setHoldings((prev) => {
        const updated = prev.map((h) => (h.id === base.id ? enriched : h));
        persist(updated);
        return updated;
      });
    },
    [fetchAndApplyQuote, persist]
  );

  const updateHolding = useCallback(
    (id: string, updates: Partial<Holding>) => {
      setHoldings((prev) => {
        const updated = prev.map((h) => (h.id === id ? { ...h, ...updates } : h));
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const removeHolding = useCallback(
    (id: string) => {
      setHoldings((prev) => {
        const updated = prev.filter((h) => h.id !== id);
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const setBudget = useCallback(async (b: Budget) => {
    setBudgetState(b);
    await AsyncStorage.setItem(BUDGET_KEY, JSON.stringify(b));
  }, []);

  const totalValue = useMemo(
    () => holdings.reduce((s, h) => s + h.currentPrice * h.quantity, 0),
    [holdings]
  );
  const totalCost = useMemo(
    () => holdings.reduce((s, h) => s + h.costBasis * h.quantity, 0),
    [holdings]
  );
  const totalPnL = useMemo(() => totalValue - totalCost, [totalValue, totalCost]);
  const totalPnLPercent = useMemo(
    () => (totalCost > 0 ? (totalPnL / totalCost) * 100 : 0),
    [totalPnL, totalCost]
  );
  const riskScore = useMemo(() => computeRiskScore(holdings), [holdings]);
  const suggestions = useMemo(
    () => computeSuggestions(holdings, budget),
    [holdings, budget]
  );

  const value = useMemo(
    () => ({
      holdings,
      budget,
      addHolding,
      updateHolding,
      removeHolding,
      setBudget,
      refreshHolding,
      refreshAll,
      isRefreshing,
      totalValue,
      totalCost,
      totalPnL,
      totalPnLPercent,
      riskScore,
      suggestions,
    }),
    [
      holdings,
      budget,
      addHolding,
      updateHolding,
      removeHolding,
      setBudget,
      refreshHolding,
      refreshAll,
      isRefreshing,
      totalValue,
      totalCost,
      totalPnL,
      totalPnLPercent,
      riskScore,
      suggestions,
    ]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error("usePortfolio must be used within PortfolioProvider");
  return ctx;
}
