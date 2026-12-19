import React from "react";
import { View } from "react-native";

import Skeleton from "../Skeleton";

/* Loading shape of the Beneficiaries list: the rows (logo circle, two lines, bin). */
export default function BeneficiarySkeleton({ rows = 6 }) {
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} className="mb-2.5 flex-row items-center rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <View className="ml-3 flex-1">
            <Skeleton className="h-4 w-40 rounded-md" />
            <Skeleton className="mt-2 h-3 w-32 rounded-md" />
          </View>
          <Skeleton className="h-5 w-5 rounded-md" />
        </View>
      ))}
    </View>
  );
}