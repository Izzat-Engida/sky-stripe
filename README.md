# Sky Strip

One sky photo a day becomes a stripe. A year of them becomes a single picture you can print.

## Build order

One commit per step.

- [ ] 1. Color test: turn 10 sky photos into stripes
- [ ] 2. App setup: Expo project with the design's fonts and colors
- [ ] 3. Storage: each day's 24 colors, photo, date and time
- [ ] 4. Camera: guide box, one button, one retake
- [ ] 5. Strip screen: the year so far, tap a day, gaps for missed days
- [ ] 6. Squeeze animation
- [ ] 7. Daily reminder
- [ ] 8. Gallery import
- [ ] 9. Backup and restore
- [ ] 10. Export: wallpaper, square post and poster

## Design

Contact sheet: a month of small photos with the chosen day circled in red pencil, and the whole year as a strip across the top. Newsreader for headings, Instrument Sans for everything else.

## Color test

Needs Node 22.18 or newer.

1. Put about 10 sky photos (JPG or PNG) in `tools/color-test/photos/`. Git ignores them.
2. Run:

   ```sh
   cd tools/color-test
   npm install
   npm start
   ```

3. Open `out/report.png`. It shows each photo with its guide box, then the strip at three boost levels.

If the box catches a roof, move it with `npm start -- --box left,top,width,height`, in percent of the photo.
`npm test` checks the color code in `src/color/stripe.ts`, which the app will share.
