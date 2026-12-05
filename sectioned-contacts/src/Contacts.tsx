import { SectionList, type SectionListRef } from '@legendapp/list/section-list';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { groupByLetter, names } from './data';

const sections = groupByLetter(names);

// The height of a section header, in px.
const HEADER_HEIGHT = 28;

export function Contacts() {
  const list = useRef<SectionListRef>(null);

  // Scrolls the list to the section. The section's header sticks to the top
  // of the list and is HEADER_HEIGHT tall, so viewOffset keeps the section's
  // first name clear of it.
  function jumpTo(sectionIndex: number) {
    list.current?.scrollToLocation({
      sectionIndex,
      itemIndex: 0,
      viewOffset: HEADER_HEIGHT,
      animated: true,
    });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.letters}>
        {sections.map((section, sectionIndex) => (
          <Pressable
            key={section.title}
            style={styles.letter}
            onPress={() => jumpTo(sectionIndex)}
            role="button"
            aria-label={`Jump to ${section.title}`}
          >
            <Text style={styles.letterText}>{section.title}</Text>
          </Pressable>
        ))}
      </View>
      <SectionList
        ref={list}
        role="region"
        aria-label="Contacts"
        style={styles.list}
        sections={sections}
        // Each name appears once, so it is its own key.
        keyExtractor={(name) => name}
        renderSectionHeader={({ section }) => (
          <Text style={styles.header} role="heading">
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => <Text style={styles.name}>{item}</Text>}
        // Legend List's API reference: recycling reuses a row's component for
        // another item, so state inside a row could carry over. These rows
        // hold no state.
        recycleItems
        // Legend List's API reference: sticky headers are on by default only
        // on iOS. This turns them on for every platform.
        stickySectionHeadersEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  letters: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  letter: { paddingHorizontal: 12, paddingVertical: 6 },
  letterText: { fontSize: 17, fontWeight: '600', color: '#2563eb' },
  // The list takes the height left below the letters.
  list: { flex: 1 },
  // A line height equal to the height centers the header's one line of text.
  header: {
    height: HEADER_HEIGHT,
    lineHeight: HEADER_HEIGHT,
    paddingHorizontal: 16,
    backgroundColor: '#f4f4f5',
    color: '#555',
    fontSize: 13,
    fontWeight: '600',
  },
  name: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    fontSize: 17,
  },
});
