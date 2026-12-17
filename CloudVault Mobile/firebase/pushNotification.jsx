import { useEffect } from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";

import api from "../lib/api";

/* 1. show the notification even when the app is open */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/* 2. ask permission and get this phone's push token */
export async function registerForPushNotificationsAsync() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#14d878",
    });
  }

  if (!Device.isDevice) {
    throw new Error("Must use physical device for push notifications");
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") {
    throw new Error("Permission not granted to get push token for push notification!");
  }

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) {
    throw new Error("Project ID not found");
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  return token;
}

/* 3. send the token to Laravel so the server knows this phone */
export async function savePushToken(token) {
  await api.post("/user/push-token", { token }, { silent: true });
} 

/* call this when the user logs out, so the next person on this phone does not get your alerts */
export async function removePushToken() {
  try {
    await api.delete("/user/push-token", { silent: true });
  } catch (e) {
    // not important: the server also moves a token to whoever logs in next
  }
}

/* 4. one hook: register, save, and listen. Use it once, inside the logged-in area. */
export function usePushNotifications() {
  const router = useRouter();

  useEffect(() => {
    let alive = true;

    // open the right screen for a tapped notification
    const open = (response) => {
      const data = response?.notification?.request?.content?.data || {};
      if (data.transaction_id) router.push(`/screens/receipt/${data.transaction_id}`);
      // else router.push("/screens/notifications");
      else router.push("/home");
    };

    (async () => {
      try {
        const token = await registerForPushNotificationsAsync();
        if (alive && token) await savePushToken(token);
        console.log("SUCCESSFULY SENT TOKEN TO LARAVEL:", token);
      } catch (e) {
        console.log("PUSH SETUP:", e?.message);
      }
    })();

    // the app was closed and a tap on a notification opened it
    Notifications.getLastNotificationResponseAsync().then((r) => {
      if (alive && r) open(r);
    });

    // the user taps a notification while the app is running or in the background
    const tapped = Notifications.addNotificationResponseReceivedListener(open);

    return () => {
      alive = false;
      tapped.remove();
    };
  }, []);
}