import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

// How long the card takes to return to its start, in milliseconds.
const RETURN_DURATION = 300;

export function DragCard() {
  // How far the card is from its start, in px.
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const pan = usePanGesture({
    testID: 'card-pan',
    // While the gesture is active, the card follows the pointer by the
    // gesture's translation.
    onUpdate: (e) => {
      translateX.value = e.translationX;
      translateY.value = e.translationY;
    },
    // When the drag ends, the card animates back to its start.
    onDeactivate: () => {
      translateX.value = withTiming(0, { duration: RETURN_DURATION });
      translateY.value = withTiming(0, { duration: RETURN_DURATION });
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <View style={styles.screen}>
      <GestureDetector gesture={pan}>
        <Animated.View testID="card" style={[styles.card, animatedStyle]}>
          <Text style={styles.text}>Drag me</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef0f3' },
  card: {
    width: 160,
    height: 120,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
  },
  text: { fontSize: 20, fontWeight: '600', color: '#fff' },
});
