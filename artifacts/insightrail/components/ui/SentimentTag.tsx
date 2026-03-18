import { StyleSheet, Text, View, useColorScheme } from "react-native";
import { Feather } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import type { Sentiment } from "@/context/PortfolioContext";

interface Props {
  sentiment: Sentiment;
  size?: "sm" | "md";
}

export function SentimentTag({ sentiment, size = "md" }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];

  const config = {
    positive: {
      icon: "trending-up" as const,
      color: colors.positive,
      bg: colors.sentimentPositive,
      label: "Positive",
    },
    negative: {
      icon: "trending-down" as const,
      color: colors.negative,
      bg: colors.sentimentNegative,
      label: "Negative",
    },
    neutral: {
      icon: "minus" as const,
      color: colors.neutral,
      bg: colors.sentimentNeutral,
      label: "Neutral",
    },
  }[sentiment];

  const isSmall = size === "sm";

  return (
    <View style={[styles.tag, { backgroundColor: config.bg }, isSmall && styles.tagSm]}>
      <Feather name={config.icon} size={isSmall ? 10 : 12} color={config.color} />
      <Text style={[styles.label, { color: config.color }, isSmall && styles.labelSm]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  tagSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  labelSm: {
    fontSize: 10,
  },
});
