import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import GlassBackground from "../../components/GlassBackground";
import AppModal from "../../components/AppModal";
import api, { errorMessage } from "../../lib/api";
import {
  saveSession,
  getBiometricToken,
  clearBiometricToken,
  getBiometricMode,
  saveBiometricMode,
} from "../../lib/session";

/* ---------- CHANGE THESE ---------- */
const LOGO = require("../../assets/images/logo.png");
const HOME_ROUTE = "/home";
const SIGNUP_ROUTE = "/auth/signup";
const FORGOT_ROUTE = "/auth/forgot-password";
const HELP_ROUTE = "/support";

const GREEN = "#14d878";

const MODES = {
  fingerprint: {
    label: "Fingerprint",
    icon: "fingerprint",
    title: "Tap to Log In with Fingerprint",
    endpoint: "/auth/fingerprint-login",
  },
  face: {
    label: "Face ID",
    icon: "face-recognition",
    title: "Tap to Log In with Face ID",
    endpoint: "/auth/face-login",
  },
};

export default function Login() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState("fingerprint"); // "fingerprint" or "face"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // { icon, iconColor, title, message }

  const otherMode = mode === "fingerprint" ? "face" : "fingerprint";

  const showModal = (icon, title, message, iconColor) =>
    setModal({ icon, title, message, iconColor });

  // Remember the last biometric the user picked
  useEffect(() => {
    getBiometricMode().then((m) => {
      if (m === "face" || m === "fingerprint") setMode(m);
    });
  }, []);

  const switchMode = async () => {
    Haptics.selectionAsync();
    setMode(otherMode);
    await saveBiometricMode(otherMode);
  };

  const finishLogin = async (data) => {
    await saveSession(data.token, data.user);
    router.replace(HOME_ROUTE);
  };

  /* ---------- Email / account number + password ---------- */
  const handlePasswordLogin = async () => {
    if (loading) return;
    if (!identifier.trim() || !password) {
      setError("Enter your email or account number and your password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        identifier: identifier.trim(),
        password,
      });
      await finishLogin(data);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  /* ---------- Fingerprint or Face ID ---------- */
  const handleBiometric = async () => {
    if (loading) return;
    setError("");
    const current = MODES[mode];

    // 1. Does this phone have it, and is it set up in the phone's settings?
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !enrolled) {
      showModal(
        current.icon,
        "Biometrics not set up on this phone",
        "Add a fingerprint or face in your phone's settings, or log in with your password.",
        "#ffb020"
      );
      return;
    }

    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const needed =
      mode === "face"
        ? LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
        : LocalAuthentication.AuthenticationType.FINGERPRINT;
    if (!types.includes(needed)) {
      showModal(
        current.icon,
        `${current.label} not available`,
        `This phone does not support ${current.label}. Try the other option.`,
        "#ffb020"
      );
      return;
    }

    // 2. Did the user turn it on in the app's Settings? (no token = not turned on)
    const bioToken = await getBiometricToken();
    if (!bioToken) {
      showModal(
        current.icon,
        `${current.label} login not enabled`,
        `Log in with your password, then go to Settings → Security and turn on ${current.label} login.`,
        "#ffb020"
      );
      return;
    }

    // 3. The phone's own fingerprint / face pop-up
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: `Log in with ${current.label}`,
      cancelLabel: "Cancel",
      disableDeviceFallback: true,
    });
    if (!result.success) return;

    // 4. Ask Laravel for a normal login
    setLoading(true);
    try {
      const { data } = await api.post(
        current.endpoint,
        {},
        { headers: { Authorization: `Bearer ${bioToken}` } }
      );
      await finishLogin(data);
    } catch (e) {
      const status = e.response?.status;
      if (status === 401) {
        await clearBiometricToken();
        showModal(
          current.icon,
          `${current.label} login expired`,
          `Log in with your password, then turn on ${current.label} login again in Settings → Security.`,
          "#ffb020"
        );
      } else if (status === 403) {
        showModal(current.icon, `${current.label} login not enabled`, e.response.data?.message, "#ffb020");
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassBackground>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left + 22,
            paddingRight: insets.right + 22,
          }}
        >
          {/* Logo + heading */}
          <Animated.View entering={FadeInDown.duration(500)} style={styles.header}>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
            <Text style={styles.bankName}>CloudVault Bank</Text>
            <Text style={styles.welcome}>Welcome Back</Text>
            <Text style={styles.subtitle}>Log in to securely access your account</Text>
          </Animated.View>

          {/* Dark glass card */}
          <Animated.View entering={FadeInDown.duration(500).delay(120)} style={styles.card}>
            <Text style={styles.label}>Email Address or Account Number</Text>
            <View style={styles.inputBox}>
              <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.7)" />
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="Email or account number"
                placeholderTextColor="rgba(255,255,255,0.4)"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={styles.input}
              />
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Password or Passcode</Text>
            <View style={styles.inputBox}>
              <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.7)" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="rgba(255,255,255,0.4)"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handlePasswordLogin}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={21}
                  color="rgba(255,255,255,0.75)"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgot} onPress={() => router.push(FORGOT_ROUTE)}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color="#ff8f8f" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Big biometric button: shows the CURRENT choice */}
            <Animated.View key={mode} entering={FadeIn.duration(250)}>
              <TouchableOpacity activeOpacity={0.8} onPress={handleBiometric} style={styles.bioRow}>
                <MaterialCommunityIcons name={MODES[mode].icon} size={38} color={GREEN} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.bioTitle}>{MODES[mode].title}</Text>
                  <Text style={styles.bioSub}>or a biometric option on password</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>

            {/* Log In */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePasswordLogin}
              disabled={loading}
              style={[styles.loginBtn, loading && { opacity: 0.7 }]}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={styles.loginInner}>
                  <Text style={styles.loginText}>Log In</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            {/* Switch row: tapping the right chip swaps the big button above */}
            <View style={styles.switchRow}>
              <View style={[styles.chip, { flex: 0.9 }]}>
                <MaterialCommunityIcons name="face-recognition" size={19} color="rgba(255,255,255,0.8)" />
                <Text style={styles.chipText}> Face ID / </Text>
                <MaterialCommunityIcons name="fingerprint" size={19} color="rgba(255,255,255,0.8)" />
              </View>
              <Text style={styles.or}>or</Text>
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.chip, { flex: 1.1 }]}
                onPress={switchMode}
              >
                <Text style={styles.chipText} numberOfLines={1} adjustsFontSizeToFit>
                  Login with {MODES[otherMode].label}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.signupRow}>
              <Text style={styles.signupText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push(SIGNUP_ROUTE)}>
                <Text style={styles.signupLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.sslRow}>
              <Ionicons name="lock-closed-outline" size={14} color="rgba(255,255,255,0.7)" />
              <Text style={styles.sslText}> 256-bit SSL Secured</Text>
            </View>
            <Text style={styles.secured}>Secured by CloudVault Security</Text>
            <TouchableOpacity style={styles.help} onPress={() => router.push(HELP_ROUTE)}>
              <Ionicons name="help-circle-outline" size={17} color="rgba(255,255,255,0.7)" />
              <Text style={styles.helpText}> Help / Support</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Dark message box (replaces the white Alert) */}
      <AppModal
        visible={!!modal}
        icon={modal?.icon}
        iconColor={modal?.iconColor}
        title={modal?.title}
        message={modal?.message}
        onClose={() => setModal(null)}
      />
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginBottom: 18 },
  logo: { width: 84, height: 84 },
  bankName: { marginTop: 2, fontSize: 18, fontWeight: "700", color: "#fff" },
  welcome: { marginTop: 18, fontSize: 28, fontWeight: "800", color: "#fff" },
  subtitle: { marginTop: 4, fontSize: 14, color: "rgba(255,255,255,0.65)" },

  /* dark, almost solid glass: the background only shows faintly */
  card: {
    borderRadius: 22,
    padding: 18,
    backgroundColor: "rgba(6,22,32,0.9)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    shadowColor: GREEN,
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  label: { fontSize: 14, fontWeight: "600", color: "#fff", marginBottom: 8 },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  input: { flex: 1, marginLeft: 10, fontSize: 15, color: "#fff" },
  forgot: { alignSelf: "flex-end", marginTop: 10, marginBottom: 14 },
  forgotText: { fontSize: 13, color: GREEN, fontWeight: "600" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: "rgba(255,80,80,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,120,120,0.35)",
  },
  errorText: { flex: 1, fontSize: 13, color: "#ffb3b3" },

  bioRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.06)", 
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  bioTitle: { fontSize: 15, fontWeight: "700", color: "#fff" },
  bioSub: { marginTop: 2, fontSize: 12.5, color: "rgba(255,255,255,0.6)" },

  loginBtn: {
    marginTop: 14,
    height: 54,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GREEN,
  },
  loginInner: { flexDirection: "row", alignItems: "center", gap: 8 },
  loginText: { fontSize: 17, fontWeight: "700", color: "#fff" },

  switchRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  chipText: { fontSize: 13, color: "rgba(255,255,255,0.85)", fontWeight: "500" },
  or: { marginHorizontal: 8, fontSize: 13, color: "rgba(255,255,255,0.6)" },

  signupRow: { marginTop: 16, flexDirection: "row", justifyContent: "center", alignItems: "center" },
  signupText: { fontSize: 14.5, color: "#fff" },
  signupLink: { fontSize: 14.5, color: GREEN, fontWeight: "700" },

  footer: { alignItems: "center", marginTop: 20 },
  sslRow: { flexDirection: "row", alignItems: "center" },
  sslText: { fontSize: 13, fontWeight: "600", color: "rgba(255,255,255,0.75)" },
  secured: { marginTop: 2, fontSize: 12.5, color: "rgba(255,255,255,0.55)" },
  help: { marginTop: 14, flexDirection: "row", alignItems: "center" },
  helpText: { fontSize: 13.5, color: "rgba(255,255,255,0.7)" },
});