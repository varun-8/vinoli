import { useVinnoliAppearance } from '../context/AppContext';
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
 * Horizontal swipe between pages with a small amount of movement in the direction of travel.
 * The gesture still changes pages when motion is reduced.
 * Vertical drags are left to the parent scroll view.
 */
export function SwipeDeck({ index, count, onIndexChange, children, deckRef, style }: Props) {
  const { reduceMotion } = useVinnoliAppearance();
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(320);
  const busy = useRef(false);
  const selfChange = useRef<number | null>(null);
  const prevIndex = useRef(index);
  const live = useRef({ index, count, onIndexChange, w, reduceMotion });
  live.current = { index, count, onIndexChange, w, reduceMotion };

  const go = (dir: 1 | -1) => {
    const { index: i, count: n, onIndexChange: change, w: width, reduceMotion: reduced } = live.current;
    const target = i + dir;
    if (busy.current) return;
    if (target < 0 || target >= n) {
      settle();
      return;
    }
    if (reduced) {
      change(target);
      return;
    }
    busy.current = true;
    const off = Math.min(28, width * 0.1);
    Animated.timing(x, { toValue: -dir * off, duration: 90, easing: Easing.in(Easing.quad), useNativeDriver: true, isInteraction: false }).start(({ finished }) => {
      if (!finished) {
        busy.current = false;
        return;
      }
      selfChange.current = target;
      change(target);
      x.setValue(dir * off);
      settle(() => { busy.current = false; });
    });
  };
  const settle = (done?: () => void) => {
    if (live.current.reduceMotion) { x.setValue(0); done?.(); return; }
    Animated.timing(x, { toValue: 0, duration: 175, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false }).start(done);
  };

  // Index changed from another control. Enter from the side we are travelling toward,
  // so forward always arrives from the right and backward from the left.
  useLayoutEffect(() => {
    const dir = Math.sign(index - prevIndex.current);
    prevIndex.current = index;
    if (reduceMotion) {
      x.stopAnimation();
      x.setValue(0);
      busy.current = false;
      selfChange.current = null;
      return;
    }
    if (selfChange.current === index) {
      selfChange.current = null;
      return;
    }
    if (!dir) return;
    x.stopAnimation();
    selfChange.current = null;
    x.setValue(dir * Math.min(28, live.current.w * 0.1));
    Animated.timing(x, { toValue: 0, duration: 175, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false }).start();
  }, [index, reduceMotion, x]);
  useLayoutEffect(() => () => x.stopAnimation(), [x]);
  const goRef = useRef(go);
  goRef.current = go;
  useImperativeHandle(deckRef, () => ({ go: (d) => goRef.current(d) }), []);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !busy.current && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
      onPanResponderMove: (_, g) => {
        const { index: i, count: n, reduceMotion: reduced } = live.current;
        if (reduced) return;
        const valid = g.dx < 0 ? i < n - 1 : i > 0;
        x.setValue(Math.max(-32, Math.min(32, g.dx * (valid ? 0.55 : 0.18))));
      },
      onPanResponderRelease: (_, g) => {
        const { w: width } = live.current;
        const dir: 1 | -1 = g.dx < 0 ? 1 : -1;
        if (Math.abs(g.dx) > width * 0.18 || Math.abs(g.vx) > 0.5) goRef.current(dir);
        else settle();
      },
      onPanResponderTerminate: () => settle(),
    })
  ).current;

  return (
    <View style={[style, { overflow: 'hidden' }]} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width || 320)} {...pan.panHandlers}>
      <Animated.View
        style={{ transform: [{ translateX: x }] }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
