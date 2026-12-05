
import React from "react";
import { View } from "react-native";
import { Tabs } from "expo-router";
import TabBar from "../../components/TabBar";
import SideQuickMenu from "../../components/SideQuickMenu";

export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: "#020c14" }}>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="cards" />
        <Tabs.Screen name="transactions" />
        <Tabs.Screen name="more" />
      </Tabs>

      {/* Sits on top of every tab */}
      <SideQuickMenu />
    </View>
  );
}
