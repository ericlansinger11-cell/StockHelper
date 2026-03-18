import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Sentiment = "positive" | "negative" | "neutral";
export type Rating = "buy" | "hold" | "sell";

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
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
  dividendYield: number | null;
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
  totalValue: number;
  totalCost: number;
  totalPnL: number;
  totalPnLPercent: number;
  riskScore: number;
  suggestions: BudgetAllocation[];
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const STORAGE_KEY = "@insightrail:holdings";
const BUDGET_KEY = "@insightrail:budget";

const MOCK_NEWS: NewsItem[] = [
  {
    id: "n1",
    title: "Strong earnings beat expectations by 12%",
    source: "Bloomberg",
    time: "2h ago",
    sentiment: "positive",
    summary: "Q4 results came in significantly above analyst estimates.",
    isMajor: true,
  },
  {
    id: "n2",
    title: "Analyst upgrades to Buy with $200 target",
    source: "Morgan Stanley",
    time: "5h ago",
    sentiment: "positive",
    summary: "Revised price target reflects strong growth outlook.",
  },
  {
    id: "n3",
    title: "Supply chain pressures may impact margins",
    source: "Reuters",
    time: "1d ago",
    sentiment: "negative",
    summary: "Management flagged ongoing supply constraints in guidance.",
  },
  {
    id: "n4",
    title: "Product launch scheduled for Q2",
    source: "TechCrunch",
    time: "2d ago",
    sentiment: "neutral",
    summary: "New product line expected to drive incremental revenue.",
  },
];

const MOCK_NEWS_NEG: NewsItem[] = [
  {
    id: "n5",
    title: "Revenue guidance cut by 8% for next quarter",
    source: "CNBC",
    time: "3h ago",
    sentiment: "negative",
    summary: "Management cited macro headwinds and lower consumer demand.",
    isMajor: true,
  },
  {
    id: "n6",
    title: "Regulatory investigation opened by SEC",
    source: "WSJ",
    time: "6h ago",
    sentiment: "negative",
    summary: "Potential impact on near-term operations is unclear.",
    isMajor: true,
  },
  {
    id: "n7",
    title: "New CFO appointed from Goldman Sachs",
    source: "PR Newswire",
    time: "1d ago",
    sentiment: "neutral",
    summary: "Leadership transition expected to be smooth.",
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
    news: MOCK_NEWS,
    recommendation: {
      rating: "buy",
      confidence: 78,
      reasons: [
        "Strong earnings beat and positive momentum",
        "Services revenue growing at 16% YoY",
        "Fits well within your long-term risk profile",
      ],
      updatedAt: "Today, 9:30 AM",
    },
    marketCap: "$2.9T",
    pe: 29.4,
    dividendYield: 0.52,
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
    news: MOCK_NEWS,
    recommendation: {
      rating: "hold",
      confidence: 61,
      reasons: [
        "Strong AI tailwinds with Azure growth",
        "Valuation near fair value at current price",
        "Position size at recommended allocation",
      ],
      updatedAt: "Today, 9:30 AM",
    },
    marketCap: "$3.1T",
    pe: 34.8,
    dividendYield: 0.71,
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
    news: MOCK_NEWS,
    recommendation: {
      rating: "buy",
      confidence: 85,
      reasons: [
        "AI infrastructure demand remains exceptionally strong",
        "Data center revenue up 409% year-over-year",
        "Technical momentum and institutional buying signal strength",
      ],
      updatedAt: "Today, 9:30 AM",
    },
    marketCap: "$2.1T",
    pe: 65.2,
    dividendYield: 0.03,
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
    news: MOCK_NEWS_NEG,
    recommendation: {
      rating: "sell",
      confidence: 72,
      reasons: [
        "Market share losses accelerating to AMD and ARM",
        "Revenue guidance cut signals deepening challenges",
        "Overconcentrated in underperforming semiconductor sector",
      ],
      updatedAt: "Today, 9:30 AM",
    },
    marketCap: "$132B",
    pe: null,
    dividendYield: 1.1,
  },
];

function computeRiskScore(holdings: Holding[]): number {
  if (holdings.length === 0) return 0;
  const totalVal = holdings.reduce(
    (sum, h) => sum + h.currentPrice * h.quantity,
    0
  );
  if (totalVal === 0) return 0;
  const sectors = new Set(holdings.map((h) => h.sector));
  const diversification = Math.min(sectors.size / 5, 1);
  const sellCount = holdings.filter(
    (h) => h.recommendation.rating === "sell"
  ).length;
  const riskPenalty = sellCount / holdings.length;
  const base = 5 - diversification * 2 + riskPenalty * 3;
  return Math.min(10, Math.max(1, Math.round(base)));
}

function computeSuggestions(
  holdings: Holding[],
  budget: Budget
): BudgetAllocation[] {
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
    suggestedShares: Math.floor(perHolding / h.currentPrice),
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

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setHoldings(JSON.parse(raw));
        } else {
          const seeded: Holding[] = SAMPLE_HOLDINGS.map((h, i) => ({
            ...h,
            id: `holding_${i}_${Date.now()}`,
          }));
          setHoldings(seeded);
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        }
        const budgetRaw = await AsyncStorage.getItem(BUDGET_KEY);
        if (budgetRaw) {
          setBudgetState(JSON.parse(budgetRaw));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const persist = useCallback(async (updated: Holding[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }, []);

  const addHolding = useCallback(
    (holding: Omit<Holding, "id">) => {
      const newHolding: Holding = {
        ...holding,
        id: `holding_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      };
      setHoldings((prev) => {
        const updated = [...prev, newHolding];
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const updateHolding = useCallback(
    (id: string, updates: Partial<Holding>) => {
      setHoldings((prev) => {
        const updated = prev.map((h) =>
          h.id === id ? { ...h, ...updates } : h
        );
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
