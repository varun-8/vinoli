import React, { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, PanResponder, StyleProp, View, ViewStyle } from 'react-native';

export interface SwipeDeckHandle {
  /** Slide to the next (+1) or previous (-1) page, with the same transition as a swipe. */
  go: (dir: 1 | -1) => void;
}

interface Props {
  index: number;
  count: number;
  onIndexChange: (next: number) => void;
  children: React.ReactNode;
  deckRef?: React.Ref<SwipeDeckHandle>;
  style?: StyleProp<ViewStyle>;
}

/**
 * Horizontal swipe between pages. The content follows the finger, slides out and fades on release,
 * then the next page slides in from the opposite side. Edges resist (rubber-band) instead of moving.
 * Vertical drags are left to the parent scroll view.
 */
export function SwipeDeck({ index, count, onIndexChange, children, deckRef, style }: Props) {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(320);
  const busy = useRef(false);
  const selfChange = useRef(false);
  const prevIndex = useRef(index);
  const live = useRef({ index, count, onIndexChange, w });
  live.current = { index, count, onIndexChange, w };

  const go = (dir: 1 | -1) => {
    const { index: i, count: n, onIndexChange: change, w: width } = live.current;
    const target = i + dir;
    if (busy.current || target < 0 || target >= n) {
      Animated.timing(x, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      return;
    }
    busy.current = true;
    const off = width * 0.28;
    Animated.timing(x, { toValue: -dir * off, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      selfChange.current = true;
      change(target);
      x.setValue(dir * off);
      Animated.timing(x, { toValue: 0, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
        busy.current = false;
      });
    });
  };
  // Index changed from outside (chip tap, picker, button): enter from the side we are travelling toward,
  // so forward always arrives from the right and backward from the left.
  useLayoutEffect(() => {
    const dir = Math.sign(index - prevIndex.current);
    prevIndex.current = index;
    if (selfChange.current) {
      selfChange.current = false;
      return;
    }
    if (!dir) return;
    x.setValue(dir * live.current.w * 0.28);
    Animated.timing(x, { toValue: 0, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [index, x]);
  const goRef = useRef(go);
  goRef.current = go;
  useImperativeHandle(deckRef, () => ({ go: (d) => goRef.current(d) }), []);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderMove: (_, g) => {
        const { index: i, count: n } = live.current;
        const valid = g.dx < 0 ? i < n - 1 : i > 0;
        x.setValue(g.dx * (valid ? 0.55 : 0.18));
      },
      onPanResponderRelease: (_, g) => {
        const { w: width } = live.current;
        const dir: 1 | -1 = g.dx < 0 ? 1 : -1;
        if (Math.abs(g.dx) > width * 0.18 || Math.abs(g.vx) > 0.5) goRef.current(dir);
        else Animated.timing(x, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => {
        Animated.timing(x, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      },
    })
  ).current;

  return (
    <View style={style} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width || 320)} {...pan.panHandlers}>
      <Animated.View
        style={{
          opacity: x.interpolate({ inputRange: [-w * 0.3, 0, w * 0.3], outputRange: [0, 1, 0], extrapolate: 'clamp' }),
          transform: [
            { translateX: x },
            { scale: x.interpolate({ inputRange: [-w * 0.3, 0, w * 0.3], outputRange: [0.97, 1, 0.97], extrapolate: 'clamp' }) },
          ],
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
