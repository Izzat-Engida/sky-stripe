import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { GuideFrame } from '@/camera/guide-frame';
import { Button } from '@/components/button';
import { StripeView } from '@/components/stripe-view';
import { TextButton } from '@/components/text-button';
import { decodeStripe } from '@/storage/day';
import { colors, column, headingScale, space, type } from '@/theme';

/** The app's own color code made this from the box in example-sky.jpg. */
const STRIPE = decodeStripe(
  '15365e163b66173f6d184472184979194c7f1950851a56891c5b8d1b608f1c66931e6e98' +
    '1f769d207ca22983a6378aac4a94b266a1b97eadbfa4bac6c2c4cedbc7ceecd0ceefcfc4',
);

type Props = { onTakePhoto: () => void; onAddPhotos: () => void; onRestore: () => void };

/** What the strip is, shown until there's a first photo. */
export function Welcome({ onTakePhoto, onAddPhotos, onRestore }: Props) {
  const { width, height } = useWindowDimensions();
  // About what the strip, words and buttons leave over.
  const photoHeight = Math.min(360, Math.max(160, height - 480), (width - space.md * 2 - 40) / 0.75);

  return (
    <>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body} alwaysBounceVertical={false}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.title}>
          A year of sky
        </Text>
        <Text style={styles.hint}>
          Take one photo of the sky each day. The colors inside the box become a stripe like this one, and a year of
          stripes makes one picture you can print.
        </Text>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel="Example: a sunset, and the stripe of colors it became"
          style={[styles.example, { height: photoHeight }]}
        >
          <View style={{ width: photoHeight * 0.75 }}>
            <Image source={require('../../assets/images/example-sky.jpg')} style={StyleSheet.absoluteFill} />
            <GuideFrame />
          </View>
          <StripeView stripe={STRIPE} style={styles.stripe} />
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Button label="Take your first photo" onPress={onTakePhoto} />
        <View style={styles.others}>
          <TextButton label="Add old photos" onPress={onAddPhotos} />
          <TextButton label="Restore a backup" onPress={onRestore} />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  body: { ...column, paddingTop: space.md, paddingHorizontal: space.md, paddingBottom: space.md, gap: space.md },
  title: { ...type.title, color: colors.ink },
  example: { flexDirection: 'row', gap: space.xs },
  stripe: { width: 28 },
  hint: { ...type.body, color: colors.inkSoft },
  actions: { ...column, paddingTop: space.sm, paddingHorizontal: space.md, gap: space.xs },
  others: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.md },
});
