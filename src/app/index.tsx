import { Camera, Share } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconLink } from '@/components/icon-link';
import { useYear } from '@/storage/use-year';
import { colors, space, type } from '@/theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const COLUMNS = 7;

export default function StripScreen() {
  const insets = useSafeAreaInsets();
  const today = new Date();
  const year = today.getFullYear();
  const days = useYear(year);
  const dayCount = new Date(year, today.getMonth() + 1, 0).getDate();
  const weeks = Array.from({ length: Math.ceil(dayCount / COLUMNS) }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, column) => row * COLUMNS + column + 1),
  );

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + space.md }]}>
      <View style={[styles.year, { height: insets.top + 72 }]} />

      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {MONTHS[today.getMonth()]}
        </Text>
        <IconLink href="/export" label="Export" icon={Share} />
      </View>

      <View style={styles.sheet}>
        {weeks.map((week) => (
          <View key={week[0]} style={styles.week}>
            {week.map((day) => (
              <View key={day} style={styles.day}>
                {day <= dayCount ? (
                  <>
                    <View style={styles.frame} />
                    <Text style={styles.number}>{day}</Text>
                  </>
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.footerText}>
          {days === null ? null : days.length === 0 ? (
            <>
              <Text style={styles.label}>No photos yet</Text>
              <Text style={styles.hint}>Your first sky starts the strip</Text>
            </>
          ) : (
            <Text style={styles.label}>
              {days.length} {days.length === 1 ? 'sky' : 'skies'} in {year}
            </Text>
          )}
        </View>
        <IconLink href="/camera" label="Take today's photo" icon={Camera} filled />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  year: { backgroundColor: colors.empty },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.md,
  },
  title: { ...type.title, color: colors.ink },
  sheet: { paddingHorizontal: space.md, gap: 6 },
  week: { flexDirection: 'row', gap: 5 },
  day: { flex: 1 },
  frame: { aspectRatio: 3 / 4, backgroundColor: colors.empty },
  number: { ...type.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  footer: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
  },
  footerText: { flex: 1 },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },
});
