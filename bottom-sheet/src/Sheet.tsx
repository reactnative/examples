import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { useRef, useState } from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

// The heights the sheet stops at, as a share of the screen: index 0 is 25%,
// index 1 is 50%.
const snapPoints = ['25%', '50%'];

export function Sheet() {
  const sheetRef = useRef<BottomSheet>(null);
  // The index of the snap point the sheet is at, or -1 while it is closed.
  const [index, setIndex] = useState(-1);

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>Position: {index === -1 ? 'closed' : snapPoints[index]}</Text>
      <Button title="Open at 25%" onPress={() => sheetRef.current?.snapToIndex(0)} />
      <Button title="Open at 50%" onPress={() => sheetRef.current?.snapToIndex(1)} />
      <Button title="Close" onPress={() => sheetRef.current?.close()} />
      <BottomSheet
        ref={sheetRef}
        // -1 starts the sheet closed. Without this line it is open at once.
        index={-1}
        snapPoints={snapPoints}
        // Dynamic sizing is on by default in version 5. Off, the sheet
        // stops only at the snap points.
        enableDynamicSizing={false}
        // Pulled down below the lowest snap point, the sheet closes.
        enablePanDownToClose
        onChange={(next) => setIndex(next)}
      >
        <BottomSheetView style={styles.content}>
          <Text style={styles.title}>Bottom sheet</Text>
          <Text style={styles.text}>This text is the sheet's content.</Text>
        </BottomSheetView>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: '#eef0f3' },
  label: { fontSize: 17 },
  content: { paddingHorizontal: 16, paddingBottom: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  text: { fontSize: 17, color: '#555' },
});
