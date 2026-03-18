import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import Colors from "@/constants/colors";
import type { Holding } from "@/context/PortfolioContext";
import { ConfidenceBar } from "@/components/ui/ConfidenceBar";

interface Props {
  holding: Holding;
}

export function HoldingCard({ holding }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];

  const marketValue = holding.currentPrice * holding.quantity;
  const pnl = (holding.currentPrice - holding.costBasis) * holding.quantity;
  const pnlPercent = ((holding.currentPrice - holding.costBasis) / holding.costBasis) * 100;
  const isPositive = pnl >= 0;

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/holding/[id]",
          params: { id: holding.id },
        })
      }
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.left}>
          <View style={[styles.tickerBadge, { backgroundColor: colors.backgroundTertiary }]}>
            <Text style={[styles.ticker, { color: colors.tint }]}>{holding.ticker}</Text>
          </View>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {holding.name}
            </Text>
            <Text style={[styles.sector, { color: colors.textTertiary }]}>
              {holding.sector}
            </Text>
          </View>
        </View>
        <View style={styles.right}>
          <Text style={[styles.value, { color: colors.text }]}>
            ${marketValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
          <View style={[styles.pnlBadge, { backgroundColor: isPositive ? colors.sentimentPositive : colors.sentimentNegative }]}>
            <Feather
              name={isPositive ? "arrow-up" : "arrow-down"}
              size={10}
              color={isPositive ? colors.positive : colors.negative}
            />
            <Text style={[styles.pnl, { color: isPositive ? colors.positive : colors.negative }]}>
              ${Math.abs(pnl).toFixed(2)} ({Math.abs(pnlPercent).toFixed(1)}%)
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.priceRow}>
          <Text style={[styles.price, { color: colors.text }]}>
            ${holding.currentPrice.toFixed(2)}
          </Text>
          <Text style={[styles.change, { color: holding.changePercent >= 0 ? colors.positive : colors.negative }]}>
            {holding.changePercent >= 0 ? "+" : ""}{holding.changePercent.toFixed(2)}%
          </Text>
          <Text style={[styles.qty, { color: colors.textSecondary }]}>
            {holding.quantity} shares
          </Text>
        </View>
        <View style={styles.recRow}>
          <ConfidenceBar
            rating={holding.recommendation.rating}
            confidence={holding.recommendation.confidence}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  tickerBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  ticker: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  nameRow: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  sector: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  right: {
    alignItems: "flex-end",
    gap: 4,
  },
  value: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  pnlBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pnl: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  footer: {
    gap: 8,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  price: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  change: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  qty: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginLeft: "auto",
  },
  recRow: {
    marginTop: 2,
  },
});
