import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import AppModal from "../../../components/AppModal";
import LogoLoader from "../../../components/LogoLoader";
import PlanIcon from "../../../components/savings/PlanIcon";
import SavingsPinSheet from "../../../components/savings/SavingsPinSheet";
import { PlanSkeleton } from "../../../components/savings/SavingsSkeleton";
import WithdrawSheet from "../../../components/savings/WithdrawSheet";
import {
  AMBER,
  MINT,
  RED,
  STATUS_LOOK,
  dateLabel,
  freqAdverb,
  makeKey,
  money,
  whenLabel,
} from "../../../components/savings/savingsUtils";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const SHEET_DELAY = 350;
const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function InfoRow({ label, value, last, color }) {
  return (
    <View className={`flex-row items-center justify-between py-[11px] ${last ? "" : "border-b border-white/10"}`}>
      <Text className="text-[13.5px] text-white/55">{label}</Text>
      <Text className="ml-3 flex-1 text-right text-[14px] font-semibold" style={{ color: color || "#fff" }}>
        {value}
      </Text>
    </View>
  );
}

export default function SavingsPlanScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [plan, setPlan] = useState(null);
  const [activity, setActivity] = useState([]);
  const [feeRate, setFeeRate] = useState(0.1);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(null); // { received }

  const loaded = useRef(false);
  const noticeTimer = useRef(null);
  const attemptKey = useRef(makeKey());

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  const showNotice = (type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    noticeTimer.current = setTimeout(() => setNotice(null), 5000);
  };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* ----- load: top loader + skeleton the first time, quiet after ----- */

  const load = useCallback(
    async (pull = false) => {
      const first = !loaded.current;
      if (first) {
        setLoading(true);
        setLoadError("");
      }
      if (pull) setRefreshing(true);

      try {
        const res = await api.get(`/user/savings/${id}`, first ? undefined : { silent: true });
        setPlan(res.data.plan);
        setActivity(res.data.activity);
        setFeeRate(res.data.fee_rate ?? 0.1);
        loaded.current = true;
      } catch (e) {
        if (await handleAuthError(e)) return;
        if (first) setLoadError(e?.response?.status === 404 ? "We could not find this plan." : errorMessage(e));
      } finally {
        if (first) setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  /* ----- actions that need the PIN: close the sheet, logo loader, then result or back to the sheet ----- */

  const failBack = async (e, reopen) => {
    // a different key for the next try, unless this was a lost connection or the server already did it
    if (e?.response && e.response.data?.code !== "duplicate") attemptKey.current = makeKey();

    const code = e?.response?.data?.code;
    if (code && !["pin_wrong", "pin_locked"].includes(code)) {
      showNotice("error", errorMessage(e));
      return;
    }

    await wait(SHEET_DELAY);
    setPayError(errorMessage(e));
    setShakeKey((k) => k + 1);
    reopen(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  const withdraw = async ({ amount, pin }) => {
    setWithdrawOpen(false);
    setPayError("");
    await wait(SHEET_DELAY);
    setBusy(true);

    try {
      const res = await api.post(
        `/user/savings/${id}/withdraw`,
        { amount, pin, idempotency_key: attemptKey.current },
        { silent: true }
      );
      attemptKey.current = makeKey();
      setPlan(res.data.plan);
      setBusy(false);
      showNotice(
        "success",
        res.data.fee > 0
          ? `${money(res.data.received)} was sent to your main account. Fee: ${money(res.data.fee)}.`
          : `${money(res.data.received)} was sent to your main account.`
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      load();
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);
      await failBack(e, setWithdrawOpen);
    } finally {
      setBusy(false);
    }
  };

  const cancelPlan = async (pin) => {
    setCancelOpen(false);
    setPayError("");
    await wait(SHEET_DELAY);
    setBusy(true);

    try {
      const res = await api.post(
        `/user/savings/${id}/cancel`,
        { pin, idempotency_key: attemptKey.current },
        { silent: true }
      );
      attemptKey.current = makeKey();
      setBusy(false);
      await wait(200);
      setCancelled({ received: res.data.received });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);
      await failBack(e, setCancelOpen);
    } finally {
      setBusy(false);
    }
  };

  /* ----- pause / resume: no PIN needed ----- */

  const toggleRun = async () => {
    const action = plan.status === "paused" ? "resume" : "pause";
    setBusy(true);
    try {
      const res = await api.post(`/user/savings/${id}/${action}`, null, { silent: true });
      setPlan(res.data.plan);
      showNotice("success", action === "pause" ? "Plan paused. No deposits will be taken." : "Plan resumed.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      showNotice("error", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/savings");
  };

  /* ----- pieces ----- */

  const header = (
    <View className="mb-5 flex-row items-center">
      <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
        <Feather name="arrow-left" size={24} color="#fff" />
      </Pressable>
      <Text className="flex-1 text-center text-[19px] font-bold text-white" numberOfLines={1}>
        {plan?.title || "Savings Plan"}
      </Text>
      <View className="h-10 w-10" />
    </View>
  );

  const renderPlan = () => {
    const look = STATUS_LOOK[plan.status] || STATUS_LOOK.active;
    const pct = plan.progress == null ? null : Math.round(plan.progress * 100);
    const open = plan.status === "active" || plan.status === "paused";
    const canWithdraw = plan.saved >= 100 && plan.status !== "cancelled";

    return (
      <View>
        {/* the plan */}
        <Animated.View entering={FadeIn.duration(300)} className="rounded-[24px] border border-[rgba(52,230,160,0.4)] bg-[#0b2a2c] p-5">
          <View className="flex-row items-center">
            <PlanIcon icon={plan.icon} color={plan.color} size={52} />
            <View className="ml-3 flex-1">
              <Text className="text-[13px] text-white/55">{freqAdverb(plan.frequency)} saving</Text>
              <Text className="text-[15.5px] font-bold text-white" numberOfLines={1}>
                {money(plan.amount)} {freqAdverb(plan.frequency)}
              </Text>
            </View>
            <View className="rounded-full px-3 py-1" style={{ backgroundColor: look.color + "26" }}>
              <Text className="text-[12.5px] font-bold" style={{ color: look.color }}>
                {look.label}
              </Text>
            </View>
          </View>

          <Text className="mt-5 text-[13.5px] text-white/60">Saved so far</Text>
          <Text className="mt-0.5 text-[34px] font-extrabold text-white" numberOfLines={1} adjustsFontSizeToFit>
            {money(plan.saved)}
          </Text>

          {pct !== null && (
            <View className="mt-3">
              <View className="h-[8px] overflow-hidden rounded-full bg-white/10">
                <View
                  style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: plan.status === "paused" ? AMBER : MINT }}
                  className="h-full rounded-full"
                />
              </View>
              <View className="mt-1.5 flex-row justify-between">
                <Text className="text-[12.5px] text-white/55">
                  {plan.target_amount ? `Goal ${money(plan.target_amount)}` : `Ends ${dateLabel(plan.end_date)}`}
                </Text>
                <Text className="text-[12.5px] font-semibold text-white/80">{pct}%</Text>
              </View>
            </View>
          )}
        </Animated.View>

        {plan.status === "paused" && (
          <View className="mt-4 flex-row items-start rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5">
            <MaterialCommunityIcons name="pause-circle-outline" size={20} color={AMBER} />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">
              {plan.paused_reason || "This plan is paused."} Resume it to start saving again.
            </Text>
          </View>
        )}

        {plan.status === "active" && plan.failed_attempts > 0 && (
          <View className="mt-4 flex-row items-start rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5">
            <MaterialCommunityIcons name="alert-outline" size={20} color={AMBER} />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">
              {plan.failed_attempts} {plan.failed_attempts === 1 ? "deposit was" : "deposits were"} missed because your balance was
              too low. After 3 in a row this plan pauses.
            </Text>
          </View>
        )}

        {plan.status === "completed" && (
          <View className="mt-4 flex-row items-start rounded-xl border border-[rgba(52,230,160,0.35)] bg-[rgba(52,230,160,0.08)] p-3.5">
            <MaterialCommunityIcons name="check-decagram-outline" size={20} color={MINT} />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-white/85">
              This plan is finished. You can withdraw your money without a fee.
            </Text>
          </View>
        )}

        {!!notice && (
          <Animated.View entering={FadeIn.duration(150)} className="mt-4 flex-row items-start">
            <Feather
              name={notice.type === "success" ? "check-circle" : "alert-circle"}
              size={16}
              color={notice.type === "success" ? MINT : "#ff8a8a"}
              style={{ marginTop: 1 }}
            />
            <Text
              className={`ml-2 flex-1 text-[13.5px] font-semibold ${notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"}`}
            >
              {notice.text}
            </Text>
          </Animated.View>
        )}

        {/* actions */}
        {plan.status !== "cancelled" && (
          <View className="mt-4">
            <View className="flex-row">
              <Pressable
                disabled={!canWithdraw}
                onPress={() => {
                  setPayError("");
                  setWithdrawOpen(true);
                }}
                className={`h-[50px] flex-1 flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
                  canWithdraw ? "" : "opacity-40"
                } ${open ? "mr-3" : ""}`}
              >
                <Feather name="arrow-up-right" size={18} color="#fff" />
                <Text className="ml-2 text-[15.5px] font-bold text-white">Withdraw</Text>
              </Pressable>

              {open && (
                <Pressable
                  onPress={toggleRun}
                  className="h-[50px] flex-1 flex-row items-center justify-center rounded-xl border border-white/30 active:opacity-70"
                >
                  <Feather name={plan.status === "paused" ? "play" : "pause"} size={17} color="#fff" />
                  <Text className="ml-2 text-[15.5px] font-semibold text-white">
                    {plan.status === "paused" ? "Resume" : "Pause"}
                  </Text>
                </Pressable>
              )}
            </View>
            {plan.early && (
              <Text className="mt-2 text-center text-[12.5px] text-white/50">
                Withdrawing from a running plan costs {Math.round(feeRate * 100)}% of the amount.
              </Text>
            )}
          </View>
        )}

        {/* details */}
        <View className={`mt-5 px-4 py-1 ${GLASS}`}>
          <InfoRow label="Deposit" value={`${money(plan.amount)} ${freqAdverb(plan.frequency)}`} />
          {plan.status === "active" && !!plan.next_run_at && (
            <InfoRow label="Next deposit" value={`${whenLabel(plan.next_run_at)} · ${dateLabel(plan.next_run_at)}`} />
          )}
          <InfoRow label="Started" value={dateLabel(plan.start_date)} />
          {!!plan.target_amount && <InfoRow label="Goal" value={money(plan.target_amount)} />}
          {!!plan.end_date && <InfoRow label="Ends" value={dateLabel(plan.end_date)} />}
          <InfoRow label="Total deposited" value={money(plan.deposited)} />
          <InfoRow label="Taken from" value="Main account" last />
        </View>

        {/* activity */}
        <Text className="mb-3 mt-6 text-[17px] font-bold text-white">Activity</Text>
        {activity.length === 0 ? (
          <View className={`items-center px-5 py-7 ${GLASS}`}>
            <Text className="text-center text-[13.5px] leading-[20px] text-white/55">
              Nothing yet. Deposits and withdrawals will show here.
            </Text>
          </View>
        ) : (
          <View className={`px-4 py-1 ${GLASS}`}>
            {activity.map((a, i) => {
              const dep = a.type === "deposit";
              return (
                <Animated.View
                  key={a.id}
                  entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(250)}
                  className={`flex-row items-center py-3 ${i === activity.length - 1 ? "" : "border-b border-white/10"}`}
                >
                  <View
                    className="h-9 w-9 items-center justify-center rounded-full"
                    style={{ backgroundColor: (dep ? MINT : AMBER) + "22" }}
                  >
                    <Feather name={dep ? "arrow-down-left" : "arrow-up-right"} size={18} color={dep ? MINT : AMBER} />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[14.5px] font-semibold text-white">{dep ? "Deposit" : "Withdrawal"}</Text>
                    <Text className="text-[12px] text-white/45">{dateLabel(a.created_at)}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-[14.5px] font-bold" style={{ color: dep ? MINT : "#fff" }}>
                      {dep ? "+" : "-"}
                      {money(a.amount)}
                    </Text>
                    {a.fee > 0 && <Text className="text-[11.5px] text-[#ffb36b]">Fee {money(a.fee)}</Text>}
                  </View>
                </Animated.View>
              );
            })}
          </View>
        )}

        {open && (
          <Pressable
            onPress={() => {
              setPayError("");
              setCancelOpen(true);
            }}
            className="mt-6 h-[48px] items-center justify-center rounded-xl border border-[rgba(255,107,107,0.5)] active:opacity-70"
          >
            <Text className="text-[14.5px] font-semibold" style={{ color: RED }}>
              Cancel This Plan
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  const renderError = () => (
    <View className={`items-center px-6 py-10 ${GLASS}`}>
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable onPress={() => load()} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  const cancelFee = plan?.early ? Math.round(plan.saved * feeRate * 100) / 100 : 0;

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={MINT} colors={[MINT]} />}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {header}
        {loading ? <PlanSkeleton /> : loadError || !plan ? renderError() : renderPlan()}
      </ScrollView>

      <WithdrawSheet
        visible={withdrawOpen}
        plan={plan}
        feeRate={feeRate}
        error={payError}
        shakeKey={shakeKey}
        onConfirm={withdraw}
        onClose={() => setWithdrawOpen(false)}
      />

      <SavingsPinSheet
        visible={cancelOpen}
        title="Cancel This Plan?"
        subtitle="Deposits stop and your savings go back to your main account."
        rows={[
          { label: "Plan", value: plan?.title || "" },
          { label: "Saved", value: money(plan?.saved) },
          { label: `Fee (${Math.round(feeRate * 100)}%)`, value: `-${money(cancelFee)}`, color: AMBER },
          { label: "You receive", value: money((plan?.saved || 0) - cancelFee), color: MINT },
        ]}
        confirmLabel="Cancel Plan"
        danger
        error={payError}
        shakeKey={shakeKey}
        onConfirm={cancelPlan}
        onClose={() => setCancelOpen(false)}
      />

      <AppModal
        visible={!!cancelled}
        icon="check-circle-outline"
        title="Plan cancelled"
        message={
          cancelled?.received > 0
            ? `${money(cancelled.received)} was sent to your main account.`
            : "This plan was closed. There was no money to send back."
        }
        primaryLabel="Done"
        onPrimary={() => {
          setCancelled(null);
          router.replace("/screens/savings");
        }}
        onClose={() => {
          setCancelled(null);
          router.replace("/screens/savings");
        }}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}