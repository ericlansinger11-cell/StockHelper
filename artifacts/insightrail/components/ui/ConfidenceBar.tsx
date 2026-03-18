import { useEffect } from "react";
import { StyleSheet, Text, View, useColorScheme } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import type { Rating } from "@/context/PortfolioContext";

interface Props {
  rating: Rating;
  confidence: number;
  showLabel?: boolean;
}

const RATING_COLORS: Record<Rating, { bar: string; bg: string; label: string }> = {
  buy: { bar: "#00C896", bg: "#0A2620", label: "BUY" },
  hold: { bar: "#FFB830", bg: "#2A1E00", label: "HOLD" },
  sell: { bar: "#FF4757", bg: "#2A0E12", label: "SELL" },
};

const RATING_COLORS_LIGHT: Record<Rating, { bar: string; bg: string; label: string }> = {
  buy: { bar: "#00C896", bg: "#DCFDF5", label: "BUY" },
  hold: { bar: "#FFB830", bg: "#FFF8E0", label: "HOLD" },
  sell: { bar: "#FF4757", bg: "#FFF0F1", label: "SELL" },
};

export function ConfidenceBar({ rating, confidence, showLabel = true }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = isDark ? RATING_COLORS[rating] : RATING_COLORS_LIGHT[rating];
  const textColors = Colors[isDark ? "dark" : "light"];

  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withDelay(200, withSpring(confidence, { damping: 20, stiffness: 100 }));
  }, [confidence]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
  }));

  return (
    <View style={styles.container}>
      {showLabel && (
        <View style={[styles.badge, { backgroundColor: colors.bg }]}>
          <Text style={[styles.badgeText, { color: colors.bar }]}>{colors.label}</Text>
        </View>
      )}
      <View style={styles.barRow}>
        <View style={[styles.track, { backgroundColor: isDark ? "#1E2D3D" : "#E8EDF2" }]}>
          <Animated.View
            style={[styles.fill, { backgroundColor: colors.bar }, animStyle]}
          />
        </View>
        <Text style={[styles.percent, { color: textColors.textSecondary }]}>
          {confidence}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.8,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 3,
  },
  percent: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    minWidth: 32,
    textAlign: "right",
  },
});
