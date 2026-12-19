import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import GlassBackground from "../../../components/GlassBackground";
import HistoryRow from "../../../components/history/HistoryRow";
import HistorySkeleton from "../../../components/history/HistorySkeleton";
import HistorySummary from "../../../components/history/HistorySummary";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";
const MINT = "#34e6a0";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const FILTERS = [
  { key: "all", label: "All" },
  { key: "credit", label: "Credits" },
  { key: "debit", label: "Debits" },
  { key: "transfer", label: "Transfers" },
  { key: "bills", label: "Airtime & Data" },
];

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// "Today, Nov 28, 2026" / "Yesterday, Nov 27, 2026" / "Nov 20, 2026"
const dayLabel = (d) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const base = `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  if (dayKey(d) === dayKey(today)) return `Today, ${base}`;
  if (dayKey(d) === dayKey(yesterday)) return `Yesterday, ${base}`;
  return base;
};

// the list is already newest first, so each day's lines stay together
const groupByDay = (items) => {
  const sections = [];
  items.forEach((t) => {
    const d = new Date(t.created_at);
    const key = Number.isNaN(d.getTime()) ? "unknown" : dayKey(d);
    const last = sections[sections.length - 1];
    if (last && last.key === key) last.data.push(t);
    else sections.push({ key, title: key === "unknown" ? "Earlier" : dayLabel(d), data: [t] });
  });
  return sections;
};

export default function TransactionHistoryScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [filter, setFilter] = useState("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState(""); // the search text, after a short pause in typing

  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [totals, setTotals] = useState(null);

  const [firstLoading, setFirstLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [moreFailed, setMoreFailed] = useState(false);

  const loaded = useRef(false);
  const reqId = useRef(0);
  const pageRef = useRef(1);
  const params = useRef({ filter: "all", term: "" });
  params.current = { filter, term };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /*
    kind: "first"   whole page: top loader + full skeleton
          "reset"   filter or search changed: skeleton lines only
          "refresh" pull down or coming back to the screen: quiet
          "more"    the next page, when scrolling to the bottom
    Only the newest request may change the screen.
  */
  const fetchList = useCallback(async (kind, page) => {
    const id = ++reqId.current;
    const { filter: f, term: t } = params.current;

    if (kind === "first") {
      setFirstLoading(true);
      setError("");
    } else if (kind === "reset") {
      setListLoading(true);
      setError("");
    } else if (kind === "more") {
      setLoadingMore(true);
      setMoreFailed(false);
    }

    try {
      const res = await api.get("/user/transaction-history", {
        params: { filter: f, q: t || undefined, page },
        ...(kind === "first" ? {} : { silent: true }),
      });
      if (id !== reqId.current) return;

      const rows = res.data.data || [];
      pageRef.current = page;
      setHasMore(!!res.data.has_more);
      if (res.data.totals) setTotals(res.data.totals);
      setItems((prev) => {
        if (page === 1) return rows;
        const seen = new Set(prev.map((r) => r.id));
        return prev.concat(rows.filter((r) => !seen.has(r.id)));
      });
      loaded.current = true;
    } catch (e) {
      if (id !== reqId.current) return;
      if (await handleAuthError(e)) return;
      if (kind === "more") {
        setMoreFailed(true);
      } else {
        if (kind === "reset") setItems([]); // do not leave the old filter's lines under the new filter
        if (kind !== "refresh" || !loaded.current) {
          setError(e?.response ? errorMessage(e) : "Check your internet connection and try again.");
        }
      }
    } finally {
      if (id === reqId.current) {
        setFirstLoading(false);
        setListLoading(false);
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }, []);

  // first time: the whole page loads. Coming back later: a quiet refresh so new transactions show.
  useFocusEffect(
    useCallback(() => {
      fetchList(loaded.current ? "refresh" : "first", 1);
    }, [fetchList])
  );

  // wait a moment after typing before searching
  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);

  // a new filter or search word: load the list again from the first page
  useEffect(() => {
    if (!loaded.current) return;
    fetchList("reset", 1);
  }, [filter, term, fetchList]);

  const sections = useMemo(() => groupByDay(items), [items]);

  /* ----- actions ----- */

  const openReceipt = (t) => {
    Haptics.selectionAsync();
    router.push(`/screens/receipt/${t.id}`);
  };

  const loadMore = () => {
    if (!hasMore || loadingMore || listLoading || firstLoading || refreshing || moreFailed) return;
    fetchList("more", pageRef.current + 1);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQ("");
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- pieces ----- */

  const renderEmpty = () => {
    if (listLoading) return <HistorySkeleton summary={false} />;

    if (error) {
      return (
        <View className={`items-center px-6 py-10 ${GLASS}`}>
          <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
          <Text className="mt-4 text-center text-[15px] text-white/80">{error}</Text>
          <Pressable
            onPress={() => fetchList(loaded.current ? "reset" : "first", 1)}
            className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
          >
            <Text className="text-[15px] font-bold text-white">Try again</Text>
          </Pressable>
        </View>
      );
    }

    const searching = !!term || filter !== "all";
    return (
      <View className={`items-center px-6 py-12 ${GLASS}`}>
        <View className="h-[72px] w-[72px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.4)] bg-[rgba(8,44,40,0.85)]">
          <MaterialCommunityIcons name="receipt-text-outline" size={34} color={MINT} />
        </View>
        <Text className="mt-4 text-center text-[16px] font-bold text-white">
          {searching ? "No transactions found" : "No transactions yet"}
        </Text>
        <Text className="mt-1.5 text-center text-[13.5px] leading-[20px] text-white/60">
          {searching ? "Try another filter or search word." : "Your transfers, airtime and data purchases will show here."}
        </Text>
      </View>
    );
  };

  const renderFooter = () => {
    if (loadingMore) return <ActivityIndicator color={MINT} style={{ marginVertical: 16 }} />;
    if (moreFailed) {
      return (
        <Pressable onPress={() => fetchList("more", pageRef.current + 1)} className="items-center py-4 active:opacity-70">
          <Text className="text-[13px] font-semibold text-[#ff9a9a]">Could not load more. Tap to try again.</Text>
        </Pressable>
      );
    }
    return null;
  };

  const sidePad = { paddingLeft: insets.left + 20, paddingRight: insets.right + 20 };

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <View style={{ paddingTop: insets.top + 8, ...sidePad }}>
        <View className="mb-3 flex-row items-center">
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[19px] font-bold text-white">Transactions</Text>
          <Pressable
            onPress={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10 active:opacity-70"
            accessibilityLabel="Search transactions"
          >
            <Feather name={searchOpen ? "x" : "search"} size={20} color="#fff" />
          </Pressable>
        </View>

        {searchOpen && (
          <View className="mb-3 h-[46px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3">
            <Feather name="search" size={18} color="rgba(255,255,255,0.6)" />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search name, reference or number"
              placeholderTextColor="rgba(255,255,255,0.4)"
              autoFocus
              autoCorrect={false}
              className="ml-2 flex-1 text-[15px] text-white"
            />
            {!!q && (
              <Pressable onPress={() => setQ("")} hitSlop={8}>
                <Feather name="x-circle" size={17} color="rgba(255,255,255,0.7)" />
              </Pressable>
            )}
          </View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 grow-0">
          {FILTERS.map((f) => {
            const on = f.key === filter;
            return (
              <Pressable
                key={f.key}
                onPress={() => {
                  if (on || firstLoading) return;
                  Haptics.selectionAsync();
                  setFilter(f.key);
                }}
                className={`mr-2 h-[36px] items-center justify-center rounded-full border px-4 active:opacity-75 ${
                  on ? "border-[#14d878] bg-[#14d878]" : "border-white/20 bg-white/10"
                }`}
              >
                <Text className={`text-[13.5px] ${on ? "font-bold text-white" : "font-medium text-white/80"}`}>{f.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {firstLoading ? (
        <View style={{ paddingTop: 4, ...sidePad }}>
          <HistorySkeleton />
        </View>
      ) : (
        <SectionList
          sections={listLoading ? [] : sections}
          keyExtractor={(t) => String(t.id)}
          renderItem={({ item }) => <HistoryRow item={item} onPress={openReceipt} />}
          renderSectionHeader={({ section }) => (
            <Text className="mb-2.5 mt-1.5 text-[13.5px] font-semibold text-white/60">{section.title}</Text>
          )}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={totals && !error ? <HistorySummary totals={totals} /> : null}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={MINT}
              colors={[MINT]}
              onRefresh={() => {
                setRefreshing(true);
                fetchList("refresh", 1);
              }}
            />
          }
          contentContainerStyle={{ paddingTop: 4, paddingBottom: insets.bottom + 28, ...sidePad }}
        />
      )}
    </GlassBackground>
  );
}