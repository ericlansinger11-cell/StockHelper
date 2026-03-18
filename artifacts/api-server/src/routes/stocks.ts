import { Router, type IRouter } from "express";

const router: IRouter = Router();

const YF_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json",
  "Accept-Language": "en-US,en;q=0.9",
};

async function yfFetch(url: string): Promise<any> {
  const res = await fetch(url, { headers: YF_HEADERS });
  if (!res.ok) throw new Error(`Yahoo Finance error: ${res.status}`);
  return res.json();
}

function classifySentiment(title: string): "positive" | "negative" | "neutral" {
  const text = title.toLowerCase();
  const positive = [
    "beat", "surge", "soar", "rally", "gain", "jump", "rise", "record", "upgrade",
    "bullish", "strong", "growth", "profit", "outperform", "buy",
    "partnership", "breakthrough", "expand", "positive", "exceeds", "above",
    "raised", "dividend", "buyback", "win", "success"
  ];
  const negative = [
    "miss", "drop", "fall", "plunge", "decline", "loss", "cut", "downgrade",
    "bearish", "weak", "warning", "recall", "investigation", "fraud", "layoff",
    "below", "lowered", "concern", "risk", "sell", "short", "lawsuit", "fine",
    "penalty", "disappoints", "regulatory", "probe", "crash", "slump"
  ];
  const pos = positive.filter((w) => text.includes(w)).length;
  const neg = negative.filter((w) => text.includes(w)).length;
  if (pos > neg) return "positive";
  if (neg > pos) return "negative";
  return "neutral";
}

function isMajorNews(title: string): boolean {
  const major = [
    "earnings", "guidance", "downgrade", "upgrade", "merger", "acquisition",
    "m&a", "ipo", "sec", "fda", "recall", "investigation", "lawsuit", "bankruptcy",
    "ceo", "quarterly", "q1", "q2", "q3", "q4", "annual"
  ];
  const lower = title.toLowerCase();
  return major.some((k) => lower.includes(k));
}

function formatMarketCap(cap: number | null): string {
  if (!cap) return "N/A";
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(2)}T`;
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(1)}B`;
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(0)}M`;
  return `$${cap.toLocaleString()}`;
}

router.get("/quote", async (req, res) => {
  const { ticker } = req.query as { ticker: string };
  if (!ticker) {
    res.status(400).json({ error: "ticker is required" });
    return;
  }

  const sym = ticker.toUpperCase();

  try {
    // Use Yahoo Finance v8 chart API (no auth required)
    const [chartData, summaryData] = await Promise.allSettled([
      yfFetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=1d&includePrePost=false`
      ),
      yfFetch(
        `https://query2.finance.yahoo.com/v11/finance/quoteSummary/${sym}?modules=summaryProfile%2CdefaultKeyStatistics%2CsummaryDetail%2CassetProfile`
      ),
    ]);

    if (chartData.status === "rejected") {
      res.status(404).json({ error: `Could not find data for "${sym}"` });
      return;
    }

    const chart = chartData.value?.chart?.result?.[0];
    if (!chart) {
      res.status(404).json({ error: `No chart data for "${sym}"` });
      return;
    }

    const meta = chart.meta ?? {};
    const summary = summaryData.status === "fulfilled"
      ? summaryData.value?.quoteSummary?.result?.[0]
      : null;
    const profile = summary?.summaryProfile ?? summary?.assetProfile ?? null;
    const stats = summary?.defaultKeyStatistics ?? null;
    const detail = summary?.summaryDetail ?? null;

    const price = meta.regularMarketPrice ?? meta.chartPreviousClose ?? 0;
    const prevClose = meta.previousClose ?? meta.chartPreviousClose ?? price;
    const change = price - prevClose;
    const changePercent = prevClose > 0 ? (change / prevClose) * 100 : 0;

    const pe = detail?.trailingPE?.raw ?? stats?.trailingPE?.raw ?? null;
    const eps = stats?.trailingEps?.raw ?? null;
    const divYield = detail?.dividendYield?.raw
      ? detail.dividendYield.raw * 100
      : null;
    const marketCap = meta.marketCap ?? detail?.marketCap?.raw ?? null;

    res.json({
      ticker: sym,
      name: meta.longName ?? meta.shortName ?? sym,
      price,
      change: Math.round(change * 10000) / 10000,
      changePercent: Math.round(changePercent * 10000) / 10000,
      open: meta.regularMarketOpen ?? null,
      high: meta.regularMarketDayHigh ?? null,
      low: meta.regularMarketDayLow ?? null,
      volume: meta.regularMarketVolume ?? null,
      marketCap,
      marketCapFormatted: formatMarketCap(marketCap),
      pe: pe ? Math.round(pe * 100) / 100 : null,
      eps: eps ? Math.round(eps * 100) / 100 : null,
      dividendYield: divYield ? Math.round(divYield * 100) / 100 : null,
      fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh ?? detail?.fiftyTwoWeekHigh?.raw ?? null,
      fiftyTwoWeekLow: meta.fiftyTwoWeekLow ?? detail?.fiftyTwoWeekLow?.raw ?? null,
      sector: profile?.sector ?? null,
      industry: profile?.industry ?? null,
      website: profile?.website ?? null,
      description: profile?.longBusinessSummary ?? null,
      currency: meta.currency ?? "USD",
      beta: stats?.beta?.raw ?? null,
    });
  } catch (err) {
    console.error(`Quote error for ${sym}:`, (err as Error).message);
    res.status(500).json({ error: "Failed to fetch stock data" });
  }
});

router.get("/news", async (req, res) => {
  const { ticker } = req.query as { ticker: string };
  if (!ticker) {
    res.status(400).json({ error: "ticker is required" });
    return;
  }

  const sym = ticker.toUpperCase();

  try {
    const data = await yfFetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${sym}&newsCount=10&quotesCount=0&enableFuzzyQuery=false`
    );

    const rawNews: any[] = data?.news ?? data?.finance?.result?.[0]?.news ?? [];

    const articles = rawNews.slice(0, 8).map((item: any, i: number) => {
      const title = item.title ?? "Market Update";
      const sentiment = classifySentiment(title);
      const major = isMajorNews(title);

      const pubTimestamp = item.providerPublishTime
        ? item.providerPublishTime * 1000
        : Date.now();
      const pubDate = new Date(pubTimestamp);
      const diffMs = Date.now() - pubDate.getTime();
      const diffH = Math.floor(diffMs / 3600000);
      const diffD = Math.floor(diffH / 24);
      const timeStr =
        diffH < 1 ? "Just now" : diffH < 24 ? `${diffH}h ago` : `${diffD}d ago`;

      return {
        id: item.uuid ?? `news_${sym}_${i}`,
        title,
        summary: `Read the full article from ${item.publisher ?? "a financial source"}.`,
        source: item.publisher ?? "Financial News",
        url: item.link ?? `https://finance.yahoo.com/quote/${sym}`,
        publishedAt: pubDate.toISOString(),
        timeStr,
        sentiment,
        isMajor: major,
      };
    });

    res.json({ ticker: sym, articles });
  } catch (err) {
    console.error(`News error for ${sym}:`, (err as Error).message);
    res.status(500).json({ ticker: sym, articles: [] });
  }
});

router.get("/search", async (req, res) => {
  const { q } = req.query as { q: string };
  if (!q) {
    res.status(400).json({ error: "q is required" });
    return;
  }

  try {
    const data = await yfFetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=8&newsCount=0&enableFuzzyQuery=true&quotesQueryId=tss_match_phrase_query`
    );

    const quotes: any[] = data?.quotes ?? data?.finance?.result?.[0]?.quotes ?? [];

    const results = quotes
      .filter((r: any) => r.quoteType === "EQUITY" || r.quoteType === "ETF")
      .slice(0, 8)
      .map((r: any) => ({
        ticker: r.symbol ?? "",
        name: r.longname ?? r.shortname ?? "",
        exchange: r.exchange ?? r.exchDisp ?? "",
        sector: r.sector ?? null,
      }));

    res.json({ results });
  } catch (err) {
    console.error(`Search error for "${q}":`, (err as Error).message);
    res.json({ results: [] });
  }
});

export default router;
