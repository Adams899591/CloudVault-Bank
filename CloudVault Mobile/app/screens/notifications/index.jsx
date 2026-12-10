import React, { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, SectionList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

import GlassBackground from "../../../components/GlassBackground";
import NotificationRow from "../../../components/notifications/NotificationRow";
import NotificationsSkeleton from "../../../components/notifications/NotificationsSkeleton";
import { groupByDay } from "../../../components/notifications/notificationUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [nextPage, setNextPage] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [openId, setOpenId] = useState(null); // the row whose delete button is showing
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef(null);

  const loaded = useRef(false);

  const sections = useMemo(() => groupByDay(items), [items]);

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* ----- load the first page: top loader + skeleton the first time, quiet after ----- */

  const load = useCallback(async (pull = false) => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    if (pull) setRefreshing(true);

    try {
      const res = await api.get("/user/notifications", first ? undefined : { silent: true });
      setItems(res.data.notifications);
      setUnread(res.data.unread_count);
      setNextPage(res.data.next_page);
      loaded.current = true;
    } catch (e) {
      if (await handleAuthError(e)) return;
      if (first) setLoadError(errorMessage(e));
    } finally {
      if (first) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const loadMore = async () => {
    if (!nextPage || moreLoading) return;
    setMoreLoading(true);
    try {
      const res = await api.get(`/user/notifications?page=${nextPage}`, { silent: true });
      setItems((list) => [...list, ...res.data.notifications]);
      setNextPage(res.data.next_page);
    } catch (e) {
      await handleAuthError(e);
    } finally {
      setMoreLoading(false);
    }
  };

  /* ----- actions ----- */

  const onPressItem = (item) => {
    if (!item.is_read) {
      // show it as read straight away, tell the server quietly
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnread((n) => Math.max(0, n - 1));
      api.post(`/user/notifications/${item.id}/read`, null, { silent: true }).catch(() => {});
    }
    if (item.transaction_id) router.push(`/screens/receipt/${item.transaction_id}`);
  };

  const markAll = async () => {
    if (!unread) return;
    const before = items;
    setItems((list) => list.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
    try {
      await api.post("/user/notifications/read-all", null, { silent: true });
    } catch (e) {
      if (await handleAuthError(e)) return;
      setItems(before);
      setUnread(before.filter((n) => !n.is_read).length);
    }
  };

    /* delete for good: the row slides away first, then it is removed here and on the server */
  const deleteItem = async (item) => {
    const before = items;
    setItems((list) => list.filter((n) => n.id !== item.id));
    if (!item.is_read) setUnread((n) => Math.max(0, n - 1));
    setOpenId(null);

    try {
      await api.delete(`/user/notifications/${item.id}`, { silent: true });
    } catch (e) {
      if (await handleAuthError(e)) return;
      // could not delete: put it back where it was
      setItems(before);
      if (!item.is_read) setUnread((n) => n + 1);
      clearTimeout(noticeTimer.current);
      setNotice("Could not delete the notification. Please try again.");
      noticeTimer.current = setTimeout(() => setNotice(""), 3500);
    }
  };


  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- pieces ----- */

  const header = (
    <View className="mb-4 flex-row items-center">
      <Pressable
        onPress={goBack}
        hitSlop={10}
        className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
      >
        <Feather name="arrow-left" size={24} color="#fff" />
      </Pressable>
      <Text className="flex-1 text-center text-[19px] font-bold text-white">Notifications</Text>
      <Pressable
        onPress={markAll}
        disabled={!unread}
        hitSlop={8}
        className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${unread ? "" : "opacity-35"}`}
        accessibilityLabel="Mark all as read"
      >
        <MaterialCommunityIcons name="check-all" size={25} color="#34e6a0" />
      </Pressable>
    </View>
  );

  const empty = (
    <View className="mt-10 items-center rounded-[26px] border border-white/15 bg-[rgba(8,24,34,0.78)] px-6 py-12">
      <View className="h-[84px] w-[84px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
        <MaterialCommunityIcons name="bell-outline" size={42} color="#34e6a0" />
      </View>
      <Text className="mt-5 text-center text-[20px] font-extrabold text-white">No notifications yet</Text>
      <Text className="mt-2 text-center text-[14px] leading-[21px] text-white/65">
        Your purchases and account activity will show here.
      </Text>
    </View>
  );

  const error = (
    <View className="mt-10 items-center rounded-[26px] border border-white/15 bg-[rgba(8,24,34,0.78)] px-6 py-10">
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable
        onPress={() => load()}
        className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
      >
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <View
        className="flex-1"
        style={{
          paddingTop: insets.top + 8,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {header}

        {!!notice && (
          <View className="mb-3 flex-row items-center justify-center">
            <Feather name="alert-circle" size={15} color="#ff8a8a" />
            <Text className="ml-1.5 text-[13px] font-semibold text-[#ff8a8a]">{notice}</Text>
          </View>
        )}

        {loading ? (
          <NotificationsSkeleton />
        ) : loadError ? (
          error
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(n) => String(n.id)}
            showsVerticalScrollIndicator={false}
            stickySectionHeadersEnabled={false}
            onScrollBeginDrag={() => setOpenId(null)}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => load(true)}
                tintColor="#34e6a0"
                colors={["#34e6a0"]}
              />
            }
            contentContainerStyle={{ paddingBottom: insets.bottom + 24, flexGrow: 1 }}
            ListEmptyComponent={empty}
            ListFooterComponent={
              moreLoading ? <ActivityIndicator style={{ marginVertical: 16 }} size="small" color="#34e6a0" /> : null
            }
            renderSectionHeader={({ section }) => (
              <Text className="mb-2.5 mt-2 text-[13.5px] font-bold text-white/60">{section.title}</Text>
            )}
            // renderItem={({ item }) => <NotificationRow item={item} onPress={onPressItem} />}
            renderItem={({ item }) => (
              <NotificationRow
                item={item}
                onPress={onPressItem}
                onDelete={deleteItem}
                openId={openId}
                onOpen={setOpenId}
              />
            )}
          />
        )}
      </View>
    </GlassBackground>
  );
}