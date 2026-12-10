import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ICONS, timeLabel } from "./notificationUtils";

const BTN = 72; // width of the delete button
const GAP = 8; // space between the card and the button
const OPEN = BTN + GAP; // how far the card slides

/*
  One notification. Swipe it to the left to show a delete button.
  - item: { id, type, title, message, is_read, created_at, transaction_id }
  - onPress(item): open the notification
  - onDelete(item): called after the row has slid away
  - openId / onOpen(id): only one row stays open at a time
*/
export default function NotificationRow({ item, onPress, onDelete, openId, onOpen }) {
  const icon = ICONS[item.type] || ICONS.default;

  const x = useRef(new Animated.Value(0)).current; // sideways position
  const h = useRef(new Animated.Value(1)).current; // 1 = full height, 0 = gone
  const full = useRef(0); // measured height
  const isOpen = useRef(false);
  const start = useRef(0);
  const busy = useRef(false);
  const [removing, setRemoving] = useState(false);

  const slide = (to, after) => {
    Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0, speed: 20 }).start(after);
  };

  const open = () => {
    isOpen.current = true;
    slide(-OPEN);
    onOpen?.(item.id);
  };

  const close = () => {
    isOpen.current = false;
    slide(0);
  };

  // another row was opened (or the list was scrolled): close this one
  useEffect(() => {
    if (openId !== item.id && isOpen.current) close();
  }, [openId]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !busy.current && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          start.current = isOpen.current ? -OPEN : 0;
        },
        onPanResponderMove: (_, g) => {
          const next = Math.min(0, Math.max(-OPEN - 24, start.current + g.dx));
          x.setValue(next);
        },
        onPanResponderRelease: (_, g) => {
          const end = start.current + g.dx;
          if (end < -OPEN / 2 || g.vx < -0.6) {
            if (!isOpen.current) Haptics.selectionAsync();
            open();
          } else {
            close();
          }
        },
        onPanResponderTerminate: () => close(),
      }),
    []
  );

  const remove = () => {
    if (busy.current) return;
    busy.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // slide the card away, then shrink the row, then tell the page
    Animated.timing(x, { toValue: -420, duration: 180, useNativeDriver: true }).start(() => {
      setRemoving(true); // from now on the row has a height we can shrink
      Animated.timing(h, { toValue: 0, duration: 200, useNativeDriver: false }).start(() => {
        onDelete?.(item);
      });
    });
  };

  const btnOpacity = x.interpolate({ inputRange: [-14, 0], outputRange: [1, 0], extrapolate: "clamp" });

  return (
    <Animated.View
      onLayout={(e) => {
        if (!removing) full.current = e.nativeEvent.layout.height;
      }}
      style={{
        overflow: "hidden",
        // when deleting, the row shrinks from its full height to nothing
        ...(removing && full.current
          ? { height: h.interpolate({ inputRange: [0, 1], outputRange: [0, full.current] }), opacity: h }
          : null),
      }}
    >
      <View style={{ paddingBottom: 10 }}>
        {/* the delete button waits behind the card */}
        <Animated.View
          pointerEvents="box-none"
          style={{ position: "absolute", top: 0, bottom: 10, right: 0, width: BTN, opacity: btnOpacity }}
        >
          <Pressable
            onPress={remove}
            accessibilityLabel="Delete notification"
            className="flex-1 items-center justify-center rounded-2xl bg-[#ff5a5f] active:opacity-80"
          >
            <Feather name="trash-2" size={22} color="#fff" />
          </Pressable>
        </Animated.View>

        <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
          <Pressable
            onPress={() => (isOpen.current ? close() : onPress(item))}
            className={`flex-row rounded-2xl border p-3.5 active:opacity-75 ${
              item.is_read
                ? "border-white/10 bg-[rgba(8,24,34,0.92)]"
                : "border-[rgba(52,230,160,0.35)] bg-[rgba(14,52,48,0.92)]"
            }`}
          >
            <View
              className="h-[44px] w-[44px] items-center justify-center rounded-full"
              style={{ backgroundColor: icon.color + "22" }}
            >
              <MaterialCommunityIcons name={icon.name} size={22} color={icon.color} />
            </View>

            <View className="ml-3 flex-1">
              <View className="flex-row items-start">
                <Text className="flex-1 text-[15px] font-bold text-white" numberOfLines={1}>
                  {item.title}
                </Text>
                {!item.is_read && <View className="ml-2 mt-1.5 h-[9px] w-[9px] rounded-full bg-[#34e6a0]" />}
              </View>

              <Text className="mt-0.5 text-[13.5px] leading-[19px] text-white/70">{item.message}</Text>

              <View className="mt-2 flex-row items-center">
                <Text className="text-[12px] text-white/45">{timeLabel(item.created_at)}</Text>
                {!!item.transaction_id && (
                  <View className="ml-auto flex-row items-center">
                    <Text className="text-[12.5px] font-semibold text-[#34e6a0]">View receipt</Text>
                    <Feather name="chevron-right" size={15} color="#34e6a0" />
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}