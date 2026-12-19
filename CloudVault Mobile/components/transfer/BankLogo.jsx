import React, { useState } from "react";
import { Image, Text, View } from "react-native";

/*
  A bank's logo from the server (logo_url). If there is no picture, or it does not load,
  a round badge with the first letter shows instead.
*/
export default function BankLogo({ bank, size = 30 }) {
  const [failed, setFailed] = useState(false);
  const url = bank?.logo_url;

  if (url && !failed) {
    return (
      <View
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#fff", overflow: "hidden" }}
        className="items-center justify-center"
      >
        <Image
          source={{ uri: url }}
          style={{ width: size * 0.8, height: size * 0.8 }}
          resizeMode="contain"
          onError={() => setFailed(true)}
        />
      </View>
    );
  }

  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className="items-center justify-center bg-[rgba(52,230,160,0.2)]"
    >
      <Text style={{ fontSize: size * 0.45 }} className="font-extrabold text-[#34e6a0]">
        {(bank?.name || "?").trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}