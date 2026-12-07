import React from "react";
import { Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

/*
  The bottom sheet used for every card pop-up.
  - title / subtitle: the heading
  - children: the content (scrolls if it is long)
  - footer: a button area that stays at the bottom
*/
export default function CardSheet({ visible, title, subtitle, onClose, children, footer }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-[rgba(0,6,16,0.7)]">
        <Pressable className="flex-1" onPress={onClose} />

        <View
          className="rounded-t-[28px] border border-b-0 border-white/15 bg-[#0a1a24] pt-3"
          style={{
            maxHeight: height * 0.9,
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          }}
        >
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-white/25" />

          <View className="flex-row items-start px-5 pb-3">
            <View className="flex-1 pr-3">
              <Text className="text-[20px] font-extrabold text-white">{title}</Text>
              {!!subtitle && (
                <Text className="mt-1 text-[13.5px] leading-[19px] text-white/60">{subtitle}</Text>
              )}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              className="h-9 w-9 items-center justify-center rounded-full bg-white/10 active:opacity-70"
            >
              <Feather name="x" size={19} color="#fff" />
            </Pressable>
          </View>

          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }}
          >
            {children}
          </ScrollView>

          {!!footer && <View className="px-5 pt-3">{footer}</View>}
        </View>
      </View>
    </Modal>
  );
}