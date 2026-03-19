# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── insightrail/        # Expo React Native mobile app
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## InsightRail Mobile App (`artifacts/insightrail`)

AI-powered portfolio companion app built with Expo / React Native.

### Features
- **Portfolio Screen**: Add stock holdings (ticker, shares, cost basis), view total value, P&L, sector allocation breakdown, and risk score
- **Action Center**: Buy/Hold/Sell recommendations for each holding with animated confidence bars and bullet-point rationale. Sections organized by urgency (Sell first, then Buy, then Hold)
- **Budgeter Screen**: Set investment budget (one-time or recurring), per-position max and cash buffer. Shows suggested buy allocations with before/after portfolio preview
- **Holding Detail**: Full ticker detail with live price, 52-week range bar, fundamentals (P/E, EPS, beta, dividend yield, market cap), company description, website link, real news feed with sentiment tags and clickable article links, and animated recommendation bar. All financial terms have tooltip info buttons (ⓘ) with plain-English explanations.
- **Add Holding**: Real-time ticker search (powered by Yahoo Finance), live price preview with P&L estimate, and auto-loaded fundamentals on selection

### Live Data (Yahoo Finance)
- **Stock quotes**: Real-time price, daily change, 52-week range, volume, market cap, P/E, EPS, beta, dividend yield, sector, industry, website, company description — via `GET /api/stocks/quote?ticker=AAPL`
- **News feed**: Real articles from Yahoo Finance with source, timestamp, clickable URLs, and auto-classified sentiment — via `GET /api/stocks/news?ticker=AAPL`
- **Ticker search**: Full autocomplete with Yahoo Finance search — via `GET /api/stocks/search?q=Apple`
- Auth: Crumb-based session (cached in memory, fetched on startup) for Yahoo Finance v10 quoteSummary API
- Fallback: `yahoo-finance2` v2 installed but not used; direct fetch is used instead

### Architecture
- `app/_layout.tsx` — Root layout with providers (QueryClient, PortfolioProvider, GestureHandler, etc.)
- `app/(tabs)/_layout.tsx` — Tab navigation (Portfolio, Actions, Budgeter) with NativeTabs + liquid glass on iOS 26+
- `context/PortfolioContext.tsx` — Global state with AsyncStorage persistence; auto-refreshes all holdings from live API on load; derives buy/hold/sell recommendations from live price vs cost basis
- `services/api.ts` — Typed API client using `EXPO_PUBLIC_DOMAIN` for base URL (works across web + native)
- `components/HoldingCard.tsx` — Card component for portfolio list
- `components/NewsCard.tsx` — Pressable news card that opens article URL in browser (`Linking.openURL`)
- `components/ui/ConfidenceBar.tsx` — Animated Buy/Hold/Sell rating bar
- `components/ui/SentimentTag.tsx` — Positive/Negative/Neutral badge
- `components/ui/Tooltip.tsx` — Info icon (ⓘ) that shows a modal with financial term definitions on tap

### Backend API (`artifacts/api-server`)
- Routes registered at `/api/stocks/*`
- Uses Yahoo Finance v8 chart API for price data (no auth)
- Uses Yahoo Finance v1 search API for news + ticker search (no auth)
- Uses Yahoo Finance v10 quoteSummary for fundamentals (crumb auth, cached 1hr)
- Crumb obtained from `fc.yahoo.com` consent endpoint → `query1.finance.yahoo.com/v1/test/getcrumb`

### Colors
- Accent/Buy: `#00C896` (emerald green)
- Sell: `#FF4757` (red)
- Hold: `#FFB830` (amber)
- Dark background: `#0A0E1A` (deep navy)
- Light background: `#F8FAFC`

### Data
- Holdings persisted locally via AsyncStorage key `@insightrail:holdings_v3`
- Seeded with 4 sample holdings (AAPL, MSFT, NVDA, INTC) on first launch
- All prices, news, and fundamentals refresh from live Yahoo Finance API on app load
- Background refresh triggered on individual holdings after add or manual pull-to-refresh
