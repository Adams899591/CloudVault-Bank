import React, { useEffect, useRef, useState } from "react";
import { FlatList, Image, StyleSheet } from "react-native";

/* CHANGE THESE: your 4 promo images (best shape: about 1264 x 848) */
const PROMOS = [
  // require("../assets/images/promo88-1."),
  require("../../assets/images/promo-1.png"),
  require("../../assets/images/promo-2.jpg"),
  require("../../assets/images/promo-3.png"),
  require("../../assets/images/promo-4.jpg"),
  require("../../assets/images/promo-5.jpg"),
];

const ASPECT = 1264 / 848;
const AUTO_SLIDE_MS = 4000;
const COUNT = PROMOS.length;

/* Endless loop: [copy of last] + all images + [copy of first] */
const LOOP = [
  { key: "clone-last", image: PROMOS[COUNT - 1] },
  ...PROMOS.map((image, i) => ({ key: `promo-${i}`, image })),
  { key: "clone-first", image: PROMOS[0] },
];

export default function PromoCarousel({ width }) {
  const height = width / ASPECT;
  const listRef = useRef(null);
  const pageRef = useRef(1); // position in LOOP (1 = first real image)
  const dragging = useRef(false);
  const [index, setIndex] = useState(0);

  // On a copy, jump (no animation) to the real image that looks the same
  const jumpIfCopy = (x) => {
    if (x <= 1) {
      listRef.current?.scrollToOffset({ offset: COUNT * width, animated: false });
    } else if (x >= (COUNT + 1) * width - 1) {
      listRef.current?.scrollToOffset({ offset: width, animated: false });
    }
  };

  const onScroll = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    const page = Math.round(x / width);
    pageRef.current = page;
    setIndex((((page - 1) % COUNT) + COUNT) % COUNT);
    if (!dragging.current) jumpIfCopy(x);
  };

  // Changes by itself (the timer restarts after every swipe)
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = Math.min(pageRef.current, COUNT) + 1;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
    }, AUTO_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, width]);

  return (
    <FlatList
      ref={listRef}
      data={LOOP}
      keyExtractor={(item) => item.key}
      horizontal
      pagingEnabled
      bounces={false}
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
      initialScrollIndex={1}
      getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
      onScroll={onScroll}
      onScrollBeginDrag={() => {
        dragging.current = true;
      }}
      onScrollEndDrag={() => {
        dragging.current = false;
      }}
      onMomentumScrollEnd={(e) => jumpIfCopy(e.nativeEvent.contentOffset.x)}
      style={{ width, height, borderRadius: 18 }}
      renderItem={({ item }) => (
        <Image source={item.image} style={[styles.image, { width, height }]} resizeMode="cover" />
      )}
    />
  );
}

const styles = StyleSheet.create({
  image: { borderRadius: 18 },
});