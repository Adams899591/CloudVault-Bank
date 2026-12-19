import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/*
  Loading shape of the history list.
  - summary: also draw the inflow/outflow card (first load only)
  - rows: how many transaction lines
*/
export default function HistorySkeleton({ summary = true, rows = 6 }) {
  return (
    <View>
      {summary && (
        <View className="mb-4 rounded-[22px] border border-white/10 bg-white/5 p-4">
          <Skeleton className="h-3 w-32 rounded-md" />
          <View className="mt-3 flex-row">
            <View className="flex-1">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="mt-2 h-6 w-28 rounded-md" />
            </View>
            <View className="flex-1 pl-3">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="mt-2 h-6 w-28 rounded-md" />
            </View>
          </View>
        </View>
      )}

      <Skeleton className="mb-3 h-4 w-40 rounded-md" />

      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} className="mb-2.5 flex-row items-center rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
          <Skeleton className="h-[44px] w-[44px] rounded-full" />
          <View className="ml-3 flex-1">
            <Skeleton className="h-4 w-36 rounded-md" />
            <Skeleton className="mt-2 h-3 w-28 rounded-md" />
          </View>
          <View className="items-end">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="mt-2 h-4 w-16 rounded-full" />
          </View>
        </View>
      ))}
    </View>
  );
}