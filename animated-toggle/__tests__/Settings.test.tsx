import { render, screen, userEvent } from '@testing-library/react-native';

import { Settings } from '../src/Settings';

test('the three switches render, all unchecked', async () => {
  await render(<Settings />);

  const switches = screen.getAllByRole('switch');
  expect(switches).toHaveLength(3);
  for (const toggle of switches) {
    expect(toggle).not.toBeChecked();
  }
});

test('pressing a switch checks it and leaves the others unchecked', async () => {
  const user = userEvent.setup();
  await render(<Settings />);

  await user.press(screen.getByRole('switch', { name: 'Notifications' }));

  expect(screen.getByRole('switch', { name: 'Notifications' })).toBeChecked();
  expect(screen.getByRole('switch', { name: 'Dark mode' })).not.toBeChecked();
  expect(screen.getByRole('switch', { name: 'Autoplay videos' })).not.toBeChecked();
});

test('pressing a switch again unchecks it', async () => {
  const user = userEvent.setup();
  await render(<Settings />);
  const notifications = screen.getByRole('switch', { name: 'Notifications' });

  await user.press(notifications);
  await user.press(notifications);

  expect(notifications).not.toBeChecked();
});

test("the thumb's style targets translateX 0, then 20 after a press", async () => {
  const user = userEvent.setup();
  await render(<Settings />);
  const thumb = screen.getByTestId('Dark mode-thumb');

  // These check the target of the thumb's transition, the translateX in its
  // style, and not the motion between the two positions.
  expect(thumb).toHaveStyle({ transform: [{ translateX: 0 }] });

  await user.press(screen.getByRole('switch', { name: 'Dark mode' }));

  expect(thumb).toHaveStyle({ transform: [{ translateX: 20 }] });
});
