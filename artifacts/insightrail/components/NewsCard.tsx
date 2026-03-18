import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Linking, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import Colors from "@/constants/colors";
import type { NewsItem } from "@/context/PortfolioContext";
import { SentimentTag } from "@/components/ui/SentimentTag";

interface Props {
  item: NewsItem;
}

export function NewsCard({ item }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = Colors[isDark ? "dark" : "light"];

  const handlePress = async () => {
    if (item.url) {
      Haptics.selectionAsync();
      try {
        await Linking.openURL(item.url);
      } catch {
        // ignore
      }
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      {item.isMajor && (
        <View style={[styles.majorBadge, { backgroundColor: "#FFB83020" }]}>
          <Feather name="alert-circle" size={10} color="#FFB830" />
          <Text style={[styles.majorText, { color: "#FFB830" }]}>Major Event</Text>
        </View>
      )}
      <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
      {item.summary ? (
        <Text style={[styles.summary, { color: colors.textSecondary }]}>{item.summary}</Text>
      ) : null}
      <View style={styles.footer}>
        <SentimentTag sentiment={item.sentiment} size="sm" />
        <View style={styles.meta}>
          <Text style={[styles.source, { color: colors.textTertiary }]}>{item.source}</Text>
          <Text style={[styles.dot, { color: colors.textTertiary }]}>·</Text>
          <Text style={[styles.time, { color: colors.textTertiary }]}>{item.time}</Text>
          {item.url ? (
            <Feather name="external-link" size={10} color={colors.textTertiary} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  majorBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  majorText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 20,
  },
  summary: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  source: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  dot: {
    fontSize: 11,
  },
  time: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
