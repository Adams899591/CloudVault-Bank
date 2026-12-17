import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

const Card = () => (
  <View className="mb-3 rounded-[20px] border border-white/10 bg-white/5 p-3.5">
    <View className="flex-row items-center">
      <Skeleton className="h-[46px] w-[46px] rounded-full" />
      <View className="ml-3 flex-1">
        <View className="flex-row justify-between">
          <Skeleton className="h-4 w-32 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
        </View>
        <Skeleton className="mt-2 h-3.5 w-24 rounded-md" />
      </View>
    </View>
    <Skeleton className="mt-3 h-[6px] w-full rounded-full" />
    <Skeleton className="mt-3 h-6 w-36 rounded-lg" />
  </View>
);

/* Loading shape of the Savings page: total card, two tiles, plan cards. */
export function SavingsSkeleton() {
  return (
    <View>
      <View className="rounded-[24px] border border-white/10 bg-white/5 p-5">
        <Skeleton className="h-6 w-32 rounded-md" />
        <Skeleton className="mt-4 h-9 w-56 rounded-md" />
        <Skeleton className="mt-3 h-4 w-32 rounded-md" />
        <Skeleton className="mt-4 h-7 w-52 rounded-full" />
      </View>

      <View className="mt-4 flex-row">
        <Skeleton className="mr-3 h-[104px] flex-1 rounded-[20px]" />
        <Skeleton className="h-[104px] flex-1 rounded-[20px]" />
      </View>

      <Skeleton className="mb-3 mt-6 h-5 w-32 rounded-md" />
      <Card />
      <Card />
    </View>
  );
}

/* Loading shape of one plan. */
export function PlanSkeleton() {
  return (
    <View>
      <View className="rounded-[24px] border border-white/10 bg-white/5 p-5">
        <View className="flex-row items-center">
          <Skeleton className="h-[52px] w-[52px] rounded-full" />
          <Skeleton className="ml-3 h-5 w-40 rounded-md" />
        </View>
        <Skeleton className="mt-5 h-9 w-48 rounded-md" />
        <Skeleton className="mt-4 h-[8px] w-full rounded-full" />
      </View>

      <View className="mt-4 flex-row">
        <Skeleton className="mr-3 h-[50px] flex-1 rounded-xl" />
        <Skeleton className="h-[50px] flex-1 rounded-xl" />
      </View>

      <View className="mt-4 rounded-[20px] border border-white/10 bg-white/5 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <View key={i} className="flex-row justify-between py-2.5">
            <Skeleton className="h-4 w-24 rounded-md" />
            <Skeleton className="h-4 w-28 rounded-md" />
          </View>
        ))}
      </View>
    </View>
  );
}

/* Loading shape of the Past Plans page. */
export function HistorySkeleton() {
  return (
    <View>
      <Card />
      <Card />
      <Card />
    </View>
  );
}