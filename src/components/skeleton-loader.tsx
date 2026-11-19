import { Animated, Easing, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SkeletonVariant = 'text' | 'avatar' | 'card' | 'button';

export function SkeletonLoader({
  variant = 'text',
  width,
  height,
  lines = 3,
  lineWidth = '100%',
  lineHeight = 16,
  lineGap = 8,
  style,
}: {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  lines?: number;
  lineWidth?: string | number;
  lineHeight?: number;
  lineGap?: number;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const pulseValue = new Animated.Value(0);
  const pulseAnim = Animated.loop(
    Animated.sequence([
      Animated.timing(pulseValue, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    ]),
  );

  const shimmerTranslate = pulseValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['-100%', '200%'],
  });

  const baseStyle: ViewStyle = {
    backgroundColor: theme.backgroundElement,
    borderRadius: 8,
    overflow: 'hidden',
  };

  const variantStyle: ViewStyle = (() => {
    switch (variant) {
      case 'avatar':
        return {
          ...baseStyle,
          width: width ?? 44,
          height: height ?? 44,
          borderRadius: 22,
        };
      case 'card':
        return {
          ...baseStyle,
          width: width ?? '100%',
          height: height ?? 120,
          borderRadius: 16,
        };
      case 'button':
        return {
          ...baseStyle,
          width: width ?? 200,
          height: height ?? 48,
          borderRadius: 24,
        };
      case 'text':
      default:
        return {
          ...baseStyle,
          width: width ?? '100%',
          height: lineHeight,
          borderRadius: 4,
        };
    }
  })();

  const containerStyle: ViewStyle[] = [variantStyle];
  if (style) {
    containerStyle.push(style);
  }

  const shimmerStyle: ViewStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.primary,
    opacity: 0.15,
    transform: [{ translateX: shimmerTranslate }],
  };

  return (
    <Animated.View style={[styles.container, ...containerStyle]}>
      {variant === 'text' ? (
        <View style={styles.textLines}>
          {Array.from({ length: lines }).map((_, i) => {
            const isLast = i === lines - 1;
            return (
              <Animated.View
                key={i}
                style={[
                  styles.line,
                  {
                    width: lineWidth,
                    height: lineHeight,
                    marginBottom: isLast ? 0 : lineGap,
                  },
                ]}
              />
            );
          })}
          <Animated.View style={[styles.shimmer, shimmerStyle]} />
        </View>
      ) : (
        <Animated.View style={[styles.shimmer, shimmerStyle]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
  textLines: {
    flexDirection: 'column',
  },
  line: {
    backgroundColor: 'transparent',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
