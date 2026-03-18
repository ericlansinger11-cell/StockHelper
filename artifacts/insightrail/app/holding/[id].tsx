import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { ConfidenceBar } from "@/components/ui/ConfidenceBar";
import { NewsCard } from "@/components/NewsCard";
import { SentimentTag } from "@/components/ui/SentimentTag";
import { Tooltip } from "@/components/ui/Tooltip";
import { usePortfolio } from "@/context/PortfolioContext";
import type { Sentiment } from "@/context/PortfolioContext";

const TERM_DEFS: Record<string, string> = {
  "P/E Ratio":
    "Price-to-Earnings ratio. Tells you how much you're paying for each dollar of the company's earnings. A high P/E means investors expect strong future growth; a low P/E may signal undervaluation or slow growth.",
  "Dividend Yield":
    "The annual dividend payment as a percentage of the stock price. A 2% yield means you earn $2/year for every $100 invested, paid as cash distributions regardless of stock performance.",
  "52-Week Range":
    "The lowest and highest prices the stock has traded at over the past year. Seeing where the current price sits in this range helps gauge whether it's near all-time highs or historically cheap.",
  Beta:
    "Measures how much the stock moves relative to the broader market. A beta of 1.5 means the stock tends to move 50% more than the S&P 500 — both up and down. Higher beta = more volatility.",
  EPS:
    "Earnings Per Share — the company's total profit divided by the number of shares outstanding. Growing EPS over time is generally a positive sign of a healthy, profitable business.",
  "Market Cap":
    "Total market value of all the company's shares outstanding (price × shares). Mega-cap ($1T+), large-cap ($10B+), mid-cap ($2B–$10B), small-cap (under $2B).",
  "Confidence Score":
    "How certain the recommendation engine is about its rating, on a scale of 0–100%. Higher confidence means more signals (price trend, sentiment, fundamentals) are aligned in the same direction.",
  "Risk Score":
    "A portfolio-level score from 1–10 based on diversification, volatility (beta), and the proportion of holdings rated Sell. 1 = very conservative, 10 = very aggressive.",
};

function StatRow({
  label,
  value,
  valueColor,
  tooltipKey,
}: {
  label: string;
  value: string;
  valueColor?: string;
  tooltipKey?: string;
}) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  return (
    <View style={statStyles.row}>
      <View style={statStyles.labelRow}>
        <Text style={[statStyles.label, { color: colors.textTertiary }]}>{label}</Text>
        {tooltipKey && TERM_DEFS[tooltipKey] && (
          <Tooltip term={tooltipKey} definition={TERM_DEFS[tooltipKey]} size={12} />
        )}
      </View>
      <Text style={[statStyles.value, { color: valueColor ?? colors.text }]}>{value}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  row: {
    width: "47%",
    gap: 3,
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  value: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});

export default function HoldingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { holdings, removeHolding, refreshHolding } = usePortfolio();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();

  const holding = holdings.find((h) => h.id === id);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  if (!holding) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.text }]}>Holding not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: colors.tint, fontFamily: "Inter_500Medium" }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const marketValue = holding.currentPrice * holding.quantity;
  const pnl = (holding.currentPrice - holding.costBasis) * holding.quantity;
  const pnlPercent = ((holding.currentPrice - holding.costBasis) / holding.costBasis) * 100;
  const isPositive = pnl >= 0;

  const posCount = holding.news.filter((n) => n.sentiment === "positive").length;
  const negCount = holding.news.filter((n) => n.sentiment === "negative").length;
  const overallSentiment: Sentiment =
    posCount > negCount ? "positive" : negCount > posCount ? "negative" : "neutral";

  const handleDelete = () => {
    Alert.alert("Remove Holding", `Remove ${holding.ticker} from your portfolio?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          removeHolding(holding.id);
          router.back();
        },
      },
    ]);
  };

  const handleRefresh = () => {
    Haptics.selectionAsync();
    refreshHolding(holding.id);
  };

  const handleWebsite = () => {
    if (holding.website) {
      Haptics.selectionAsync();
      Linking.openURL(holding.website);
    }
  };

  const fiftyTwoWeekRange =
    holding.fiftyTwoWeekLow && holding.fiftyTwoWeekHigh
      ? `$${holding.fiftyTwoWeekLow.toFixed(2)} – $${holding.fiftyTwoWeekHigh.toFixed(2)}`
      : "N/A";

  const pctOf52 =
    holding.fiftyTwoWeekLow && holding.fiftyTwoWeekHigh && holding.fiftyTwoWeekHigh > holding.fiftyTwoWeekLow
      ? ((holding.currentPrice - holding.fiftyTwoWeekLow) /
          (holding.fiftyTwoWeekHigh - holding.fiftyTwoWeekLow)) *
        100
      : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: topPadding + 4, paddingBottom: 60 }]}
      >
        {/* Nav header */}
        <View style={styles.navRow}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.circleBtn, { backgroundColor: colors.backgroundTertiary }]}
          >
            <Feather name="chevron-left" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.navRight}>
            <Pressable
              onPress={handleRefresh}
              style={[styles.circleBtn, { backgroundColor: colors.backgroundTertiary }]}
            >
              <Feather name="refresh-cw" size={15} color={colors.tint} />
            </Pressable>
            <Pressable
              onPress={handleDelete}
              style={[styles.circleBtn, { backgroundColor: colors.sentimentNegative }]}
            >
              <Feather name="trash-2" size={15} color={colors.negative} />
            </Pressable>
          </View>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={[styles.tickerBadge, { backgroundColor: colors.backgroundTertiary }]}>
            <Text style={[styles.ticker, { color: colors.tint }]}>{holding.ticker}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
              {holding.name}
            </Text>
            <View style={styles.heroMeta}>
              {holding.industry ? (
                <Text style={[styles.sector, { color: colors.textTertiary }]}>
                  {holding.industry}
                </Text>
              ) : (
                <Text style={[styles.sector, { color: colors.textTertiary }]}>
                  {holding.sector}
                </Text>
              )}
              <SentimentTag sentiment={overallSentiment} size="sm" />
            </View>
            {holding.website ? (
              <Pressable onPress={handleWebsite} style={styles.websiteRow}>
                <Feather name="globe" size={11} color={colors.tint} />
                <Text style={[styles.website, { color: colors.tint }]}>
                  {holding.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* About */}
        {holding.description ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>About</Text>
            <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={5}>
              {holding.description}
            </Text>
          </View>
        ) : null}

        {/* Price Block */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>Current Price</Text>
              <Text style={[styles.price, { color: colors.text }]}>
                ${holding.currentPrice.toFixed(2)}
              </Text>
            </View>
            <View style={[styles.changeBadge, {
              backgroundColor: holding.changePercent >= 0 ? colors.sentimentPositive : colors.sentimentNegative
            }]}>
              <Feather
                name={holding.changePercent >= 0 ? "trending-up" : "trending-down"}
                size={13}
                color={holding.changePercent >= 0 ? colors.positive : colors.negative}
              />
              <Text style={[styles.change, {
                color: holding.changePercent >= 0 ? colors.positive : colors.negative
              }]}>
                {holding.changePercent >= 0 ? "+" : ""}{holding.changePercent.toFixed(2)}% today
              </Text>
            </View>
          </View>

          {/* 52-week range bar */}
          {pctOf52 !== null && (
            <View style={styles.rangeSection}>
              <View style={styles.rangeLabels}>
                <Text style={[styles.rangeLabel, { color: colors.textTertiary }]}>52W Low</Text>
                <View style={styles.rangeLabelCenter}>
                  <Text style={[styles.rangeLabel, { color: colors.textTertiary }]}>52-Week Range</Text>
                  <Tooltip term="52-Week Range" definition={TERM_DEFS["52-Week Range"]} size={11} />
                </View>
                <Text style={[styles.rangeLabel, { color: colors.textTertiary }]}>52W High</Text>
              </View>
              <View style={[styles.rangeTrack, { backgroundColor: isDark ? "#1E2D3D" : "#E8EDF2" }]}>
                <View
                  style={[
                    styles.rangeFill,
                    { width: `${pctOf52}%`, backgroundColor: colors.tint },
                  ]}
                />
                <View style={[styles.rangeDot, { left: `${pctOf52}%`, backgroundColor: colors.tint }]} />
              </View>
              <View style={styles.rangeValues}>
                <Text style={[styles.rangeValue, { color: colors.textSecondary }]}>
                  ${holding.fiftyTwoWeekLow?.toFixed(2)}
                </Text>
                <Text style={[styles.rangeValue, { color: colors.tint }]}>
                  ${holding.currentPrice.toFixed(2)}
                </Text>
                <Text style={[styles.rangeValue, { color: colors.textSecondary }]}>
                  ${holding.fiftyTwoWeekHigh?.toFixed(2)}
                </Text>
              </View>
            </View>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Stats grid */}
          <View style={styles.statsGrid}>
            <StatRow
              label="Market Value"
              value={`$${marketValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              tooltipKey="Market Cap"
            />
            <StatRow
              label="Shares"
              value={String(holding.quantity)}
            />
            <StatRow
              label="Cost Basis"
              value={`$${holding.costBasis.toFixed(2)}`}
            />
            <StatRow
              label="Total P&L"
              value={`${isPositive ? "+" : ""}$${pnl.toFixed(2)} (${isPositive ? "+" : ""}${pnlPercent.toFixed(1)}%)`}
              valueColor={isPositive ? colors.positive : colors.negative}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.statsGrid}>
            <StatRow
              label="Market Cap"
              value={holding.marketCap ?? "N/A"}
              tooltipKey="Market Cap"
            />
            <StatRow
              label="P/E Ratio"
              value={holding.pe ? holding.pe.toFixed(1) : "N/A"}
              tooltipKey="P/E Ratio"
            />
            <StatRow
              label="EPS (TTM)"
              value={holding.eps ? `$${holding.eps.toFixed(2)}` : "N/A"}
              tooltipKey="EPS"
            />
            <StatRow
              label="Div. Yield"
              value={holding.dividendYield ? `${holding.dividendYield.toFixed(2)}%` : "N/A"}
              tooltipKey="Dividend Yield"
            />
            <StatRow
              label="Beta"
              value={holding.beta ? holding.beta.toFixed(2) : "N/A"}
              tooltipKey="Beta"
            />
            <StatRow
              label="52-Week Range"
              value={fiftyTwoWeekRange}
              tooltipKey="52-Week Range"
            />
          </View>
        </View>

        {/* Recommendation */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.cardTitleRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Recommendation</Text>
            <Tooltip
              term="Confidence Score"
              definition={TERM_DEFS["Confidence Score"]}
            />
          </View>
          <ConfidenceBar
            rating={holding.recommendation.rating}
            confidence={holding.recommendation.confidence}
          />
          <View style={styles.reasonList}>
            {holding.recommendation.reasons.map((r, i) => (
              <View key={i} style={styles.reason}>
                <View style={[styles.reasonDot, { backgroundColor: colors.tint }]} />
                <Text style={[styles.reasonText, { color: colors.textSecondary }]}>{r}</Text>
              </View>
            ))}
          </View>
          <View style={[styles.updatedRow, { borderTopColor: colors.border }]}>
            <Feather name="clock" size={11} color={colors.textTertiary} />
            <Text style={[styles.updatedText, { color: colors.textTertiary }]}>
              Updated {holding.recommendation.updatedAt}
            </Text>
          </View>
          <View style={[styles.disclaimerBox, { backgroundColor: colors.backgroundTertiary }]}>
            <Feather name="alert-circle" size={11} color={colors.textTertiary} />
            <Text style={[styles.disclaimerText, { color: colors.textTertiary }]}>
              For educational purposes only — not personalized financial advice.
            </Text>
          </View>
        </View>

        {/* News */}
        <View style={styles.newsSection}>
          <View style={styles.newsTitleRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Recent News</Text>
            <View style={styles.sentimentSummary}>
              <View style={[styles.sentDot, { backgroundColor: colors.positive }]} />
              <Text style={[styles.sentimentCount, { color: colors.positive }]}>{posCount}</Text>
              <Text style={[styles.sentimentCount, { color: colors.textTertiary }]}>/</Text>
              <View style={[styles.sentDot, { backgroundColor: colors.negative }]} />
              <Text style={[styles.sentimentCount, { color: colors.negative }]}>{negCount}</Text>
            </View>
          </View>
          <Text style={[styles.newsSub, { color: colors.textTertiary }]}>
            Tap an article to read the full story
          </Text>
          {holding.news.length > 0 ? (
            holding.news.map((item) => <NewsCard key={item.id} item={item} />)
          ) : (
            <View style={[styles.emptyNews, { backgroundColor: colors.backgroundTertiary, borderRadius: 12 }]}>
              <Feather name="rss" size={24} color={colors.textTertiary} />
              <Text style={[styles.emptyNewsText, { color: colors.textSecondary }]}>
                No news available — tap refresh to load
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFoundText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  navRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  navRight: { flexDirection: "row", gap: 8 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  hero: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 },
  tickerBadge: { width: 56, height: 56, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  ticker: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  heroInfo: { flex: 1, gap: 4 },
  name: { fontSize: 19, fontFamily: "Inter_700Bold", lineHeight: 24 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  sector: { fontSize: 13, fontFamily: "Inter_400Regular" },
  websiteRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  website: { fontSize: 12, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12, gap: 14 },
  cardTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  priceLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 4 },
  price: { fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  changeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginTop: 8,
  },
  change: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  rangeSection: { gap: 6 },
  rangeLabels: { flexDirection: "row", justifyContent: "space-between" },
  rangeLabelCenter: { flexDirection: "row", alignItems: "center", gap: 3 },
  rangeLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  rangeTrack: { height: 6, borderRadius: 3, overflow: "visible", position: "relative" },
  rangeFill: { height: "100%", borderRadius: 3 },
  rangeDot: {
    position: "absolute",
    top: -3,
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    borderWidth: 2,
    borderColor: "#fff",
  },
  rangeValues: { flexDirection: "row", justifyContent: "space-between" },
  rangeValue: { fontSize: 11, fontFamily: "Inter_500Medium" },
  divider: { height: 1 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 0, justifyContent: "space-between" },
  reasonList: { gap: 8 },
  reason: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  reasonDot: { width: 4, height: 4, borderRadius: 2, marginTop: 7 },
  reasonText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20, flex: 1 },
  updatedRow: { flexDirection: "row", alignItems: "center", gap: 4, borderTopWidth: 1, paddingTop: 10 },
  updatedText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  disclaimerBox: { flexDirection: "row", alignItems: "flex-start", gap: 6, padding: 10, borderRadius: 8 },
  disclaimerText: { fontSize: 11, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 16 },
  newsSection: { gap: 4, marginBottom: 8 },
  newsTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 2 },
  newsSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 8 },
  sentimentSummary: { flexDirection: "row", alignItems: "center", gap: 4 },
  sentDot: { width: 6, height: 6, borderRadius: 3 },
  sentimentCount: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyNews: { alignItems: "center", padding: 24, gap: 8 },
  emptyNewsText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
