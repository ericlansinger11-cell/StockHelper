import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { HoldingCard } from "@/components/HoldingCard";
import { usePortfolio } from "@/context/PortfolioContext";

export default function PortfolioScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const {
    holdings,
    totalValue,
    totalPnL,
    totalPnLPercent,
    riskScore,
  } = usePortfolio();

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const isPositive = totalPnL >= 0;

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const sectors = [...new Set(holdings.map((h) => h.sector))];
  const sectorAlloc = sectors.map((s) => {
    const val = holdings
      .filter((h) => h.sector === s)
      .reduce((sum, h) => sum + h.currentPrice * h.quantity, 0);
    return { sector: s, value: val, pct: totalValue > 0 ? (val / totalValue) * 100 : 0 };
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={holdings}
        keyExtractor={(item) => item.id}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
          />
        }
        ListHeaderComponent={() => (
          <View style={{ paddingTop: topPadding + 8 }}>
            {/* Header */}
            <View style={styles.topRow}>
              <View>
                <Text style={[styles.screenTitle, { color: colors.textSecondary }]}>Portfolio</Text>
              </View>
              <Pressable
                onPress={() => router.push("/add-holding")}
                style={[styles.addBtn, { backgroundColor: colors.tint }]}
              >
                <Feather name="plus" size={18} color="#fff" />
              </Pressable>
            </View>

            {/* Portfolio Summary Card */}
            <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={styles.summaryTop}>
                <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                  Total Value
                </Text>
                <View style={[styles.riskBadge, { backgroundColor: riskScore >= 7 ? colors.sentimentNegative : riskScore >= 4 ? "#FFF8E0" : colors.sentimentPositive }]}>
                  <Text style={[styles.riskText, { color: riskScore >= 7 ? colors.negative : riskScore >= 4 ? "#B37A00" : colors.positive }]}>
                    Risk {riskScore}/10
                  </Text>
                </View>
              </View>
              <Text style={[styles.totalValue, { color: colors.text }]}>
                ${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
              <View style={styles.pnlRow}>
                <Feather
                  name={isPositive ? "trending-up" : "trending-down"}
                  size={16}
                  color={isPositive ? colors.positive : colors.negative}
                />
                <Text style={[styles.pnl, { color: isPositive ? colors.positive : colors.negative }]}>
                  {isPositive ? "+" : ""}${totalPnL.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({isPositive ? "+" : ""}{totalPnLPercent.toFixed(1)}%) all time
                </Text>
              </View>

              {/* Sector allocation mini bars */}
              {sectorAlloc.length > 0 && (
                <View style={styles.allocSection}>
                  <Text style={[styles.allocTitle, { color: colors.textTertiary }]}>
                    Allocation
                  </Text>
                  <View style={styles.allocBar}>
                    {sectorAlloc.map((s, i) => (
                      <View
                        key={s.sector}
                        style={[
                          styles.allocSegment,
                          {
                            flex: s.pct,
                            backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length],
                            borderRadius: i === 0 ? 4 : i === sectorAlloc.length - 1 ? 4 : 0,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.allocLegend}>
                    {sectorAlloc.map((s, i) => (
                      <View key={s.sector} style={styles.legendItem}>
                        <View
                          style={[styles.legendDot, { backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] }]}
                        />
                        <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                          {s.sector} {s.pct.toFixed(0)}%
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Holdings</Text>
          </View>
        )}
        renderItem={({ item }) => <HoldingCard holding={item} />}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="briefcase" size={40} color={colors.textTertiary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No holdings yet</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Tap the + button to add your first stock
            </Text>
          </View>
        )}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const SECTOR_COLORS = ["#00C896", "#FFB830", "#4F8EF7", "#FF4757", "#A855F7", "#FB923C"];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  screenTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 24,
    gap: 8,
  },
  summaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  riskBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  riskText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  totalValue: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  pnlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  pnl: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  allocSection: {
    marginTop: 12,
    gap: 8,
  },
  allocTitle: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  allocBar: {
    flexDirection: "row",
    height: 6,
    borderRadius: 4,
    overflow: "hidden",
    gap: 1,
  },
  allocSegment: {
    height: "100%",
  },
  allocLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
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
