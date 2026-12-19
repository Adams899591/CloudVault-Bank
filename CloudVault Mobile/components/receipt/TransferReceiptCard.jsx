import React from "react";
import { Image, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import { CARD_EMBLEM } from "../cards/cardAssets";
import { money } from "../airtime/airtimeUtils";
import { dateTimeLabel } from "../notifications/notificationUtils";
import { STATUS_IMAGES } from "./receiptAssets";

const STATUS = {
  completed: { label: "Completed", color: "#34e6a0", icon: "check" },
  pending: { label: "Pending", color: "#f5c84c", icon: "clock" },
  failed: { label: "Failed", color: "#ff6b6b", icon: "x" },
};

function Row({ label, children, last }) {
  return (
    <View className={`flex-row items-start py-[6px] ${last ? "" : "border-b border-white/10"}`}>
      <Text className="w-[38%] pr-2 text-[12.5px] text-white/55">{label}</Text>
      <View className="flex-1 items-end">{children}</View>
    </View>
  );
}

const Value = ({ children }) => (
  <Text className="text-right text-[13.5px] font-semibold text-white">{children}</Text>
);

/*
  Receipt for a bank transfer or a QR transfer. Solid (not see-through) so it shares as a clean picture.
  - receipt: { type: "transfer", title, direction: "debit" | "credit", status, amount, fee, total,
               counterparty_name, counterparty_bank, counterparty_account, narration,
               source_name, source_account, reference, created_at }
*/
export default function TransferReceiptCard({ receipt }) {
  const st = STATUS[receipt.status] || STATUS.completed;
  const debit = receipt.direction === "debit";
  const qr = receipt.title === "QR Transfer";
  const image = STATUS_IMAGES?.[receipt.status];

  const heading = debit
    ? `${qr ? "QR Transfer" : "Transfer"} ${receipt.status === "completed" ? "Successful!" : st.label}`
    : "Money Received";

  return (
    <View className="overflow-hidden rounded-[26px] border border-white/15 bg-[#0a1a24]">
      <View className="items-center px-5 pb-3 pt-4">
        <View className="flex-row items-center">
          {CARD_EMBLEM ? (
            <Image source={CARD_EMBLEM} style={{ width: 22, height: 32 }} resizeMode="contain" />
          ) : (
            <MaterialCommunityIcons name="bank-outline" size={22} color="rgba(255,255,255,0.85)" />
          )}
          <Text className="ml-2 text-[15px] font-bold text-white">CloudVault Bank</Text>
        </View>

        {image ? (
          <Image source={image} style={{ width: 62, height: 62, marginTop: 10 }} resizeMode="contain" />
        ) : (
          <View
            className="mt-3 h-[54px] w-[54px] items-center justify-center rounded-full"
            style={{ backgroundColor: st.color + "26", borderWidth: 1.5, borderColor: st.color }}
          >
            <View className="h-[38px] w-[38px] items-center justify-center rounded-full" style={{ backgroundColor: st.color }}>
              <Feather name={debit ? st.icon : "arrow-down-left"} size={22} color="#fff" />
            </View>
          </View>
        )}

        <Text className="mt-2.5 text-center text-[16.5px] font-extrabold text-white">{heading}</Text>
        <Text className="mt-1 text-[26px] font-extrabold" style={{ color: st.color }}>
          {debit ? "" : "+"}
          {money(receipt.amount)}
        </Text>
        <Text className="mt-1 text-center text-[13px] text-white/70" numberOfLines={1}>
          {debit ? "Sent to" : "From"} {receipt.counterparty_name}
        </Text>
        <Text className="text-center text-[12.5px] text-white/55" numberOfLines={1}>
          {[receipt.counterparty_bank, receipt.counterparty_account].filter(Boolean).join(" • ")}
        </Text>
        <Text className="mt-0.5 text-[11.5px] text-white/50">{dateTimeLabel(receipt.created_at)}</Text>
      </View>

      <View className="flex-row items-center">
        <View className="-ml-2.5 h-5 w-5 rounded-full bg-[#06121a]" />
        <View className="flex-1 border-t border-dashed border-white/20" />
        <View className="-mr-2.5 h-5 w-5 rounded-full bg-[#06121a]" />
      </View>

      <View className="px-5 pb-1 pt-1">
        <Text className="mb-0.5 mt-1 text-[14px] font-bold text-white">Transaction Details</Text>

        <Row label={debit ? "Source Account" : "Credited To"}>
          <Value>{receipt.source_name}</Value>
          <Text className="text-[11.5px] text-white/55">{receipt.source_account}</Text>
        </Row>
        <Row label={debit ? "Recipient Bank" : "Sender Bank"}>
          <Value>{receipt.counterparty_bank}</Value>
        </Row>
        <Row label="Account Number">
          <Value>{receipt.counterparty_account}</Value>
        </Row>
        <Row label={debit ? "Recipient Name" : "Sender Name"}>
          <Value>{receipt.counterparty_name}</Value>
        </Row>
        <Row label="Transaction Ref">
          <Text selectable className="text-right text-[12.5px] font-semibold text-white">
            {receipt.reference}
          </Text>
        </Row>
        {!!receipt.narration && (
          <Row label="Narration">
            <Value>{receipt.narration}</Value>
          </Row>
        )}
        <Row label="Transaction Fee">
          <Value>{money(receipt.fee)}</Value>
        </Row>
        <Row label="Status" last>
          <View className="rounded-full px-2.5 py-0.5" style={{ backgroundColor: st.color + "26" }}>
            <Text className="text-[12px] font-bold" style={{ color: st.color }}>
              {st.label}
            </Text>
          </View>
        </Row>
      </View>

      <View className="items-center border-t border-white/10 py-2.5">
        <Text className="text-[11px] text-white/45">CloudVault Bank • Verified Receipt</Text>
      </View>
    </View>
  );
}