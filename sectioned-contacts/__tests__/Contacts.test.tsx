import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { Contacts } from '../src/Contacts';
import { groupByLetter, names } from '../src/data';

// Jest has no layout engine, so nothing measures the list. Like the layout
// engine, this gives the list a size: a 390 by 780 viewport.
function layOutList() {
  return fireEvent.layout(screen.getByLabelText('Contacts'), { width: 390, height: 780 });
}

test('groupByLetter returns one section per letter, in order, each sorted', () => {
  const sections = groupByLetter(names);

  expect(sections.map((section) => section.title)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
  for (const section of sections) {
    expect(section.data.every((name) => name.startsWith(section.title))).toBe(true);
    expect(section.data).toEqual([...section.data].sort());
  }
  expect(sections.flatMap((section) => section.data)).toHaveLength(names.length);
});

test('a jump button renders for each letter', async () => {
  await render(<Contacts />);

  const buttons = screen.getAllByRole('button');
  expect(buttons).toHaveLength(6);
  for (const letter of ['A', 'B', 'C', 'D', 'E', 'F']) {
    expect(screen.getByRole('button', { name: `Jump to ${letter}` })).toBeOnTheScreen();
  }
});

test('once the list has a size, it renders the first header and its names', async () => {
  await render(<Contacts />);
  expect(screen.queryByText('Aaron')).not.toBeOnTheScreen();

  await layOutList();

  expect(screen.getByRole('heading', { name: 'A' })).toBeOnTheScreen();
  expect(screen.getByText('Aaron')).toBeOnTheScreen();
});

test('pressing "Jump to D" renders the names under D', async () => {
  const user = userEvent.setup();
  await render(<Contacts />);
  await layOutList();
  expect(screen.queryByText('Daisy')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Jump to D' }));

  expect(screen.getByText('Daisy')).toBeOnTheScreen();
  expect(screen.getByText('Dylan')).toBeOnTheScreen();
});
