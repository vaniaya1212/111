import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
  PanGestureHandlerEventPayload,
} from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SWIPE_OUT_DISTANCE = SCREEN_WIDTH * 0.28;
const EXIT_X = SCREEN_WIDTH * 1.15;

type CardItem = {
  id: string;
  suit: string;
  label: string;
  background: string;
};

type CardProps = {
  item: CardItem;
  index: number;
  activeIndex: number;
  onSwipeAway: () => void;
};

const CARD_DATA: CardItem[] = [
  { id: "spades", suit: "\u2660", label: "Spades", background: "#fffdf7" },
  { id: "hearts", suit: "\u2665", label: "Hearts", background: "#fff7f7" },
  { id: "clubs", suit: "\u2663", label: "Clubs", background: "#f8fff8" },
  { id: "diamonds", suit: "\u2666", label: "Diamonds", background: "#fff9f3" },
];

function Card({ item, index, activeIndex, onSwipeAway }: CardProps) {
  const translateX = useSharedValue<number>(0);
  const translateY = useSharedValue<number>(0);
  const isActive = index === activeIndex;

  const pan = Gesture.Pan()
    .enabled(isActive)
    .onUpdate((event: PanGestureHandlerEventPayload) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.08;
    })
    .onEnd(() => {
      if (Math.abs(translateX.value) < SWIPE_OUT_DISTANCE) {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        return;
      }

      const direction = translateX.value > 0 ? 1 : -1;
      translateX.value = withTiming(direction * EXIT_X, { duration: 220 }, (finished) => {
        if (finished) {
          runOnJS(onSwipeAway)();
        }
      });
      translateY.value = withTiming(0, { duration: 220 });
    });

  const animatedStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
      [-18, 0, 18]
    );

    const stackDepth = index - activeIndex;
    const scale = isActive ? 1 : interpolate(stackDepth, [0, 1, 2], [1, 0.96, 0.92], "clamp");
    const offsetY = isActive ? 0 : Math.min(stackDepth, 2) * 14;

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + offsetY },
        { rotate: `${rotate}deg` },
        { scale },
      ],
      opacity: index < activeIndex ? 0 : 1,
      zIndex: CARD_DATA.length - index,
    };
  });

  const suitColorStyle =
    item.suit === "\u2665" || item.suit === "\u2666" ? styles.redSuit : styles.darkSuit;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { backgroundColor: item.background }, animatedStyle]}>
        <View style={styles.cardFrame}>
          <Text style={[styles.cornerSuit, suitColorStyle]}>{item.suit}</Text>
          <Text style={[styles.cardSuit, suitColorStyle]}>{item.suit}</Text>
          <Text style={styles.cardLabel}>{item.label}</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const visibleCards = useMemo(() => CARD_DATA.slice(activeIndex), [activeIndex]);

  const handleSwipeAway = () => {
    setActiveIndex((current) => {
      if (current >= CARD_DATA.length - 1) {
        return 0;
      }

      return current + 1;
    });
  };

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="dark" />

          <View style={styles.page}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>TEMA: Gesture Handler</Text>
              <Text style={styles.title}>Свайп карток у колоді</Text>
              <Text style={styles.description}>
                Потягни верхню карту. Малий рух повертає її назад, а сильний свайп
                викидає за межі екрана.
              </Text>
            </View>

            <View style={styles.board}>
              <View style={styles.stack}>
                {visibleCards
                  .map((item, localIndex) => {
                    const absoluteIndex = activeIndex + localIndex;

                    return (
                      <Card
                        key={item.id}
                        item={item}
                        index={absoluteIndex}
                        activeIndex={activeIndex}
                        onSwipeAway={handleSwipeAway}
                      />
                    );
                  })
                  .reverse()}
              </View>
            </View>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#f6efe5",
  },
  page: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#f6efe5",
  },
  header: {
    gap: 10,
    marginBottom: 28,
  },
  eyebrow: {
    color: "#235b87",
    fontSize: 18,
    fontWeight: "800",
  },
  title: {
    color: "#153047",
    fontSize: 32,
    fontWeight: "800",
  },
  description: {
    color: "#304b5f",
    fontSize: 16,
    lineHeight: 23,
    maxWidth: 540,
  },
  board: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stack: {
    width: "100%",
    maxWidth: 420,
    aspectRatio: 0.75,
    borderRadius: 28,
    backgroundColor: "#b33138",
    borderWidth: 5,
    borderColor: "#e0585e",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  card: {
    position: "absolute",
    width: "40%",
    aspectRatio: 0.68,
    borderRadius: 16,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  cardFrame: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: "#edf0f3",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  cornerSuit: {
    position: "absolute",
    top: 16,
    left: 16,
    fontSize: 22,
    fontWeight: "700",
  },
  cardSuit: {
    fontSize: 72,
    fontWeight: "700",
    marginBottom: 12,
  },
  redSuit: {
    color: "#ba2f37",
  },
  darkSuit: {
    color: "#232323",
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6b6b6b",
  },
});
