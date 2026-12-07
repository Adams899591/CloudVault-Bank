import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";

function Option({ icon, label, onPress, danger = false }) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-2xl px-3 py-3.5 active:bg-white/10"
    >
      <View
        className={`h-11 w-11 items-center justify-center rounded-full ${
          danger ? "bg-[rgba(255,107,107,0.15)]" : "bg-white/10"
        }`}
      >
        <MaterialCommunityIcons name={icon} size={23} color={danger ? "#ff8a8a" : "#fff"} />
      </View>
      <Text className={`ml-3.5 text-[16px] font-semibold ${danger ? "text-[#ff8a8a]" : "text-white"}`}>
        {label}
      </Text>
    </Pressable>
  );
}

/*
  Bottom sheet that asks where the photo should come from.
  - hasPhoto: shows "Remove photo" only when there is one
*/
export default function PhotoSheet({ visible, hasPhoto, onCamera, onGallery, onRemove, onClose }) {
  const insets = useSafeAreaInsets();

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
          className="rounded-t-[28px] border border-b-0 border-white/15 bg-[#0a1a24] px-4 pt-3"
          style={{
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
          }}
        >
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-white/25" />
          <Text className="mb-2 px-3 text-[18px] font-extrabold text-white">Profile photo</Text>

          <Option icon="camera-outline" label="Take a photo" onPress={onCamera} />
          <Option icon="image-outline" label="Choose from gallery" onPress={onGallery} />
          {hasPhoto && <Option icon="trash-can-outline" label="Remove photo" onPress={onRemove} danger />}
 
          <Pressable
            onPress={onClose}
            className="mt-3 h-[52px] items-center justify-center rounded-xl border border-white/25 active:opacity-70"
          >
            <Text className="text-[16px] font-semibold text-white">Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}