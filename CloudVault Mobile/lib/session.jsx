import * as SecureStore from "expo-secure-store";

const KEYS = {
  token: "cv_token",
  user: "cv_user",
  bio: "cv_biometric_token",
  mode: "cv_bio_mode",
};

let memoryToken = null;

export async function saveSession(token, user) {
  memoryToken = token;
  await SecureStore.setItemAsync(KEYS.token, token);
  await SecureStore.setItemAsync(KEYS.user, JSON.stringify(user));
}

export async function getToken() {
  if (memoryToken) return memoryToken;
  memoryToken = await SecureStore.getItemAsync(KEYS.token);
  return memoryToken;
}

export async function getUser() {
  const raw = await SecureStore.getItemAsync(KEYS.user);
  return raw ? JSON.parse(raw) : null;
}

// Logout: removes the normal login but keeps the biometric token
export async function clearSession() {
  memoryToken = null;
  await SecureStore.deleteItemAsync(KEYS.token);
  await SecureStore.deleteItemAsync(KEYS.user);
}

export const saveBiometricToken = (t) => SecureStore.setItemAsync(KEYS.bio, t);
export const getBiometricToken = () => SecureStore.getItemAsync(KEYS.bio);
export const clearBiometricToken = () => SecureStore.deleteItemAsync(KEYS.bio);

export const saveBiometricMode = (m) => SecureStore.setItemAsync(KEYS.mode, m);
export const getBiometricMode = () => SecureStore.getItemAsync(KEYS.mode);