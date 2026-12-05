// import React from "react";
// import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
// import { useSafeAreaInsets } from "react-native-safe-area-context";
// import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

// const GREEN = "#14d878";

// /*
//   icon: a MaterialCommunityIcons name (example: "face-recognition")
//   iconColor: colour of the icon circle (default green)
//   primaryLabel / onPrimary: main button (default "Got it", closes the modal)
//   secondaryLabel / onSecondary: optional second button
// */
// export default function AppModal({
//   visible,
//   icon = "information-outline",
//   iconColor = GREEN,
//   title,
//   message,
//   primaryLabel = "Got it",
//   onPrimary,
//   secondaryLabel,
//   onSecondary,
//   onClose,
// }) {
//   const insets = useSafeAreaInsets();

//   return (
//     <Modal
//       visible={visible}
//       transparent
//       animationType="fade"
//       statusBarTranslucent
//       onRequestClose={onClose}
//     >
//       <View
//         style={[
//           styles.overlay,
//           {
//             paddingTop: insets.top + 16,
//             paddingBottom: insets.bottom + 16,
//             paddingLeft: insets.left + 24,
//             paddingRight: insets.right + 24,
//           },
//         ]}
//       >
//         <View style={styles.card}>
//           <View style={[styles.iconCircle, { borderColor: iconColor, backgroundColor: iconColor + "22" }]}>
//             <MaterialCommunityIcons name={icon} size={34} color={iconColor} />
//           </View>

//           <Text style={styles.title}>{title}</Text>
//           {!!message && <Text style={styles.message}>{message}</Text>}

//           <TouchableOpacity
//             activeOpacity={0.85}
//             style={styles.primaryBtn}
//             onPress={onPrimary || onClose}
//           >
//             <Text style={styles.primaryText}>{primaryLabel}</Text>
//           </TouchableOpacity>

//           {!!secondaryLabel && (
//             <TouchableOpacity
//               activeOpacity={0.85}
//               style={styles.secondaryBtn}
//               onPress={onSecondary || onClose}
//             >
//               <Text style={styles.secondaryText}>{secondaryLabel}</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       </View>
//     </Modal>
//   );
// }

// const styles = StyleSheet.create({
//   overlay: {
//     flex: 1,
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: "rgba(0,6,16,0.75)",
//   },
//   card: {
//     width: "100%",
//     maxWidth: 380,
//     alignItems: "center",
//     padding: 22,
//     borderRadius: 22,
//     backgroundColor: "#0a1a24",
//     borderWidth: 1,
//     borderColor: "rgba(255,255,255,0.14)",
//     shadowColor: GREEN,
//     shadowOpacity: 0.25,
//     shadowRadius: 20,
//     shadowOffset: { width: 0, height: 0 },
//     elevation: 12,
//   },
//   iconCircle: {
//     width: 68,
//     height: 68,
//     borderRadius: 34,
//     borderWidth: 1.5,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   title: {
//     marginTop: 16,
//     fontSize: 19,
//     fontWeight: "800",
//     color: "#fff",
//     textAlign: "center",
//   },
//   message: {
//     marginTop: 8,
//     fontSize: 14.5,
//     lineHeight: 21,
//     color: "rgba(255,255,255,0.72)",
//     textAlign: "center",
//   },
//   primaryBtn: {
//     marginTop: 20,
//     alignSelf: "stretch",
//     height: 50,
//     borderRadius: 12,
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: GREEN,
//   },
//   primaryText: { fontSize: 16, fontWeight: "700", color: "#fff" },
//   secondaryBtn: {
//     marginTop: 10,
//     alignSelf: "stretch",
//     height: 48,
//     borderRadius: 12,
//     alignItems: "center",
//     justifyContent: "center",
//     borderWidth: 1.5,
//     borderColor: "rgba(255,255,255,0.3)",
//   },
//   secondaryText: { fontSize: 15, fontWeight: "600", color: "#fff" },
// });


import React from "react";
import { Image, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const GREEN = "#14d878";

/*
  icon: a MaterialCommunityIcons name (example: "face-recognition")
  iconColor: colour of the icon circle (default green)
  image: optional picture (example: your success image). When given, it is shown instead of the icon
  primaryLabel / onPrimary: main button (default "Got it", closes the modal)
  secondaryLabel / onSecondary: optional second button
*/
export default function AppModal({
  visible,
  icon = "information-outline",
  iconColor = GREEN,
  image,
  title,
  message,
  primaryLabel = "Got it",
  onPrimary,
  secondaryLabel,
  onSecondary,
  onClose,
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left + 24,
            paddingRight: insets.right + 24,
          },
        ]}
      >
        <View style={styles.card}>
          {image ? (
            <Image source={image} style={styles.image} resizeMode="contain" />
          ) : (
            <View style={[styles.iconCircle, { borderColor: iconColor, backgroundColor: iconColor + "22" }]}>
              <MaterialCommunityIcons name={icon} size={34} color={iconColor} />
            </View>
          )}

          <Text style={styles.title}>{title}</Text>
          {!!message && <Text style={styles.message}>{message}</Text>}

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.primaryBtn}
            onPress={onPrimary || onClose}
          >
            <Text style={styles.primaryText}>{primaryLabel}</Text>
          </TouchableOpacity>

          {!!secondaryLabel && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.secondaryBtn}
              onPress={onSecondary || onClose}
            >
              <Text style={styles.secondaryText}>{secondaryLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,6,16,0.75)",
  },
  card: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    padding: 22,
    borderRadius: 22,
    backgroundColor: "#0a1a24",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    shadowColor: GREEN,
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: 96,
    height: 96,
  },
  title: {
    marginTop: 16,
    fontSize: 19,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
  },
  message: {
    marginTop: 8,
    fontSize: 14.5,
    lineHeight: 21,
    color: "rgba(255,255,255,0.72)",
    textAlign: "center",
  },
  primaryBtn: {
    marginTop: 20,
    alignSelf: "stretch",
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GREEN,
  },
  primaryText: { fontSize: 16, fontWeight: "700", color: "#fff" },
  secondaryBtn: {
    marginTop: 10,
    alignSelf: "stretch",
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
  },
  secondaryText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});