import React from "react";
import { Image, Text, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import { CARD_EMBLEM } from "../cards/cardAssets";
import { formatPhone, money } from "../airtime/airtimeUtils";
import { dateTimeLabel } from "../notifications/notificationUtils";
import { STATUS_IMAGES } from "./receiptAssets";

const STATUS = {
  completed: { label: "Completed", head: "Successful", color: "#34e6a0", icon: "check" },
  pending: { label: "Pending", head: "Pending", color: "#f5c84c", icon: "clock" },
  failed: { label: "Failed", head: "Failed", color: "#ff6b6b", icon: "x" },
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
  The receipt. It is solid (not see-through) so it makes a clean picture when it is shared.
  - receipt: { reference, type, title, status, amount, fee, total, network, phone, plan,
               source_name, source_account, created_at }
*/
export default function ReceiptCard({ receipt }) {
  const st = STATUS[receipt.status] || STATUS.completed;
  const isData = receipt.type === "data";

  return (
    <View className="overflow-hidden rounded-[26px] border border-white/15 bg-[#0a1a24]">
      {/* top: bank + status */}
      <View className="items-center px-5 pb-3 pt-4">
        <View className="flex-row items-center">
          {CARD_EMBLEM ? (
            <Image source={CARD_EMBLEM} style={{ width: 22, height: 32 }} resizeMode="contain" />
          ) : (
            <MaterialCommunityIcons name="bank-outline" size={22} color="rgba(255,255,255,0.85)" />
          )}
          <Text className="ml-2 text-[15px] font-bold text-white">CloudVault Bank</Text>
        </View>

        {STATUS_IMAGES[receipt.status] || STATUS_IMAGES.completed ? (
          <Image
            source={STATUS_IMAGES[receipt.status] || STATUS_IMAGES.completed}
            style={{ width: 74, height: 74, marginTop: 10 }}
            resizeMode="contain"
          />
        ) : (
          <View
            className="mt-3 h-[54px] w-[54px] items-center justify-center rounded-full"
            style={{ backgroundColor: st.color + "26", borderWidth: 1.5, borderColor: st.color }}
          >
            <View
              className="h-[38px] w-[38px] items-center justify-center rounded-full"
              style={{ backgroundColor: st.color }}
            >
              <Feather name={st.icon} size={22} color="#fff" />
            </View>
          </View>
        )}





        <Text className="mt-0.5 text-center text-[16.5px] font-extrabold text-white">
          {receipt.title} {st.head}
        </Text>
        <Text className="mt-1 text-[26px] font-extrabold" style={{ color: st.color }}>
          {money(receipt.amount)}
        </Text>
        <Text className="mt-1 text-center text-[13px] text-white/70">
          Sent to {formatPhone(receipt.phone)}
          {receipt.network ? ` • ${receipt.network}` : ""}
        </Text>
        <Text className="mt-0.5 text-[11.5px] text-white/50">{dateTimeLabel(receipt.created_at)}</Text>
      </View>

      {/* dashed tear line */}
      <View className="flex-row items-center">
        <View className="-ml-2.5 h-5 w-5 rounded-full bg-[#06121a]" />
        <View className="flex-1 border-t border-dashed border-white/20" />
        <View className="-mr-2.5 h-5 w-5 rounded-full bg-[#06121a]" />
      </View>

      {/* details */}
      <View className="px-5 pb-1 pt-1">
        <Text className="mb-0.5 mt-1 text-[14px] font-bold text-white">Transaction Details</Text>

        <Row label="Type">
          <Value>{isData ? "Data Purchase" : "Airtime Purchase"}</Value>
        </Row>
        {!!receipt.network && (
          <Row label="Network">
            <Value>{receipt.network}</Value>
          </Row>
        )}
        <Row label="Phone Number">
          <Value>{formatPhone(receipt.phone)}</Value>
        </Row>
        {isData && !!receipt.plan && (
          <Row label="Data Plan">
            <Value>{receipt.plan}</Value>
          </Row>
        )}
        <Row label="Amount">
          <Value>{money(receipt.amount)}</Value>
        </Row>
        <Row label="Fee">
          <Value>{money(receipt.fee)}</Value>
        </Row>
        <Row label="Total Paid">
          <Value>{money(receipt.total)}</Value>
        </Row>
        <Row label="Source Account">
          <Value>{receipt.source_name}</Value>
          <Text className="text-[11.5px] text-white/55">{receipt.source_account}</Text>
        </Row>
        <Row label="Reference">
          <Text selectable className="text-right text-[12.5px] font-semibold text-white">
            {receipt.reference}
          </Text>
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