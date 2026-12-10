import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the receipt: status circle, amount, then rows of details. */
export default function ReceiptSkeleton() {
  return (
    <View>
      <View className="items-center rounded-[26px] border border-white/10 bg-white/5 px-5 pb-3 pt-4">
        <Skeleton className="h-4 w-32 rounded-md" />
        <Skeleton className="mt-3 h-[54px] w-[54px] rounded-full" />
        <Skeleton className="mt-3 h-4 w-52 rounded-md" />
        <Skeleton className="mt-2 h-7 w-40 rounded-md" />
        <Skeleton className="mt-2 h-3.5 w-44 rounded-md" />

        <View className="mt-5 w-full">
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={i} className="flex-row items-center justify-between py-[7px]">
              <Skeleton className="h-3.5 w-24 rounded-md" />
              <Skeleton className="h-3.5 w-32 rounded-md" />
            </View>
          ))}
        </View>
      </View>

      <Skeleton className="mt-3 h-[46px] w-full rounded-xl" />
      <Skeleton className="mt-2 h-[44px] w-full rounded-xl" />
    </View>
  );
}