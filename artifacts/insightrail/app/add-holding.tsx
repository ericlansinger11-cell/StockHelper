import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Colors from "@/constants/colors";
import { usePortfolio } from "@/context/PortfolioContext";
import { stockApi } from "@/services/api";
import type { Holding, NewsItem } from "@/context/PortfolioContext";
import type { SearchResult, StockQuote } from "@/services/api";

const MOCK_NEWS_DEFAULT: NewsItem[] = [
  {
    id: "n_default_1",
    title: "Stock added to portfolio — loading live news",
    source: "InsightRail",
    time: "Just now",
    url: "https://finance.yahoo.com",
    sentiment: "neutral",
    summary: "Live news and recommendations will appear after the first data refresh.",
  },
];

function generateRecommendation(costBasis: number, price: number, pe: number | null, beta: number | null) {
  const returnPct = ((price - costBasis) / costBasis) * 100;
  let rating: "buy" | "hold" | "sell" = "hold";
  let confidence = 55;
  const reasons: string[] = [];

  if (returnPct < -15) {
    rating = "sell";
    confidence = 65;
    reasons.push(`Down ${Math.abs(returnPct).toFixed(1)}% from cost basis — consider limiting losses`);
    reasons.push("Review allocation and risk tolerance");
    reasons.push("Monitor for further weakness before re-entering");
  } else if (returnPct < 0) {
    rating = "hold";
    confidence = 52;
    reasons.push("Position slightly below cost — hold for recovery");
    reasons.push("Evaluate upcoming catalysts before selling");
    reasons.push("Ensure position size aligns with your risk profile");
  } else if (returnPct > 25 && pe && pe > 40) {
    rating = "hold";
    confidence = 60;
    reasons.push(`Up ${returnPct.toFixed(1)}% with high P/E — consider locking in partial gains`);
    reasons.push("Elevated valuation leaves less margin of safety");
    reasons.push("Rebalancing may improve overall portfolio risk");
  } else {
    rating = "buy";
    confidence = 62;
    reasons.push("Entry price is attractive relative to current valuation");
    reasons.push("Positive momentum may support further upside");
    reasons.push("Consistent with a diversified growth approach");
  }

  if (beta && beta > 1.5) {
    reasons[reasons.length - 1] = `High beta (${beta.toFixed(1)}) — size position to match your risk tolerance`;
  }

  return {
    rating,
    confidence,
    reasons: reasons.slice(0, 3),
    updatedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  };
}

export default function AddHoldingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const { addHolding } = usePortfolio();

  const [step, setStep] = useState<"search" | "details">("search");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedStock, setSelectedStock] = useState<{ ticker: string; name: string; sector: string | null } | null>(null);
  const [liveQuote, setLiveQuote] = useState<StockQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  const [quantity, setQuantity] = useState("");
  const [costBasis, setCostBasis] = useState("");

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const handleSearch = useCallback(async (q: string) => {
    setQuery(q);
    if (q.trim().length < 1) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await stockApi.search(q.trim());
      setSearchResults(res.results);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleSelectStock = useCallback(async (result: SearchResult) => {
    Haptics.selectionAsync();
    setSelectedStock(result);
    setStep("details");
    setLoadingQuote(true);
    try {
      const quote = await stockApi.getQuote(result.ticker);
      setLiveQuote(quote);
    } catch {
      setLiveQuote(null);
    } finally {
      setLoadingQuote(false);
    }
  }, []);

  const handleAdd = async () => {
    if (!selectedStock) return;
    if (!quantity || !costBasis) {
      Alert.alert("Missing Fields", "Please enter shares and your cost basis.");
      return;
    }
    const qty = parseFloat(quantity);
    const cost = parseFloat(costBasis);
    if (isNaN(qty) || qty <= 0 || isNaN(cost) || cost <= 0) {
      Alert.alert("Invalid Input", "Please enter valid positive numbers.");
      return;
    }

    const price = liveQuote?.price ?? cost;
    const rec = generateRecommendation(cost, price, liveQuote?.pe ?? null, liveQuote?.beta ?? null);

    const newHolding: Omit<Holding, "id"> = {
      ticker: selectedStock.ticker,
      name: liveQuote?.name ?? selectedStock.name,
      quantity: qty,
      costBasis: cost,
      currentPrice: price,
      sector: liveQuote?.sector ?? selectedStock.sector ?? "Other",
      change: liveQuote?.change ?? 0,
      changePercent: liveQuote?.changePercent ?? 0,
      news: MOCK_NEWS_DEFAULT,
      recommendation: rec,
      marketCap: (liveQuote as any)?.marketCapFormatted ?? "N/A",
      pe: liveQuote?.pe ?? null,
      eps: liveQuote?.eps ?? null,
      dividendYield: liveQuote?.dividendYield ?? null,
      fiftyTwoWeekHigh: liveQuote?.fiftyTwoWeekHigh ?? null,
      fiftyTwoWeekLow: liveQuote?.fiftyTwoWeekLow ?? null,
      beta: liveQuote?.beta ?? null,
      description: liveQuote?.description ?? null,
      website: liveQuote?.website ?? null,
      industry: liveQuote?.industry ?? null,
    };

    await addHolding(newHolding);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <Pressable
          onPress={step === "details" ? () => setStep("search") : () => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.backgroundTertiary }]}
        >
          <Feather name={step === "details" ? "arrow-left" : "x"} size={18} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {step === "search" ? "Add Holding" : selectedStock?.ticker ?? "Details"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {step === "search" ? (
        <View style={styles.searchContainer}>
          {/* Search Bar */}
          <View style={[styles.searchBar, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
            <Feather name="search" size={16} color={colors.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search ticker or company name..."
              placeholderTextColor={colors.textTertiary}
              value={query}
              onChangeText={handleSearch}
              autoFocus
              autoCapitalize="characters"
              returnKeyType="search"
            />
            {searching && <ActivityIndicator size="small" color={colors.tint} />}
            {!searching && query.length > 0 && (
              <Pressable onPress={() => { setQuery(""); setSearchResults([]); }}>
                <Feather name="x-circle" size={16} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>

          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.ticker}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={() =>
              query.length === 0 ? (
                <View style={styles.emptySearch}>
                  <Feather name="trending-up" size={36} color={colors.textTertiary} />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>Search any stock</Text>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    Type a ticker (AAPL) or company name to find stocks
                  </Text>
                </View>
              ) : !searching ? (
                <View style={styles.emptySearch}>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    No results found for "{query}"
                  </Text>
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectStock(item)}
                style={({ pressed }) => [
                  styles.resultItem,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.cardBorder,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <View style={[styles.resultTicker, { backgroundColor: colors.backgroundTertiary }]}>
                  <Text style={[styles.resultTickerText, { color: colors.tint }]}>{item.ticker}</Text>
                </View>
                <View style={styles.resultInfo}>
                  <Text style={[styles.resultName, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.resultMeta, { color: colors.textTertiary }]}>
                    {item.exchange}{item.sector ? ` · ${item.sector}` : ""}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.textTertiary} />
              </Pressable>
            )}
            contentContainerStyle={styles.resultList}
          />
        </View>
      ) : (
        <FlatList
          data={[]}
          renderItem={null}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={() => (
            <View style={styles.detailContainer}>
              {/* Live quote card */}
              {loadingQuote ? (
                <View style={[styles.quoteLoading, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <ActivityIndicator color={colors.tint} />
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                    Loading live data for {selectedStock?.ticker}...
                  </Text>
                </View>
              ) : liveQuote ? (
                <View style={[styles.quoteCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <View style={styles.quoteHeader}>
                    <View>
                      <Text style={[styles.quoteName, { color: colors.text }]} numberOfLines={1}>
                        {liveQuote.name}
                      </Text>
                      {liveQuote.sector && (
                        <Text style={[styles.quoteSector, { color: colors.textTertiary }]}>
                          {liveQuote.industry ?? liveQuote.sector}
                        </Text>
                      )}
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={[styles.quotePrice, { color: colors.text }]}>
                        ${liveQuote.price.toFixed(2)}
                      </Text>
                      <Text style={[styles.quoteChange, {
                        color: liveQuote.changePercent >= 0 ? colors.positive : colors.negative
                      }]}>
                        {liveQuote.changePercent >= 0 ? "+" : ""}{liveQuote.changePercent.toFixed(2)}%
                      </Text>
                    </View>
                  </View>
                  <View style={styles.quoteMeta}>
                    {liveQuote.pe && (
                      <View style={[styles.metaPill, { backgroundColor: colors.backgroundTertiary }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>P/E</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>{liveQuote.pe.toFixed(1)}</Text>
                      </View>
                    )}
                    {liveQuote.marketCap && (
                      <View style={[styles.metaPill, { backgroundColor: colors.backgroundTertiary }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Cap</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>
                          {(liveQuote as any).marketCapFormatted ?? "N/A"}
                        </Text>
                      </View>
                    )}
                    {liveQuote.dividendYield && (
                      <View style={[styles.metaPill, { backgroundColor: colors.backgroundTertiary }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Yield</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>{liveQuote.dividendYield.toFixed(2)}%</Text>
                      </View>
                    )}
                    {liveQuote.beta && (
                      <View style={[styles.metaPill, { backgroundColor: colors.backgroundTertiary }]}>
                        <Text style={[styles.metaLabel, { color: colors.textTertiary }]}>Beta</Text>
                        <Text style={[styles.metaValue, { color: colors.text }]}>{liveQuote.beta.toFixed(2)}</Text>
                      </View>
                    )}
                  </View>
                  {liveQuote.description && (
                    <Text style={[styles.quoteDesc, { color: colors.textSecondary }]} numberOfLines={3}>
                      {liveQuote.description}
                    </Text>
                  )}
                </View>
              ) : null}

              {/* Position inputs */}
              <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.formTitle, { color: colors.text }]}>Your Position</Text>
                <View style={styles.formField}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Shares Owned</Text>
                  <View style={[styles.inputRow, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="e.g. 10"
                      placeholderTextColor={colors.textTertiary}
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                    />
                  </View>
                </View>
                <View style={styles.formField}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Cost Basis / Share (your purchase price)</Text>
                  <View style={[styles.inputRow, { backgroundColor: colors.backgroundTertiary, borderColor: colors.border }]}>
                    <Text style={[styles.prefix, { color: colors.tint }]}>$</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text }]}
                      placeholder="e.g. 145.00"
                      placeholderTextColor={colors.textTertiary}
                      value={costBasis}
                      onChangeText={setCostBasis}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                    />
                  </View>
                </View>

                {/* Live return preview */}
                {quantity && costBasis && liveQuote && (
                  <View style={[styles.returnPreview, {
                    backgroundColor: (() => {
                      const ret = ((liveQuote.price - parseFloat(costBasis)) / parseFloat(costBasis)) * 100;
                      return ret >= 0 ? colors.sentimentPositive : colors.sentimentNegative;
                    })()
                  }]}>
                    {(() => {
                      const qty = parseFloat(quantity);
                      const cost = parseFloat(costBasis);
                      const price = liveQuote.price;
                      const pnl = (price - cost) * qty;
                      const pct = ((price - cost) / cost) * 100;
                      const isPos = pnl >= 0;
                      return (
                        <>
                          <Feather
                            name={isPos ? "trending-up" : "trending-down"}
                            size={14}
                            color={isPos ? colors.positive : colors.negative}
                          />
                          <Text style={[styles.returnText, { color: isPos ? colors.positive : colors.negative }]}>
                            {isPos ? "+" : ""}${pnl.toFixed(2)} ({isPos ? "+" : ""}{pct.toFixed(1)}%) unrealized P&L
                          </Text>
                        </>
                      );
                    })()}
                  </View>
                )}
              </View>

              <Pressable
                onPress={handleAdd}
                style={({ pressed }) => [
                  styles.addBtn,
                  { backgroundColor: colors.tint, opacity: pressed ? 0.9 : 1 },
                ]}
              >
                <Feather name="plus-circle" size={18} color="#fff" />
                <Text style={styles.addBtnText}>Add to Portfolio</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  searchContainer: { flex: 1, paddingHorizontal: 16 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
  resultList: { paddingBottom: 60, gap: 8 },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  resultTicker: { width: 52, height: 52, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  resultTickerText: { fontSize: 12, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  resultMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  emptySearch: { alignItems: "center", paddingTop: 60, gap: 12, paddingHorizontal: 16 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  detailContainer: { padding: 16, gap: 14, paddingBottom: 60 },
  quoteLoading: {
    borderRadius: 16, borderWidth: 1, padding: 20,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  quoteCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  quoteHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  quoteName: { fontSize: 17, fontFamily: "Inter_700Bold", maxWidth: 200 },
  quoteSector: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  quotePrice: { fontSize: 22, fontFamily: "Inter_700Bold" },
  quoteChange: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  quoteMeta: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metaPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  metaLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  metaValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  quoteDesc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  formCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  formTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  formField: { gap: 6 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  inputRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, height: 48, gap: 6,
  },
  prefix: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  input: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
  returnPreview: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 10,
  },
  returnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 16, borderRadius: 14,
  },
  addBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
