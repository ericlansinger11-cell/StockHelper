import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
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
import Colors from "@/constants/colors";
import { usePortfolio } from "@/context/PortfolioContext";
import type { Holding, NewsItem, Recommendation } from "@/context/PortfolioContext";

const SECTORS = [
  "Technology",
  "Healthcare",
  "Financials",
  "Consumer",
  "Energy",
  "Semiconductors",
  "Real Estate",
  "Utilities",
  "Industrials",
  "Materials",
  "Other",
];

const MOCK_NEWS_DEFAULT: NewsItem[] = [
  {
    id: "n_default_1",
    title: "Market update: Mixed signals from Fed",
    source: "Bloomberg",
    time: "1h ago",
    sentiment: "neutral",
    summary: "Federal Reserve signals cautious approach to rate decisions.",
  },
  {
    id: "n_default_2",
    title: "Sector rotation continues in equity markets",
    source: "Reuters",
    time: "3h ago",
    sentiment: "neutral",
    summary: "Investors move capital between growth and value sectors.",
  },
];

function generateRecommendation(costBasis: number, currentPrice: number): Recommendation {
  const returnPct = ((currentPrice - costBasis) / costBasis) * 100;
  let rating: "buy" | "hold" | "sell" = "hold";
  let confidence = 55;
  const reasons: string[] = [];

  if (returnPct < -15) {
    rating = "sell";
    confidence = 65;
    reasons.push("Position is significantly below your cost basis");
    reasons.push("Consider stopping losses to preserve capital");
    reasons.push("Review sector allocation and risk exposure");
  } else if (returnPct > 20) {
    rating = "hold";
    confidence = 60;
    reasons.push("Strong gains — consider taking partial profits");
    reasons.push("Monitor for signs of trend reversal");
    reasons.push("Position size may warrant rebalancing");
  } else if (returnPct > 5) {
    rating = "hold";
    confidence = 55;
    reasons.push("Positive momentum within expected range");
    reasons.push("Fundamentals suggest continued growth potential");
    reasons.push("Aligned with moderate risk profile");
  } else {
    rating = "buy";
    confidence = 62;
    reasons.push("Attractive entry price near cost basis");
    reasons.push("Market conditions favor adding to position");
    reasons.push("Diversification benefits for portfolio balance");
  }

  return {
    rating,
    confidence,
    reasons,
    updatedAt: "Just now",
  };
}

export default function AddHoldingScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const { addHolding } = usePortfolio();

  const [ticker, setTicker] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");
  const [sector, setSector] = useState("Technology");
  const [sectorOpen, setSectorOpen] = useState(false);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const handleAdd = () => {
    if (!ticker.trim() || !name.trim() || !quantity || !costBasis || !currentPrice) {
      Alert.alert("Missing Fields", "Please fill in all required fields.");
      return;
    }
    const qty = parseFloat(quantity);
    const cost = parseFloat(costBasis);
    const price = parseFloat(currentPrice);

    if (isNaN(qty) || qty <= 0 || isNaN(cost) || cost <= 0 || isNaN(price) || price <= 0) {
      Alert.alert("Invalid Input", "Please enter valid positive numbers.");
      return;
    }

    const changePct = ((price - cost) / cost) * 100;
    const changeAbs = price - cost;

    const newHolding: Omit<Holding, "id"> = {
      ticker: ticker.toUpperCase().trim(),
      name: name.trim(),
      quantity: qty,
      costBasis: cost,
      currentPrice: price,
      sector,
      change: changeAbs,
      changePercent: changePct,
      news: MOCK_NEWS_DEFAULT,
      recommendation: generateRecommendation(cost, price),
      marketCap: "N/A",
      pe: null,
      dividendYield: null,
    };

    addHolding(newHolding);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPadding + 8, paddingBottom: insets.bottom + 40 },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.backgroundTertiary }]}
          >
            <Feather name="x" size={18} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Add Holding</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Form */}
        <View style={styles.form}>
          <FormField
            label="Ticker Symbol *"
            placeholder="e.g. AAPL"
            value={ticker}
            onChangeText={(t) => setTicker(t.toUpperCase())}
            colors={colors}
            autoCapitalize="characters"
          />
          <FormField
            label="Company Name *"
            placeholder="e.g. Apple Inc."
            value={name}
            onChangeText={setName}
            colors={colors}
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <FormField
                label="Shares *"
                placeholder="10"
                value={quantity}
                onChangeText={setQuantity}
                colors={colors}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.halfField}>
              <FormField
                label="Cost Basis / Share *"
                placeholder="145.00"
                value={costBasis}
                onChangeText={setCostBasis}
                colors={colors}
                keyboardType="decimal-pad"
                prefix="$"
              />
            </View>
          </View>

          <FormField
            label="Current Price *"
            placeholder="189.50"
            value={currentPrice}
            onChangeText={setCurrentPrice}
            colors={colors}
            keyboardType="decimal-pad"
            prefix="$"
          />

          {/* Sector picker */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Sector</Text>
            <Pressable
              onPress={() => setSectorOpen(!sectorOpen)}
              style={[
                styles.sectorBtn,
                {
                  backgroundColor: colors.backgroundTertiary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.sectorText, { color: colors.text }]}>{sector}</Text>
              <Feather
                name={sectorOpen ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.textSecondary}
              />
            </Pressable>
            {sectorOpen && (
              <View style={[styles.sectorDropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {SECTORS.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => {
                      setSector(s);
                      setSectorOpen(false);
                      Haptics.selectionAsync();
                    }}
                    style={[
                      styles.sectorOption,
                      s === sector && { backgroundColor: colors.tint + "20" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sectorOptionText,
                        {
                          color: s === sector ? colors.tint : colors.text,
                          fontFamily: s === sector ? "Inter_600SemiBold" : "Inter_400Regular",
                        },
                      ]}
                    >
                      {s}
                    </Text>
                    {s === sector && (
                      <Feather name="check" size={14} color={colors.tint} />
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Preview */}
          {ticker && costBasis && currentPrice && (
            <View style={[styles.preview, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.previewLabel, { color: colors.textTertiary }]}>Preview</Text>
              <View style={styles.previewRow}>
                <Text style={[styles.previewTicker, { color: colors.tint }]}>
                  {ticker.toUpperCase()}
                </Text>
                {(() => {
                  const cost = parseFloat(costBasis);
                  const price = parseFloat(currentPrice);
                  if (!isNaN(cost) && !isNaN(price) && cost > 0) {
                    const pct = ((price - cost) / cost) * 100;
                    return (
                      <Text
                        style={[
                          styles.previewChange,
                          { color: pct >= 0 ? colors.positive : colors.negative },
                        ]}
                      >
                        {pct >= 0 ? "+" : ""}{pct.toFixed(1)}% return
                      </Text>
                    );
                  }
                  return null;
                })()}
              </View>
            </View>
          )}
        </View>

        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: colors.tint,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Feather name="plus-circle" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add to Portfolio</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  colors,
  keyboardType,
  autoCapitalize,
  prefix,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  colors: (typeof Colors)["light"];
  keyboardType?: "default" | "decimal-pad";
  autoCapitalize?: "none" | "characters" | "words" | "sentences";
  prefix?: string;
}) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: colors.backgroundTertiary,
            borderColor: colors.border,
          },
        ]}
      >
        {prefix && (
          <Text style={[styles.prefix, { color: colors.tint }]}>{prefix}</Text>
        )}
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType ?? "default"}
          autoCapitalize={autoCapitalize ?? "words"}
          returnKeyType="done"
        />
      </View>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  form: {
    gap: 16,
    marginBottom: 24,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
    gap: 6,
  },
  prefix: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  sectorBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
  },
  sectorText: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  sectorDropdown: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    marginTop: 4,
  },
  sectorOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectorOptionText: {
    fontSize: 15,
  },
  preview: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  previewLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  previewTicker: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  previewChange: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 8,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
