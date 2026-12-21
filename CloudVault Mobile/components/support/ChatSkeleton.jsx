import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the chat: bubbles on both sides. */
export default function ChatSkeleton() {
  return (
    <View className="px-4 pt-4">
      <View className="mb-4 flex-row items-end">
        <Skeleton className="mr-2 h-8 w-8 rounded-full" />
        <Skeleton className="h-[52px] w-[62%] rounded-[18px]" />
      </View>
      <View className="mb-4 items-end">
        <Skeleton className="h-[40px] w-[48%] rounded-[18px]" />
      </View>
      <View className="mb-4 flex-row items-end">
        <Skeleton className="mr-2 h-8 w-8 rounded-full" />
        <Skeleton className="h-[84px] w-[70%] rounded-[18px]" />
      </View>
      <View className="mb-4 items-end">
        <Skeleton className="h-[40px] w-[56%] rounded-[18px]" />
      </View>
      <View className="flex-row items-end">
        <Skeleton className="mr-2 h-8 w-8 rounded-full" />
        <Skeleton className="h-[64px] w-[58%] rounded-[18px]" />
      </View>
    </View>
  );
}