import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the notification list: a day title, then rows with a round icon and two lines. */
export default function NotificationsSkeleton() {
  return (
    <View>
      {[3, 2].map((count, g) => (
        <View key={g}>
          <Skeleton className="mb-3 mt-2 h-4 w-20 rounded-md" />
          {Array.from({ length: count }).map((_, i) => (
            <View
              key={i}
              className="mb-2.5 flex-row rounded-2xl border border-white/10 bg-white/5 p-3.5"
            >
              <Skeleton className="h-[44px] w-[44px] rounded-full" />
              <View className="ml-3 flex-1">
                <Skeleton className="h-4 w-40 rounded-md" />
                <Skeleton className="mt-2 h-3.5 w-full rounded-md" />
                <Skeleton className="mt-1.5 h-3.5 w-3/4 rounded-md" />
                <Skeleton className="mt-3 h-3 w-16 rounded-md" />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}