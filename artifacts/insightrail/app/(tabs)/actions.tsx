import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { ConfidenceBar } from "@/components/ui/ConfidenceBar";
import { SentimentTag } from "@/components/ui/SentimentTag";
import { usePortfolio } from "@/context/PortfolioContext";
import type { Holding } from "@/context/PortfolioContext";

function ActionItem({ holding }: { holding: Holding }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const { recommendation } = holding;

  const overallSentiment =
    holding.news.filter((n) => n.sentiment === "positive").length >
    holding.news.filter((n) => n.sentiment === "negative").length
      ? "positive"
      : holding.news.filter((n) => n.sentiment === "negative").length >
          holding.news.filter((n) => n.sentiment === "positive").length
        ? "negative"
        : "neutral";

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/holding/[id]",
          params: { id: holding.id },
        })
      }
      style={({ pressed }) => [
        styles.actionCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.tickerBadge, { backgroundColor: colors.backgroundTertiary }]}>
          <Text style={[styles.ticker, { color: colors.tint }]}>{holding.ticker}</Text>
        </View>
        <View style={styles.nameBlock}>
          <Text style={[styles.name, { color: colors.text }]}>{holding.name}</Text>
          <SentimentTag sentiment={overallSentiment} size="sm" />
        </View>
        <Feather name="chevron-right" size={16} color={colors.textTertiary} />
      </View>

      <View style={styles.recBlock}>
        <ConfidenceBar
          rating={recommendation.rating}
          confidence={recommendation.confidence}
        />
      </View>

      <View style={styles.reasonList}>
        {recommendation.reasons.map((reason, i) => (
          <View key={i} style={styles.reason}>
            <View style={[styles.reasonDot, { backgroundColor: colors.tint }]} />
            <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
              {reason}
            </Text>
          </View>
        ))}
      </View>

      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <Feather name="clock" size={12} color={colors.textTertiary} />
        <Text style={[styles.updated, { color: colors.textTertiary }]}>
          Updated {recommendation.updatedAt}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ActionsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const { holdings } = usePortfolio();

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const sorted = [...holdings].sort((a, b) => {
    const order: Record<string, number> = { sell: 0, buy: 1, hold: 2 };
    const ratingDiff =
      order[a.recommendation.rating] - order[b.recommendation.rating];
    if (ratingDiff !== 0) return ratingDiff;
    return b.recommendation.confidence - a.recommendation.confidence;
  });

  const sells = sorted.filter((h) => h.recommendation.rating === "sell");
  const buys = sorted.filter((h) => h.recommendation.rating === "buy");
  const holds = sorted.filter((h) => h.recommendation.rating === "hold");

  type Section = { key: string; title: string; data: Holding[] };

  const sections: Section[] = [
    sells.length > 0 && { key: "sell", title: "Consider Selling", data: sells },
    buys.length > 0 && { key: "buy", title: "Consider Buying More", data: buys },
    holds.length > 0 && { key: "hold", title: "Hold for Now", data: holds },
  ].filter(Boolean) as Section[];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={() => (
          <View style={{ paddingTop: topPadding + 8 }}>
            <Text style={[styles.screenTitle, { color: colors.textSecondary }]}>
              Action Center
            </Text>
            <Text style={[styles.headline, { color: colors.text }]}>
              Today's Recommendations
            </Text>
            <View style={[styles.disclaimer, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
              <Feather name="info" size={12} color={colors.textTertiary} />
              <Text style={[styles.disclaimerText, { color: colors.textTertiary }]}>
                For educational purposes only, not personalized financial advice.
              </Text>
            </View>
          </View>
        )}
        renderItem={({ item: section }) => (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View
                style={[
                  styles.sectionDot,
                  {
                    backgroundColor:
                      section.key === "sell"
                        ? colors.sell
                        : section.key === "buy"
                          ? colors.buy
                          : colors.hold,
                  },
                ]}
              />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {section.title}
              </Text>
              <View style={[styles.countBadge, { backgroundColor: colors.backgroundTertiary }]}>
                <Text style={[styles.countText, { color: colors.textSecondary }]}>
                  {section.data.length}
                </Text>
              </View>
            </View>
            {section.data.map((holding) => (
              <ActionItem key={holding.id} holding={holding} />
            ))}
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="zap" size={40} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No actions yet
            </Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Add holdings to see personalized recommendations
            </Text>
          </View>
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  screenTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  headline: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  disclaimer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 20,
  },
  disclaimerText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  countBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  actionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  tickerBadge: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  ticker: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  nameBlock: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  recBlock: {
    gap: 6,
  },
  reasonList: {
    gap: 6,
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
    marginTop: 6,
  },
  reasonText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  updated: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
