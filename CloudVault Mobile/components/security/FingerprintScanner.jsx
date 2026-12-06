import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const MINT = "#34e6a0";

/*
  Press and hold the fingerprint for `holdMs`.
  - the ring fills and a scan line moves up and down while the finger is held
  - lifting the finger early cancels (onCancel)
  - holding until the end calls onComplete
  - onHoldingChange(true/false) tells the screen when the finger is down
  - change resetKey (any new number) to reset it after a failed attempt
*/
export default function FingerprintScanner({
  size = 180,
  holdMs = 4000,
  disabled = false,
  resetKey = 0,
  onDisabledPress,
  onHoldingChange,
  onComplete,
  onCancel,
}) {
  const [holding, setHolding] = useState(false);
  const active = useRef(false);
  const timer = useRef(null);
  const ticker = useRef(null);

  // always call the newest callbacks from the parent
  const callbacks = useRef({});
  callbacks.current = { onComplete, onCancel, onHoldingChange };

  useEffect(() => {
    callbacks.current.onHoldingChange?.(holding);
  }, [holding]);

  const progress = useSharedValue(0); // ring fill, 0 to 1
  const scan = useSharedValue(0); // scan line position, 0 to 1
  const scanOn = useSharedValue(0); // scan line visible
  const idle = useSharedValue(0); // soft breathing while waiting

  const stroke = 6;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const inner = size * 0.74;
  const lineTravel = inner - 16;

  const clearTimers = () => {
    if (timer.current) clearTimeout(timer.current);
    if (ticker.current) clearInterval(ticker.current);
    timer.current = null;
    ticker.current = null;
  };

  const resetVisuals = () => {
    cancelAnimation(progress);
    cancelAnimation(scan);
    progress.value = withTiming(0, { duration: 250 });
    scanOn.value = withTiming(0, { duration: 200 });
    scan.value = 0;
    setHolding(false);
  };

  useEffect(() => {
    idle.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }), -1, true);
    return () => {
      clearTimers();
      cancelAnimation(progress);
      cancelAnimation(scan);
      cancelAnimation(idle);
    };
  }, []);

  useEffect(() => {
    clearTimers();
    active.current = false;
    resetVisuals();
  }, [resetKey]);

  const finish = () => {
    clearTimers();
    active.current = false;
    cancelAnimation(scan);
    progress.value = withTiming(1, { duration: 150 });
    scanOn.value = withTiming(0, { duration: 200 });
    setHolding(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    callbacks.current.onComplete?.();
  };

  const start = () => {
    if (active.current) return;
    active.current = true;
    setHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    progress.value = withTiming(1, { duration: holdMs, easing: Easing.linear });
    scanOn.value = withTiming(1, { duration: 150 });
    scan.value = 0;
    scan.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);

    ticker.current = setInterval(() => Haptics.selectionAsync(), 450);
    timer.current = setTimeout(finish, holdMs);
  };

  // finger lifted before the end
  const release = () => {
    if (!active.current) return;
    clearTimers();
    active.current = false;
    resetVisuals();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    callbacks.current.onCancel?.();
  };

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  const lineStyle = useAnimatedStyle(() => ({
    opacity: scanOn.value,
    transform: [{ translateY: (scan.value - 0.5) * lineTravel }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: (1 - scanOn.value) * (0.55 - 0.4 * idle.value),
    transform: [{ scale: 1 + 0.12 * idle.value }],
  }));

  return (
    <View className="items-center">
      <Pressable
        onPressIn={disabled ? onDisabledPress : start}
        onPressOut={release}
        pressRetentionOffset={{ top: 80, bottom: 80, left: 80, right: 80 }}
        accessibilityLabel="Press and hold to scan your fingerprint"
        style={{
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        }}
      >
        {/* soft glow ring while waiting */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: 1.5,
              borderColor: "rgba(52,230,160,0.45)",
            },
            haloStyle,
          ]}
        />

        {/* progress ring */}
        <Svg width={size} height={size} style={{ position: "absolute" }}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={stroke}
            fill="none"
          />
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={MINT}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            animatedProps={ringProps}
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>

        {/* fingerprint + scan line */}
        <View
          style={{
            width: inner,
            height: inner,
            borderRadius: inner / 2,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(8,44,40,0.85)",
            borderWidth: 1,
            borderColor: "rgba(52,230,160,0.4)",
          }}
        >
          <MaterialCommunityIcons name="fingerprint" size={inner * 0.62} color={MINT} />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                top: inner / 2 - 1.5,
                left: 0,
                right: 0,
                height: 3,
                backgroundColor: MINT,
                shadowColor: MINT,
                shadowOpacity: 1,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 0 },
              },
              lineStyle,
            ]}
          />
        </View>
      </Pressable>
    </View>
  );
}