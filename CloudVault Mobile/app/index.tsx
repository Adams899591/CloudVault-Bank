import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/* ------------------------------------------------------------------ */
/* YOUR IMAGES: change the file names/paths to match your own files    */
/* ------------------------------------------------------------------ */
const LOGO = require("../assets/images/logo.png");
const HERO_CARD = require("../assets/images/hero-card.png");

/* Where to go when loading finishes (change to your Get Started screen) */
const NEXT_ROUTE = "/welcome" as Href;

/* How long the loading bar takes to reach 100% (milliseconds) */
const TOTAL_MS = 3000;

/* ------------------------------------------------------------------ */
/* Loading bar + percentage                                            */
/* ------------------------------------------------------------------ */
function SetupProgress({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const start = Date.now();
    let doneTimer: ReturnType<typeof setTimeout> | undefined;

    const id = setInterval(() => {
      const t = Math.min((Date.now() - start) / TOTAL_MS, 1);
      // ease in-out so the bar starts and ends smoothly
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setProgress(Math.round(eased * 100));

      if (t >= 1) {
        clearInterval(id);
        doneTimer = setTimeout(() => doneRef.current(), 400);
      }
    }, 30);

    return () => {
      clearInterval(id);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, []);

  return (
    <View style={styles.progressWrap}>
      <View style={styles.progressRow}>
        <Text style={styles.progressLabel}>Initializing secure setup...</Text>
        <Text style={styles.progressLabel}>{progress}%</Text>
      </View>

      <View style={styles.track}>
        <View style={{ width: `${progress}%` as const, height: "100%" }}>
          <LinearGradient
            colors={["#0b7a45", "#1fc46f", "#5cf0a5"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.fill}
          />
          {progress > 0 && <View style={styles.dot} />}
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Splash screen                                                       */
/* ------------------------------------------------------------------ */
export default function Index() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const navigated = useRef(false);

  const { width: screenWidth } = useWindowDimensions();
  const HERO_WIDTH = screenWidth * 0.78; // <-- change 0.78 to resize (0.7, 0.85 ...)
  const HERO_HEIGHT = HERO_WIDTH / 1.5;  // 1.5 = your image's width / height

  // Slow floating movement of the card image
  const float = useSharedValue(0);
  useEffect(() => {
    float.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );
  }, [float]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: float.value }],
  }));

  const goNext = useCallback(() => {
    if (navigated.current) return;
    navigated.current = true;
    router.replace(NEXT_ROUTE);
  }, [router]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Dark background: navy at the top and bottom, green in the middle */}
      <LinearGradient
        colors={["#020912", "#03161a", "#06301f", "#031a1e", "#020912"]}
        locations={[0, 0.28, 0.55, 0.82, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft green glow behind the card */}
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="55%" rx="62%" ry="34%">
            <Stop offset="0" stopColor="#22c55e" stopOpacity="0.32" />
            <Stop offset="0.55" stopColor="#0f8a52" stopOpacity="0.14" />
            <Stop offset="1" stopColor="#020912" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow)" />
      </Svg>

      {/* Everything respects the safe area (top, bottom, left, right) */}
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
          },
        ]}
      >
        {/* Logo, name and tagline */}
        <Animated.View entering={FadeInDown.duration(700)} style={styles.header}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
          <Text style={styles.bankName}>CloudVault Bank</Text>
          <Text style={styles.tagline}>Secure. Seamless. Boundaryless.</Text>
        </Animated.View>

        {/* Card image */}
        <View style={styles.heroArea}>
          <Animated.View
            entering={FadeIn.duration(900).delay(250)}
            style={[styles.heroWrap, floatStyle]}
          >
          <Image
            source={HERO_CARD}
            style={{ width: HERO_WIDTH, height: HERO_HEIGHT }}
            resizeMode="contain"
          />
          </Animated.View>
        </View>

        {/* Welcome text, loading bar and licence line */}
        <Animated.View entering={FadeInUp.duration(700).delay(400)}>
          <Text style={styles.welcome}>Welcome to CloudVault</Text>
          <Text style={styles.subText}>
            The future of digital banking in your hands.{"\n"}Preparing your secure financial space...
          </Text>

          <SetupProgress onDone={goNext} />

          <View style={styles.footer}>
            <Ionicons name="lock-closed" size={12} color="rgba(255,255,255,0.45)" />
            <Text style={styles.footerText}>Fully Licensed by CBN • Insured by NDIC</Text>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#020912",
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
  },

  /* header */
  header: {
    alignItems: "center",
  },
  logo: {
    width: 96,
    height: 96,
  },
  bankName: {
    marginTop: 10,
    fontSize: 22,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: 0.3,
  },
  tagline: {
    marginTop: 4,
    fontSize: 14,
    color: "#86d9a8",
    letterSpacing: 0.3,
  },

  /* card image */
  heroArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  /* welcome text */
  welcome: {
    fontSize: 27,
    fontWeight: "700",
    color: "#ffffff",
    textAlign: "center",
  },
  subText: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.6)",
    textAlign: "center",
  },

  /* loading bar */
  progressWrap: {
    marginTop: 30,
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 13,
    color: "#ffffff",
  },
  track: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 1,
    borderColor: "rgba(52,229,138,0.35)",
    justifyContent: "center",
  },
  fill: {
    flex: 1,
    borderRadius: 4,
  },
  dot: {
    position: "absolute",
    right: -4,
    top: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#d7ffe8",
    shadowColor: "#34e58a",
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },

  /* footer */
  footer: {
    marginTop: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.45)",
  },
});
