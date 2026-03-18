import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState } from "react";
import Colors from "@/constants/colors";
import { usePortfolio } from "@/context/PortfolioContext";
import type { Budget } from "@/context/PortfolioContext";

const RECURRING_OPTIONS: Budget["recurring"][] = ["none", "weekly", "monthly"];

export default function BudgeterScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const { budget, setBudget, suggestions, totalValue, holdings } = usePortfolio();

  const [localAmount, setLocalAmount] = useState(String(budget.amount));
  const [localMax, setLocalMax] = useState(String(budget.maxPerPosition));
  const [localBuffer, setLocalBuffer] = useState(String(budget.cashBuffer));
  const [recurring, setRecurring] = useState<Budget["recurring"]>(budget.recurring);
  const [saved, setSaved] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const bottomPadding = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSave = async () => {
    const newBudget: Budget = {
      amount: parseFloat(localAmount) || 0,
      maxPerPosition: parseFloat(localMax) || 0,
      cashBuffer: parseFloat(localBuffer) || 0,
      recurring,
    };
    await setBudget(newBudget);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const deployable = parseFloat(localAmount) - parseFloat(localBuffer);
  const suggestedTotal = suggestions.reduce(
    (s, sg) => s + sg.suggestedShares * sg.currentPrice,
    0
  );

  const sectors = [...new Set(holdings.map((h) => h.sector))];
  const afterAlloc = sectors.map((s) => {
    const current = holdings
      .filter((h) => h.sector === s)
      .reduce((sum, h) => sum + h.currentPrice * h.quantity, 0);
    const added = suggestions
      .filter((sg) =>
        holdings.find((h) => h.ticker === sg.ticker && h.sector === s)
      )
      .reduce((sum, sg) => sum + sg.suggestedShares * sg.currentPrice, 0);
    return { sector: s, current, added };
  });

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPadding + 8, paddingBottom: bottomPadding + 100 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.screenTitle, { color: colors.textSecondary }]}>
        Budgeter
      </Text>
      <Text style={[styles.headline, { color: colors.text }]}>
        Optimize Your Investments
      </Text>

      {/* Budget Inputs */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Budget Settings</Text>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Investment Amount</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
            <Text style={[styles.currencyPrefix, { color: colors.tint }]}>$</Text>
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={localAmount}
              onChangeText={setLocalAmount}
              keyboardType="decimal-pad"
              placeholder="500"
              placeholderTextColor={colors.textTertiary}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Recurring</Text>
          <View style={styles.toggleRow}>
            {RECURRING_OPTIONS.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => {
                  setRecurring(opt);
                  Haptics.selectionAsync();
                }}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      recurring === opt
                        ? colors.tint
                        : colors.backgroundTertiary,
                    borderColor:
                      recurring === opt ? colors.tint : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color:
                        recurring === opt ? "#fff" : colors.textSecondary,
                    },
                  ]}
                >
                  {opt === "none" ? "One-time" : opt.charAt(0).toUpperCase() + opt.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldRow}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Max Per Position</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
              <Text style={[styles.currencyPrefix, { color: colors.tint }]}>$</Text>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={localMax}
                onChangeText={setLocalMax}
                keyboardType="decimal-pad"
                placeholder="200"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
          </View>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Cash Buffer</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
              <Text style={[styles.currencyPrefix, { color: colors.tint }]}>$</Text>
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={localBuffer}
                onChangeText={setLocalBuffer}
                keyboardType="decimal-pad"
                placeholder="100"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: saved ? "#00A87E" : colors.tint,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Feather
            name={saved ? "check" : "save"}
            size={16}
            color="#fff"
          />
          <Text style={styles.saveBtnText}>{saved ? "Saved!" : "Apply Budget"}</Text>
        </Pressable>
      </View>

      {/* Summary */}
      {parseFloat(localAmount) > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Deployment Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Budget</Text>
            <Text style={[styles.summaryValue, { color: colors.text }]}>
              ${parseFloat(localAmount).toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Cash Buffer</Text>
            <Text style={[styles.summaryValue, { color: colors.textSecondary }]}>
              -${parseFloat(localBuffer || "0").toFixed(2)}
            </Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryDivider, { borderTopColor: colors.border }]}>
            <Text style={[styles.summaryLabel, { color: colors.text, fontFamily: "Inter_600SemiBold" }]}>
              Deployable Capital
            </Text>
            <Text style={[styles.summaryValue, { color: colors.tint, fontFamily: "Inter_700Bold" }]}>
              ${Math.max(0, deployable).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      {/* Suggestions */}
      {suggestions.length > 0 ? (
        <View style={styles.suggestionsSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Suggested Buys</Text>
          {suggestions.map((sg) => (
            <View
              key={sg.ticker}
              style={[styles.suggestionCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            >
              <View style={styles.sugHeader}>
                <View style={[styles.tickerBadge, { backgroundColor: colors.backgroundTertiary }]}>
                  <Text style={[styles.sugTicker, { color: colors.tint }]}>{sg.ticker}</Text>
                </View>
                <View style={styles.sugInfo}>
                  <Text style={[styles.sugName, { color: colors.text }]}>{sg.name}</Text>
                  <Text style={[styles.sugRationale, { color: colors.textSecondary }]}>{sg.rationale}</Text>
                </View>
              </View>
              <View style={[styles.sugFooter, { backgroundColor: colors.sentimentPositive }]}>
                <Text style={[styles.sugShares, { color: colors.positive }]}>
                  Buy {sg.suggestedShares} share{sg.suggestedShares !== 1 ? "s" : ""}
                </Text>
                <Text style={[styles.sugCost, { color: colors.positive }]}>
                  ≈ ${(sg.suggestedShares * sg.currentPrice).toFixed(2)}
                </Text>
              </View>
            </View>
          ))}

          <View style={[styles.totalRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Suggested</Text>
            <Text style={[styles.totalAmount, { color: colors.tint }]}>
              ${suggestedTotal.toFixed(2)}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.noSuggestions}>
          <Feather name="dollar-sign" size={40} color={colors.textTertiary} />
          <Text style={[styles.noSugText, { color: colors.text }]}>No suggestions yet</Text>
          <Text style={[styles.noSugSub, { color: colors.textSecondary }]}>
            Add holdings rated Buy and set a budget to see allocation suggestions
          </Text>
        </View>
      )}

      {/* Before/After Allocation */}
      {afterAlloc.length > 0 && suggestions.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>After Action Preview</Text>
          <Text style={[styles.allocSubtitle, { color: colors.textSecondary }]}>Projected portfolio after suggestions</Text>
          {afterAlloc.map((a, i) => {
            const newTotal = totalValue + suggestedTotal;
            const newSectorVal = a.current + a.added;
            const pct = newTotal > 0 ? (newSectorVal / newTotal) * 100 : 0;
            return (
              <View key={a.sector} style={styles.allocRow}>
                <View style={styles.allocLabelRow}>
                  <View style={[styles.allocDot, { backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] }]} />
                  <Text style={[styles.allocSector, { color: colors.text }]}>{a.sector}</Text>
                  {a.added > 0 && (
                    <View style={[styles.addedBadge, { backgroundColor: colors.sentimentPositive }]}>
                      <Text style={[styles.addedText, { color: colors.positive }]}>
                        +${a.added.toFixed(0)}
                      </Text>
                    </View>
                  )}
                </View>
                <View style={[styles.allocBarTrack, { backgroundColor: colors.backgroundTertiary }]}>
                  <View
                    style={[
                      styles.allocBarFill,
                      { width: `${pct}%`, backgroundColor: SECTOR_COLORS[i % SECTOR_COLORS.length] },
                    ]}
                  />
                </View>
                <Text style={[styles.allocPct, { color: colors.textSecondary }]}>{pct.toFixed(0)}%</Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const SECTOR_COLORS = ["#00C896", "#FFB830", "#4F8EF7", "#FF4757", "#A855F7", "#FB923C"];

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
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
    marginBottom: 20,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    gap: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  field: {
    gap: 6,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 12,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
    gap: 4,
  },
  currencyPrefix: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  toggleRow: {
    flexDirection: "row",
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  toggleText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 4,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  summaryValue: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  summaryDivider: {
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  suggestionsSection: {
    gap: 4,
    marginBottom: 16,
  },
  suggestionCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 10,
  },
  sugHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
  },
  tickerBadge: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  sugTicker: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  sugInfo: {
    flex: 1,
    gap: 3,
  },
  sugName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  sugRationale: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  sugFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sugShares: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  sugCost: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  totalAmount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  noSuggestions: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  noSugText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  noSugSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  allocSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: -8,
  },
  allocRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  allocLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    width: 130,
  },
  allocDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  allocSector: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  addedBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  addedText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  allocBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  allocBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  allocPct: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    minWidth: 28,
    textAlign: "right",
  },
});
