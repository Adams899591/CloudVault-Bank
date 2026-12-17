import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { iconColor } from "./savingsUtils";

/* The round picture of a plan. */
export default function PlanIcon({ icon = "piggy-bank-outline", color, size = 46 }) {
  const c = color || iconColor(icon);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c + "22",
        borderWidth: 1,
        borderColor: c + "55",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <MaterialCommunityIcons name={icon} size={size * 0.5} color={c} />
    </View>
  );
}