import { Platform } from "react-native";

export type Scheme = "light" | "dark";
export type ThemeMode = "system" | "light" | "dark";

export type Palette = {
  bg: string;
  bgTop: string;
  surface: string;
  surfaceAlt: string;
  surfaceInk: string;
  ink: string;
  sub: string;
  faint: string;
  line: string;
  lineStrong: string;
  brand: string;
  brandDeep: string;
  brandSoft: string;
  brandGhost: string;
  onBrand: string;
  navy: string;
  navySoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  gold: string;
  goldSoft: string;
  tabInactive: string;
  overlay: string;
  skeleton: string;
};

export const lightColors: Palette = {
  bg: "#F3F6FB",
  bgTop: "#E9F1FF",
  surface: "#FFFFFF",
  surfaceAlt: "#F7F9FD",
  surfaceInk: "#0B1524",
  ink: "#0B1524",
  sub: "#5B6B81",
  faint: "#8C9AAE",
  line: "#E7ECF4",
  lineStrong: "#D7E0EE",
  brand: "#2E8BFF",
  brandDeep: "#0F62D6",
  brandSoft: "#EAF2FF",
  brandGhost: "rgba(46,139,255,0.10)",
  onBrand: "#FFFFFF",
  navy: "#0B1A2E",
  navySoft: "#E8EEF8",
  danger: "#E5484D",
  dangerSoft: "#FDECEC",
  success: "#0F9F6E",
  successSoft: "#E7F7F1",
  warning: "#B7791F",
  gold: "#B98A3E",
  goldSoft: "#FBF3E4",
  tabInactive: "#94A1B3",
  overlay: "rgba(9,17,30,0.42)",
  skeleton: "#E9EEF6"
};

export const darkColors: Palette = {
  bg: "#060A11",
  bgTop: "#0B1626",
  surface: "#0D141F",
  surfaceAlt: "#121B28",
  surfaceInk: "#F4F8FE",
  ink: "#F4F8FE",
  sub: "#9AABC2",
  faint: "#6C7E96",
  line: "#1A2433",
  lineStrong: "#28364A",
  brand: "#4D9CFF",
  brandDeep: "#8CBEFF",
  brandSoft: "#10243E",
  brandGhost: "rgba(77,156,255,0.12)",
  onBrand: "#04101F",
  navy: "#EAF2FF",
  navySoft: "#172232",
  danger: "#FF6B6E",
  dangerSoft: "#33191C",
  success: "#3AD6A2",
  successSoft: "#102A23",
  warning: "#E2B25F",
  gold: "#E8BE79",
  goldSoft: "#2A2113",
  tabInactive: "#66788F",
  overlay: "rgba(0,0,0,0.55)",
  skeleton: "#16202E"
};

export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 26, pill: 999 };

export const brandGradient = ["#2E8BFF", "#0F62D6"] as const;
export const navyGradient = ["#0B1A2E", "#123C72"] as const;

export function paletteOf(scheme: Scheme): Palette {
  return scheme === "dark" ? darkColors : lightColors;
}

export function shadowStyle(scheme: Scheme, level: 1 | 2 | 3 = 1) {
  if (Platform.OS === "android") {
    return { elevation: level === 1 ? 2 : level === 2 ? 6 : 12 };
  }
  const opacity = scheme === "dark" ? 0.45 : level === 1 ? 0.05 : level === 2 ? 0.08 : 0.12;
  return {
    shadowColor: "#081426",
    shadowOpacity: opacity,
    shadowRadius: level === 1 ? 10 : level === 2 ? 18 : 28,
    shadowOffset: { width: 0, height: level === 1 ? 3 : level === 2 ? 8 : 14 }
  };
}

export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
}

export function mix(a: string, b: string, ratio: number): string {
  const parse = (hex: string) => {
    const h = hex.replace("#", "");
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const c = (x: number, y: number) => Math.round(x * (1 - ratio) + y * ratio).toString(16).padStart(2, "0");
  return "#" + c(r1, r2) + c(g1, g2) + c(b1, b2);
}
