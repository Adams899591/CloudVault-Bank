import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";

const GREEN = "#14d878";
const DARK = "#04281e";
const PANEL_BG = "#07161f";
const PANEL_W = 76;

// Edit the hrefs to match your own screens
const ITEMS = [
  { label: "Send Money", icon: "send", href: "/transactions" },
  { label: "QR Transfer", icon: "grid", href: "/screens/qr" },
  { label: "Airtime", icon: "smartphone", href: "/screens/airtime" },
  { label: "Bills", icon: "zap", href: "/screens/bills" },
  { label: "Beneficiaries", icon: "users", href: "/screens/beneficiaries" },
  { label: "Support", icon: "message-circle", href: "/screens/support" },
];

export default function SideQuickMenu() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const progress = useSharedValue(0);

  function setMenu(next) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOpen(next);
    progress.value = withSpring(next ? 1 : 0, { damping: 16, stiffness: 170 });
  }

  function go(href) {
    setMenu(false);
    router.push(href);
  }

  const panelStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value),
    transform: [{ translateX: (1 - progress.value) * (PANEL_W + 16) }],
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 180}deg` }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* tap anywhere outside to close */}
      {open && <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} />}

      <View style={[styles.row, { right: insets.right }]} pointerEvents="box-none">
        <Animated.View style={[styles.panel, panelStyle]} pointerEvents={open ? "auto" : "none"}>
          {ITEMS.map((item) => (
            <Pressable key={item.label} onPress={() => go(item.href)} style={styles.item}>
              <View style={styles.iconWrap}>
                <Feather name={item.icon} size={18} color={DARK} />
              </View>
              <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </Animated.View>

        <Pressable
          onPress={() => setMenu(!open)}
          style={styles.handle}
          hitSlop={{ top: 10, bottom: 10, left: 10 }}
        >
          <Animated.View style={chevronStyle}>
            <Feather name="chevron-left" size={20} color={DARK} />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: "absolute",
    top: "30%",
    flexDirection: "row",
    alignItems: "center",
  },
  handle: {
    width: 24,
    height: 70,
    backgroundColor: GREEN,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: GREEN,
    shadowOpacity: 0.6,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  panel: {
    width: PANEL_W,
    backgroundColor: PANEL_BG,
    borderRadius: 18,
    paddingVertical: 10,
    marginRight: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(20,216,120,0.6)",
    shadowColor: GREEN,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  item: { alignItems: "center", gap: 3, paddingHorizontal: 4 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: GREEN,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 10, fontWeight: "700", color: "#fff" },
});