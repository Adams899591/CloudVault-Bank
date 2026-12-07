import React from "react";
import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import CardBackground from "./CardBackground";
import { BRAND_LABELS, BRAND_LOGOS, CARD_EMBLEM } from "./cardAssets";

const SHADOW = {
  textShadowColor: "rgba(0,0,0,0.28)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 2,
};

/*
  A bank card. Everything is sized from `width`, so it looks the same at any size.
  - number: "5399 •••• •••• 4821" (groups made only of • are drawn as dots)
  - theme: 0 green and blue, 1 black and white, 2 gold and blue
  - frozen: shows a frosted "Frozen" cover
*/
export default function BankCard({
  holder = "",
  number = "•••• •••• •••• ••••",
  expiry = "--/--",
  brand = "verve",
  theme = 0,
  width,
  frozen = false,
}) {
  const s = width / 400;
  const height = width * 0.7;
  const parts = String(number).split(" ");
  const brandLogo = BRAND_LOGOS[brand];

  return (
    <View style={{ width, height, borderRadius: 24 * s, overflow: "hidden" }}>
      <View className="absolute inset-0">
        <CardBackground theme={theme} />
      </View>

      {/* emblem (your image) */}
      <View
        style={{
          position: "absolute",
          left: 23 * s,
          top: 13 * s,
          width: 48 * s,
          height: 76 * s,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {CARD_EMBLEM ? (
          <Image source={CARD_EMBLEM} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
        ) : (
          <View
            style={{
              width: 44 * s,
              height: 44 * s,
              borderRadius: 22 * s,
              borderWidth: 1.5,
              borderColor: "rgba(255,255,255,0.55)",
              borderStyle: "dashed",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialCommunityIcons name="bank-outline" size={24 * s} color="rgba(255,255,255,0.8)" />
          </View>
        )}
      </View>

      {/* bank name */}
      <Text
        style={{
          position: "absolute",
          left: 87 * s,
          top: 28 * s,
          fontSize: 25 * s,
          fontWeight: "700",
          color: "#fff",
          ...SHADOW,
        }}
      >
        CloudVault Bank
      </Text>

      {/* card number */}
      <View
        style={{
          position: "absolute",
          left: 37.5 * s,
          width: 320.5 * s,
          top: 162 * s,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        {parts.map((p, i) =>
          /^•+$/.test(p) ? (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", height: 38 * s }}>
              {p.split("").map((_, d) => (
                <View
                  key={d}
                  style={{
                    width: 10 * s,
                    height: 10 * s,
                    borderRadius: 5 * s,
                    marginHorizontal: 3.5 * s,
                    backgroundColor: "#fff",
                  }}
                /> 
              ))}
            </View>
          ) : (
            <Text
              key={i}
              style={{
                fontSize: 32 * s,
                lineHeight: 38 * s,
                fontWeight: "500",
                letterSpacing: 1 * s,
                color: "#fff",
                ...SHADOW,
              }}
            >
              {p}
            </Text>
          )
        )}
      </View>

      {/* name on card */}
      <Text
        numberOfLines={1}
        style={{
          position: "absolute",
          left: 36.6 * s,
          top: 240 * s,
          width: 170 * s,
          fontSize: 20 * s,
          fontWeight: "600",
          letterSpacing: 0.3 * s,
          color: "#fff",
          ...SHADOW,
        }}
      >
        {String(holder).toUpperCase()}
      </Text>

      {/* valid thru */}
      <Text
        style={{
          position: "absolute",
          left: 216 * s,
          top: 226 * s,
          fontSize: 9 * s,
          fontWeight: "600",
          letterSpacing: 0.3 * s,
          color: "rgba(255,255,255,0.92)",
        }}
      >
        VALID THRU
      </Text>
      <Text
        style={{
          position: "absolute",
          left: 217 * s,
          top: 239 * s,
          fontSize: 20 * s,
          fontWeight: "500",
          color: "#fff",
          ...SHADOW,
        }}
      >
        {expiry}
      </Text>

      {/* brand (your logo image, or the name as text) */}
      <View
        style={{
          position: "absolute",
          right: 17 * s,
          top: 232 * s,
          width: 92 * s,
          height: 42 * s,
          alignItems: "flex-end",
          justifyContent: "center",
        }}
      >
        {brandLogo ? (
          <Image source={brandLogo} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
        ) : (
          <Text style={{ fontSize: 24 * s, fontWeight: "800", color: "#fff", ...SHADOW }}>
            {BRAND_LABELS[brand] || ""}
          </Text>
        )}
      </View>

      {/* frozen cover */}
      {frozen && (
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: "rgba(8,26,54,0.58)" }}
        >
          <MaterialCommunityIcons name="snowflake" size={46 * s} color="#bfe3ff" />
          <Text
            style={{
              marginTop: 6 * s,
              fontSize: 15 * s,
              fontWeight: "800",
              letterSpacing: 3 * s,
              color: "#d8eeff",
            }}
          >
            CARD FROZEN
          </Text>
        </View>
      )}
    </View>
  );
}