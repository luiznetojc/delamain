export const colors = {
  primary: 'cyan',
  secondary: 'magenta',
  success: 'greenBright',
  error: 'redBright',
  warning: 'yellowBright',
  info: 'blueBright',
  text: 'white',
  textMuted: 'gray',
  bgDark: 'bgBlack',
  border: 'dim',
  highlight: 'bgCyan',
};

export const theme = {
  colors,
  spinner: {
    frames: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
    interval: 80,
    color: 'cyan',
  },
  progress: {
    completeChar: '█',
    incompleteChar: '░',
    color: colors.primary,
  },
  icons: {
    success: '✓',
    error: '✗',
    warning: '⚠',
    info: 'ℹ',
    running: '►',
    pending: '○',
  },
  spacing: {
    paddingX: 2,
    paddingY: 1,
  },
};
