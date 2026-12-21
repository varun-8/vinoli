import { StyleSheet } from 'react-native';

/** Keep reading, settings, and form controls near one another on wide screens. */
export const PAGE_MAX_WIDTH = 720;
export const pageStyles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    alignSelf: 'center',
  },
});
