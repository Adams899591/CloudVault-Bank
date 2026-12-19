import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the Transfer screen: switch, balance card, form card, button. */
export default function TransferSkeleton({ other = false }) {
  return (
    <View>
      <Skeleton className="h-[46px] w-full rounded-full" />

      <View className="mt-5 rounded-[22px] border border-white/10 bg-white/5 p-4">
        <Skeleton className="h-6 w-28 rounded-full" />
        <View className="mt-3 flex-row justify-between">
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="h-5 w-28 rounded-md" />
        </View>
        <Skeleton className="mt-2 h-4 w-32 rounded-md" />
      </View>

      <View className="mt-4 rounded-[22px] border border-white/10 bg-white/5 p-4">
        {other && (
          <View className="mb-4">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="mt-2 h-[50px] w-full rounded-xl" />
          </View>
        )}
        <Skeleton className="h-4 w-32 rounded-md" />
        <Skeleton className="mt-2 h-[50px] w-full rounded-xl" />
        <Skeleton className="mt-4 h-4 w-20 rounded-md" />
        <Skeleton className="mt-2 h-[50px] w-full rounded-xl" />
        <View className="mt-3 flex-row">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className={`h-[34px] flex-1 rounded-full ${i < 3 ? "mr-2" : ""}`} />
          ))}
        </View>
        <Skeleton className="mt-4 h-4 w-40 rounded-md" />
        <Skeleton className="mt-2 h-[50px] w-full rounded-xl" />
      </View>

      <Skeleton className="mt-5 h-[54px] w-full rounded-xl" />
    </View>
  );
}