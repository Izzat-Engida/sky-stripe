import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/close-button';
import { StripeView } from '@/components/stripe-view';
import { MONTHS, parseKey, weekday } from '@/dates';
import { clockTime } from '@/storage/day';
import { photoUri } from '@/storage/photos';
import { useYear } from '@/storage/use-year';
import { colors, headingScale, space, type } from '@/theme';

const STRIPE = 28;
const GAP = 2;

/** One day's photo beside the stripe it became. */
export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { day: key } = useLocalSearchParams<{ day: string }>();
  const { year, month, date } = parseKey(key);
  const { days } = useYear(year);
  const day = days?.find((each) => each.day === key);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.heading}>
          {MONTHS[month]} {date}
        </Text>
        <CloseButton label="Close photo" color={colors.light} />
      </View>
      {day ? (
        <>
          <View style={[styles.picture, { height: (width - STRIPE - GAP) / 0.75 }]}>
            <Image
              source={photoUri(day.photo)}
              contentFit="contain"
              style={styles.photo}
              accessibilityLabel={`The sky on ${date} ${MONTHS[month]}`}
            />
            <StripeView stripe={day.stripe} style={styles.stripe} />
          </View>
          <Text style={styles.detail}>
            {weekday(key)}, {clockTime(day)}
          </Text>
        </>
      ) : days ? (
        <Text style={styles.detail}>There’s no photo for this day</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.darkroom },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingLeft: space.md,
    paddingRight: space.xs,
  },
  heading: { ...type.heading, color: colors.light },
  picture: { flexDirection: 'row', flexShrink: 1, gap: GAP },
  photo: { flex: 1 },
  stripe: { width: STRIPE },
  detail: { ...type.body, color: colors.lightSoft, padding: space.md },
});
