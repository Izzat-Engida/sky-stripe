import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Canvas, FilterMode, Image, useTypeface } from '@shopify/react-native-skia';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { useLocalSearchParams } from 'expo-router';
import { shareAsync } from 'expo-sharing';
import { useMemo, useState } from 'react';
import {
  Dimensions,
  Linking,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { boostStripe } from '@/color/stripe';
import { Button } from '@/components/button';
import { ScreenTitle } from '@/components/screen-title';
import { PencilLoop } from '@/components/pencil-loop';
import { Toggle } from '@/components/toggle';
import { dateText, parseKey } from '@/dates';
import type { PrintKind } from '@/export/prints';
import { renderPrint } from '@/export/render';
import { useYear } from '@/storage/use-year';
import { spanImage } from '@/strip/images';
import { count } from '@/text';
import { colors, column, headingScale, pressed, space, type } from '@/theme';
import { useToday } from '@/use-today';

const NAMES: Record<PrintKind, { title: string; note: string; save: string }> = {
  poster: { title: 'Poster', note: 'A3, 297 by 420 mm', save: 'Save poster' },
  wallpaper: { title: 'Wallpaper', note: 'Fits this phone', save: 'Save wallpaper' },
  square: { title: 'Square post', note: '1080 pixels', save: 'Save square post' },
};

/** How much stronger the brighter colors are. */
const BOOST = 1.25;

const PREVIEW_ROWS = 192;
const CRISP = { filter: FilterMode.Nearest };

/** Lets the button show that it's working before the drawing holds everything up. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

export default function ExportScreen() {
  const insets = useSafeAreaInsets();
  const { width: window } = useWindowDimensions();
  const params = useLocalSearchParams<{ year?: string }>();
  const thisYear = parseKey(useToday()).year;
  const year = Number(params.year) || thisYear;
  const { days } = useYear(year);
  const typeface = useTypeface(Newsreader_400Regular);

  const [kind, setKind] = useState<PrintKind>('poster');
  const [bright, setBright] = useState(false);
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const shown = useMemo(
    () => (days ?? []).map(({ day, stripe }) => ({ day, stripe: bright ? boostStripe(stripe, BOOST) : stripe })),
    [days, bright],
  );
  const image = useMemo(() => (shown.length > 0 ? spanImage(shown, PREVIEW_ROWS) : null), [shown]);

  const screen = Dimensions.get('screen');
  const pixels = {
    width: PixelRatio.getPixelSizeForLayoutSize(screen.width),
    height: PixelRatio.getPixelSizeForLayoutSize(screen.height),
  };

  // The poster takes two thirds of the width, the others the rest.
  const room = Math.min(window, 480) - space.md * 2 - space.lg;
  const posterWidth = Math.round(room * 0.665);
  const smallWidth = room - posterWidth;

  function pick(next: PrintKind) {
    setKind(next);
    setMessage(null);
  }

  async function run(action: 'save' | 'share') {
    setBusy(action);
    setMessage(null);
    setBlocked(false);
    try {
      if (action === 'save') {
        // Only asks to add pictures, not to see the ones already there.
        const permission = await requestPermissionsAsync(true);
        if (!permission.granted) {
          setMessage('Sky Strip isn’t allowed to save to your photos.');
          setBlocked(!permission.canAskAgain);
          setBusy(null);
          return;
        }
      }
      await nextFrame();
      const file = await renderPrint(kind, shown, pixels, typeface);
      if (action === 'save') {
        await Asset.create(file.uri);
        setMessage(`${NAMES[kind].title} saved to your photos`);
      } else {
        await shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: NAMES[kind].title });
      }
    } catch (error) {
      console.error('Could not export the print', error);
      setMessage('That didn’t work. Check that your phone has free space, then try again.');
    }
    setBusy(null);
  }

  const strip = (width: number, height: number) => (
    <Canvas style={{ width, height }}>
      <Image image={image} x={0} y={0} width={width} height={height} fit="fill" sampling={CRISP} />
    </Canvas>
  );

  const item = (of: PrintKind, width: number, picture: React.ReactNode) => (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: kind === of, disabled: busy !== null }}
      accessibilityLabel={`${NAMES[of].title}, ${NAMES[of].note}`}
      disabled={busy !== null}
      onPress={() => pick(of)}
      style={({ pressed: down }) => [{ width }, down && pressed]}
    >
      <View>
        {picture}
        {kind === of ? <PencilLoop /> : null}
      </View>
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={headingScale}
        numberOfLines={1}
        style={[styles.label, styles.name]}
      >
        {NAMES[of].title}
      </Text>
      <Text style={styles.hint}>{NAMES[of].note}</Text>
    </Pressable>
  );

  // The same proportions as the real poster.
  const margin = posterWidth * (294 / 3508);
  const inside = posterWidth - margin * 2;

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.md }]}>
      <ScreenTitle>Prints</ScreenTitle>

      {image && shown.length > 0 ? (
        <>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
            <Text style={styles.hint}>
              {shown.length === 1
                ? dateText(shown[0].day)
                : `${count(shown.length, 'day')}, ${dateText(shown[0].day)} to ${dateText(shown[shown.length - 1].day)}`}
            </Text>
            <View accessibilityRole="radiogroup" style={styles.prints}>
              {item(
                'poster',
                posterWidth,
                <View style={[styles.poster, { height: posterWidth * (4961 / 3508), padding: margin }]}>
                  {strip(inside, inside * (4047 / 2920))}
                  <Text allowFontScaling={false} style={[styles.posterYear, { left: margin, bottom: margin * 0.7 }]}>
                    {year}
                  </Text>
                </View>,
              )}
              <View style={styles.side}>
                {item(
                  'wallpaper',
                  smallWidth,
                  <View style={[styles.full, styles.phone]}>
                    {strip(smallWidth, smallWidth * (screen.height / screen.width))}
                  </View>,
                )}
                {item('square', smallWidth, <View style={styles.full}>{strip(smallWidth, smallWidth)}</View>)}
              </View>
            </View>
            <Toggle
              label="Brighter colors"
              disabled={busy !== null}
              value={bright}
              onChange={(on) => {
                setBright(on);
                setMessage(null);
              }}
            />
          </ScrollView>

          <View style={styles.footer}>
            {message ? (
              <Text accessibilityLiveRegion="polite" style={styles.hint}>
                {message}
              </Text>
            ) : null}
            {blocked ? <Button quiet label="Open settings" onPress={() => void Linking.openSettings()} /> : null}
            <View style={styles.buttons}>
              <Button
                quiet
                label="Share"
                busy={busy === 'share'}
                disabled={busy === 'save'}
                onPress={() => run('share')}
              />
              <Button
                label={NAMES[kind].save}
                busy={busy === 'save'}
                disabled={busy === 'share'}
                onPress={() => run('save')}
                style={styles.grow}
              />
            </View>
          </View>
        </>
      ) : days === null ? null : (
        <View style={styles.empty}>
          <Text style={styles.label}>Nothing to print yet</Text>
          <Text style={[styles.hint, styles.center]}>Prints appear here once your strip has photos</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  scroll: { flex: 1 },
  body: { ...column, paddingHorizontal: space.md, paddingBottom: space.md, gap: space.lg },
  label: { ...type.label, color: colors.ink },
  hint: { ...type.body, color: colors.inkSoft },
  center: { textAlign: 'center' },
  grow: { flex: 1 },

  prints: { flexDirection: 'row', gap: space.lg },
  side: { gap: space.lg },
  name: { paddingTop: 12 },
  poster: { backgroundColor: colors.white, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lightSoft },
  posterYear: { position: 'absolute', fontFamily: type.title.fontFamily, fontSize: 9, color: colors.ink },
  // The same paper that shows through on days without a photo.
  full: { backgroundColor: colors.paper, overflow: 'hidden' },
  phone: { borderRadius: 14 },

  footer: { ...column, paddingTop: space.sm, paddingHorizontal: space.md, gap: 12 },
  buttons: { flexDirection: 'row', gap: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, padding: space.lg },
});
