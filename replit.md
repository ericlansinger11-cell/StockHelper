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
- **Holding Detail**: Full ticker detail with price stats, fundamentals (P&E, dividend yield), sentiment summary, news feed with sentiment tags, and recommendation explanation
- **Add Holding**: Form to add stocks with ticker, name, shares, cost basis, current price, and sector selector

### Architecture
- `app/_layout.tsx` — Root layout with providers (QueryClient, PortfolioProvider, GestureHandler, etc.)
- `app/(tabs)/_layout.tsx` — Tab navigation (Portfolio, Actions, Budgeter) with NativeTabs + liquid glass on iOS 26+
- `context/PortfolioContext.tsx` — Global state for holdings and budget with AsyncStorage persistence
- `components/HoldingCard.tsx` — Card component for portfolio list
- `components/NewsCard.tsx` — News item card with sentiment tag
- `components/ui/ConfidenceBar.tsx` — Animated Buy/Hold/Sell rating bar
- `components/ui/SentimentTag.tsx` — Positive/Negative/Neutral badge

### Colors
- Accent/Buy: `#00C896` (emerald green)
- Sell: `#FF4757` (red)
- Hold: `#FFB830` (amber)
- Dark background: `#0A0E1A` (deep navy)
- Light background: `#F8FAFC`

### Data
- Holdings persisted locally via AsyncStorage
- Seeded with 4 sample holdings (AAPL, MSFT, NVDA, INTC) on first launch
- News and recommendations are mock data (static, not live)
