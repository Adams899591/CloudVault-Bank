import React, { useCallback, useRef, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Camera, CameraView, scanFromURLAsync, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";

import AppModal from "../AppModal";
import LogoLoader from "../LogoLoader";
import ReceiveSheet from "./ReceiveSheet";
import { Corners, ScanLine } from "./ScanFrame";
import { MINT } from "../transfer/transferUtils";
import api, { errorMessage } from "../../lib/api";

const SHEET_DELAY = 350;
const BOX_HEIGHT = 300;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Reads a QR code from a picture. In current expo-camera this is a stand-alone function;
// older versions kept it on Camera, so both are tried.
const scanImage = (uri) => {
  if (typeof scanFromURLAsync === "function") return scanFromURLAsync(uri, ["qr"]);
  if (typeof Camera?.scanFromURLAsync === "function") return Camera.scanFromURLAsync(uri, ["qr"]);
  return CameraView.scanFromURLAsync(uri, ["qr"]);
};

/*
  The "Scan Code" half of the QR screen.
  - active: the camera is only on while this is true (the Scan tab is open and the screen is showing)
  - torch: flashlight on or off (the button is in the page header)
  - onClaimed({ transaction_id, amount, payer_name }): the money was received
  - onAuthError(e): the page logs the user out when the token is no longer valid
*/
export default function ScanView({ active, torch, onClaimed, onAuthError }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [box, setBox] = useState({ w: 0, h: BOX_HEIGHT });
  const [preview, setPreview] = useState(null); // the code that was read
  const [sheetOpen, setSheetOpen] = useState(false);
  const [problem, setProblem] = useState(null); // { title, message }
  const [busy, setBusy] = useState(false);

  // while a code is being handled the camera ignores everything else it sees
  const locked = useRef(false);

  const unlock = () => {
    locked.current = false;
  };

  const resolve = async (payload) => {
    setBusy(true);
    try {
      const res = await api.post("/user/qr/resolve", { payload }, { silent: true });
      setBusy(false);
      setPreview(res.data.qr);
      setSheetOpen(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      if (await onAuthError?.(e)) return;
      setBusy(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setProblem({
        title: "Can't use this code",
        message: e?.response ? errorMessage(e) : "Check your internet connection and try again.",
      });
    }
  };

  const onScan = useCallback(({ data }) => {
    if (locked.current || !data) return;
    locked.current = true;
    Haptics.selectionAsync();
    resolve(String(data));
  }, []);

  const claim = async () => {
    setSheetOpen(false);
    await wait(SHEET_DELAY);
    setBusy(true);
    try {
      const res = await api.post("/user/qr/claim", { code: preview.code }, { silent: true });
      setBusy(false);
      setPreview(null);
      unlock();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClaimed(res.data);
    } catch (e) {
      if (await onAuthError?.(e)) return;
      setBusy(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setProblem({
        title: "Could not receive the money",
        message: e?.response ? errorMessage(e) : "Check your internet connection and try again.",
      });
    }
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setPreview(null);
    unlock();
  };

  const pickFromGallery = async () => {
    if (locked.current) return;

    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
    if (picked.canceled || !picked.assets?.length) return;

    locked.current = true;
    try {
      const found = await scanImage(picked.assets[0].uri);
      if (!found?.length) {
        setProblem({
          title: "No QR code found",
          message: "We could not find a QR code in that picture. Try a clearer picture.",
        });
        return;
      }
      resolve(String(found[0].data));
    } catch (e) {
      console.warn("QR image scan failed:", e);
      setProblem({ title: "No QR code found", message: "We could not read that picture. Try another one." });
    }
  };

  /* ----- pieces ----- */

  const noCamera = !permission?.granted;

  return (
    <View>
      <View className="items-center">
        <View className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5">
          <Text className="text-[12.5px] font-medium text-white/80">Scan another phone or printed code</Text>
        </View>
      </View>

      <View
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: BOX_HEIGHT })}
        style={{ height: BOX_HEIGHT }}
        className="mt-4 overflow-hidden rounded-[26px] border border-white/15 bg-[#06121a]"
      >
        {permission && !noCamera && active ? (
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={onScan}
          />
        ) : (
          <View className="flex-1 items-center justify-center px-8">
            <MaterialCommunityIcons name="camera-off-outline" size={42} color="rgba(255,255,255,0.55)" />
            <Text className="mt-3 text-center text-[14px] leading-[20px] text-white/70">
              {!permission
                ? "Opening the camera..."
                : "Allow the camera to scan QR codes. You can also pick a picture from your gallery."}
            </Text>
            {!!permission && noCamera && (
              <Pressable
                onPress={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
                className="mt-4 h-[44px] items-center justify-center rounded-xl bg-[#14d878] px-6 active:opacity-85"
              >
                <Text className="text-[14.5px] font-bold text-white">
                  {permission.canAskAgain ? "Allow Camera" : "Open Settings"}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* frame and moving light: drawn over the camera, they do not touch the scanning */}
        <Corners inset={22} size={38} thickness={4} radius={16} />
        {active && !noCamera && box.w > 0 && <ScanLine width={box.w} height={box.h} inset={26} />}
      </View>

      <View className="mt-3 flex-row items-center justify-center">
        <Text className="text-[15px] text-white/85">Scanning...</Text>
        <View className="ml-2 h-[8px] w-[8px] rounded-full" style={{ backgroundColor: MINT }} />
      </View>

      <Pressable
        onPress={pickFromGallery}
        className="mt-4 h-[50px] flex-row items-center justify-center self-center rounded-xl border border-white/20 bg-white/10 px-6 active:opacity-75"
      >
        <MaterialCommunityIcons name="image-outline" size={20} color="#fff" />
        <Text className="ml-2 text-[15px] font-semibold text-white">Upload from Gallery</Text>
      </Pressable>

      <View className="mt-5 flex-row items-center rounded-2xl border border-white/15 bg-[rgba(8,24,34,0.78)] p-3.5">
        <MaterialCommunityIcons name="shield-check-outline" size={22} color={MINT} />
        <Text className="ml-3 flex-1 text-[13px] leading-[18px] text-white/70">
          <Text className="font-bold text-white">Scan to receive instantly</Text> • Works with CloudVault QR codes
        </Text>
      </View>

      <ReceiveSheet visible={sheetOpen} qr={preview} onConfirm={claim} onClose={closeSheet} />

      <AppModal
        visible={!!problem}
        icon="qrcode-remove"
        iconColor="#ffb36b"
        title={problem?.title || ""}
        message={problem?.message || ""}
        primaryLabel="Scan Again"
        onPrimary={() => {
          setProblem(null);
          setPreview(null);
          unlock();
        }}
        onClose={() => {
          setProblem(null);
          setPreview(null);
          unlock();
        }}
      />

      <LogoLoader visible={busy} />
    </View>
  );
}