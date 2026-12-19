import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from "react-native-reanimated";
import GlassBackground from "../../components/GlassBackground";
import BalanceCardBackground from "../../components/home/BalanceCardBackground";
import PromoCarousel from "../../components/home/PromoCarousel";
import api, { errorMessage } from "../../lib/api";
import { clearSession } from "../../lib/session";
import {
  AvatarSkeleton,
  BalanceSkeleton,
  TransactionRowsSkeleton,
} from "../../components/home/HomeSkeleton";
import { usePushNotifications } from "../../firebase/pushNotification";

/* ---------- CHANGE THESE: your screens ---------- */
const LOGIN_ROUTE = "/auth/login";
const PROFILE_ROUTE = "/screens/profile";
const NOTIFICATIONS_ROUTE = "/screens/notifications";
const TRANSACTIONS_ROUTE = "/screens/transactions";


/* Row 1 and row 2 are separate: removing an item never moves the other row */
const ROW_ONE = [
  { label: "Transactions", icon: "arrow-forward", route: "/screens/transactions" },
  { label: "Savings", icon: "wallet-outline", route: "/screens/savings" },
  { label: "Airtime & Data", icon: "phone-portrait-outline", route: "/screens/airtime" },
  { label: "Pay Bills", icon: "document-text-outline", route: "/screens/bills" },
];

const ROW_TWO = [
  { label: "QR Transfer", icon: "qr-code-outline", route: "/screens/qr" },
  { label: "Beneficiaries", icon: "people-outline", route: "/screens/beneficiaries" },
  { label: "Cards", icon: "card-outline", route: "/screens/card" },
  { label: "Support", icon: "headset-outline", route: "/screens/support" },
];

const GREEN = "#14d878";
const PAD = 18;
const HIDE_KEY = "cv_hide_balance";

/* ---------- small helpers ---------- */
const naira = (n) =>
  "₦" +
  Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function txIcon(tx) {
  if (tx.category === "shopping") return "cart-outline";
  switch (tx.type) {
    case "card_purchase":
      return "card-outline";
    case "bill":
      return "flash-outline";
    case "airtime":
    case "data":
      return "phone-portrait-outline";
    case "deposit":
      return "arrow-down";
    case "withdrawal":
      return "arrow-up";
    default:
      return "swap-horizontal";
  }
}

/* ---------- Header: profile on the left, bell with number on the right ---------- */
function Header({ user, unread, onProfile, onBell }) {
  const [failed, setFailed] = useState(false);
  const photo = user?.profile_image_url;

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  const showPhoto = !!photo && !failed;

  return (
    <View style={styles.header}>
      <Pressable onPress={onProfile} style={styles.profileBtn}>
        <View>
          {showPhoto ? (
            <Image source={{ uri: photo }} style={styles.avatar} onError={() => setFailed(true)} />
          ) : (
            <View style={[styles.avatar, styles.avatarEmpty]}>
              <Ionicons name="person" size={24} color="rgba(255,255,255,0.8)" />
            </View>
          )}
          {!showPhoto && (
            <View style={styles.plusDot}>
              <Ionicons name="add" size={12} color="#03281c" />
            </View>
          )}
        </View>
        <View style={{ marginLeft: 10, flexShrink: 1 }}>
          <Text style={styles.welcome}>Welcome,</Text>
          <Text style={styles.name} numberOfLines={1}>
            {user?.full_name ?? " "}
          </Text>
        </View>
      </Pressable>

      <Pressable onPress={onBell} style={styles.bellBtn} hitSlop={8}>
        <Ionicons name="notifications-outline" size={27} color="#fff" />
        {unread > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unread > 99 ? "99+" : unread}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

/* ---------- Balance card (SVG background + text on top) ---------- */
function BalanceCard({ account, hidden, onToggle, width }) {
  const fs = width / 425; // everything scales with the card width
  const height = (width * 204) / 400;
  const amount = account ? naira(account.balance) : "₦0.00";

  return (
    <View style={{ width, height }}>
      <BalanceCardBackground width={width} height={height} />

      <View style={{ paddingTop: 24 * fs, paddingHorizontal: 22 * fs }}>
        <Text style={{ fontSize: 19 * fs, color: "rgba(235,255,242,0.95)" }}>Available Balance</Text>
        <Text style={{ marginTop: 10 * fs, fontSize: 19 * fs, color: "rgba(235,255,242,0.9)" }}>
          {account?.account_number ?? "----------"}
        </Text>
        <Text
          style={{ marginTop: 14 * fs, fontSize: 39 * fs, fontWeight: "800", color: "#fff" }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {hidden ? "₦ ••••••••" : amount}
        </Text>
      </View>

      <Pressable onPress={onToggle} hitSlop={14} style={{ position: "absolute", top: 22 * fs, right: 22 * fs }}>
        <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={28 * fs} color="#fff" />
      </Pressable>
    </View>
  );
}


/* ---------- 8 quick actions: 4 per row ---------- */
function ActionTile({ item, onPress }) {
  return (
    <View className="w-1/4 px-1">
      <Pressable
        onPress={() => onPress(item.route)}
        className="min-h-[92px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-300/25 bg-[#0d4d39] px-1 py-3 shadow-lg active:opacity-75"
      >
        <View className="absolute left-3.5 right-3.5 top-0 h-px bg-white/30" />
        <Ionicons name={item.icon} size={28} color="#fff" />

        
       <Text
          className="mt-2 text-center text-[12px] font-semibold leading-4 text-white"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {item.label}
        </Text>

      </Pressable>
    </View>
  );
}

function QuickActions({ onPress }) {
  return (
    <View className="-mx-1 mt-5">
      <View className="w-full flex-row">
        {ROW_ONE.map((item) => (
          <ActionTile key={item.label} item={item} onPress={onPress} />
        ))}
      </View>
      <View className="mt-2.5 w-full flex-row">
        {ROW_TWO.map((item) => (
          <ActionTile key={item.label} item={item} onPress={onPress} />
        ))}
      </View>
    </View>
  );
}

/* ---------- One transaction row ---------- */
function TxRow({ tx, last }) {
  const credit = tx.direction === "credit";
  return (
    <View style={[styles.txRow, !last && styles.txRowLine]}>
      <View style={styles.txIcon}>
        <Ionicons name={txIcon(tx)} size={22} color="#fff" />
      </View>
      <View style={{ flex: 1, marginHorizontal: 10 }}>
        <Text style={styles.txName} numberOfLines={1}>
          {tx.title}
        </Text>
        <Text style={styles.txSub} numberOfLines={1}>
          {shortDate(tx.created_at)}
          {tx.description ? ` • ${tx.description}` : ""}
        </Text>
        {tx.status !== "completed" && (
          <Text style={[styles.txStatus, tx.status === "failed" && { color: "#ff8f8f" }]}>
            {tx.status === "failed" ? "Failed" : "Pending"}
          </Text>
        )}
      </View>
      <Text style={[styles.txAmount, credit && { color: GREEN }]}>
        {credit ? "+" : "-"}
        {naira(tx.amount)}
      </Text>
    </View>
  );
}

/* ---------- Recent Transactions: the eye opens and closes the list ---------- */
function RecentTransactions({ items, open, onToggle, onViewAll }) {
  return (
    <Animated.View layout={LinearTransition.duration(250)} style={styles.txCard}>
      <View style={styles.txHeader}>
        <Text style={styles.txTitle}>Recent Transactions</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {open && items.length > 0 && (
            <Pressable onPress={onViewAll} hitSlop={8}>
              <Text style={styles.viewAll}>View All</Text>
            </Pressable>
          )}
          <Pressable onPress={onToggle} hitSlop={12} style={{ marginLeft: 14 }}>
            <Ionicons name={open ? "eye-outline" : "eye-off-outline"} size={24} color="#fff" />
          </Pressable>
        </View>
      </View>

      {open && (
        <Animated.View entering={FadeInDown.duration(250)} exiting={FadeOutUp.duration(180)}>
          {items.length === 0 ? (
            <Text style={styles.empty}>No transactions yet</Text>
          ) : (
            items.map((tx, i) => <TxRow key={tx.id} tx={tx} last={i === items.length - 1} />)
          )}
        </Animated.View>
      )}
    </Animated.View>
  );
}

/* ---------- Screen ---------- */
export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const contentW = Math.floor(screenW - insets.left - insets.right - PAD * 2);

  const [summary, setSummary] = useState(null);
  const [txns, setTxns] = useState([]);
  const [hidden, setHidden] = useState(false);
  const [txOpen, setTxOpen] = useState(false); // closed until the user taps the eye
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const firstLoad = !summary; // true only until the first data arrives

  // this function is called when the app is opened from a push notification (foreground or background)
  usePushNotifications();

  // remember if the user hid the balance
  useEffect(() => {
    SecureStore.getItemAsync(HIDE_KEY)
      .then((v) => {
        if (v === "1") setHidden(true);
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    try {
      const [s, t] = await Promise.all([
        api.get("/user/home/summary" , { silent: true }),
        api.get("/user/home/recent-transactions", { silent: true }),
      ]);
      setSummary(s.data);     
      setTxns(t.data.transactions);

            // console.log(JSON.stringify(t.data.transactions, null, 2));
      setError("");
    } catch (e) {
      if (e.response?.status === 401) {
        await clearSession();
        router.replace(LOGIN_ROUTE);
        return;
      }
      setError(errorMessage(e));
    }
  }, [router]);

  // reload every time the Home tab is opened
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleHidden = () => {
    Haptics.selectionAsync();
    const next = !hidden;
    setHidden(next);
    SecureStore.setItemAsync(HIDE_KEY, next ? "1" : "0").catch(() => {});
  };

  const toggleTx = () => {
    Haptics.selectionAsync();
    setTxOpen((v) => !v);
  };

  return (
    <GlassBackground dim={0.6}>
      <StatusBar style="light" />
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={GREEN}
            colors={[GREEN]}
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + 10,
          paddingBottom: 28, // the tab bar already handles the bottom safe area
          paddingLeft: insets.left + PAD,
          paddingRight: insets.right + PAD,
        }}
      >

      
     { firstLoad ? <AvatarSkeleton /> : (
        <Header
          user={summary?.user}
          unread={summary?.unread_notifications ?? 0}
          onProfile={() => router.navigate(PROFILE_ROUTE)}
          onBell={() => router.navigate(NOTIFICATIONS_ROUTE)}
        />
     )}
     

        {!!error && <Text style={styles.error}>{error}</Text>}

     { firstLoad ? <BalanceSkeleton /> : (
        <View style={{ marginTop: 18 }}>
          <BalanceCard
            account={summary?.account}
            hidden={hidden}
            onToggle={toggleHidden}
            width={contentW}
          />
        </View>

      )}

          <QuickActions onPress={(route) => router.navigate(route)} />
                        
        <View style={{ marginTop: 22 }}>
          <PromoCarousel width={contentW} />
        </View>

      { firstLoad ?  <TransactionRowsSkeleton /> : (
        <RecentTransactions
          items={txns}
          open={txOpen}
          onToggle={toggleTx}
          onViewAll={() => router.navigate(TRANSACTIONS_ROUTE)}
        />
      )}

      </ScrollView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  /* header */
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  profileBtn: { flexDirection: "row", alignItems: "center", flexShrink: 1, marginRight: 12 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.35)",
  },
  avatarEmpty: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  plusDot: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GREEN,
  },
  welcome: { fontSize: 12.5, color: "rgba(255,255,255,0.75)" },
  name: { fontSize: 17, fontWeight: "800", color: "#fff" },
  bellBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GREEN,
    borderWidth: 1.5,
    borderColor: "#04281e",
  },
  badgeText: { fontSize: 10.5, fontWeight: "800", color: "#03281c" },
  error: { marginTop: 12, fontSize: 13, color: "#ffb3b3", textAlign: "center" },

  /* quick actions */

  /* recent transactions */
  txCard: {
    marginTop: 22,
    borderRadius: 20,
    padding: 16,
    backgroundColor: "rgba(6,22,32,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  txHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  txTitle: { fontSize: 18, fontWeight: "800", color: "#fff" },
  viewAll: { fontSize: 13.5, color: "rgba(255,255,255,0.7)" },
  empty: { marginTop: 14, fontSize: 14, color: "rgba(255,255,255,0.6)", textAlign: "center" },
  txRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  txRowLine: { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" },
  txIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(8,48,40,0.9)",
    borderWidth: 1,
    borderColor: "rgba(20,216,120,0.35)",
  },
  txName: { fontSize: 16, fontWeight: "600", color: "#fff" },
  txSub: { marginTop: 2, fontSize: 12.5, color: "rgba(255,255,255,0.6)" },
  txStatus: { marginTop: 2, fontSize: 11.5, fontWeight: "700", color: "#ffd27a" },
  txAmount: { fontSize: 15, fontWeight: "700", color: "#fff" },
});