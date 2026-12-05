import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const ACTIVE = "#2ee6c5";
const INACTIVE = "rgba(255,255,255,0.55)";

/* route name (file name in app/(tabs)) -> label and icon */
const TABS = {
  home: { label: "Home", icon: "home-outline" },
  cards: { label: "Cards", icon: "card-outline" },
  transactions: { label: "Transactions", icon: "swap-horizontal" },
  profile: { label: "Profile", icon: "person-outline" },
  more: { label: "More", icon: "grid-outline" },
};

function TabItem({ focused, label, icon, onPress, onLongPress }) {
  const lift = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    lift.value = withSpring(focused ? 1 : 0, { damping: 14, stiffness: 190 });
  }, [focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 * lift.value }, { scale: 1 + 0.12 * lift.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      accessibilityLabel={label}
      style={styles.item}
    >
      <Animated.View style={[iconStyle, focused && styles.iconGlow]}>
        <Ionicons name={icon} size={25} color={focused ? ACTIVE : INACTIVE} />
      </Animated.View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.label, { color: focused ? ACTIVE : INACTIVE, fontWeight: focused ? "700" : "500" }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();

  // Only show routes we know about (hidden routes are skipped)
  const routes = state.routes.filter((r) => TABS[r.name]);
  const activeKey = state.routes[state.index].key;
  const activeIndex = Math.max(
    routes.findIndex((r) => r.key === activeKey),
    0
  );

  const [rowW, setRowW] = useState(0);
  const tabW = rowW / routes.length;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(activeIndex * tabW, { damping: 18, stiffness: 170 });
  }, [activeIndex, tabW]);

  // The glowing line that slides to the active tab
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 6),
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View style={styles.row} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
        {/* {rowW > 0 && (
          <Animated.View pointerEvents="none" style={[styles.indicator, { width: tabW }, indicatorStyle]}>
            <LinearGradient
              colors={["rgba(46,230,197,0.28)", "rgba(46,230,197,0)"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.line, { width: tabW * 0.62 }]} />
          </Animated.View>
        )} */}

        {routes.map((route) => {
          const focused = route.key === activeKey;
          const { label, icon } = TABS[route.name];

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync();
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => navigation.emit({ type: "tabLongPress", target: route.key });

          return (
            <TabItem
              key={route.key}
              focused={focused}
              label={label}
              icon={icon}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: "#07161f",
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  row: {
    flexDirection: "row",
    height: 62,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  label: {
    marginTop: 4,
    fontSize: 11.5,
  },
  iconGlow: {
    shadowColor: ACTIVE,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  indicator: {
    position: "absolute",
    top: 0,
    left: 0,
    height: 34,
    alignItems: "center",
  },
  line: {
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: ACTIVE,
    shadowColor: ACTIVE,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
});