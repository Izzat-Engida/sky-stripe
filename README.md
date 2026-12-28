# Sky Strip

Take one photo of the sky each day. Sky Strip turns it into a thin stripe of color and places it beside yesterday's. After a year you have a single picture you can print.

Sky Strip is an Expo (React Native) app for Android and iPhone. It's in early development: you can take a daily photo, get a reminder, add older photos from your gallery, back up your strip and see your year, but there's no export yet.

## How it works

1. A reminder arrives at a time you choose.
2. The camera opens with a guide box, to keep roofs and wires out.
3. The sky inside the box becomes a column of 24 colors, top to bottom, and joins the strip.

- **Missed days** leave a thin gap. There are no streaks.
- **Your photos stay on your phone.** There is no account.
- **A backup is a normal ZIP file** with your photos and a `strip.json` list of colors, dates and times.

## Run the app

You need Node 22.18 or newer.

```sh
npm install
npm start
```

Then scan the QR code with a phone that has Expo Go, or press `a` to open an Android emulator.

| Command | What it does |
| --- | --- |
| `npm start` | Start the development server |
| `npm run typecheck` | Check types |
| `npm run lint` | Check code style |
| `npm test` | Test the color, date, guide box, strip, animation, reminder, import, backup and storage code |

## Project structure

| Path | What's there |
| --- | --- |
| `src/app/` | The screens: strip, day, camera, reminder, import, backup and export |
| `src/components/` | Shared interface parts |
| `src/camera/` | The guide box, and turning a photo into its stripe |
| `src/color/` | Turns photo pixels into a stripe |
| `src/backup/` | Packs the strip into one ZIP file, and reads it back |
| `src/import/` | Works out which day each gallery photo belongs to |
| `src/reminder/` | The daily reminder |
| `src/squeeze/` | The animation from photo to stripe |
| `src/storage/` | Saves each day's colors, photo, date and time on the phone, and your settings |
| `src/strip/` | The year strip and the month of photos |
| `src/theme.ts` | Colors, fonts and spacing |
| `tools/color-test/` | Tries the color code on your own photos |

## Color test

Phone cameras correct color automatically, so different skies can come out looking alike. This script shows how your photos look as stripes.

1. Put about 10 sky photos (JPG or PNG) in `tools/color-test/photos/`. Git ignores them.
2. Run:

   ```sh
   cd tools/color-test
   npm install
   npm start
   ```

3. Open `tools/color-test/out/report.png`. It shows each photo with its guide box, then the strip at three boost levels.

If the box catches a roof, move it with `npm start -- --box left,top,width,height`, in percent of the photo.

## Roadmap

- [x] Color test script
- [x] App setup: screens, fonts and colors
- [x] Storage: each day's colors, photo, date and time
- [x] Camera: guide box, one button, one retake
- [x] Strip screen: the year so far, tap a day to see its photo
- [x] Squeeze animation
- [x] Daily reminder
- [x] Import from the gallery
- [x] Backup and restore
- [ ] Export: wallpaper, square post and poster

Later: a home screen widget, an Ethiopian calendar view, and strips from two cities side by side.
