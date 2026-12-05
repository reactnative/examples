// 40 first names, in no particular order, starting with the letters A to F.
export const names = [
  'Felix',
  'Chloe',
  'Aaron',
  'Ethan',
  'Delia',
  'Bruno',
  'Amelia',
  'Freya',
  'Caleb',
  'Daniel',
  'Ella',
  'Beatrice',
  'Ava',
  'Connor',
  'Fiona',
  'Dylan',
  'Eleanor',
  'Blake',
  'Alice',
  'Frida',
  'Claire',
  'Diego',
  'Emily',
  'Bella',
  'Andrew',
  'Cora',
  'Finn',
  'Daisy',
  'Elijah',
  'Benjamin',
  'Abigail',
  'Charlotte',
  'Flora',
  'Dominic',
  'Eva',
  'Brooke',
  'Adam',
  'Camila',
  'Frances',
  'David',
];

export type ContactSection = { title: string; data: string[] };

// Groups the names by their first letter: one section per letter, with the
// letter as its title. Sorting the names first puts the sections in order
// of their letters, and each section's names in order.
export function groupByLetter(names: readonly string[]): ContactSection[] {
  const sections: ContactSection[] = [];
  for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
    const letter = name[0].toUpperCase();
    const last = sections[sections.length - 1];
    if (last?.title === letter) last.data.push(name);
    else sections.push({ title: letter, data: [name] });
  }
  return sections;
}
