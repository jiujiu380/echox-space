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
  bg: "#F1F1EC",
  bgTop: "#E8E8E2",
  surface: "#FFFFFF",
  surfaceAlt: "#F7F7F3",
  surfaceInk: "#0A1018",
  ink: "#0A1018",
  sub: "#53606D",
  faint: "#85909B",
  line: "#D8DCD8",
  lineStrong: "#BCC3BF",
  brand: "#2E8BFF",
  brandDeep: "#0B5BD3",
  brandSoft: "#E8F1FF",
  brandGhost: "rgba(46,139,255,0.14)",
  onBrand: "#FFFFFF",
  navy: "#0A1624",
  navySoft: "#E6E9E4",
  danger: "#D83A3A",
  dangerSoft: "#FBE9E9",
  success: "#0C8A5F",
  successSoft: "#E3F4EC",
  warning: "#A56A17",
  gold: "#9C7434",
  goldSoft: "#F5EEDF",
  tabInactive: "#8A949E",
  overlay: "rgba(6,12,18,0.55)",
  skeleton: "#E4E6E1"
};

export const darkColors: Palette = {
  bg: "#07090C",
  bgTop: "#0B0E12",
  surface: "#0E1216",
  surfaceAlt: "#14181D",
  surfaceInk: "#F4F6F8",
  ink: "#F4F6F8",
  sub: "#A0AAB5",
  faint: "#6E7883",
  line: "#252B33",
  lineStrong: "#3A424C",
  brand: "#4D9CFF",
  brandDeep: "#8CBEFF",
  brandSoft: "#0D2036",
  brandGhost: "rgba(77,156,255,0.18)",
  onBrand: "#04101F",
  navy: "#EAF2FF",
  navySoft: "#1A1F25",
  danger: "#FF6B6E",
  dangerSoft: "#33191C",
  success: "#3AD6A2",
  successSoft: "#102A23",
  warning: "#E2B25F",
  gold: "#D9B57B",
  goldSoft: "#241E14",
  tabInactive: "#6D7883",
  overlay: "rgba(0,0,0,0.65)",
  skeleton: "#1A2027"
};

/** 全站直角设计：所有容器、按钮、输入框都不使用圆角 */
export const radius = { xs: 0, sm: 0, md: 0, lg: 0, xl: 0, pill: 0 };

export const brandGradient = ["#2E8BFF", "#0B5BD3"] as const;
export const navyGradient = ["#0A1624", "#123C72"] as const;

export const mono = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }) as string;

export function paletteOf(scheme: Scheme): Palette {
  return scheme === "dark" ? darkColors : lightColors;
}

export function shadowStyle(_scheme: Scheme, _level: 1 | 2 | 3 = 1) {
  return {};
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
