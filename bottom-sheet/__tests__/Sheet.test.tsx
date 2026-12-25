import { render, screen, userEvent } from '@testing-library/react-native';

import { Sheet } from '../src/Sheet';

// The mock that Bottom Sheet documents in its mock.js, plus
// `__esModule: true`. That CommonJS file lacks the flag, and without it the
// default import (BottomSheet) would get the whole module object.
// The mock's sheet renders its content in place, and its methods, such as
// snapToIndex, do nothing: they don't move the sheet or call onChange.
jest.mock('@gorhom/bottom-sheet', () => ({ __esModule: true, ...require('@gorhom/bottom-sheet/mock') }));

test('the sheet content and the position label render', async () => {
  await render(<Sheet />);

  expect(screen.getByText('Bottom sheet')).toBeOnTheScreen();
  expect(screen.getByText("This text is the sheet's content.")).toBeOnTheScreen();
  expect(screen.getByText('Position: closed')).toBeOnTheScreen();
});

test('the buttons call snapToIndex and close', async () => {
  // The mock's sheet is a class. The spies record the calls to its methods
  // and still run them.
  const { default: MockBottomSheet } = jest.requireMock('@gorhom/bottom-sheet');
  const snapToIndex = jest.spyOn(MockBottomSheet.prototype, 'snapToIndex');
  const close = jest.spyOn(MockBottomSheet.prototype, 'close');
  const user = userEvent.setup();
  await render(<Sheet />);

  await user.press(screen.getByRole('button', { name: 'Open at 25%' }));
  expect(snapToIndex.mock.calls).toEqual([[0]]);

  await user.press(screen.getByRole('button', { name: 'Open at 50%' }));
  expect(snapToIndex.mock.calls).toEqual([[0], [1]]);
  expect(close).not.toHaveBeenCalled();

  await user.press(screen.getByRole('button', { name: 'Close' }));
  expect(close).toHaveBeenCalledTimes(1);

  snapToIndex.mockRestore();
  close.mockRestore();
});
