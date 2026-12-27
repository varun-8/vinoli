import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useVinnoliAppearance } from '../context/AppContext';

type Props = {
  visible?: boolean;
  onClose: () => void;
  style: StyleProp<ViewStyle>;
  children: (close: () => void) => React.ReactNode;
};

/** Give the dim layer and the sheet separate motion without moving the content behind them. */
export function DetailSheet({ visible = true, onClose, style, children }: Props) {
  const { reduceMotion, t } = useVinnoliAppearance();
  const progress = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  useEffect(() => {
    closing.current = false;
    progress.setValue(reduceMotion ? 1 : 0);
    if (visible && !reduceMotion) {
      Animated.timing(progress, {
        toValue: 1, duration: 235, easing: Easing.out(Easing.cubic), useNativeDriver: true, isInteraction: false,
      }).start();
    }
    return () => progress.stopAnimation();
  }, [progress, reduceMotion, visible]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    if (reduceMotion) {
      onClose();
      return;
    }
    Animated.timing(progress, {
      toValue: 0, duration: 150, easing: Easing.in(Easing.cubic), useNativeDriver: true, isInteraction: false,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  }

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <View style={styles.frame}>
        <Animated.View pointerEvents="none" style={[styles.dim, { opacity: reduceMotion ? 1 : progress }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={t('விவரங்களை மூடு', 'Close details')} />
        <Animated.View accessibilityViewIsModal style={[style, !reduceMotion && {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
        }]}>
          {children(close)}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, justifyContent: 'flex-end' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,8,20,0.58)' },
});
