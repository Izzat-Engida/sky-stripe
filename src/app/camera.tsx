import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GuideFrame } from '@/camera/guide-frame';
import { GUIDE } from '@/camera/guide';
import { processShot, type ProcessedShot } from '@/camera/process-photo';
import { CloseButton } from '@/components/close-button';
import { StripeView } from '@/components/stripe-view';
import { MONTHS, parseKey } from '@/dates';
import { refreshReminders } from '@/reminder/schedule';
import { useSqueeze } from '@/squeeze/squeeze';
import { momentOf } from '@/storage/day';
import { recordDay } from '@/storage/days';
import { photos, photoUri } from '@/storage/photos';
import { useYear } from '@/storage/use-year';
import { colors, headingScale, pressed, space, touch, type } from '@/theme';
import { useToday } from '@/use-today';

/** Space for the header and buttons around the camera view. */
const HEADER = 64;
const CONTROLS = 88;

type Shot = ProcessedShot & { takenAt: Date };

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const router = useRouter();
  const db = useSQLiteContext();
  const squeeze = useSqueeze();
  const [permission, requestPermission, refreshPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);

  const today = useToday();
  const { year, month, date } = parseKey(today);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [retaken, setRetaken] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Two lines of text, which grow with the phone's text size.
  const hintHeight = space.md + 2 * type.body.lineHeight * screen.fontScale;
  // 3:4, the same shape as the photo, and narrower than the screen on short phones.
  const room = screen.height - insets.top - insets.bottom - space.md - HEADER - hintHeight - CONTROLS;
  const width = Math.min(screen.width, room * 0.75);
  const view = { width, height: width / 0.75 };

  // Camera access may have been turned on in Settings while the app was away.
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshPermission();
    });
    return () => listener.remove();
  }, [refreshPermission]);

  const { days } = useYear(year);
  const latest = days?.at(-1);
  const replacing = latest?.day === today;

  async function takePhoto() {
    if (!camera.current) return;
    setBusy(true);
    setProblem(null);
    try {
      const takenAt = new Date();
      const picture = await camera.current.takePictureAsync();
      setShot({ ...(await processShot(picture.uri, view)), takenAt });
      setReady(false);
    } catch (error) {
      console.error('Could not take the photo', error);
      setProblem('That photo didn’t work. Try again.');
    }
    setBusy(false);
  }

  function retake() {
    setShot(null);
    setRetaken(true);
    setProblem(null);
  }

  async function keep(kept: Shot) {
    setBusy(true);
    setProblem(null);
    try {
      const { day, stripe } = await recordDay(db, photos, {
        photoUri: kept.uri,
        stripe: kept.stripe,
        ...momentOf(kept.takenAt),
      });
      // Today's reminder isn't needed any more.
      void refreshReminders(db);
      squeeze({
        sky: kept.sky,
        from: {
          x: (screen.width - view.width) / 2 + GUIDE.left * view.width,
          y: insets.top + HEADER + GUIDE.top * view.height,
          width: GUIDE.width * view.width,
          height: GUIDE.height * view.height,
        },
        day,
        stripe,
        days: days ?? [],
        onCovered: () => (router.canGoBack() ? router.back() : router.replace('/')),
      });
    } catch (error) {
      console.error('Could not save the photo', error);
      setProblem('Your photo wasn’t saved. Check that your phone has free space, then try again.');
      setBusy(false);
    }
  }

  const hint = shot
    ? replacing
      ? 'Keeping this replaces today’s earlier photo'
      : 'These colors become today’s stripe'
    : 'Fill the frame with sky, leave the roofs out';

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + space.md }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={headingScale} style={styles.heading}>
          {MONTHS[month]} {date}
        </Text>
        <CloseButton label="Close camera" color={colors.light} />
      </View>

      {permission === null ? null : !permission.granted ? (
        <View style={styles.ask}>
          <Text style={styles.askTitle}>Sky Strip needs your camera</Text>
          <Text style={styles.message}>It takes one photo of the sky a day. Photos stay on this phone.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={permission.canAskAgain ? requestPermission : () => Linking.openSettings()}
            style={({ pressed: down }) => [styles.askButton, down && pressed]}
          >
            <Text style={styles.askButtonText}>{permission.canAskAgain ? 'Allow camera' : 'Open settings'}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={[styles.view, view]}>
            {shot ? (
              <Image source={shot.uri} style={StyleSheet.absoluteFill} accessibilityLabel="Your photo" />
            ) : (
              <CameraView
                ref={camera}
                style={StyleSheet.absoluteFill}
                facing="back"
                ratio="4:3"
                animateShutter={false}
                onCameraReady={() => setReady(true)}
                onMountError={() => setProblem('The camera didn’t start. Close this screen and open it again.')}
              />
            )}
            <GuideFrame />
            {shot ? <StripeView stripe={shot.stripe} style={styles.stripe} /> : null}
          </View>

          <Text accessibilityLiveRegion="polite" style={[styles.message, styles.hint, { minHeight: hintHeight }]}>
            {problem ?? hint}
          </Text>

          <View style={styles.controls}>
            <View style={styles.side}>
              {shot && !retaken ? (
                <Pressable accessibilityRole="button" disabled={busy} onPress={retake} style={({ pressed: down }) => [styles.textButton, down && pressed]}>
                  <Text style={styles.textButtonLabel}>Retake</Text>
                </Pressable>
              ) : !shot && latest ? (
                <Image
                  source={photoUri(latest.photo)}
                  style={styles.latest}
                  accessibilityLabel={replacing ? 'Today’s photo so far' : 'Your last photo'}
                />
              ) : null}
            </View>
            {shot ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => keep(shot)}
                style={({ pressed }) => [styles.keep, (pressed || busy) && styles.dim]}
              >
                <Text style={styles.keepLabel}>Keep</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Take photo"
                disabled={!ready || busy}
                onPress={takePhoto}
                style={({ pressed }) => [styles.shutter, (pressed || !ready) && styles.dim]}
              >
                <View style={styles.shutterFill}>
                  {busy ? <ActivityIndicator color={colors.darkroom} /> : null}
                </View>
              </Pressable>
            )}
            <View style={styles.side} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.darkroom },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: HEADER,
    paddingLeft: space.md,
    paddingRight: space.xs,
  },
  heading: { ...type.heading, color: colors.light },
  message: { ...type.body, color: colors.lightSoft, textAlign: 'center' },

  view: { alignSelf: 'center', overflow: 'hidden' },
  stripe: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 28 },
  hint: { paddingHorizontal: space.md, paddingTop: space.md },

  controls: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md },
  side: { flex: 1, alignItems: 'flex-start' },
  latest: { width: 42, height: 56 },
  shutter: {
    width: 72,
    height: 72,
    padding: 4,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: colors.light,
  },
  shutterFill: { flex: 1, borderRadius: 30, backgroundColor: colors.light, justifyContent: 'center' },
  keep: {
    minWidth: 120,
    height: 72,
    borderRadius: 4,
    backgroundColor: colors.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepLabel: { ...type.label, color: colors.ink },
  dim: { opacity: 0.6 },
  textButton: { minHeight: touch, minWidth: touch, justifyContent: 'center' },
  textButtonLabel: { ...type.label, color: colors.light },

  ask: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.xl },
  askTitle: { ...type.label, color: colors.light, textAlign: 'center' },
  askButton: {
    marginTop: space.md,
    minHeight: touch,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: colors.light,
  },
  askButtonText: { ...type.label, color: colors.ink },
});
