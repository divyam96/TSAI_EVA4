import type { Config } from "tailwindcss";
import { queinbTailwindPreset } from "@queinb/ui-tokens";

const config: Config = {
  darkMode: "class",
  presets: [queinbTailwindPreset as Config],
  content: ["./popup.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
};

export default config;
