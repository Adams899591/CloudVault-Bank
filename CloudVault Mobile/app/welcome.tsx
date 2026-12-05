import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  ImageSourcePropType,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from "react-native-svg";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  SharedValue,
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
const LOGIN_ROUTE = "/auth/login" as Href;
const SIGNUP_ROUTE = "/auth/signup" as Href;

/* Width / height of your lady images (example: 800 x 1000 pixels = 0.8) */
const LADY_ASPECT = 0.8;
/* Make the lady bigger (1.1 = 10% bigger) or smaller (0.9) */
const LADY_SCALE = 1;
/* Milliseconds before the slide changes by itself */
const AUTO_SLIDE_MS = 4500;

type Slide = {
  id: string;
  image: ImageSourcePropType;
  title: string;
  highlight: string;   // last word(s) of the title, drawn in the slide colour
  text: string;
  accent: string;      // button, dots, wave line, highlighted word
  accentLight: string; // bright glow on the wave
  panelTop: string;    // colour just under the wave
  textOnAccent: string;
};

type LoopSlide = Slide & { key: string };

/* One slide = one lady + one colour. Order here = order on screen. */
const SLIDES: Slide[] = [
  {
    id: "green",
    image: require("../assets/images/lady-green.png"),
    title: "Banking Built Around",
    highlight: "You",
    text: "Send money instantly, manage your cards, and grow your wealth with seamless security.",
    accent: "#14d878",
    accentLight: "#7dffb4",
    panelTop: "#0b5a2e",
    textOnAccent: "#ffffff",
  },
  {
    id: "yellow",
    image: require("../assets/images/lady-gold.png"),
    title: "Grow Your Money",
    highlight: "Faster",
    text: "Set savings goals, track every naira and watch your wealth grow with ease.",
    accent: "#f5a800",
    accentLight: "#ffd77a",
    panelTop: "#6a4a00",
    textOnAccent: "#1a1200",
  },
  {
    id: "blue",
    image: require("../assets/images/lady-blue.png"),
    title: "Pay Anyone,",
    highlight: "Anywhere",
    text: "Transfer to any Nigerian bank, pay bills and buy airtime in just a few taps.",
    accent: "#2f9bff",
    accentLight: "#9fd4ff",
    panelTop: "#0a3f7a",
    textOnAccent: "#ffffff",
  },
  {
    id: "gold",
    image: require("../assets/images/lady-gold2.png"),
    title: "Your Money, Fully",
    highlight: "Protected",
    text: "Fingerprint login, instant card controls and smart alerts keep every naira safe.",
    accent: "#f5a800",
    accentLight: "#ffd77a",
    panelTop: "#6a4a00",
    textOnAccent: "#1a1200",
  },
];

const COUNT = SLIDES.length;

/* Endless loop: [copy of last] + all slides + [copy of first] */
const LOOP_DATA: LoopSlide[] = [
  { ...SLIDES[COUNT - 1], key: "clone-last" },
  ...SLIDES.map((s) => ({ ...s, key: s.id })),
  { ...SLIDES[0], key: "clone-first" },
];

/* Same idea for the colours that blend while swiping */
const ACCENTS = [SLIDES[COUNT - 1].accent, ...SLIDES.map((s) => s.accent), SLIDES[0].accent];
const TEXT_ON_ACCENT = [
  SLIDES[COUNT - 1].textOnAccent,
  ...SLIDES.map((s) => s.textOnAccent),
  SLIDES[0].textOnAccent,
];

/* ------------------------------------------------------------------ */
/* One slide: lady + curved coloured wave                              */
/* ------------------------------------------------------------------ */
function SlideView({
  slide,
  width,
  height,
  waveY,
  headerH,
}: {
  slide: LoopSlide;
  width: number;
  height: number;
  waveY: number;
  headerH: number;
}) {
  // The wave: starts high on the left and slopes down to the right
  const y0 = waveY - 56;
  const y1 = waveY + 6;
  const wave = `M0 ${y0} C${width * 0.28} ${y0 - 8} ${width * 0.5} ${waveY + 30} ${width} ${y1}`;
  const panel = `${wave} L${width} ${height} L0 ${height} Z`;

  // The lady: as wide as the screen, her lower body hides behind the wave
  const boxBottom = waveY + 40;
  const boxH = Math.max(boxBottom - headerH, 100);
  let imgW = width;
  let imgH = imgW / LADY_ASPECT;
  if (imgH > boxH) {
    imgH = boxH;
    imgW = imgH * LADY_ASPECT;
  }
  imgW *= LADY_SCALE;
  imgH *= LADY_SCALE;
  const left = (width - imgW) / 2;
  const top = boxBottom - imgH;

  const panelId = `${slide.key}Panel`;
  const lineId = `${slide.key}Line`;

  return (
    <View style={{ width, height }}>
      {/* The lady (your image) */}
      <View style={{ position: "absolute", left, top, width: imgW, height: imgH }}>
        <Image source={slide.image} style={{ width: imgW, height: imgH }} resizeMode="contain" />
      </View>

      {/* Wave + dark panel under it */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <SvgLinearGradient id={panelId} gradientUnits="userSpaceOnUse" x1="0" y1={waveY - 60} x2="0" y2={height}>
            <Stop offset="0" stopColor={slide.panelTop} />
            <Stop offset="0.3" stopColor="#04281e" />
            <Stop offset="1" stopColor="#020c14" />
          </SvgLinearGradient>
          <SvgLinearGradient id={lineId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2="0">
            <Stop offset="0" stopColor={slide.accentLight} />
            <Stop offset="0.5" stopColor={slide.accent} />
            <Stop offset="1" stopColor={slide.accent} stopOpacity="0.7" />
          </SvgLinearGradient>
        </Defs>

        <Path d={panel} fill={`url(#${panelId})`} />

        {/* Glow around the wave line */}
        <Path d={wave} stroke={`url(#${lineId})`} strokeOpacity="0.1" strokeWidth="40" fill="none" />
        <Path d={wave} stroke={`url(#${lineId})`} strokeOpacity="0.2" strokeWidth="18" fill="none" />
        <Path d={wave} stroke={`url(#${lineId})`} strokeOpacity="0.45" strokeWidth="8" fill="none" strokeLinecap="round" />
        <Path d={wave} stroke={`url(#${lineId})`} strokeWidth="3" fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* One dot of the page indicator (works with the endless loop)         */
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
    // 1 = this dot is the current page, 0 = far away
    const closeness = (pos: number) => 1 - Math.min(Math.abs(scrollX.value - pos) / width, 1);

    let a = closeness((index + 1) * width);
    if (index === 0) a = Math.max(a, closeness((COUNT + 1) * width));   // the copy of the first slide
    if (index === COUNT - 1) a = Math.max(a, closeness(0));              // the copy of the last slide

    return {
      width: 8 + 18 * a,
      opacity: 0.35 + 0.65 * a,
      backgroundColor: accent.value as string,
    };
  });

  return <Animated.View style={[styles.dot, style]} />;
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */
export default function WelcomeV2() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();

  const listRef = useRef<FlatList<LoopSlide>>(null);
  const pageRef = useRef(1);       // position in LOOP_DATA (1 = first real slide)
  const dragging = useRef(false);
  const scrollX = useSharedValue(window.width); // we start on page 1
  const [index, setIndex] = useState(0);        // real slide number (0 to COUNT - 1)
  const [size, setSize] = useState({ w: window.width, h: window.height });
  const [controlsH, setControlsH] = useState(340);

  const width = size.w;
  const height = size.h;

  // Space taken by the logo at the top
  const headerH = insets.top + 12 + 78 + 26;
  // The wave sits just above the dots
  const waveY = height - controlsH - 28;

  // Colours that move smoothly between slides while you swipe
  const inputRange = LOOP_DATA.map((_, i) => i * width);
  const accent = useDerivedValue(() => interpolateColor(scrollX.value, inputRange, ACCENTS));

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: accent.value as string,
  }));
  const buttonTextStyle = useAnimatedStyle(() => ({
    color: interpolateColor(scrollX.value, inputRange, TEXT_ON_ACCENT) as string,
  }));

  // On a copy slide, jump (no animation) to the real slide that looks exactly the same
  const jumpIfCopy = (x: number) => {
    if (x <= 1) {
      listRef.current?.scrollToOffset({ offset: COUNT * width, animated: false });
    } else if (x >= (COUNT + 1) * width - 1) {
      listRef.current?.scrollToOffset({ offset: width, animated: false });
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    scrollX.value = x;

    const page = Math.round(x / width);
    pageRef.current = page;
    setIndex((((page - 1) % COUNT) + COUNT) % COUNT);

    if (!dragging.current) jumpIfCopy(x);
  };

  // Slides change by themselves (the timer restarts after every swipe)
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = Math.min(pageRef.current, COUNT) + 1;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    }, AUTO_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, width]);

  const slide = SLIDES[index];

  return (
    <GlassBackground>
      <StatusBar style="light" />

      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      >
        {/* Swipeable ladies (full screen, behind everything else) */}
        <FlatList
          ref={listRef}
          data={LOOP_DATA}
          keyExtractor={(s) => s.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          initialScrollIndex={1}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onScroll={onScroll}
          onScrollBeginDrag={() => {
            dragging.current = true;
          }}
          onScrollEndDrag={() => {
            dragging.current = false;
          }}
          onMomentumScrollEnd={(e) => jumpIfCopy(e.nativeEvent.contentOffset.x)}
          style={StyleSheet.absoluteFill}
          renderItem={({ item }) => (
            <SlideView slide={item} width={width} height={height} waveY={waveY} headerH={headerH} />
          )}
        />

        {/* Logo + name (centre, safe area respected) */}
        <Animated.View
          entering={FadeInDown.duration(600)}
          pointerEvents="none"
          style={[styles.header, { paddingTop: insets.top + 12 }]}
        >
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          <Text style={styles.bankName}>CloudVault Bank</Text>
        </Animated.View>

        {/* Dots, title, text and buttons */}
        <Animated.View
          entering={FadeInUp.duration(600).delay(150)}
          onLayout={(e: LayoutChangeEvent) => setControlsH(e.nativeEvent.layout.height)}
          style={[
            styles.controls,
            {
              paddingBottom: insets.bottom + 16,
              paddingLeft: insets.left + 24,
              paddingRight: insets.right + 24,
            },
          ]}
        >
          {/* Dots */}
          <View style={styles.dots}>
            {SLIDES.map((s, i) => (
              <Dot key={s.id} index={i} width={width} scrollX={scrollX} accent={accent} />
            ))}
          </View>

          {/* Title and text change with the slide */}
          <Animated.View key={slide.id} entering={FadeIn.duration(350)} style={styles.textBox}>
            <Text style={styles.title}>
              {slide.title} <Text style={{ color: slide.accent }}>{slide.highlight}</Text>
            </Text>
            <Text style={styles.text}>{slide.text}</Text>
          </Animated.View>

          {/* Login (main button, takes the colour of the slide) */}
          <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(LOGIN_ROUTE)}>
            <Animated.View style={[styles.primaryBtn, buttonStyle]}>
              <Animated.Text style={[styles.primaryText, buttonTextStyle]}>Login</Animated.Text>
            </Animated.View>
          </TouchableOpacity>

          {/* Sign Up (outline button) */}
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
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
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

  /* bottom block */
  controls: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 4,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 16,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  textBox: {
    minHeight: 112,
    alignItems: "center",
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    color: "#ffffff",
    textAlign: "center",
  },
  text: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.75)",
    textAlign: "center",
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
    fontWeight: "700",
  },
  secondaryBtn: {
    marginTop: 12,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.75)",
  },
  secondaryText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#ffffff",
  },
});