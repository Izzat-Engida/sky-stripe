import { StyleSheet, Switch, Text, View } from 'react-native';

import { colors, space, type } from '@/theme';

type Props = { label: string; value: boolean; onChange: (on: boolean) => void; disabled?: boolean };

/** A label with a switch at the end of the row. */
export function Toggle({ label, value, onChange, disabled = false }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.control, true: colors.ink }}
        ios_backgroundColor={colors.control}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md },
  label: { ...type.label, flex: 1, color: colors.ink },
});
