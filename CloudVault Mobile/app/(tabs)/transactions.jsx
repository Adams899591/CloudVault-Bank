import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";

import AppModal from "../../components/AppModal";
import GlassBackground from "../../components/GlassBackground";
import LogoLoader from "../../components/LogoLoader";
import FromAccountCard from "../../components/airtime/FromAccountCard";
import SegmentToggle from "../../components/airtime/SegmentToggle";
import BankLogo from "../../components/transfer/BankLogo";
import BankSheet from "../../components/transfer/BankSheet";
import ConfirmSheet from "../../components/transfer/ConfirmSheet";
import TransferSkeleton from "../../components/transfer/TransferSkeleton";
import { takePickedBeneficiary } from "../../components/transfer/beneficiaryPick";
import { AMBER, MINT, QUICK, groupDigits, makeKey, money } from "../../components/transfer/transferUtils";
import api, { errorMessage } from "../../lib/api";
import { clearSession } from "../../lib/session";

const SHEET_DELAY = 350;
const GLASS = "rounded-[22px] border border-white/15 bg-[rgba(8,24,34,0.78)]";
const MODES = [
  { key: "internal", label: "Transfer to Bank Account" },
  { key: "other", label: "To Other Bank" },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function Label({ children }) {
  return <Text className="mb-2 text-[13.5px] text-white/60">{children}</Text>;
}

export default function TransferScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState(null);

  const [mode, setMode] = useState("internal"); // internal = CloudVault account, other = pick a bank
  const [bank, setBank] = useState(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [lookup, setLookup] = useState({ state: "idle" }); // idle | checking | ok | error
  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [saveBen, setSaveBen] = useState(false); // tick "Save as Beneficiary"
  const [incoming, setIncoming] = useState(null); // a beneficiary picked on the other screen

  const [bankOpen, setBankOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [payError, setPayError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(null); // { message, code, retry }

  const loaded = useRef(false);
  const lookupId = useRef(0);
  const attemptKey = useRef(makeKey());

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* ----- load: top loader + skeleton the first time, quiet after ----- */

  const load = useCallback(async () => {
    const first = !loaded.current;
    if (first) {
      setLoading(true);
      setLoadError("");
    }
    try {
      const res = await api.get("/user/transfer/options", first ? undefined : { silent: true });
      setData(res.data);
      loaded.current = true;
    } catch (e) {
      if (await handleAuthError(e)) return;
      if (first) setLoadError(errorMessage(e));
    } finally {
      if (first) setLoading(false);
    }
  }, []);

  // useFocusEffect(
  //   useCallback(() => {
  //     load();
  //   }, [load])
  // );
    useFocusEffect(
    useCallback(() => {
      const picked = takePickedBeneficiary();
      if (picked) setIncoming(picked);
      load();
    }, [load])
  );

  /* a beneficiary was chosen on the Beneficiaries screen: fill the bank and the account number */
  useEffect(() => {
    if (!incoming || !data) return;

    if (incoming.bank_id === data.cloudvault_bank_id) {
      setMode("internal");
    } else {
      setMode("other");
      setBank(
        data.banks.find((b) => b.id === incoming.bank_id) || {
          id: incoming.bank_id,
          name: incoming.bank_name,
          logo_url: incoming.logo_url,
        }
      );
    }
    setAccountNumber(incoming.account_number || "");
    setSaveBen(false);
    setNotice("");
    setIncoming(null);
  }, [incoming, data]);

  /* ----- values from the form ----- */

  const limits = data?.limits || { min: 100, max: 5000000 };
  const balance = Number(data?.balance || 0);
  const amountNum = Number(amount || 0);
  const bankId = mode === "internal" ? data?.cloudvault_bank_id : bank?.id;
  const bankName = mode === "internal" ? data?.bank_name || "CloudVault" : bank?.name;

  const tooMuch = amountNum > balance;
  const canContinue =
    lookup.state === "ok" && amountNum >= limits.min && amountNum <= limits.max && !tooMuch && !busy;

  /* ----- find the account name when bank + 10 digits are there ----- */

  useEffect(() => {
    const id = ++lookupId.current;
    setLookup({ state: "idle" });

    if (!bankId || accountNumber.length !== 10) return undefined;

    setLookup({ state: "checking" });

    const timer = setTimeout(async () => {
      try {
        const res = await api.post(
          "/user/transfer/lookup",
          { bank_id: bankId, account_number: accountNumber },
          { silent: true }
        );
        if (id === lookupId.current) {
          // setLookup({ state: "ok", name: res.data.account_name, bank: res.data.bank_name });
          setLookup({ state: "ok", name: res.data.account_name, bank: res.data.bank_name, saved: !!res.data.saved });
          Haptics.selectionAsync();
        }
      } catch (e) {
        if (id !== lookupId.current) return;
        if (await handleAuthError(e)) return;
        setLookup({
          state: "error",
          message: e?.response ? errorMessage(e) : "Could not check this account. Check your connection.",
        });
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      lookupId.current++;
    };
  }, [bankId, accountNumber]);

  /* ----- actions ----- */

  const switchMode = (key) => {
    setMode(key);
    setNotice("");
  };

  const addQuick = (v) => {
    Haptics.selectionAsync();
    setAmount(String(Math.min(limits.max, amountNum + v)));
  };

  const openConfirm = () => {
    if (!canContinue) return;
    if (data && !data.has_pin) {
      setNotice("Set your transaction PIN first. You need it to send money.");
      return;
    }
    setNotice("");
    setPayError("");
    setConfirmOpen(true);
  };

  const resetForm = () => {
    setAccountNumber("");
    setAmount("");
    setNarration("");
    setSaveBen(false);
    setLookup({ state: "idle" });
    setNotice("");
    attemptKey.current = makeKey();
  };

  /* ----- pay: close the sheet, logo loader, then the printer screen (success) or back to the sheet / failed pop-up ----- */

  const pay = async (auth) => {
    setConfirmOpen(false);
    setPayError("");
    setFailed(null);
    await wait(SHEET_DELAY);
    setBusy(true);

    const body = {
      bank_id: bankId,
      account_number: accountNumber,
      amount: amountNum,
      narration: narration.trim() || null,
      save_beneficiary: saveBen && !lookup.saved,
      idempotency_key: attemptKey.current,
      ...(auth.biometric ? { auth: "biometric" } : { pin: auth.pin }),
    };

    try {
      const res = await api.post("/user/transfer", body, { silent: true });
      const t = res.data.transaction;

      setData((d) => ({ ...d, balance: res.data.balance }));
      setBusy(false);
      resetForm();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      router.push({
        pathname: "/screens/transfer/processing",
        params: {
          id: String(t.id),
          amount: String(t.amount),
          name: t.recipient_name || "",
          bank: t.recipient_bank || "",
          account: t.recipient_account || "",
          ref: t.reference || "",
          date: t.created_at || "",
          sender: t.sender_name || "",
          senderAccount: t.sender_account || "",
          fee: String(t.fee ?? 0),
          narration: t.narration || "",
        },
      });
    } catch (e) {
      if (await handleAuthError(e)) return;
      setBusy(false);

      const code = e?.response?.data?.code;

      if (code === "pin_not_set") {
        setData((d) => ({ ...d, has_pin: false }));
        setNotice("Set your transaction PIN first. You need it to send money.");
        return;
      }

      // a new key for the next try, unless the server already did this one or the phone never heard back
      if (e?.response && code !== "duplicate") attemptKey.current = makeKey();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      if (code === "pin_wrong" || code === "pin_locked") {
        await wait(SHEET_DELAY);
        setPayError(errorMessage(e));
        setShakeKey((k) => k + 1);
        setConfirmOpen(true);
        return;
      }

      await wait(SHEET_DELAY);
      if (!e?.response) {
        setFailed({
          message:
            "Unable to complete the transaction because of a poor internet connection or a network timeout. Please check your network and try again.",
          code: "ERR_NET_TIMEOUT",
          retry: true,
        });
      } else {
        setFailed({
          message: errorMessage(e),
          code: code ? code.toUpperCase() : `ERR_${e.response.status}`,
          retry: false,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  /* ----- pieces ----- */

  const lookupBanner = () => {
    if (lookup.state === "checking") {
      return (
        <View className="mt-2.5 flex-row items-center">
          <ActivityIndicator size="small" color={MINT} />
          <Text className="ml-2 text-[13px] text-white/60">Checking account...</Text>
        </View>
      );
    }
    if (lookup.state === "ok") {
      return (
        <Animated.View entering={FadeIn.duration(180)} className="mt-2.5 flex-row items-center rounded-lg bg-[#e8f8ef] px-3 py-2.5">
          <Feather name="check-circle" size={17} color="#0f9d5b" />
          <Text className="ml-2 flex-1 text-[13.5px] font-bold text-[#0b5a36]" numberOfLines={1}>
            Verified Account: {lookup.name}
          </Text>
        </Animated.View>
      );
    }
    if (lookup.state === "error") {
      return (
        <Animated.View
          entering={FadeIn.duration(180)}
          className="mt-2.5 flex-row items-center rounded-lg border border-[rgba(255,107,107,0.45)] bg-[rgba(255,107,107,0.12)] px-3 py-2.5"
        >
          <Feather name="alert-circle" size={17} color="#ff8a8a" />
          <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#ff9a9a]">{lookup.message}</Text>
        </Animated.View>
      );
    }
    return null;
  };

  const renderForm = () => (
    <View>
      <SegmentToggle options={MODES} value={mode} onChange={switchMode} />

      <View className="mt-5">
        <FromAccountCard balance={balance} accountNumber={data.account_number} bankName={data.bank_name || "CloudVault"} />
      </View>

      <View className={`mt-4 p-4 ${GLASS}`}>
        {mode === "other" && (
          <View className="mb-4">
            <Label>Select Bank</Label>
            <Pressable
              onPress={() => setBankOpen(true)}
              className="h-[52px] flex-row items-center rounded-xl border border-white/15 bg-white/10 px-3 active:opacity-75"
            >
              {bank ? (
                <>
                  <BankLogo bank={bank} size={28} />
                  <Text className="ml-3 flex-1 text-[16px] font-medium text-white" numberOfLines={1}>
                    {bank.name}
                  </Text>
                </>
              ) : (
                <Text className="flex-1 text-[16px] text-white/40">Choose a bank</Text>
              )}
              <Feather name="chevron-down" size={20} color="rgba(255,255,255,0.6)" />
            </Pressable>
          </View>
        )}

        {/* <Label>Account Number</Label> */}
        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-[13.5px] text-white/60">Account Number</Text>
          <Pressable
            onPress={() => router.push("/screens/beneficiaries")}
            hitSlop={8}
            className="flex-row items-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(52,230,160,0.1)] px-3 py-1 active:opacity-70"
          >
            <MaterialCommunityIcons name="account-multiple-outline" size={15} color={MINT} />
            <Text className="ml-1.5 text-[12px] font-bold" style={{ color: MINT }}>
              Select Beneficiary
            </Text>
          </Pressable>
        </View>

        <TextInput
          value={accountNumber}
          onChangeText={(t) => setAccountNumber(t.replace(/\D/g, "").slice(0, 10))}
          placeholder="10-digit account number"
          placeholderTextColor="rgba(255,255,255,0.35)"
          keyboardType="number-pad"
          maxLength={10}
          className="h-[52px] rounded-xl border border-white/15 bg-white/10 px-4 text-[16px] font-medium text-white"
        />
        {lookupBanner()}

        <View className="mt-4">
          <Label>Amount (₦)</Label>
          <View
            className={`h-[52px] flex-row items-center rounded-xl border bg-white/10 px-4 ${
              tooMuch ? "border-[#ff8a8a]" : "border-white/15"
            }`}
          >
            <Text className="mr-1 text-[18px] font-extrabold text-white">₦</Text>
            <TextInput
              value={groupDigits(amount)}
              onChangeText={(t) => setAmount(t.replace(/\D/g, "").slice(0, 9))}
              placeholder="0"
              placeholderTextColor="rgba(255,255,255,0.35)"
              keyboardType="number-pad"
              className="flex-1 text-[18px] font-extrabold text-white"
            />
          </View>

          <View className="mt-2.5 flex-row">
            {QUICK.map((v, i) => (
              <Pressable
                key={v}
                onPress={() => addQuick(v)}
                className={`h-[34px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/10 active:opacity-70 ${
                  i === QUICK.length - 1 ? "" : "mr-2"
                }`}
              >
                <Text className="text-[12px] font-semibold text-white/85" numberOfLines={1}>
                  +₦{groupDigits(String(v))}
                </Text>
              </Pressable>
            ))}
          </View>

          {tooMuch && (
            <Text className="mt-2 text-[12.5px] font-semibold text-[#ff8a8a]">
              That is more than your available balance.
            </Text>
          )}
        </View>

        <View className="mt-4">
          <Label>Description / Narration (Optional)</Label>
          <TextInput
            value={narration}
            onChangeText={(t) => setNarration(t.slice(0, 100))}
            placeholder="e.g. Birthday gift"
            placeholderTextColor="rgba(255,255,255,0.35)"
            className="h-[52px] rounded-xl border border-white/15 bg-white/10 px-4 text-[16px] font-medium text-white"
          />
        </View>

       {/* same tick as the airtime page; hidden once the account is already saved */}
        {lookup.state === "ok" &&
          (lookup.saved ? (
            <View className="mt-4 flex-row items-center self-start">
              <Feather name="check-circle" size={18} color={MINT} />
              <Text className="ml-2.5 text-[14px] text-white/75">Saved in your beneficiaries</Text>
            </View>
          ) : (
            <Pressable onPress={() => setSaveBen((v) => !v)} className="mt-4 flex-row items-center self-start active:opacity-70">
              <View
                className={`h-[20px] w-[20px] items-center justify-center rounded-[5px] border ${
                  saveBen ? "border-[#14d878] bg-[#14d878]" : "border-white/40"
                }`}
              >
                {saveBen && <Feather name="check" size={14} color="#fff" />}
              </View>
              <Text className="ml-2.5 text-[14px] text-white/75">Save as Beneficiary</Text>
            </Pressable>
          ))}

       </View> 

      {!!notice && (
        <Animated.View
          entering={FadeIn.duration(150)}
          className="mt-4 rounded-xl border border-[rgba(255,179,107,0.4)] bg-[rgba(255,179,107,0.1)] p-3.5"
        >
          <View className="flex-row items-start">
            <MaterialCommunityIcons name="lock-alert-outline" size={20} color={AMBER} />
            <Text className="ml-2.5 flex-1 text-[13.5px] leading-[19px] text-[#ffd1a1]">{notice}</Text>
          </View>
          {data && !data.has_pin && (
            <Pressable
              onPress={() => router.push("/screens/security/pin")}
              className="mt-3 h-[44px] items-center justify-center rounded-lg bg-[#14d878] active:opacity-85"
            >
              <Text className="text-[14.5px] font-bold text-white">Set Transaction PIN</Text>
            </Pressable>
          )}
        </Animated.View>
      )}

      <Pressable
        disabled={!canContinue}
        onPress={openConfirm}
        className={`mt-5 h-[54px] flex-row items-center justify-center rounded-xl bg-[#14d878] active:opacity-85 ${
          canContinue ? "" : "opacity-40"
        }`}
      >
        <Text className="text-[16.5px] font-bold text-white">Continue</Text>
        <Feather name="arrow-right" size={19} color="#fff" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );

  const renderError = () => (
    <View className={`items-center px-6 py-10 ${GLASS}`}>
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable onPress={load} className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85">
        <Text className="text-[15px] font-bold text-white">Try again</Text>
      </Pressable>
    </View>
  );

  /* ----- render ----- */

  return (
    <GlassBackground dim={0.3}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 120,
          paddingLeft: insets.left + 20,
          paddingRight: insets.right + 20,
        }}
      >
        {/* header: a tab has no back arrow. The scan button opens the QR screens. */}
        <View className="mb-5 flex-row items-center">
          {/* <View className="h-10 w-10" /> */}
        <Pressable
            onPress={() => router.push("/screens/transactions")}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10 active:opacity-70"
            accessibilityLabel="Transaction history"
          >
            <MaterialCommunityIcons name="history" size={22} color="#fff" />
          </Pressable>

          <Text className="flex-1 text-center text-[19px] font-bold text-white">Send Money</Text>
          <Pressable
            onPress={() => router.push("/screens/qr")}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/10 active:opacity-70"
            accessibilityLabel="Transfer with QR code"
          >
            <MaterialCommunityIcons name="qrcode-scan" size={21} color="#fff" />
          </Pressable>
        </View>

        {loading ? <TransferSkeleton /> : loadError || !data ? renderError() : renderForm()}
      </ScrollView>

      <BankSheet
        visible={bankOpen}
        banks={data?.banks || []}
        selectedId={bank?.id}
        onSelect={(b) => {
          setBank(b);
          setBankOpen(false);
        }}
        onClose={() => setBankOpen(false)}
      />

      <ConfirmSheet
        visible={confirmOpen}
        amount={amountNum}
        heading={lookup.name}
        lines={[`${bankName || ""} • ${accountNumber}`, narration.trim() ? `"${narration.trim()}"` : ""].filter(Boolean)}
        subtitle={`You're about to send ${money(amountNum)}.`}
        confirmLabel={`Confirm & Send ${money(amountNum)}`}
        biometricReady={!!data?.biometric_ready}
        biometricLimit={data?.biometric_limit}
        error={payError}
        shakeKey={shakeKey}
        onConfirm={pay}
        onSetupBiometric={() => router.push("/screens/security/Fingerprint")}
        onClose={() => setConfirmOpen(false)}
      />

      <AppModal
        visible={!!failed}
        icon="wifi-off"
        iconColor="#ff6b6b"
        title="Transaction Failed"
        message={`${failed?.message || ""}\n\nError Code: ${failed?.code || ""}`}
        primaryLabel={failed?.retry ? "Try Again" : "Got it"}
        onPrimary={() => {
          const retry = failed?.retry;
          setFailed(null);
          if (retry) setConfirmOpen(true);
        }}
        secondaryLabel={failed?.retry ? "Cancel & Back" : undefined}
        onSecondary={() => setFailed(null)}
        onClose={() => setFailed(null)}
      />

      <LogoLoader visible={busy} />
    </GlassBackground>
  );
}