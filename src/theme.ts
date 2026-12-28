/** The contact sheet design: photo paper, black ink, one red pencil. */

export const colors = {
  paper: '#f6f6f4',
  white: '#fff', // print paper, and text on ink
  empty: '#e4e5e3', // a day without a photo
  control: '#85877f', // the edge of a control that's off; 3:1 on paper
  ink: '#191a19',
  inkSoft: '#55574f',
  pencil: '#d3231f', // marks what's chosen, nothing else
  darkroom: '#0c0c0b', // camera background
  light: '#f3f3f0',
  lightSoft: '#c9cac5',
} as const;

/** Weights are separate font files, so never set fontWeight with these. */
export const fonts = {
  heading: 'Newsreader_400Regular',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
} as const;

export const type = {
  title: { fontFamily: fonts.heading, fontSize: 40, lineHeight: 48, letterSpacing: -0.4 },
  heading: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 40 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/**
 * Headings are large already, so they grow less with the phone's text size.
 * Smaller text follows it all the way.
 */
export const headingScale = 1.3;

/** How things look while a finger is on them. */
export const pressed = { opacity: 0.6 } as const;

/** How controls look when they can't be used. */
export const off = { opacity: 0.38 } as const;

/** Keeps text and photos a readable width on tablets. */
export const column = { width: '100%', maxWidth: 600, alignSelf: 'center' } as const;

/** Smallest comfortable touch target. */
export const touch = 48;
