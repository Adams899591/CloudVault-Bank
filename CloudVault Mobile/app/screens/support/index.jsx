import React, { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import Animated, { FadeIn } from "react-native-reanimated";

import AppModal from "../../../components/AppModal";
import GlassBackground from "../../../components/GlassBackground";
import MessageBubble from "../../../components/support/MessageBubble";
import TypingBubble from "../../../components/support/TypingBubble";
import ChatSkeleton from "../../../components/support/ChatSkeleton";
import Composer from "../../../components/support/Composer";
import api, { errorMessage } from "../../../lib/api";
import { clearSession } from "../../../lib/session";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // the server accepts up to 5 MB

const WELCOME = {
  id: "welcome",
  role: "assistant",
  message:
    "Hi! I'm CloudVault's virtual assistant. How can I help you today?\n\nFor your safety, never share your PIN, password or OTP in this chat.",
};

/* ----- helpers ----- */

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function mimeFor(uri) {
  const ext = String(uri || "").split("?")[0].split(".").pop().toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "image/jpeg";
}

export default function SupportScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [items, setItems] = useState([]); // newest first (the list is inverted)
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [typing, setTyping] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [kbOpen, setKbOpen] = useState(false);
  const [kbH, setKbH] = useState(0);

  const tmpCount = useRef(0);

  const handleAuthError = async (e) => {
    if (e?.response?.status === 401) {
      await clearSession();
      router.replace("/auth/login");
      return true;
    }
    return false;
  };

  /* ----- keyboard: drop the bottom inset while the keyboard is up ----- */

    useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) => {
        setKbOpen(true);
        setKbH(e?.endCoordinates?.height || 0);
    });
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => {
        setKbOpen(false);
        setKbH(0);
    });
    return () => {
        show.remove();
        hide.remove();
    };
    }, []);
    
  /* ----- load history: top loader + skeleton (whole page) ----- */

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await api.get("/user/support/messages");
      setItems([...(res.data.messages || [])].reverse());
      setHasMore(!!res.data.has_more);
    } catch (e) {
      if (await handleAuthError(e)) return;
      setLoadError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ----- older messages when the user scrolls up (quiet) ----- */

  const loadMore = async () => {
    if (loading || loadingMore || !hasMore) return;
    const oldest = [...items].reverse().find((m) => typeof m.id === "number");
    if (!oldest) return;
    setLoadingMore(true);
    try {
      const res = await api.get("/user/support/messages", { params: { before: oldest.id }, silent: true });
      const older = [...(res.data.messages || [])].reverse();
      setItems((l) => [...l, ...older]);
      setHasMore(!!res.data.has_more);
    } catch (e) {
      if (await handleAuthError(e)) return;
    } finally {
      setLoadingMore(false);
    }
  };

  /* ----- sending ----- */

  const deliver = async (tmpId, payload) => {
    setNotice("");
    setTyping(true);
    try {
      const form = new FormData();
      if (payload.text) form.append("message", payload.text);
      if (payload.image) {
        form.append("image", { uri: payload.image.uri, name: payload.image.name, type: payload.image.type });
      }

      const res = await api.post("/user/support/messages", form, {
        silent: true,
        timeout: 60000,
        headers: { "Content-Type": "multipart/form-data" },
      });

      setItems((l) => [res.data.assistant, ...l.map((m) => (m.id === tmpId ? res.data.user : m))]);
      Haptics.selectionAsync();
    } catch (e) {
      if (await handleAuthError(e)) return;
      const reason = e?.response ? errorMessage(e) : "No internet connection.";
      setItems((l) => l.map((m) => (m.id === tmpId ? { ...m, pending: false, failed: true, error: reason } : m)));
    } finally {
      setTyping(false);
    }
  };

  const send = () => {
    const t = text.trim();
    if ((!t && !image) || typing) return;

    const id = `tmp-${++tmpCount.current}`;
    const payload = { text: t, image };

    setItems((l) => [
      {
        id,
        role: "user",
        message: t || null,
        image_url: image ? image.uri : null,
        created_at: new Date().toISOString(),
        pending: true,
        payload,
      },
      ...l,
    ]);
    setText("");
    setImage(null);
    deliver(id, payload);
  };

  const retry = (item) => {
    if (typing || !item.payload) return;
    setItems((l) => l.map((m) => (m.id === item.id ? { ...m, failed: false, pending: true } : m)));
    deliver(item.id, item.payload);
  };

  /* ----- picking a picture ----- */

  const pick = async (source) => {
    setPickerOpen(false);
    setNotice("");
    try {
      let result;
      if (source === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setNotice("Allow camera access in your phone settings to take a photo.");
          return;
        }
        result = await ImagePicker.launchCameraAsync({ quality: 0.6 });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
      }
      if (result.canceled || !result.assets?.length) return;

      const a = result.assets[0];
      if (a.fileSize && a.fileSize > MAX_IMAGE_BYTES) {
        setNotice("That picture is too large. Please choose one under 5 MB.");
        return;
      }
      const type = a.mimeType || mimeFor(a.uri);
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
      setImage({ uri: a.uri, type, name: `support-${Date.now()}.${ext}` });
    } catch {
      setNotice("Could not open your pictures. Please try again.");
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  /* ----- pieces ----- */

  const sidePad = (n) => ({ paddingLeft: insets.left + n, paddingRight: insets.right + n });

  const renderItem = ({ item }) => (
    <MessageBubble item={item} time={formatTime(item.created_at)} onRetry={retry} />
  );

  const footer = (
    <View>
      {loadingMore && <Text className="mb-3 text-center text-[12px] text-white/50">Loading earlier messages...</Text>}
      {!hasMore && <MessageBubble item={WELCOME} time="" />}
    </View>
  );

  const renderError = () => (
    <View className="flex-1 items-center justify-center px-8">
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
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* header */}
        <View className="flex-row items-center border-b border-white/10 pb-3 pt-2" style={sidePad(14)}>
          <Pressable onPress={goBack} hitSlop={10} className="h-10 w-10 items-center justify-center rounded-full active:opacity-70">
            <Feather name="arrow-left" size={24} color="#fff" />
          </Pressable>

          <View className="ml-1">
            <View className="h-[44px] w-[44px] items-center justify-center rounded-full border border-[rgba(52,230,160,0.45)] bg-[rgba(8,44,40,0.85)]">
              <MaterialCommunityIcons name="headset" size={22} color="#34e6a0" />
            </View>
            <View className="absolute bottom-0 right-0 h-[13px] w-[13px] rounded-full border-2 border-[#0a1a24] bg-[#34e6a0]" />
          </View>

          <View className="ml-3 flex-1">
            <Text className="text-[17px] font-bold text-white">CloudVault Support</Text>
            <Text className="mt-0.5 text-[12.5px] text-[#34e6a0]">Online</Text>
          </View>
        </View>

        <KeyboardAvoidingView
        style={{ flex: 1, paddingBottom: Platform.OS === "android" ? kbH + insets.bottom : 0 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {loading ? (
            <View style={{ flex: 1 }}>
              <ChatSkeleton />
            </View>
          ) : loadError ? (
            renderError()
          ) : (
            <FlatList
              style={{ flex: 1 }}
              data={items}
              inverted
              keyExtractor={(m) => String(m.id)}
              renderItem={renderItem}
              ListHeaderComponent={typing ? <TypingBubble /> : null}
              ListFooterComponent={footer}
              onEndReached={loadMore}
              onEndReachedThreshold={0.3}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 12, paddingBottom: 8, ...sidePad(16) }}
            />
          )}

          {!!notice && (
            <Animated.View
              entering={FadeIn.duration(150)}
              style={sidePad(16)}
              className="pb-1"
            >
              <View className="flex-row items-center rounded-xl border border-[rgba(255,107,107,0.45)] bg-[rgba(255,107,107,0.12)] px-3 py-2.5">
                <Feather name="alert-circle" size={17} color="#ff8a8a" />
                <Text className="ml-2 flex-1 text-[13px] font-semibold text-[#ff9a9a]">{notice}</Text>
              </View>
            </Animated.View>
          )}

          {!loading && !loadError && (
            <Composer
              value={text}
              onChange={setText}
              onSend={send}
              onAttach={() => setPickerOpen(true)}
              image={image}
              onRemoveImage={() => setImage(null)}
              busy={typing}
              bottomPad={kbOpen ? 8 : insets.bottom + 8}
              sidePad={insets.left + 14}
            />
          )}
        </KeyboardAvoidingView>
      </View>

      <AppModal
        visible={pickerOpen}
        icon="image-outline"
        iconColor="#34e6a0"
        title="Add a picture"
        message="Send a screenshot or photo so the assistant can see the problem."
        primaryLabel="Choose from gallery"
        onPrimary={() => pick("library")}
        secondaryLabel="Take a photo"
        onSecondary={() => pick("camera")}
        onClose={() => setPickerOpen(false)}
      />
    </GlassBackground>
  );
}