import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import {
  Alert,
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
import { usePortfolio } from "@/context/PortfolioContext";
import type { Sentiment } from "@/context/PortfolioContext";

export default function HoldingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { holdings, removeHolding } = usePortfolio();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();

  const holding = holdings.find((h) => h.id === id);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  if (!holding) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFoundText, { color: colors.text }]}>
          Holding not found
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: colors.tint, fontFamily: "Inter_500Medium" }}>
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  const marketValue = holding.currentPrice * holding.quantity;
  const pnl = (holding.currentPrice - holding.costBasis) * holding.quantity;
  const pnlPercent =
    ((holding.currentPrice - holding.costBasis) / holding.costBasis) * 100;
  const isPositive = pnl >= 0;

  const posCount = holding.news.filter((n) => n.sentiment === "positive").length;
  const negCount = holding.news.filter((n) => n.sentiment === "negative").length;
  const overallSentiment: Sentiment =
    posCount > negCount ? "positive" : negCount > posCount ? "negative" : "neutral";

  const handleDelete = () => {
    Alert.alert(
      "Remove Holding",
      `Remove ${holding.ticker} from your portfolio?`,
      [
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
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPadding + 4, paddingBottom: 60 },
        ]}
      >
        {/* Nav header */}
        <View style={styles.navRow}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.backgroundTertiary }]}
          >
            <Feather name="chevron-left" size={20} color={colors.text} />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            style={[styles.deleteBtn, { backgroundColor: colors.sentimentNegative }]}
          >
            <Feather name="trash-2" size={16} color={colors.negative} />
          </Pressable>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={[styles.tickerBadge, { backgroundColor: colors.backgroundTertiary }]}>
            <Text style={[styles.ticker, { color: colors.tint }]}>
              {holding.ticker}
            </Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={[styles.name, { color: colors.text }]}>{holding.name}</Text>
            <View style={styles.heroMeta}>
              <Text style={[styles.sector, { color: colors.textTertiary }]}>
                {holding.sector}
              </Text>
              <SentimentTag sentiment={overallSentiment} size="sm" />
            </View>
          </View>
        </View>

        {/* Price Block */}
        <View style={[styles.priceCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.priceLabel, { color: colors.textSecondary }]}>
                Current Price
              </Text>
              <Text style={[styles.price, { color: colors.text }]}>
                ${holding.currentPrice.toFixed(2)}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text
                style={[
                  styles.change,
                  {
                    color:
                      holding.changePercent >= 0
                        ? colors.positive
                        : colors.negative,
                  },
                ]}
              >
                {holding.changePercent >= 0 ? "+" : ""}
                {holding.changePercent.toFixed(2)}% today
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                Market Value
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                ${marketValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                Shares
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {holding.quantity}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                Cost Basis
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                ${holding.costBasis.toFixed(2)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                Total P&L
              </Text>
              <Text
                style={[
                  styles.statValue,
                  { color: isPositive ? colors.positive : colors.negative },
                ]}
              >
                {isPositive ? "+" : ""}${pnl.toFixed(2)} ({isPositive ? "+" : ""}
                {pnlPercent.toFixed(1)}%)
              </Text>
            </View>
          </View>

          {/* Fundamentals */}
          {(holding.marketCap || holding.pe || holding.dividendYield !== null) && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.statsGrid}>
                {holding.marketCap && (
                  <View style={styles.statItem}>
                    <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                      Market Cap
                    </Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                      {holding.marketCap}
                    </Text>
                  </View>
                )}
                {holding.pe !== null && (
                  <View style={styles.statItem}>
                    <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                      P/E Ratio
                    </Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                      {holding.pe?.toFixed(1) ?? "N/A"}
                    </Text>
                  </View>
                )}
                {holding.dividendYield !== null && (
                  <View style={styles.statItem}>
                    <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
                      Div. Yield
                    </Text>
                    <Text style={[styles.statValue, { color: colors.text }]}>
                      {holding.dividendYield?.toFixed(2) ?? "N/A"}%
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>

        {/* Recommendation */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recommendation
          </Text>
          <ConfidenceBar
            rating={holding.recommendation.rating}
            confidence={holding.recommendation.confidence}
          />
          <View style={styles.reasonList}>
            {holding.recommendation.reasons.map((r, i) => (
              <View key={i} style={styles.reason}>
                <View style={[styles.reasonDot, { backgroundColor: colors.tint }]} />
                <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
                  {r}
                </Text>
              </View>
            ))}
          </View>
          <View style={[styles.updatedRow, { borderTopColor: colors.border }]}>
            <Feather name="clock" size={11} color={colors.textTertiary} />
            <Text style={[styles.updatedText, { color: colors.textTertiary }]}>
              Updated {holding.recommendation.updatedAt}
            </Text>
          </View>
          <View style={[styles.disclaimer, { backgroundColor: colors.backgroundTertiary }]}>
            <Text style={[styles.disclaimerText, { color: colors.textTertiary }]}>
              For educational purposes only, not financial advice.
            </Text>
          </View>
        </View>

        {/* News */}
        <View style={styles.newsSection}>
          <View style={styles.newsTitleRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Recent News
            </Text>
            <View style={styles.sentimentSummary}>
              <Text style={[styles.sentimentCount, { color: colors.positive }]}>
                {posCount} pos
              </Text>
              <Text style={[styles.sentimentCount, { color: colors.textTertiary }]}>/</Text>
              <Text style={[styles.sentimentCount, { color: colors.negative }]}>
                {negCount} neg
              </Text>
            </View>
          </View>
          {holding.news.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 16,
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  notFoundText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  navRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  tickerBadge: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ticker: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  heroInfo: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sector: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  priceCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  priceLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 4,
  },
  price: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  change: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
  divider: {
    height: 1,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  statItem: {
    width: "45%",
    gap: 2,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  statValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  reasonList: {
    gap: 8,
  },
  reason: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  reasonDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 7,
  },
  reasonText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    flex: 1,
  },
  updatedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  updatedText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  disclaimer: {
    padding: 10,
    borderRadius: 8,
  },
  disclaimerText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  newsSection: {
    gap: 4,
    marginBottom: 8,
  },
  newsTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sentimentSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  sentimentCount: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
