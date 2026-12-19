import React from "react";
import { Image, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { PAPER_LOGO, PRINTER_IMAGE } from "./transferAssets";
import { money, shortDate } from "./transferUtils";

const RATIO = 1286 / 1223; // height / width of the printer picture

/* A simple drawn printer, shown until you add your own printer picture in transferAssets.js */
function DrawnPrinter({ w, h }) {
  return (
    <View style={{ width: w, height: h }}>
      <View
        style={{
          position: "absolute",
          left: w * 0.2,
          width: w * 0.6,
          top: h * 0.04,
          height: h * 0.32,
          backgroundColor: "#f2f4f3",
          borderTopLeftRadius: 8,
          borderTopRightRadius: 8,
        }}
      />
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: h * 0.3,
          height: h * 0.66,
          borderRadius: 26,
          backgroundColor: "#16302f",
          borderWidth: 2,
          borderColor: "rgba(52,230,160,0.7)",
          shadowColor: "#14d878",
          shadowOpacity: 0.8,
          shadowRadius: 18,
          elevation: 10,
        }}
      >
        <View style={{ flexDirection: "row", paddingTop: 14, paddingLeft: 18 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: 9, height: 9, borderRadius: 5, marginRight: 8, backgroundColor: "#34e6a0" }} />
          ))}
        </View>
        <View
          style={{
            position: "absolute",
            left: w * 0.12,
            right: w * 0.12,
            top: h * 0.3,
            height: 12,
            borderRadius: 6,
            backgroundColor: "#04100f",
            borderWidth: 1,
            borderColor: "rgba(52,230,160,0.8)",
          }}
        />
      </View>
    </View>
  );
}


/* The paper that comes out. Small text, like a real receipt. */
function Paper({ w, h, done, receipt }) {
  const Row = ({ k, v }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2.5 }}>
      <Text style={{ fontSize: 8.5, color: "#51605f" }}>{k}</Text>
      <Text
        style={{ fontSize: 9, fontWeight: "700", color: "#0f1f1e", maxWidth: w * 0.62, marginLeft: 6 }}
        numberOfLines={1}
      >
        {v}
      </Text>
    </View>
  );

  const Divider = () => (
    <View style={{ borderTopWidth: 1, borderStyle: "dashed", borderColor: "#b9c2bf", marginTop: 5, paddingTop: 1 }} />
  );

  return (
    <View
      style={{
        width: w,
        height: h,
        backgroundColor: "#f7f8f5",
        paddingHorizontal: 9,
        paddingTop: 8,
        borderBottomLeftRadius: 3,
        borderBottomRightRadius: 3,
      }}
    >
      <View style={{ alignItems: "center" }}>
        {PAPER_LOGO ? (
          <Image source={PAPER_LOGO} style={{ width: 26, height: 20 }} resizeMode="contain" />
        ) : (
          <MaterialCommunityIcons name="bank-outline" size={20} color="#0f6a45" />
        )}
        <Text style={{ fontSize: 8.5, fontWeight: "800", color: "#0f6a45", marginTop: 1 }}>CLOUDVAULT BANK</Text>
      </View>

      <Divider />
      <Text style={{ fontSize: 8, fontWeight: "800", color: "#0f1f1e", textAlign: "center", marginTop: 3 }}>
        {done ? "TRANSACTION SUCCESSFUL" : "TRANSACTION IN PROGRESS"}
      </Text>
      <Text style={{ fontSize: 8, color: "#51605f", textAlign: "center" }}>
        {done ? "OFFICIAL RECEIPT" : "PROCESSING RECEIPT"}
      </Text>

      <Divider />
      <Row k="Amount:" v={money(receipt.amount)} />
      <Row k="Fee:" v={money(receipt.fee)} />
      <Row k="Sender:" v={receipt.sender} />
      <Row k="From Acct:" v={receipt.senderAccount} />

      <Divider />
      <Row k="Recipient:" v={receipt.name} />
      <Row k="To Acct:" v={receipt.account} />
      <Row k="Bank:" v={receipt.bank} />
      {!!receipt.narration && <Row k="Narration:" v={receipt.narration} />}

      <Divider />
      <Row k="Date:" v={shortDate(receipt.date)} />
      <Row k="Ref:" v={receipt.ref} />

      <Text style={{ fontSize: 7.5, color: "#51605f", textAlign: "center", marginTop: 6 }}>
        {done ? "Thank you for banking with CloudVault." : "Please wait while we finalize your transfer..."}
      </Text>
    </View>
  );
}

/*  
  The printer with the paper coming out of the front slot.
  - progress: a Reanimated shared value from 0 to 1 (the paper slides out as it grows)
  - width: width of the printer
  - receipt: { amount, name, bank, date, ref }
*/
export default function PrinterReceipt({ progress, width = 230, done, receipt }) {
  const h = width * RATIO;
  const slotTop = h * 0.58; // where the front slot is
  const paperW = width * 0.62;
  const paperH = Math.round(width * 0.92);
  // const paperH = Math.round(width * 1.1);

  const paperStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -(1 - progress.value) * paperH }],
  }));

  return (
    <View style={{ width, height: slotTop + paperH + 4, alignItems: "center" }}>
      {/* soft green glow behind the machine */}
      <View
        style={{
          position: "absolute",
          top: h * 0.12,
          width: width * 0.92,
          height: h * 0.75,
          borderRadius: 60,
          backgroundColor: "rgba(20,216,120,0.10)",
        }}
      />

      {PRINTER_IMAGE ? (
        <Image source={PRINTER_IMAGE} style={{ width, height: h }} resizeMode="contain" />
      ) : (
        <DrawnPrinter w={width} h={h} />
      )}

      {/* the window the paper slides out of */}
      <View style={{ position: "absolute", top: slotTop, width: paperW, height: paperH, overflow: "hidden" }}>
        <Animated.View style={[{ width: paperW, height: paperH }, paperStyle]}>
          <Paper w={paperW} h={paperH} done={done} receipt={receipt} />
        </Animated.View>
      </View>
    </View>
  );
}