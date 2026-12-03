const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
  },
  {
    rules: {
      // False positives for Animated.Value held in useRef(...).current
      'react-hooks/refs': 'off',
      // Intentional resets-on-open / prop-to-state syncs (LocationConfirm, PlaceAutocomplete, Expo template hook)
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
