/** Kailash brand: indigo for the mountain, saffron for the one thing to press, gold for ratings. */
export const color = {
  indigo: '#1B2A6B',
  royal: '#2B3F9E',
  night: '#101A47',
  saffron: '#C2410C',
  sunrise: '#F57C00',
  gold: '#D4A72C',
  green: '#15803D',
  red: '#C5221F',
  amber: '#9A3412',
  paper: '#F6F7FB',
  white: '#FFFFFF',
  ink: '#1A1D2E',
  slate: '#5B6275',
  line: '#E3E6EF',
  indigoTint: '#E8EBF8',
  saffronTint: '#FFF1E6',
  greenTint: '#E7F5EC',
  redTint: '#FDECEA',
  greyTint: '#EFF1F5',
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radius = { s: 8, m: 12, l: 16, xl: 24, full: 999 } as const;

export const font = {
  display: 'Poppins_600SemiBold',
  displayBold: 'Poppins_700Bold',
  body: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  strong: 'Poppins_600SemiBold',
} as const;

export const shadow = {
  boxShadow: '0px 1px 2px rgba(27,42,107,0.05), 0px 6px 16px rgba(27,42,107,0.07)',
} as const;

export type Tone = 'neutral' | 'info' | 'good' | 'warn' | 'bad';
export const tones: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: color.greyTint, fg: color.slate },
  info: { bg: color.indigoTint, fg: color.royal },
  good: { bg: color.greenTint, fg: color.green },
  warn: { bg: color.saffronTint, fg: color.amber },
  bad: { bg: color.redTint, fg: color.red },
};
