import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PencilLoop } from '@/components/pencil-loop';
import { daysInMonth, keyOf, MONTHS, type Month } from '@/dates';
import type { Day } from '@/storage/day';
import { photoUri } from '@/storage/photos';
import { colors, pressed, space, type } from '@/theme';

const COLUMNS = 7;

type Props = {
  shown: Month;
  days: Day[];
  today: string;
  selected: string | null;
  onSelect: (day: string) => void;
  onTakePhoto: () => void;
};

/** A month of small photos, seven to a row, like a contact sheet. */
export function MonthSheet({ shown, days, today, selected, onSelect, onTakePhoto }: Props) {
  const byDay = new Map(days.map((day) => [day.day, day]));
  const count = daysInMonth(shown);
  const rows = Array.from({ length: Math.ceil(count / COLUMNS) }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, column) => row * COLUMNS + column + 1),
  );

  return (
    <View style={styles.sheet}>
      {rows.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((date) => {
            if (date > count) return <View key={date} style={styles.day} />;
            const key = keyOf(shown.year, shown.month, date);
            const photo = byDay.get(key)?.photo;
            const isToday = key === today;
            const name = `${date} ${MONTHS[shown.month]}`;
            return (
              <Pressable
                key={date}
                disabled={!photo && !isToday}
                accessibilityRole={photo || isToday ? 'button' : 'text'}
                accessibilityLabel={photo ? name : isToday ? `${name}, take today’s photo` : `${name}, no photo`}
                accessibilityState={{ selected: key === selected }}
                onPress={() => (photo ? onSelect(key) : onTakePhoto())}
                style={({ pressed: down }) => [styles.day, key === selected && styles.above, down && pressed]}
              >
                <View>
                  {photo ? (
                    <Image source={photoUri(photo)} recyclingKey={photo} style={styles.frame} />
                  ) : (
                    <View style={[styles.frame, isToday && styles.waiting]} />
                  )}
                  {key === selected ? <PencilLoop /> : null}
                </View>
                <Text style={[styles.number, isToday && styles.numberToday]}>{date}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.md, gap: 6 },
  row: { flexDirection: 'row', gap: 5 },
  day: { flex: 1 },
  above: { zIndex: 1 },
  frame: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.empty },
  waiting: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.ink },
  number: { ...type.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  numberToday: { color: colors.ink, fontFamily: type.label.fontFamily },
});
