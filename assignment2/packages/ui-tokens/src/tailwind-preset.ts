export const queinbTailwindColors = {
  saffron: "var(--queinb-accent-saffron)",
  turquoise: "var(--queinb-accent-turquoise)",
  lapis: "var(--queinb-accent-lapis)",
  maroon: "var(--queinb-accent-maroon)",
  "honey-hover": "var(--queinb-border-honey-hover)",

  primary: {
    DEFAULT: "var(--md-sys-color-primary)",
    on: "var(--md-sys-color-on-primary)",
    container: "var(--md-sys-color-primary-container)",
    "on-container": "var(--md-sys-color-on-primary-container)",
  },
  secondary: {
    DEFAULT: "var(--md-sys-color-secondary)",
    on: "var(--md-sys-color-on-secondary)",
    container: "var(--md-sys-color-secondary-container)",
    "on-container": "var(--md-sys-color-on-secondary-container)",
  },
  tertiary: {
    DEFAULT: "var(--md-sys-color-tertiary)",
    on: "var(--md-sys-color-on-tertiary)",
    container: "var(--md-sys-color-tertiary-container)",
    "on-container": "var(--md-sys-color-on-tertiary-container)",
  },
  error: {
    DEFAULT: "var(--md-sys-color-error)",
    on: "var(--md-sys-color-on-error)",
    container: "var(--md-sys-color-error-container)",
    "on-container": "var(--md-sys-color-on-error-container)",
  },
  surface: {
    DEFAULT: "var(--md-sys-color-surface)",
    lowest: "var(--md-sys-color-surface-container-lowest)",
    low: "var(--md-sys-color-surface-container-low)",
    container: "var(--md-sys-color-surface-container)",
    high: "var(--md-sys-color-surface-container-high)",
    on: "var(--md-sys-color-on-surface)",
    variant: "var(--md-sys-color-on-surface-variant)",
  },
  outline: {
    DEFAULT: "var(--md-sys-color-outline)",
    variant: "var(--md-sys-color-outline-variant)",
  },
} as const;

export const queinbTailwindPreset = {
  darkMode: "class" as const,
  theme: {
    extend: {
      colors: queinbTailwindColors,
      fontFamily: {
        sans: ["'Inter'", "'Roboto'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
        serif: ["'Newsreader'", "'Georgia'", "serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        xs: "4px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        pill: "9999px",
      },
      boxShadow: {
        "m3-1": "0 2px 10px rgba(30, 26, 22, 0.06)",
        "m3-2": "0 6px 18px rgba(30, 26, 22, 0.09)",
        "m3-3": "0 12px 32px rgba(30, 26, 22, 0.14)",
      },
    },
  },
};
