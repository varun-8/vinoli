import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Global error boundary so runtime render errors show a clean recovery screen instead of crashing. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error',
    };
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Image source={require('../../assets/images/icon.png')} style={styles.logo} />
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.subtitle}>
            Vinnoli encountered an unexpected error. Tap retry to reload the screen safely.
          </Text>
          <Text style={styles.detail} numberOfLines={3}>
            {this.state.message}
          </Text>
          <Pressable onPress={this.handleRetry} style={styles.btn} accessibilityRole="button">
            <Text style={styles.btnText}>Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B1026',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#131B3A',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
    gap: 12,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginBottom: 4,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  detail: {
    color: '#FBBF24',
    fontSize: 12,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    width: '100%',
  },
  btn: {
    marginTop: 6,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 14,
  },
  btnText: {
    color: '#0B1026',
    fontSize: 15,
    fontWeight: '700',
  },
});
