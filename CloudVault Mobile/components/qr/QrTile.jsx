import React from "react";
import { Image, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";

import { QR_LOGO } from "./qrAssets";

/*
  The white tile with the QR code and the bank logo in the middle.
  - value: what is written in the code
  - size: size of the code itself (the tile adds a white border around it)

  Error correction "H" lets a phone read the code even with the logo covering the middle
  (the logo covers about 6% of the code; level H can lose up to 30%).
*/
export const TILE_PAD = 14;

export default function QrTile({ value, size = 180, dim = false }) {
  const box = size + TILE_PAD * 2;
  const logo = Math.round(size * 0.24);

  return (
    <View
      style={{
        width: box,
        height: box,
        borderRadius: 22,
        backgroundColor: "#ffffff",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={{ opacity: dim ? 0.12 : 1 }}>
        <QRCode value={value || "CloudVault"} size={size} ecl="H" color="#0b3d2e" backgroundColor="#ffffff" quietZone={0} />
      </View>

      {!dim && (
        <View
          style={{
            position: "absolute",
            width: logo + 10,
            height: logo + 10,
            borderRadius: 12,
            backgroundColor: "#ffffff",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {QR_LOGO ? (
            <Image source={QR_LOGO} style={{ width: logo, height: logo }} resizeMode="contain" />
          ) : (
            <MaterialCommunityIcons name="bank" size={logo * 0.85} color="#0e8f5a" />
          )}
        </View>
      )}
    </View>
  );
}