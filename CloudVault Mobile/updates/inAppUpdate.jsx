import { Platform } from "react-native";
import Constants from "expo-constants";
import SpInAppUpdates, { IAUUpdateKind } from "sp-react-native-in-app-updates";
// npx expo install sp-react-native-in-app-updates

const inAppUpdates = new SpInAppUpdates(false);

/*
  Asks Google Play if a newer version of the app is live.
  If there is one, Google shows its own full-screen "Update" dialog.
  Android only. It does nothing in Expo Go, in a debug build, or when the app was not installed from Google Play.
*/
export async function checkForAppUpdate() {
  if (Platform.OS !== "android") return;

  try {
    const result = await inAppUpdates.checkNeedsUpdate({
      curVersion: Constants.expoConfig?.version || "0.0.0",
    });

    if (result.shouldUpdate) {
      await inAppUpdates.startUpdate({ updateType: IAUUpdateKind.IMMEDIATE });
    }
  } catch (e) {
    // no update, no Play Store, or a test build: stay quiet
  }
}