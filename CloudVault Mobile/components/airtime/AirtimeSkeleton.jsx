import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the Airtime & Data page: toggle, account card, form card, button. */
export default function AirtimeSkeleton() {
  return (
    <View>
      <Skeleton className="h-[46px] w-full rounded-full" />

      <View className="mt-5 rounded-[22px] border border-white/10 bg-white/5 p-4">
        <Skeleton className="h-6 w-28 rounded-full" />
        <View className="mt-4 flex-row items-center justify-between">
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="h-6 w-28 rounded-md" />
        </View>
        <Skeleton className="mt-3 h-4 w-44 rounded-md" />
      </View>

      <View className="mt-4 rounded-[22px] border border-white/10 bg-white/5 p-4">
        <Skeleton className="h-4 w-28 rounded-md" />
        <View className="mt-3 flex-row">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="mr-2.5 h-[56px] w-[104px] rounded-xl" />
          ))}
        </View>

        <Skeleton className="mt-6 h-4 w-28 rounded-md" />
        <Skeleton className="mt-3 h-[54px] w-full rounded-xl" />

        <Skeleton className="mt-6 h-4 w-28 rounded-md" />
        <Skeleton className="mt-3 h-[56px] w-full rounded-xl" />
        <View className="mt-3 flex-row">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="mr-2 h-[36px] flex-1 rounded-full" />
          ))}
        </View>
      </View>

      <Skeleton className="mt-5 h-[56px] w-full rounded-xl" />
    </View>
  );
}