import React from "react";
import { View } from "react-native";
import Skeleton from "../Skeleton";

/* Round profile picture while the profile loads. Change the size to match your avatar. */
export function AvatarSkeleton() {
  return <Skeleton className="h-[46px] w-[46px] rounded-full" />;
}

/* Balance card while the balance loads (same shape as the SVG card). */
export function BalanceSkeleton() {
  return (
    <View
      className="justify-between overflow-hidden rounded-[22px] border border-white/10 bg-white/5 p-5"
      style={{ aspectRatio: 400 / 204 }}
    >
      <View>
        <Skeleton className="h-3.5 w-28 rounded-md" />
        <Skeleton className="mt-3 h-9 w-48 rounded-lg" />
      </View>
      <View className="flex-row items-center justify-between">
        <Skeleton className="h-3.5 w-36 rounded-md" />
        <Skeleton className="h-7 w-20 rounded-full" />
      </View>
    </View>
  );
}

/* Rows of Recent Transactions while they load. */
export function TransactionRowsSkeleton({ rows = 4 }) {
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} className="flex-row items-center py-3">
          <Skeleton className="h-[44px] w-[44px] rounded-full" />
          <View className="ml-3 flex-1">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="mt-2 h-3 w-24 rounded-md" />
          </View>
          <Skeleton className="h-4 w-20 rounded-md" />
        </View>
      ))}
    </View>
  );
}