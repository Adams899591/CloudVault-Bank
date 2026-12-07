import React, { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";
 
import GlassBackground from "../../../components/GlassBackground";
import LogoLoader from "../../../components/LogoLoader";
import Skeleton from "../../../components/Skeleton";
import PhotoSheet from "../../../components/profile/PhotoSheet";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MINT = "#34e6a0";
const SHEET_DELAY = 350; // let the sheet close before the camera or gallery opens

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- small pieces ---------- */

function Avatar({ uri, onPress }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  return (
    <View className="h-[132px] w-[132px]">
      <Pressable
        onPress={onPress}
        className="h-[132px] w-[132px] items-center justify-center overflow-hidden rounded-full border-2 border-[rgba(52,230,160,0.55)] bg-[rgba(8,44,40,0.85)]"
      >
        {uri && !failed ? (
          <Image
            source={{ uri }}
            className="h-full w-full"
            resizeMode="cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <MaterialCommunityIcons name="account" size={74} color={MINT} />
        )}
      </Pressable>

      <Pressable
        onPress={onPress}
        hitSlop={8}
        className="absolute bottom-0 right-0 h-[40px] w-[40px] items-center justify-center rounded-full border-[3px] border-[#0a1a24] bg-[#14d878] active:opacity-80"
      >
        <Feather name="camera" size={18} color="#fff" />
      </Pressable>
    </View>
  );
}

function InfoRow({ icon, label, value, last }) {
  return (
    <View className={`flex-row items-center px-4 py-3.5 ${last ? "" : "border-b border-white/10"}`}>
      <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
        <MaterialCommunityIcons name={icon} size={20} color="#fff" />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[12px] text-white/55">{label}</Text>
        <Text
          className={`mt-0.5 text-[15.5px] font-semibold ${value ? "text-white" : "text-white/40"}`}
          numberOfLines={1}
        >
          {value || "Not set"}
        </Text>
      </View>
    </View>
  );
}

function ProfileSkeleton() {
  return (
    <View className="flex-1 items-center px-5 pt-8">
      <Skeleton className="h-[132px] w-[132px] rounded-full" />
      <Skeleton className="mt-5 h-6 w-48 rounded-md" />
      <Skeleton className="mt-3 h-4 w-32 rounded-md" />
      <Skeleton className="mt-8 h-[330px] w-full rounded-2xl" />
    </View>
  );
}

/* ---------- screen ---------- */

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [profile, setProfile] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null); // the picked photo, shown at once while it uploads
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }

  const noticeTimer = useRef(null);

  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  /* ----- helpers ----- */

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/more");
  };

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  const showNotice = (type, text) => {
    clearTimeout(noticeTimer.current);
    setNotice({ type, text });
    noticeTimer.current = setTimeout(() => setNotice(null), 3500);
  };

  /* ----- load (whole page, so the top loader shows) ----- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/user/profile");
      setProfile(res.data.profile);
      // console.log(JSON.stringify(res.data.profile, null, 2));
      
      setPreview(null);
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

  /* ----- photo ----- */

  const upload = async (asset) => {
    setPreview(asset.uri);
    setUploading(true);
    setNotice(null);

    try {
      const ext = (asset.uri.split("?")[0].split(".").pop() || "jpg").toLowerCase();
      const type =
        asset.mimeType ||
        (ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");

      const form = new FormData();
      form.append("photo", {
        uri: asset.uri, // local file path from expo-image-picker of the user phone
        name: asset.fileName || `profile.${ext}`,
        type,
      });

      const res = await api.post("/user/profile/photo", form, {
        silent: true,
        headers: { "Content-Type": "multipart/form-data" },
      });

      setProfile((p) => ({ ...p, profile_image_url: res.data.profile_image_url }));
      showNotice("success", "Profile photo updated");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setPreview(null);
      showNotice("error", errorMessage(e));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setUploading(false);
    }
  };

  const pick = async (source) => {
    setSheetOpen(false);
    await wait(SHEET_DELAY);

    try {
      let result;

      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showNotice("error", "Allow camera access in your phone's Settings to take a photo.");
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.6,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.6,
        });
      }

      if (result.canceled || !result.assets?.length) return;
      await upload(result.assets[0]);
    } catch (e) {
      showNotice("error", "Could not open your photos. Please try again.");
    }
  };

  const removePhoto = async () => {
    setSheetOpen(false);
    await wait(SHEET_DELAY);

    setUploading(true);
    setNotice(null);
    try {
      await api.delete("/user/profile/photo", { silent: true });
      setProfile((p) => ({ ...p, profile_image_url: null }));
      setPreview(null);
      showNotice("success", "Profile photo removed");
    } catch (e) {
      if (await handleAuthError(e)) return;
      showNotice("error", errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  /* ----- render pieces ----- */

  const shownUri = preview || profile?.profile_image_url || null;

  const capital = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  const renderProfile = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 20, paddingTop: 28 }}
    >
      <View className="items-center">
        <Avatar uri={shownUri} onPress={() => setSheetOpen(true)} />

        <Text className="mt-5 text-center text-[22px] font-extrabold text-white">
          {profile?.full_name}
        </Text>
        {!!profile?.username && (
          <Text className="mt-1 text-[14px] text-white/65">@{profile.username}</Text>
        )}

        {/* result of the last photo action */}
        <View className="mt-3 min-h-[24px] items-center justify-center">
          {notice ? (
            <Animated.View entering={FadeIn.duration(150)} className="flex-row items-center">
              <Feather
                name={notice.type === "success" ? "check-circle" : "alert-circle"}
                size={15}
                color={notice.type === "success" ? MINT : "#ff8a8a"}
              />
              <Text
                className={`ml-1.5 text-[13px] font-semibold ${
                  notice.type === "success" ? "text-[#34e6a0]" : "text-[#ff8a8a]"
                }`}
              >
                {notice.text}
              </Text>
            </Animated.View>
          ) : (
            <Pressable onPress={() => setSheetOpen(true)} hitSlop={8} className="active:opacity-70">
              <Text className="text-[13.5px] font-semibold text-[#34e6a0]">Change photo</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View className="mt-6 rounded-2xl border border-white/10 bg-white/5">
        <InfoRow icon="account-outline" label="Full Name" value={profile?.full_name} />
        <InfoRow icon="at" label="Username" value={profile?.username ? `@${profile.username}` : null} />
        <InfoRow icon="email-outline" label="Email Address" value={profile?.email} />
        <InfoRow icon="phone-outline" label="Phone Number" value={profile?.phone} />
        <InfoRow icon="calendar-month-outline" label="Date of Birth" value={profile?.date_of_birth} />
        <InfoRow icon="gender-male-female" label="Gender" value={capital(profile?.gender)} />
        <InfoRow icon="calendar-check-outline" label="Member Since" value={profile?.member_since} last />
      </View>

      <View className="mt-4 flex-row items-start px-1">
        <MaterialCommunityIcons name="information-outline" size={16} color="rgba(255,255,255,0.5)" />
        <Text className="ml-2 flex-1 text-[12.5px] leading-[18px] text-white/50">
          To change your name, email or phone number, please contact support.
        </Text>
      </View>
    </ScrollView>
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
            Personal Information
          </Text>
          <View className="h-10 w-10" />
        </View>

        {/* full-height glass card */}
        <View className="flex-1 overflow-hidden rounded-[28px] border border-white/15 bg-[rgba(6,20,28,0.72)]">
          {loading ? <ProfileSkeleton /> : loadError ? renderLoadError() : renderProfile()}
        </View>
      </View>

      <PhotoSheet
        visible={sheetOpen}
        hasPhoto={!!shownUri}
        onCamera={() => pick("camera")}
        onGallery={() => pick("gallery")}
        onRemove={removePhoto}
        onClose={() => setSheetOpen(false)}
      />

      <LogoLoader visible={uploading} />
    </GlassBackground>
  );
}