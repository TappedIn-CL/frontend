export const colors = {
  labelSecondary: 'rgba(60, 60, 67, 0.6)',
  iconDefaultSecondary: '#757575',
  buttonSecondaryBg: '#757575',
  buttonSecondaryText: '#FFFFFF',
  textPrimary: '#000000',
  textSecondary: '#374151',
  textMuted: '#4b5563',
  surfaceBg: '#FFFFFF',
  // warm fills — replaces all grey/stone fills on profile
  profileHeroBg: '#ffeede',
  tabActivePillBg: '#f6c89a',
  interestPillBg: '#fff3ec',
  interestPillText: '#9b6535',
  warmFill: '#fff3ec',        // lightest warm bg (replaces stone-50 / stone-100)
  warmFillStrong: '#ffe8d4',  // slightly deeper (replaces stone-200)
  warmBorder: '#f6c89a',      // replaces stone-200 / stone-300 borders
  warmInputBg: '#fff8f4',     // input field background
  calendarEventDot: '#f6ad23',
  calendarToday: '#ffeede',
} as const;

export const textStyles = {
  pageHeading: 'font-bold text-[28px] leading-tight text-black font-sans',
  sectionHeading: 'font-bold text-[18.2px] leading-tight text-black font-sans',
  cardHeading: 'font-bold text-[21px] leading-[22px] text-black font-sans',
  cardSubHeading: 'font-normal text-[15px] leading-none text-black font-sans',
  cardRating: 'font-normal text-[13px] leading-none text-black font-sans',
  pillButton: 'font-semibold text-[15.4px] leading-normal font-sans',
} as const;

export const radii = {
  pill: '70px',
} as const;
