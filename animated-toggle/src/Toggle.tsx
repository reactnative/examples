import { Pressable, StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';

// The thumb is a circle that moves TRAVEL px to the right when the toggle
// is on. The track is just wide enough for it, with PADDING on each side.
const THUMB_SIZE = 24;
const PADDING = 2;
const TRAVEL = 20;
const TRACK_WIDTH = THUMB_SIZE + TRAVEL + 2 * PADDING;

const OFF_COLOR = '#c2c6cc';
const ON_COLOR = '#2563eb';
// How long each change animates, in milliseconds.
const DURATION = 300;

type Props = {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

export function Toggle({ label, value, onValueChange }: Props) {
  return (
    <Pressable
      style={styles.row}
      onPress={() => onValueChange(!value)}
      role="switch"
      aria-checked={value}
      aria-label={label}
    >
      <Text style={styles.label}>{label}</Text>
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: value ? ON_COLOR : OFF_COLOR,
            transitionProperty: 'backgroundColor',
            transitionDuration: DURATION,
          },
        ]}
      >
        <Animated.View
          testID={`${label}-thumb`}
          style={[
            styles.thumb,
            {
              transform: [{ translateX: value ? TRAVEL : 0 }],
              transitionProperty: 'transform',
              transitionDuration: DURATION,
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  label: { fontSize: 17 },
  track: {
    width: TRACK_WIDTH,
    padding: PADDING,
    borderRadius: THUMB_SIZE / 2 + PADDING,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: '#fff',
  },
});
