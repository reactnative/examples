import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { createGestureController, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { DragCard } from '../src/DragCard';

// Jest's fake timers drive the animation frames.
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

// The card is rendered inside GestureHandlerRootView, as App.tsx renders it.
function renderCard() {
  return render(
    <GestureHandlerRootView>
      <DragCard />
    </GestureHandlerRootView>,
  );
}

// The controller calls the pan gesture's callbacks one lifecycle step at a
// time. It does not generate touches.
function controlPan() {
  return createGestureController(getByGestureTestId('card-pan'));
}

test('the card renders with its text', async () => {
  await renderCard();

  expect(screen.getByTestId('card')).toBeOnTheScreen();
  expect(screen.getByText('Drag me')).toBeOnTheScreen();
});

test('the card follows the drag', async () => {
  await renderCard();
  const card = screen.getByTestId('card');
  const pan = controlPan();

  pan.begin();
  pan.activate();
  pan.update({ translationX: 80, translationY: 40 });
  // The animated style updates on the next frame, 17 ms at 60 fps.
  jest.advanceTimersByTime(17);

  expect(card).toHaveAnimatedStyle({ transform: [{ translateX: 80 }, { translateY: 40 }] });
});

test('the card returns to its start 300 ms after the drag ends', async () => {
  await renderCard();
  const card = screen.getByTestId('card');
  const pan = controlPan();

  pan.begin();
  pan.activate();
  pan.update({ translationX: 80, translationY: 40 });
  pan.end();
  jest.advanceTimersByTime(300);

  expect(card).toHaveAnimatedStyle({ transform: [{ translateX: 0 }, { translateY: 0 }] });
});
