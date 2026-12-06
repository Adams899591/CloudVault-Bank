// import React, { useCallback, useRef, useState } from "react";
// import { Pressable, Text, View } from "react-native";
// import { useSafeAreaInsets } from "react-native-safe-area-context";
// import { useFocusEffect, useRouter } from "expo-router";
// import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
// import * as Haptics from "expo-haptics";
// import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

// import GlassBackground from "../../../components/GlassBackground";
// import LogoLoader from "../../../components/LogoLoader";
// import Skeleton from "../../../components/Skeleton";
// import PinBoxes from "../../../components/security/PinBoxes";
// import PinKeypad from "../../../components/security/PinKeypad";
// import api, { errorMessage } from "../../../lib/api";
// import { clearSession } from "../../../lib/session";

// const MINT = "#34e6a0";

// /* ---------- loading skeleton (same shape as the page) ---------- */

// function PinSkeleton() {
//   return (
//     <View className="flex-1 px-5 pb-6 pt-8">
//       <View className="items-center">
//         <Skeleton className="h-6 w-24 rounded-full" />
//         <Skeleton className="mt-4 h-7 w-56 rounded-md" />
//         <Skeleton className="mt-3 h-4 w-64 rounded-md" />
//         <View className="mt-8 flex-row">
//           {[0, 1, 2, 3].map((i) => (
//             <Skeleton key={i} className="mx-2 h-[64px] w-[64px] rounded-2xl" />
//           ))}
//         </View>
//       </View>
//       <View className="flex-1" />
//       {[0, 1, 2, 3].map((r) => (
//         <View key={r} className="mb-3 flex-row">
//           {[0, 1, 2].map((c) => (
//             <Skeleton key={c} className="mx-1.5 h-[60px] flex-1 rounded-2xl" />
//           ))}
//         </View>
//       ))}
//     </View>
//   );
// }

// /* ---------- screen ---------- */

// export default function TransactionPinScreen() {
//   const insets = useSafeAreaInsets();
//   const router = useRouter();

//   const [loading, setLoading] = useState(true);
//   const [loadError, setLoadError] = useState("");
//   const [hasPin, setHasPin] = useState(false);

//   const [step, setStep] = useState("create"); // create | confirm | done
//   const [first, setFirst] = useState("");
//   const [value, setValue] = useState("");
//   const [error, setError] = useState("");
//   const [shakeKey, setShakeKey] = useState(0);
//   const [processing, setProcessing] = useState(false);

//   const locked = useRef(false); // blocks taps while we move to the next step or send the request

//   /* ----- helpers ----- */

//   const goBack = () => {
//     if (router.canGoBack()) router.back();
//     else router.replace("/screens/security");
//   };

//   const handleAuthError = async (e) => {
//     if (e?.response?.status === 401) {
//       await clearSession();
//       router.replace("/auth/login");
//       return true;
//     }
//     return false;
//   };

//   const fail = (message) => {
//     setError(message);
//     setValue("");
//     setShakeKey((k) => k + 1);
//     Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
//   };

//   /* ----- load (whole page, so the top loader shows) ----- */

//   const load = useCallback(async () => {
//     setLoading(true);
//     setLoadError("");
//     try {
//       const res = await api.get("/user/security/pin");
//       setHasPin(!!res.data.has_pin);
//       setStep("create");
//       setFirst("");
//       setValue("");
//       setError("");
//     } catch (e) {
//       if (await handleAuthError(e)) return;
//       setLoadError(errorMessage(e));
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useFocusEffect(
//     useCallback(() => {
//       load();
//     }, [load])
//   );

//   /* ----- typing ----- */

//   const submit = async (pin) => {
//     // second entry must match the first
//     if (pin !== first) {
//       fail("PINs do not match. Try again.");
//       locked.current = false;
//       return;
//     }

//     setProcessing(true);
//     try {
//       await api.post(
//         "/user/security/pin",
//         { pin: first, pin_confirmation: pin },
//         { silent: true }
//       );
//       setHasPin(true);
//       setStep("done");
//       Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
//     } catch (e) {
//       if (await handleAuthError(e)) return;

//       const status = e?.response?.status;
//       if (status === 409) {
//         setHasPin(true); // already has one
//       } else if (status === 422) {
//         // the PIN itself was refused (too easy to guess, not 4 digits...): start again
//         setFirst("");
//         setStep("create");
//         fail(errorMessage(e));
//       } else {
//         fail(errorMessage(e)); // network or server problem: re-enter the confirmation
//       }
//     } finally {
//       setProcessing(false);
//       locked.current = false;
//     }
//   };

//   const onComplete = (pin) => {
//     locked.current = true;

//     if (step === "create") {
//       // a short pause so the 4th dot is seen before moving on
//       setTimeout(() => {
//         setFirst(pin);
//         setValue("");
//         setStep("confirm");
//         locked.current = false;
//       }, 220);
//     } else {
//       submit(pin);
//     }
//   };

//   const onPress = (digit) => {
//     if (locked.current || processing || value.length >= 4) return;
//     setError("");
//     const next = value + digit;
//     setValue(next);
//     if (next.length === 4) onComplete(next);
//   };

//   const onDelete = () => {
//     if (locked.current || processing || !value.length) return;
//     setError("");
//     setValue((v) => v.slice(0, -1));
//   };

//   const startOver = () => {
//     setFirst("");
//     setValue("");
//     setError("");
//     setStep("create");
//   };

//   /* ----- render pieces ----- */

//   const renderEntry = () => (
//     <View className="flex-1 px-5 pb-4 pt-7">
//       <View className="items-center">
//         <View className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
//           <Text className="text-[12px] font-semibold text-white/80">
//             Step {step === "create" ? 1 : 2} of 2
//           </Text>
//         </View>

//         <Text className="mt-4 text-center text-[24px] font-extrabold text-white">
//           {step === "create" ? "Create Transaction PIN" : "Confirm Your PIN"}
//         </Text>
//         <Text className="mt-2 px-3 text-center text-[14px] leading-[21px] text-white/70">
//           {step === "create"
//             ? "Choose a 4-digit PIN. You will use it to approve every transfer."
//             : "Enter the same 4 digits again to confirm."}
//         </Text>

//         <View className="mt-8">
//           <PinBoxes value={value} error={!!error} shakeKey={shakeKey} />
//         </View>

//         <View className="mt-4 min-h-[22px] items-center justify-center">
//           {!!error ? (
//             <Animated.View entering={FadeIn.duration(150)}>
//               <Text className="px-4 text-center text-[13.5px] font-semibold text-[#ff8a8a]">
//                 {error}
//               </Text>
//             </Animated.View>
//           ) : step === "confirm" ? (
//             <Pressable onPress={startOver} hitSlop={10} className="active:opacity-70">
//               <Text className="text-[13.5px] font-semibold text-[#34e6a0]">Start over</Text>
//             </Pressable>
//           ) : null}
//         </View>
//       </View>

//       <View className="flex-1" />

//       <PinKeypad onPress={onPress} onDelete={onDelete} disabled={processing} />

//       <View className="mt-1 flex-row items-center justify-center">
//         <MaterialCommunityIcons name="shield-lock-outline" size={15} color="rgba(255,255,255,0.55)" />
//         <Text className="ml-1.5 text-[12px] text-white/55">Never share your PIN with anyone</Text>
//       </View>
//     </View>
//   );

//   const renderDone = () => (
//     <View className="flex-1 px-5 pb-6 pt-10">
//       <View className="flex-1 items-center justify-center">
//         <Animated.View entering={ZoomIn.springify().damping(14)}>
//           <View className="h-[120px] w-[120px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.5)] bg-[rgba(8,44,40,0.85)]">
//             <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-[#14d878]">
//               <Feather name="check" size={42} color="#fff" />
//             </View>
//           </View>
//         </Animated.View>

//         <Animated.View entering={FadeInDown.delay(250).duration(350)} style={{ alignItems: "center" }}>
//           <Text className="mt-7 text-center text-[24px] font-extrabold text-white">
//             Transaction PIN set
//           </Text>
//           <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
//             You can now use your PIN to approve transfers and payments.
//           </Text>
//         </Animated.View>
//       </View>

//       <Pressable
//         onPress={goBack}
//         className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
//       >
//         <Text className="text-[16px] font-bold text-white">Done</Text>
//       </Pressable>
//     </View>
//   );

//   const renderAlreadySet = () => (
//     <View className="flex-1 px-5 pb-6 pt-10">
//       <View className="flex-1 items-center justify-center">
//         <View className="h-[110px] w-[110px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
//           <MaterialCommunityIcons name="lock-check-outline" size={56} color={MINT} />
//         </View>
//         <Text className="mt-6 text-center text-[22px] font-extrabold text-white">
//           Your PIN is already set
//         </Text>
//         <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
//           Your transaction PIN is active. Changing it will be available here soon.
//         </Text>
//       </View>

//       <Pressable
//         onPress={goBack}
//         className="h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
//       >
//         <Text className="text-[16px] font-semibold text-white">Back</Text>
//       </Pressable>
//     </View>
//   );

//   const renderLoadError = () => (
//     <View className="flex-1 items-center justify-center px-6">
//       <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
//       <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
//       <Pressable
//         onPress={load}
//         className="mt-6 h-12 items-center justify-center rounded-xl bg-[#14d878] px-8 active:opacity-85"
//       >
//         <Text className="text-[15px] font-bold text-white">Try again</Text>
//       </Pressable>
//     </View>
//   );

//   /* ----- render ----- */

//   return (
//     <GlassBackground dim={0.3}>
//       <View
//         className="flex-1"
//         style={{
//           paddingTop: insets.top + 8,
//           paddingBottom: insets.bottom + 16,
//           paddingLeft: insets.left + 16,
//           paddingRight: insets.right + 16,
//         }}
//       >
//         {/* header */}
//         <View className="mb-4 flex-row items-center">
//           <Pressable
//             onPress={goBack}
//             hitSlop={10}
//             className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
//           >
//             <Feather name="arrow-left" size={24} color="#fff" />
//           </Pressable>
//           <Text className="flex-1 text-center text-[18px] font-bold text-white">
//             Transaction PIN
//           </Text>
//           <View className="h-10 w-10" />
//         </View>

//         {/* full-height glass card */}
//         <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
//           {loading ? (
//             <PinSkeleton />
//           ) : loadError ? (
//             renderLoadError()
//           ) : hasPin && step !== "done" ? (
//             renderAlreadySet()
//           ) : step === "done" ? (
//             renderDone()
//           ) : (
//             renderEntry()
//           )}
//         </View>
//       </View>

//       <LogoLoader visible={processing} />
//     </GlassBackground>
//   );
// }











import React, { useCallback, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import Skeleton from "../../../components/Skeleton";
import PinBoxes from "../../../components/security/PinBoxes";
import PinKeypad from "../../../components/security/PinKeypad";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MINT = "#34e6a0";

/* ---------- loading skeleton (same shape as the page) ---------- */

function PinSkeleton() {
  return (
    <View className="flex-1 px-5 pb-6 pt-8">
      <View className="items-center">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="mt-4 h-7 w-56 rounded-md" />
        <Skeleton className="mt-3 h-4 w-64 rounded-md" />
        <View className="mt-8 flex-row">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="mx-2 h-[64px] w-[64px] rounded-2xl" />
          ))}
        </View>
      </View>
      <View className="flex-1" />
      {[0, 1, 2, 3].map((r) => (
        <View key={r} className="mb-3 flex-row">
          {[0, 1, 2].map((c) => (
            <Skeleton key={c} className="mx-1.5 h-[60px] flex-1 rounded-2xl" />
          ))}
        </View>
      ))}
    </View>
  );
}

/* ---------- screen ---------- */

export default function TransactionPinScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { mode } = useLocalSearchParams();
  const isReset = mode === "reset"; // opened from the "Reset Transaction PIN" button

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [hasPin, setHasPin] = useState(false);

  const [step, setStep] = useState("create"); // create | confirm | done
  const [first, setFirst] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [processing, setProcessing] = useState(false);

  const locked = useRef(false); // blocks taps while we move to the next step or send the request

  /* ----- helpers ----- */

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/screens/security");
  };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const fail = (message) => {
    setError(message);
    setValue("");
    setShakeKey((k) => k + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  /* ----- load (whole page, so the top loader shows) ----- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/user/security/pin");
      setHasPin(!!res.data.has_pin);
      setStep("create");
      setFirst("");
      setValue("");
      setError("");
    } catch (e) {
      if (await handleAuthError(e)) return;
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  /* ----- typing ----- */

  const submit = async (pin) => {
    // second entry must match the first
    if (pin !== first) {
      fail("PINs do not match. Try again.");
      locked.current = false;
      return;
    }

    setProcessing(true);
    try {
      await api.post(
        isReset ? "/user/security/pin/reset" : "/user/security/pin",
        { pin: first, pin_confirmation: pin },
        { silent: true }
      );
      setHasPin(true);
      setStep("done");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;

      const status = e?.response?.status;
      if (status === 409) {
        setHasPin(true); // already has one
      } else if (status === 422) {
        // the PIN itself was refused (too easy to guess, not 4 digits...): start again
        setFirst("");
        setStep("create");
        fail(errorMessage(e));
      } else {
        fail(errorMessage(e)); // network or server problem: re-enter the confirmation
      }
    } finally {
      setProcessing(false);
      locked.current = false;
    }
  };

  const onComplete = (pin) => {
    locked.current = true;

    if (step === "create") {
      // a short pause so the 4th dot is seen before moving on
      setTimeout(() => {
        setFirst(pin);
        setValue("");
        setStep("confirm");
        locked.current = false;
      }, 220);
    } else {
      submit(pin);
    }
  };

  const onPress = (digit) => {
    if (locked.current || processing || value.length >= 4) return;
    setError("");
    const next = value + digit;
    setValue(next);
    if (next.length === 4) onComplete(next);
  };

  const onDelete = () => {
    if (locked.current || processing || !value.length) return;
    setError("");
    setValue((v) => v.slice(0, -1));
  };

  const startOver = () => {
    setFirst("");
    setValue("");
    setError("");
    setStep("create");
  };

  /* ----- render pieces ----- */

  const renderEntry = () => (
    <View className="flex-1 px-5 pb-4 pt-7">
      <View className="items-center">
        <View className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
          <Text className="text-[12px] font-semibold text-white/80">
            Step {step === "create" ? 1 : 2} of 2
          </Text>
        </View>

        <Text className="mt-4 text-center text-[24px] font-extrabold text-white">
          {step === "create" ? (isReset ? "Set New PIN" : "Create Transaction PIN") : "Confirm Your PIN"}
        </Text>
        <Text className="mt-2 px-3 text-center text-[14px] leading-[21px] text-white/70">
          {step === "create"
            ? "Choose a 4-digit PIN. You will use it to approve every transfer."
            : "Enter the same 4 digits again to confirm."}
        </Text>

        <View className="mt-8">
          <PinBoxes value={value} error={!!error} shakeKey={shakeKey} />
        </View>

        <View className="mt-4 min-h-[22px] items-center justify-center">
          {!!error ? (
            <Animated.View entering={FadeIn.duration(150)}>
              <Text className="px-4 text-center text-[13.5px] font-semibold text-[#ff8a8a]">
                {error}
              </Text>
            </Animated.View>
          ) : step === "confirm" ? (
            <Pressable onPress={startOver} hitSlop={10} className="active:opacity-70">
              <Text className="text-[13.5px] font-semibold text-[#34e6a0]">Start over</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="flex-1" />

      <PinKeypad onPress={onPress} onDelete={onDelete} disabled={processing} />

      <View className="mt-1 flex-row items-center justify-center">
        <MaterialCommunityIcons name="shield-lock-outline" size={15} color="rgba(255,255,255,0.55)" />
        <Text className="ml-1.5 text-[12px] text-white/55">Never share your PIN with anyone</Text>
      </View>
    </View>
  );

  const renderDone = () => (
    <View className="flex-1 px-5 pb-6 pt-10">
      <View className="flex-1 items-center justify-center">
        <Animated.View entering={ZoomIn.springify().damping(14)}>
          <View className="h-[120px] w-[120px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.5)] bg-[rgba(8,44,40,0.85)]">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-[#14d878]">
              <Feather name="check" size={42} color="#fff" />
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(250).duration(350)} style={{ alignItems: "center" }}>
          <Text className="mt-7 text-center text-[24px] font-extrabold text-white">
            {isReset ? "Transaction PIN reset" : "Transaction PIN set"}
          </Text>
          <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
            You can now use your PIN to approve transfers and payments.
          </Text>
        </Animated.View>
      </View>

      <Pressable
        onPress={goBack}
        className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Done</Text>
      </Pressable>
    </View>
  );

  const renderAlreadySet = () => (
    <View className="flex-1 px-5 pb-6 pt-10">
      <View className="flex-1 items-center justify-center">
        <View className="h-[110px] w-[110px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
          <MaterialCommunityIcons name="lock-check-outline" size={56} color={MINT} />
        </View>
        <Text className="mt-6 text-center text-[22px] font-extrabold text-white">
          Your PIN is already set
        </Text>
        <Text className="mt-2 px-4 text-center text-[14px] leading-[21px] text-white/70">
          Your transaction PIN is active and protecting your transfers.
        </Text>
      </View>

      <Pressable
        onPress={() => router.push({ pathname: "/screens/security/Pin", params: { mode: "reset" } })}
        className="h-[52px] items-center justify-center rounded-xl bg-[#14d878] active:opacity-85"
      >
        <Text className="text-[16px] font-bold text-white">Reset Transaction PIN</Text>
      </Pressable>

      <Pressable
        onPress={goBack}
        className="mt-3 h-[52px] items-center justify-center rounded-xl border border-white/30 active:opacity-70"
      >
        <Text className="text-[16px] font-semibold text-white">Back</Text>
      </Pressable>
    </View>
  );

  const renderLoadError = () => (
    <View className="flex-1 items-center justify-center px-6">
      <MaterialCommunityIcons name="wifi-alert" size={44} color="#ff8a5c" />
      <Text className="mt-4 text-center text-[15px] text-white/80">{loadError}</Text>
      <Pressable
        onPress={load}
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
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
      >
        {/* header */}
        <View className="mb-4 flex-row items-center">
          <Pressable
            onPress={goBack}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full active:opacity-70"
          >
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>
          <Text className="flex-1 text-center text-[18px] font-bold text-white">
            {isReset ? "Reset PIN" : "Transaction PIN"}
          </Text>
          <View className="h-10 w-10" />
        </View>

        {/* full-height glass card */}
        <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
          {loading ? (
            <PinSkeleton />
          ) : loadError ? (
            renderLoadError()
          ) : hasPin && !isReset && step !== "done" ? (
            renderAlreadySet()
          ) : step === "done" ? (
            renderDone()
          ) : (
            renderEntry()
          )}
        </View>
      </View>

      <LogoLoader visible={processing} />
    </GlassBackground>
  );
}