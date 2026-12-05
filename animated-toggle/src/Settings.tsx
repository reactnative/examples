import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Toggle } from './Toggle';

type Values = {
  notifications: boolean;
  darkMode: boolean;
  autoplayVideos: boolean;
};

export function Settings() {
  // The three values live in one state object. Every toggle starts off.
  const [values, setValues] = useState<Values>({
    notifications: false,
    darkMode: false,
    autoplayVideos: false,
  });

  // Returns the handler for one key: it replaces that value and keeps the
  // other two.
  const set = (key: keyof Values) => (value: boolean) =>
    setValues((current) => ({ ...current, [key]: value }));

  return (
    <View style={styles.list}>
      <Toggle label="Notifications" value={values.notifications} onValueChange={set('notifications')} />
      <Toggle label="Dark mode" value={values.darkMode} onValueChange={set('darkMode')} />
      <Toggle label="Autoplay videos" value={values.autoplayVideos} onValueChange={set('autoplayVideos')} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8 },
});
