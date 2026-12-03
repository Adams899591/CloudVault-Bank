import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInUp,
  SharedValue,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from "react-native-reanimated";
import GlassBackground from "../components/GlassBackground";

/* ------------------------------------------------------------------ */
/* CHANGE THESE: your images and your screens                          */
/* ------------------------------------------------------------------ */
const LOGO = require("../assets/images/logo.png");
const LOGIN_ROUTE = "/login" as Href;
const SIGNUP_ROUTE = "/signup" as Href;

/* The lady sticks out above the glass box by this much (0.15 = 15% of the box) */
const LADY_OVERFLOW = 0.15;

/* Seconds before the slide changes by itself */
const AUTO_SLIDE_MS = 4500;

type Slide = {
  id: string;
  image: ImageSourcePropType;
  title: string;
  text: string;
  accent: string;       // button, dots, colour of the frame
  border: string;       // border of the frame and card
  tint: string;         // soft colour inside the glass frame
  textOnAccent: string; // text colour on the button
};

/* One slide = one lady + one colour (green, blue, gold). Edit the texts as you like. */
const SLIDES: Slide[] = [
  {
    id: "green",
    image: require("../assets/images/lady-green.png"),
    title: "Banking Built Around You",
    text: "Send money instantly, manage your cards, and grow your wealth with seamless security.",
    accent: "#14d878",
    border: "rgba(20,216,120,0.55)",
    tint: "rgba(20,216,120,0.35)",
    textOnAccent: "#ffffff",
  },
  {
    id: "blue",
    image: require("../assets/images/lady-blue.png"),
    title: "Pay Anyone, Anywhere",
    text: "Transfer to any Nigerian bank, pay bills and buy airtime in just a few taps.",
    accent: "#2f9bff",
    border: "rgba(47,155,255,0.55)",
    tint: "rgba(47,155,255,0.35)",
    textOnAccent: "#ffffff",
  },
  {
    id: "gold",
    image: require("../assets/images/lady-gold.png"),
    title: "Your Money, Fully Protected",
    text: "Fingerprint login, instant card controls and smart alerts keep every naira safe.",
    accent: "#f5b400",
    border: "rgba(245,180,0,0.55)",
    tint: "rgba(245,180,0,0.35)",
    textOnAccent: "#1a1200",
  },
];

const ACCENTS = SLIDES.map((s) => s.accent);
const BORDERS = SLIDES.map((s) => s.border);
const TEXT_ON_ACCENT = SLIDES.map((s) => s.textOnAccent);

/* ------------------------------------------------------------------ */
/* One slide: glass frame + lady on top                                */
/* ------------------------------------------------------------------ */
function SlideView({ slide, width, areaH }: { slide: Slide; width: number; areaH: number }) {
  // frame size: 66% of screen width, but never taller than the space we have
  const frame = Math.min(width * 0.66, areaH > 0 ? areaH / (1 + LADY_OVERFLOW) : width * 0.6);
  const ladyH = frame * (1 + LADY_OVERFLOW);

  return (
    <View style={{ width, height: areaH, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: frame, height: ladyH }}>
        {/* Glass frame (colour changes with the slide) */}
        <View
          style={[
            styles.frame,
            { width: frame, height: frame, borderColor: slide.border, shadowColor: slide.accent },
          ]}
        >
          <LinearGradient
            colors={[slide.tint, "rgba(255,255,255,0.03)"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 38 }]}
          />
        </View>

        {/* The lady (your image) */}
        <Image
          source={slide.image}
          style={{ position: "absolute", bottom: 0, width: frame, height: ladyH }}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* One dot of the page indicator                                       */
/* ------------------------------------------------------------------ */
function Dot({
  index,
  width,
  scrollX,
  accent,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  accent: SharedValue<string | number>;
}) {
  const style = useAnimatedStyle(() => {
    const range = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      width: interpolate(scrollX.value, range, [7, 24, 7], Extrapolation.CLAMP),
      opacity: interpolate(scrollX.value, range, [0.35, 1, 0.35], Extrapolation.CLAMP),
      backgroundColor: accent.value as string,
    };
  });

  return <Animated.View style={[styles.dot, style]} />;
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */
export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const listRef = useRef<FlatList<Slide>>(null);
  const scrollX = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [areaH, setAreaH] = useState(0);

  // Colours that move smoothly between slides while you swipe
  const inputRange = SLIDES.map((_, i) => i * width);
  const accent = useDerivedValue(() => interpolateColor(scrollX.value, inputRange, ACCENTS));

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: accent.value as string,
  }));
  const buttonTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(scrollX.value, inputRange, TEXT_ON_ACCENT) as string,
  }));
  const cardStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(scrollX.value, inputRange, BORDERS) as string,
  }));

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    scrollX.value = x;
    setIndex(Math.min(SLIDES.length - 1, Math.max(0, Math.round(x / width))));
  };

  // Slides change by themselves (the timer restarts after every swipe)
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = (index + 1) % SLIDES.length;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    }, AUTO_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, width]);

  const slide = SLIDES[index];

  return (
    <GlassBackground>
      <StatusBar style="light" />

      {/* Everything respects the safe area (top, bottom, left, right) */}
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* Logo + name */}
        <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          <Text style={styles.bankName}>CloudVault Bank</Text>
        </Animated.View>

        {/* Swipeable ladies */}
        <View style={styles.carousel} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
          {/* The list is wider than the padded area, so pull it out to full screen width */}
          <View style={{ position: "absolute", left: -(insets.left + 20), width, top: 0, bottom: 0 }}>
            <FlatList
              ref={listRef}
              data={SLIDES}
              keyExtractor={(s) => s.id}
              horizontal
              pagingEnabled
              bounces={false}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={onScroll}
              renderItem={({ item }) => <SlideView slide={item} width={width} areaH={areaH} />}
            />
          </View>
        </View>

        {/* Glass card: title, text, dots, buttons */}
        <Animated.View entering={FadeInUp.duration(600).delay(150)} style={[styles.card, cardStyle]}>
          <LinearGradient
            colors={["rgba(255,255,255,0.10)", "rgba(255,255,255,0.02)"]}
            style={[StyleSheet.absoluteFill, { borderRadius: 26 }]}
          />

          {/* Title and text change with the slide */}
          <Animated.View key={slide.id} entering={FadeIn.duration(350)} style={styles.textBox}>
            <Text style={styles.title}>{slide.title}</Text>
            <Text style={styles.text}>{slide.text}</Text>
          </Animated.View>

          {/* Dots */}
          <View style={styles.dots}>
            {SLIDES.map((s, i) => (
              <Dot key={s.id} index={i} width={width} scrollX={scrollX} accent={accent} />
            ))}
          </View>

          {/* Login (main button, takes the colour of the slide) */}
          <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(LOGIN_ROUTE)}>
            <Animated.View style={[styles.primaryBtn, buttonStyle]}>
              <Animated.Text style={[styles.primaryText, buttonTextStyle]}>Login</Animated.Text>
            </Animated.View>
          </TouchableOpacity>

          {/* Sign Up (glass button) */}
          <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(SIGNUP_ROUTE)}>
            <View style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Sign Up</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  /* header */
  header: {
    alignItems: "center",
  },
  logo: {
    width: 78,
    height: 78,
  },
  bankName: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },

  /* carousel */
  carousel: {
    flex: 1,
    marginVertical: 8,
  },
  frame: {
    position: "absolute",
    bottom: 0,
    borderRadius: 38,
    borderWidth: 1.5,
    backgroundColor: "rgba(255,255,255,0.06)",
    shadowOpacity: 0.55,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },

  /* glass card */
  card: {
    borderRadius: 26,
    borderWidth: 1,
    backgroundColor: "rgba(255,255,255,0.07)",
    padding: 20,
  },
  textBox: {
    minHeight: 92,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
    textAlign: "center",
  },
  text: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.65)",
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
    marginBottom: 18,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },

  /* buttons */
  primaryBtn: {
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontSize: 17,
    fontWeight: "600",
  },
  secondaryBtn: {
    marginTop: 12,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  secondaryText: {
    fontSize: 17,
    fontWeight: "500",
    color: "#ffffff",
  },
});