// import { useEffect, useState } from "react";
// import { StyleSheet, useWindowDimensions } from "react-native";
// import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
// import { useSafeAreaInsets } from "react-native-safe-area-context";

// const GOLD = "#c9a867";

// /* ------------------------------ request counter ----------------------------- */
// // Counts how many requests are running, so two at once don't end the bar early.
// // Call startLoading() when something begins and stopLoading() when it ends.
// let count = 0;
// const listeners = new Set();

// function notify() {
//   listeners.forEach((fn) => fn(count > 0));
// }

// export function startLoading() {
//   count += 1;
//   notify();
// }

// export function stopLoading() {
//   count = Math.max(0, count - 1);
//   notify();
// }

// function subscribeLoading(fn) {
//   listeners.add(fn);
//   return () => listeners.delete(fn);
// }

// /* ------------------------------- the bar itself ----------------------------- */
// export default function TopLoader() {
//   const insets = useSafeAreaInsets();
//   const { width } = useWindowDimensions();
//   const [active, setActive] = useState(false);
//   const progress = useSharedValue(0); // 0 to 1 of the screen width
//   const opacity = useSharedValue(0);

//   useEffect(() => subscribeLoading(setActive), []);

//   useEffect(() => {
//     if (active) {
//       // start, then crawl slowly towards 85% until the request finishes
//       opacity.value = 1;
//       progress.value = 0.08;
//       progress.value = withTiming(0.85, { duration: 8000, easing: Easing.out(Easing.cubic) });
//     } else {
//       // finish the bar, then fade it out and reset
//       progress.value = withTiming(1, { duration: 200 }, (done) => {
//         if (done) {
//           opacity.value = withTiming(0, { duration: 250 }, (faded) => {
//             if (faded) progress.value = 0;
//           });
//         }
//       });
//     }
//   }, [active]);

//   const barStyle = useAnimatedStyle(() => ({
//     width: progress.value * width,
//     opacity: opacity.value,
//   }));

//   return <Animated.View pointerEvents="none" style={[styles.bar, { top: insets.top }, barStyle]} />;
// }

// const styles = StyleSheet.create({
//   bar: {
//     position: "absolute",
//     left: 0,
//     height: 3,
//     backgroundColor: GOLD,
//     borderTopRightRadius: 3,
//     borderBottomRightRadius: 3,
//     zIndex: 999,
//     shadowColor: GOLD,
//     shadowOpacity: 0.9,
//     shadowRadius: 6,
//     shadowOffset: { width: 0, height: 0 },
//     elevation: 6,
//   },
// });