export function fullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
}

export function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return "";
  const diff = Date.now() - d;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return min + " 分钟前";
  const hour = Math.floor(min / 60);
  if (hour < 24) return hour + " 小时前";
  const day = Math.floor(hour / 24);
  if (day < 7) return day + " 天前";
  return fullDate(iso);
}

export function shortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return d.getMonth() + 1 + "-" + d.getDate() + " " + hh + ":" + mm;
}

export function clock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

export function compact(n: number): string {
  if (n >= 10000) {
    const v = n / 10000;
    return (v >= 10 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, "")) + "万";
  }
  if (n >= 1000) return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return String(n);
}

export function money(n: number): string {
  return "¥" + (Number.isInteger(n) ? n.toString() : n.toFixed(2));
}

export function joinedDays(iso: string): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 1;
  return Math.max(1, Math.floor((Date.now() - t) / 86400000));
}

export function maskUid(uid: string): string {
  return uid;
}

export function initial(name: string): string {
  return name.trim().slice(0, 1).toUpperCase();
}

export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}
