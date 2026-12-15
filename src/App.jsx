import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ListTodo,
  Archive,
  Plus,
  Trash2,
  Pencil,
  RotateCcw,
  Monitor,
  Smartphone,
  Circle,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  PartyPopper,
  Paperclip,
  Link2,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  CalendarDays,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  LogOut,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  UserRound,
  Sun,
  CloudSun,
  Moon,
  Loader2,
  Users,
  ShieldCheck,
  ShieldOff,
  MailCheck,
  BadgeCheck,
  Search,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
} from "recharts";
import { supabase } from "./supabaseClient";

/* ---------- design tokens ---------- */
// Bảng màu & phông chữ dùng chung với app "Nhật Ký Giao Dịch" để các app trông như một bộ sản phẩm
// (nền kem ấm, chữ nâu đen, viền mảnh, màu nhấn cam đất) — có cả giao diện Sáng và Tối.
// Mỗi màu là một BIẾN CSS (--c-...): đổi giao diện = đổi class "dark" trên <html>, mọi nơi dùng C.* tự đổi theo
// mà không cần render lại. Giá trị thật của từng giao diện nằm ở THEME_LIGHT / THEME_DARK bên dưới.
const THEME_LIGHT = {
  paper: "#FAF9F5", // nền trang (bg-canvas)
  card: "#FFFFFF", // nền thẻ (bg-surface)
  subtle: "#F3F1EC", // nền nhạt: hover, rãnh thanh, nhóm nút chuyển (bg-subtle)
  ink: "#1C1B18", // chữ chính
  inkSoft: "#6B6963", // chữ phụ
  inkFaint: "#9C9990", // chữ mờ / gợi ý / vô hiệu
  line: "#E7E5E0", // viền mảnh (border-hairline)
  accent: "#C96442", // màu nhấn cam đất: chữ/icon/viền màu nhấn
  accentSoft: "#F8ECE7",
  amber: "#B45309",
  amberSoft: "#FBEFDD",
  done: "#15803D", // xanh "lãi": đã hoàn thành
  doneSoft: "#E8F2EC",
  danger: "#B91C1C", // đỏ "lỗ": xoá / cảnh báo / quá hạn
  dangerSoft: "#F8E8E8",
  glass: "rgba(255,255,255,0.6)", // nền mờ của khung nét đứt
  glassBar: "rgba(250,249,245,0.95)", // nền mờ của thanh tiêu đề / thanh tab dưới
  fuseStart: "rgba(28,27,24,0.3)", // đầu thanh đếm giờ
  todayWash: "rgba(201,100,66,0.06)", // nền cột "hôm nay" trong lịch
  // Màu ĐẶC dùng làm nền có chữ trắng (nút, viên trạng thái): giữ nguyên ở cả hai giao diện để chữ trắng luôn đọc được
  fillAccent: "#C96442",
  fillAccentHover: "#B55535",
  fillTodo: "#6B6963",
  fillDone: "#15803D",
  fillDanger: "#B91C1C",
};
const THEME_DARK = {
  ...THEME_LIGHT,
  paper: "#181715",
  card: "#22211E",
  subtle: "#2A2925",
  ink: "#F2EFE9",
  inkSoft: "#A6A39B",
  inkFaint: "#7A776F",
  line: "#32302B",
  accent: "#D97757",
  accentSoft: "rgba(217,119,87,0.15)",
  amber: "#FBBF24",
  amberSoft: "rgba(251,191,36,0.14)",
  done: "#34E3A0", // sáng, bão hoà để nổi trên nền tối (như app Nhật Ký Giao Dịch)
  doneSoft: "rgba(52,227,160,0.16)",
  danger: "#FF7A85",
  dangerSoft: "rgba(255,122,133,0.16)",
  glass: "rgba(255,255,255,0.04)",
  glassBar: "rgba(24,23,21,0.95)",
  fuseStart: "rgba(242,239,233,0.3)",
  todayWash: "rgba(217,119,87,0.08)",
};
// Màu danh mục lịch: bản sáng giữ đúng mã cũ, bản tối là tông nhạt hơn để đọc được trên nền tối.
const CAT_LIGHT = { purple: "#6B5B95", blue: "#3D7EA6", slate: "#5D6D7E", magenta: "#A65DA6", green: "#4C7A57", copper: "#B4652A", amber: "#B45309" };
const CAT_DARK = { purple: "#B3A5DA", blue: "#7DB4DB", slate: "#9FAEBF", magenta: "#D690D6", green: "#84C096", copper: "#E3A074", amber: "#FBBF24" };

const toVarName = (key) => `--c-${key.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`;
const C = Object.fromEntries(Object.keys(THEME_LIGHT).map((k) => [k, `var(${toVarName(k)})`]));
const CAT = Object.fromEntries(Object.keys(CAT_LIGHT).map((k) => [k, `var(--cat-${k})`]));
const varsCss = (theme, cat) =>
  [...Object.entries(theme).map(([k, v]) => `${toVarName(k)}: ${v};`), ...Object.entries(cat).map(([k, v]) => `--cat-${k}: ${v};`)].join(" ");
const THEME_CSS = `
  :root { ${varsCss(THEME_LIGHT, CAT_LIGHT)} color-scheme: light; }
  html.dark { ${varsCss(THEME_DARK, CAT_DARK)} color-scheme: dark; }
`;

// Nền nhạt của một màu: pha màu đó vào nền thẻ (dùng cho danh mục lịch, tự đúng ở cả hai giao diện).
const softOf = (color) => `color-mix(in srgb, ${color} 14%, var(--c-card))`;

// Thanh bên (bản web): thu gọn còn icon / mở rộng đủ chữ — nhớ trong trình duyệt, mặc định mở rộng.
const SIDEBAR_STORAGE_KEY = "vct_sidebar_collapsed";
const SIDEBAR_WIDTH_OPEN = 256;
const SIDEBAR_WIDTH_COLLAPSED = 72;
function readSavedSidebarCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

// Icon thu gọn / mở rộng thanh bên (cùng hình với PanelLeftClose / PanelLeftOpen của lucide; vẽ sẵn ở đây để
// không phụ thuộc việc phiên bản lucide-react đang cài có đủ icon này hay không).
function PanelLeftIcon({ open, size = 16, strokeWidth = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
      <path d={open ? "m14 9 3 3-3 3" : "m16 15-3-3 3-3"} />
    </svg>
  );
}

// Giao diện được nhớ trong trình duyệt (mặc định Sáng, giống app Nhật Ký Giao Dịch).
const THEME_STORAGE_KEY = "vct_theme";
function readSavedTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

const FONT_SANS = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const DAY_MS = 86400000;
const DOING_FUSE_MS = 3 * DAY_MS; // reference length for the "doing" progress fuse
const CONFIRMED_AUTO_DELETE_MS = 3 * DAY_MS; // a confirmed calendar event auto-deletes 3 days after being confirmed
const ARCHIVE_RETENTION_DAYS = 7; // archived (done) tasks auto-delete this many days after completion

// Tài liệu đính kèm (tệp + liên kết) của từng công việc. Tệp nằm trong bucket RIÊNG TƯ — chỉ chủ
// tài khoản mới đọc được, qua link ký tạm thời (signed URL) hết hạn sau 25 giờ (lâu hơn phiên đăng
// nhập tối đa 24 giờ nên không bao giờ hết hạn giữa chừng khi đang dùng app).
const ATTACH_BUCKET = "task-attachments";
const ATTACH_MAX_BYTES = 20 * 1024 * 1024; // 20 MB / tệp (khớp file_size_limit của bucket trong SQL)
const ATTACH_URL_TTL_S = 25 * 60 * 60;

// Chuẩn hoá một liên kết người dùng dán vào. Trả về chuỗi URL http(s) hợp lệ, hoặc null nếu không hợp lệ.
// Chỉ cho phép http/https để không bao giờ lưu được kiểu "javascript:..." vào href.
function normalizeLink(raw) {
  let text = String(raw || "").trim();
  if (!text) return null;
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;
  try {
    const u = new URL(text);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.href;
  } catch {
    return null;
  }
}

// Tên hiển thị mặc định của một liên kết: chỉ tên miền (bỏ "www.").
function linkHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url || "";
  }
}

function formatBytes(n) {
  if (n == null) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// True once a confirmed event has passed its 3-day auto-delete window.
function isConfirmedExpired(ev) {
  if (!ev.confirmedAt) return false;
  return Date.now() - new Date(ev.confirmedAt).getTime() >= CONFIRMED_AUTO_DELETE_MS;
}

// True once an archived (done) task has passed the 7-day retention window,
// i.e. it fell out of the "7 ngày qua" trend chart's range and can be purged.
// Chỉ áp dụng cho việc CHA (parentId == null) — việc con đã xong nhưng cha
// chưa xong thì không tự xoá độc lập; con chỉ bị dọn cùng lúc với cha (khi
// cha bị xoá, ON DELETE CASCADE ở DB sẽ xoá luôn con, và state cũng lọc theo).
function isArchivedTaskExpired(task) {
  if (task.status !== "done" || !task.completedAt) return false;
  if (task.parentId) return false;
  return daysSince(task.completedAt) >= ARCHIVE_RETENTION_DAYS;
}

// Trả về Set gồm id của TẤT CẢ hậu duệ (con, cháu, chắt...) của các task gốc trong rootIds,
// dựa trên toàn bộ danh sách allTasks. Cần thiết vì cây việc con giờ có thể sâu nhiều cấp —
// xoá/dọn một task cha phải kéo theo toàn bộ nhánh bên dưới nó ở state cục bộ (DB tự cascade rồi,
// đây chỉ là để state trên client khớp lại ngay, không cần đợi tải lại trang).
function collectDescendantIds(allTasks, rootIds) {
  const byParent = {};
  allTasks.forEach((t) => {
    if (t.parentId != null) {
      if (!byParent[t.parentId]) byParent[t.parentId] = [];
      byParent[t.parentId].push(t.id);
    }
  });
  const result = new Set();
  const queue = [...rootIds];
  while (queue.length) {
    const id = queue.shift();
    (byParent[id] || []).forEach((childId) => {
      if (!result.has(childId)) {
        result.add(childId);
        queue.push(childId);
      }
    });
  }
  return result;
}

// Quy tắc đổi trạng thái việc — dùng chung cho mọi nơi đổi trạng thái.
// Trả về null nếu được phép; ngược lại { message } — message = null nghĩa là chặn im lặng, có chữ thì alert.
function statusChangeBlock(allTasks, task, newStatus) {
  // việc con đã hoàn thành thì khoá cứng — không cho đổi trạng thái nữa
  if (task.parentId && task.status === "done") return { message: null };
  // đã bắt đầu thực hiện thì không quay lại "Chưa thực hiện"
  if (task.status === "doing" && newStatus === "todo") return { message: null };
  if (newStatus === "done") {
    // Phải kiểm tra TOÀN BỘ hậu duệ (con, cháu, chắt... mọi cấp), không chỉ con trực tiếp — nếu không,
    // một việc con có thể đã "Đã hoàn thành" từ khi nó CHƯA có việc con riêng, rồi sau đó bị thêm một
    // việc cháu mới (nút "+" vẫn bấm được trên thẻ đã xong) mà việc cha/ông vẫn tưởng nhánh đã xong hết
    // và cho phép hoàn thành — khiến việc cháu đó bị kẹt vô hình trong Lưu trữ.
    const descendantIds = collectDescendantIds(allTasks, [task.id]);
    if (allTasks.some((t) => descendantIds.has(t.id) && t.status !== "done")) {
      return { message: "Cần hoàn thành tất cả công việc con (và việc con của việc con) trước khi hoàn thành công việc này." };
    }
    if (task.status === "todo") {
      return { message: 'Cần chuyển sang "Đang thực hiện" trước khi hoàn thành công việc này.' };
    }
  }
  if (newStatus === "doing" && task.parentId) {
    const parent = allTasks.find((t) => t.id === task.parentId);
    if (parent && parent.status !== "doing" && parent.status !== "done") {
      return { message: 'Cần bấm "Đang thực hiện" ở công việc cha trước khi bắt đầu công việc con.' };
    }
  }
  return null;
}

// Câu hỏi xác nhận khi xoá một việc: nêu rõ sẽ mất bao nhiêu việc con / tài liệu đính kèm theo.
function describeTaskDeletion(allTasks, task) {
  const doomedIds = new Set([task.id, ...collectDescendantIds(allTasks, [task.id])]);
  const subCount = doomedIds.size - 1;
  const fileCount = allTasks.filter((t) => doomedIds.has(t.id)).reduce((n, t) => n + (t.attachments || []).length, 0);
  const extras = [];
  if (subCount > 0) extras.push(`${subCount} việc con`);
  if (fileCount > 0) extras.push(`${fileCount} tài liệu đính kèm`);
  const title = task.title.length > 80 ? task.title.slice(0, 80) + "…" : task.title;
  return `Xoá vĩnh viễn "${title}"${extras.length > 0 ? " cùng " + extras.join(" và ") : ""}? Hành động này không thể hoàn tác.`;
}

// Tìm các việc CHA đã hoàn thành quá hạn lưu trữ cùng toàn bộ nhánh con của chúng.
// Trả về: danh sách việc gốc hết hạn, tập id cần bỏ khỏi state, và đường dẫn các tệp trong Storage
// cần dọn theo (DB tự cascade xoá dòng, nhưng KHÔNG tự xoá tệp thật trong Storage).
function findExpiredTasks(allTasks) {
  const expiredRoots = allTasks.filter(isArchivedTaskExpired);
  if (expiredRoots.length === 0) return { expiredRoots, doomedIds: new Set(), paths: [] };
  const rootIds = expiredRoots.map((t) => t.id);
  const doomedIds = new Set([...rootIds, ...collectDescendantIds(allTasks, rootIds)]);
  return { expiredRoots, doomedIds, paths: storagePathsOf(allTasks, doomedIds) };
}

// Đường dẫn các tệp (trong bucket đính kèm) thuộc về các task có id nằm trong ids.
function storagePathsOf(allTasks, ids) {
  return allTasks
    .filter((t) => ids.has(t.id))
    .flatMap((t) => (t.attachments || []).map((a) => a.storagePath))
    .filter(Boolean);
}

function pad2(n) {
  return String(n).padStart(2, "0");
}
// Formats a Date (or anything Date-parseable) as YYYY-MM-DD using the LOCAL
// timezone/calendar day, not UTC. toISOString() always converts to UTC first,
// which silently shifts the date backwards for any local time before the UTC
// offset catches up (e.g. in UTC+7, anything before 07:00 local still reads
// as "yesterday" once converted to UTC) — that was the bug where a 7am
// schedule update showed up as the previous day on the dashboard.
function localISODate(dateLike = new Date()) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function todayISO() {
  return localISODate(new Date());
}
function formatVN(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} Thg ${MONTHS[m - 1]}, ${y}`;
}
function tsDaysAgo(days, hours = 0) {
  return new Date(Date.now() - days * DAY_MS - hours * 3600000).toISOString();
}
function daysSince(dateOrIso) {
  const t = new Date(dateOrIso).getTime();
  return Math.floor((Date.now() - t) / DAY_MS);
}
// Returns the Date (local midnight) of the Monday that starts the week containing dateLike.
function getWeekStart(dateLike) {
  const d = dateLike instanceof Date ? new Date(dateLike) : new Date(dateLike);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day; // shift back to Monday
  d.setDate(d.getDate() + diff);
  return d;
}
function addDays(dateLike, n) {
  const d = dateLike instanceof Date ? new Date(dateLike) : new Date(dateLike);
  d.setDate(d.getDate() + n);
  return d;
}
// Rounds a Date up to the next `stepMinutes` boundary — used to suggest a sensible
// default time (e.g. "the next half hour") that's never already in the past.
function roundUpTime(date = new Date(), stepMinutes = 30) {
  const ms = stepMinutes * 60000;
  return new Date(Math.ceil(date.getTime() / ms) * ms);
}
// "HH:MM" for right now — used to enforce that new events can't be scheduled in the past.
function nowHM() {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/* ---------- auth helpers ---------- */
// Lời chào theo khung giờ, dùng ở góc trên bên phải sau khi đăng nhập — CÙNG cơ chế với
// app "Sổ Tài Chính" (getGreetingPeriod / Greeting) để 2 app trông như một bộ sản phẩm.
function getGreetingPeriod(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return { label: "Good morning", Icon: Sun, color: C.amber };
  if (h >= 12 && h < 18) return { label: "Good afternoon", Icon: CloudSun, color: C.accent };
  return { label: "Good evening", Icon: Moon, color: "#5D6D7E" };
}
// Quy định mật khẩu: tối thiểu 8 ký tự, có ít nhất 1 chữ hoa, 1 số, 1 ký tự đặc biệt.
const PASSWORD_RULE = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
function passwordIssues(pw) {
  const issues = [];
  if (pw.length < 8) issues.push("ít nhất 8 ký tự");
  if (!/[A-Z]/.test(pw)) issues.push("1 chữ in hoa");
  if (!/\d/.test(pw)) issues.push("1 chữ số");
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push("1 ký tự đặc biệt");
  return issues;
}
// Phiên đăng nhập tự hết hạn 24h kể từ lúc đăng nhập (không phải kể từ lần cuối mở app) —
// mốc này lưu trong localStorage, tách biệt với JWT/refresh-token mà Supabase Auth tự quản lý.
const LOGIN_AT_KEY = "vieccuatoi_login_at";
const SESSION_MAX_MS = 24 * 60 * 60 * 1000;

// True when (dateStr, timeStr) already lies in the past relative to right now.
// A date with no time chosen yet is only considered past once the date itself has passed
// (so picking today with time still blank isn't flagged prematurely).
function isPastDateTime(dateStr, timeStr) {
  if (!dateStr) return false;
  const today = todayISO();
  if (dateStr < today) return true;
  if (dateStr === today && timeStr) return timeStr < nowHM();
  return false;
}

const WEEKDAY_LABELS_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAY_LABELS_FULL = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
function formatDuration(ms) {
  if (ms == null || ms < 0) ms = 0;
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} ngày ${hours} giờ`;
  if (hours > 0) return `${hours} giờ ${minutes} phút`;
  return `${minutes} phút`;
}

// Detects whether the app should default to the mobile ("App") layout.
// Checks the user agent (catches iPhone/Android Safari even if the viewport
// width is misreported) as well as screen width, so it's reliable across browsers.
function detectDevice() {
  if (typeof window === "undefined") return "web";
  const ua = navigator.userAgent || "";
  const isPhoneUA = /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  const isNarrowScreen = window.matchMedia("(max-width: 768px)").matches;
  return isPhoneUA || isNarrowScreen ? "mobile" : "web";
}

// Phân biệt "điện thoại thật" (kể cả khi cài PWA lẫn khi mở tab trình duyệt bình thường trên máy) với
// việc chỉ đang bấm nút chuyển "App" để xem thử giao diện mobile trên trình duyệt máy tính.
// Trên điện thoại thật thì hiển thị full màn hình, không cần khung mockup điện thoại giả nữa.
function isRealMobileDevice() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator?.userAgent || "";
  return /Android|iPhone|iPad|iPod|Mobile|IEMobile/i.test(ua);
}

// Chỉ true khi đang chạy `npm run dev` (Vite dev server) / môi trường development — dùng để
// ẩn hẳn nút chuyển đổi xem thử "Web ⇄ App" khỏi bản THẬT đã build/deploy cho người dùng cuối,
// vì nút đó chỉ có ích lúc code/xem thử giao diện, không nên xuất hiện khi dùng thực tế.
// Cùng cơ chế với app "Sổ Tài Chính".
const IS_DEV =
  (typeof import.meta !== "undefined" && import.meta.env && !!import.meta.env.DEV) ||
  (typeof process !== "undefined" && process.env && process.env.NODE_ENV === "development");

const STATUS = {
  todo: { label: "Chưa thực hiện", color: C.inkSoft, soft: C.subtle, fill: C.fillTodo, Icon: Circle },
  doing: { label: "Đang thực hiện", color: C.accent, soft: C.accentSoft, fill: C.fillAccent, Icon: Clock3 },
  done: { label: "Đã hoàn thành", color: C.done, soft: C.doneSoft, fill: C.fillDone, Icon: CheckCircle2 },
};

const NAV_ITEMS = [
  { key: "dashboard", label: "Tổng quan", Icon: LayoutDashboard },
  { key: "tasks", label: "Công việc", Icon: ListTodo },
  { key: "calendar", label: "Lịch", Icon: CalendarDays },
  { key: "archive", label: "Lưu trữ", Icon: Archive },
];
// Tab riêng, chỉ được nối thêm vào NAV_ITEMS khi tài khoản đang đăng nhập là admin (xem navItems trong App()).
const USERS_NAV_ITEM = { key: "users", label: "Người dùng", Icon: Users };

// Built-in categories. Users can add their own on top of these (see customEventTypes
// state in the main App component) — "Khác" was removed in favor of that.
const BASE_EVENT_TYPES = {
  appointment: { label: "Lịch hẹn", color: C.accent, soft: softOf(C.accent) },
  meeting: { label: "Lịch họp", color: CAT.blue, soft: softOf(CAT.blue) },
  reminder: { label: "Nhắc nhở", color: C.danger, soft: softOf(C.danger) },
  // "Cá nhân" trước đây chỉ nằm trong state của trình duyệt (không lưu DB); giờ là danh mục có sẵn.
  personal: { label: "Cá nhân", color: CAT.purple, soft: softOf(CAT.purple) },
};

// Colors auto-assigned to new custom categories, cycled in order of creation.
// Danh mục tự tạo được lưu trong DB bằng mã hex của bản Sáng; khi dùng, đổi sang biến màu tương ứng (có bản Tối).
const CATEGORY_COLOR_VARS = Object.fromEntries(Object.entries(CAT_LIGHT).map(([name, hex]) => [hex.toLowerCase(), CAT[name]]));
const resolveCategoryColor = (hex) => CATEGORY_COLOR_VARS[String(hex).toLowerCase()] || hex;

const CUSTOM_TYPE_PALETTE = [
  { color: "#4C7A57", soft: "#E1EDE4" },
  { color: "#A65DA6", soft: "#F2E2F2" },
  { color: "#B45309", soft: "#FBEFDD" },
  { color: "#5D6D7E", soft: "#E4E8EC" },
  { color: "#3D7EA6", soft: "#DCEAF2" },
  { color: "#6B5B95", soft: "#EDE8F5" },
];

// Sentinel option value used by the "Loại lịch" dropdown to trigger the inline
// "add new category" flow instead of selecting a real category.
const NEW_CATEGORY_VALUE = "__new_category__";

function emptyEventForm() {
  // Suggest "the next half hour" so the default is never already in the past
  // (a fixed 08:00 default would be past by the time someone opens the form at, say, 9am).
  const suggested = roundUpTime(new Date(), 30);
  return {
    title: "",
    eventType: "appointment",
    eventDate: localISODate(suggested),
    eventTime: `${pad2(suggested.getHours())}:${pad2(suggested.getMinutes())}`,
    location: "",
    description: "",
  };
}

// Formats HH:MM:SS (from Postgres "time") or HH:MM down to HH:MM for display.
function formatTimeHM(t) {
  if (!t) return "";
  return t.slice(0, 5);
}

// Positions a day's events proportionally by exact hour+minute (not just the
// hour bucket), so e.g. 9:15 renders visibly below the 9:00 line instead of
// looking identical to a 9:00 event. `rowH` is the pixel height of one hour.
// Events are sorted by time and nudged down just enough to avoid overlapping
// (simple sequential stacking rather than full side-by-side collision layout).
function layoutDayEvents(dayEvents, rowH, minGap = 22) {
  const sorted = [...dayEvents]
    .filter((ev) => ev.eventTime)
    .sort((a, b) => a.eventTime.localeCompare(b.eventTime));
  let lastBottom = -Infinity;
  return sorted.map((ev) => {
    const hour = parseInt(ev.eventTime.slice(0, 2), 10) || 0;
    const minute = parseInt(ev.eventTime.slice(3, 5), 10) || 0;
    let top = hour * rowH + (minute / 60) * rowH;
    if (top < lastBottom) top = lastBottom;
    lastBottom = top + minGap;
    return { ev, top };
  });
}

/* ==================== Supabase data layer ==================== */
// Converts DB rows (snake_case, task_attachments nested) into the camelCase shapes
// the rest of the app already works with.
function mapAttachmentRow(row, signedByPath = {}) {
  const isFile = row.kind === "file";
  return {
    id: row.id,
    kind: row.kind, // "file" | "link"
    name: row.name,
    // tệp mới: link ký tạm thời lấy theo storage_path; liên kết và tệp cũ (chuyển từ "kết quả"): dùng url đã lưu
    url: isFile && row.storage_path ? signedByPath[row.storage_path] || null : row.url || null,
    isImage: !!row.is_image,
    storagePath: row.storage_path || null,
    sizeBytes: row.size_bytes ?? null,
    createdAt: row.created_at,
  };
}

function mapRow(row, signedByPath = {}) {
  const attachments = (row.task_attachments || [])
    .slice()
    .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : a.id - b.id))
    .map((a) => mapAttachmentRow(a, signedByPath));
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    parentId: row.parent_id ?? null,
    createdAt: row.created_at,
    dueDate: row.due_date ?? null,
    dueTime: row.due_time ?? null,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    completedAtTs: row.completed_at_ts ? new Date(row.completed_at_ts).getTime() : null,
    attachments,
  };
}

// Xin link ký tạm thời cho nhiều tệp trong một lần gọi. Tệp nào không ký được thì bỏ qua (url = null).
async function signAttachmentPaths(paths) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return {};
  const { data, error } = await supabase.storage.from(ATTACH_BUCKET).createSignedUrls(unique, ATTACH_URL_TTL_S);
  if (error) {
    console.warn("Không tạo được link xem tệp đính kèm:", error.message);
    return {};
  }
  const map = {};
  (data || []).forEach((d) => {
    if (d && d.path && d.signedUrl && !d.error) map[d.path] = d.signedUrl;
  });
  return map;
}

async function dbFetchTasks() {
  const { data, error } = await supabase
    .from("tasks")
    .select("*, task_attachments(*)")
    .order("inserted_at", { ascending: false });
  if (error) throw error;
  const paths = data.flatMap((r) => (r.task_attachments || []).filter((a) => a.kind === "file").map((a) => a.storage_path));
  const signedByPath = await signAttachmentPaths(paths);
  return data.map((r) => mapRow(r, signedByPath));
}

async function dbInsertTask(task) {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      title: task.title,
      status: task.status,
      created_at: task.createdAt,
      // Hạn công việc: để trống ở form thì App đã tự điền sẵn "ngày tạo" trước khi gọi hàm này
      // (xem addTask/confirmAddSubtask), nên ở đây luôn có due_date cụ thể, không dựa vào default của DB.
      due_date: task.dueDate || task.createdAt,
      due_time: task.dueTime || null,
      parent_id: task.parentId || null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapRow(data);
}

async function dbUpdateTask(id, { title, dueDate, dueTime }) {
  const { error } = await supabase
    .from("tasks")
    .update({ title, due_date: dueDate, due_time: dueTime || null })
    .eq("id", id);
  if (error) throw error;
}

async function dbUpdateTaskStatus(id, { status, startedAt, completedAt, completedAtTs }) {
  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      started_at: startedAt,
      completed_at: completedAt,
      completed_at_ts: completedAtTs ? new Date(completedAtTs).toISOString() : null,
    })
    .eq("id", id);
  if (error) throw error;
}

async function dbDeleteTask(id) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

// ---------- task attachments (tệp + liên kết) data layer ----------
// Xoá tệp thật trong Storage. DB chỉ cascade xoá DÒNG, không xoá tệp, nên mọi chỗ xoá việc / xoá tài
// liệu đều phải gọi hàm này sau khi xoá dòng thành công. Lỗi ở đây chỉ ghi log (không chặn thao tác).
async function removeStorageFiles(paths) {
  const list = (paths || []).filter(Boolean);
  if (list.length === 0) return;
  const { error } = await supabase.storage.from(ATTACH_BUCKET).remove(list);
  if (error) console.warn("Không dọn được tệp đính kèm trong Storage:", error.message);
}

async function dbAddLinkAttachment(taskId, { name, url }) {
  const { data, error } = await supabase
    .from("task_attachments")
    .insert({ task_id: taskId, kind: "link", name, url })
    .select()
    .single();
  if (error) throw error;
  return mapAttachmentRow(data);
}

// Tải một tệp lên bucket riêng tư rồi ghi dòng tài liệu. Đường dẫn là "<user_id>/<task_id>/<mã ngẫu nhiên>"
// — KHÔNG dùng tên tệp gốc trong đường dẫn (tên tiếng Việt có dấu / ký tự lạ làm Storage từ chối);
// tên gốc được lưu riêng ở cột name để hiển thị. Thất bại thì báo lỗi thật, không lưu link tạm.
async function dbAddFileAttachment(taskId, file, userId) {
  if (file.size > ATTACH_MAX_BYTES) {
    throw new Error(`"${file.name}" lớn hơn ${formatBytes(ATTACH_MAX_BYTES)} nên không tải lên được.`);
  }
  const isImage = (file.type || "").startsWith("image/");
  const ext = (file.name.match(/\.([A-Za-z0-9]{1,8})$/) || [])[1];
  const path = `${userId}/${taskId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext ? "." + ext.toLowerCase() : ""}`;

  const { error: upErr } = await supabase.storage
    .from(ATTACH_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (upErr) throw new Error(`Không tải được "${file.name}": ${upErr.message}`);

  const { data, error } = await supabase
    .from("task_attachments")
    .insert({
      task_id: taskId,
      kind: "file",
      name: file.name,
      storage_path: path,
      is_image: isImage,
      size_bytes: file.size,
    })
    .select()
    .single();
  if (error) {
    await removeStorageFiles([path]); // không để tệp mồ côi khi ghi dòng thất bại
    throw new Error(`Không lưu được "${file.name}": ${error.message}`);
  }
  const signed = await signAttachmentPaths([path]);
  return mapAttachmentRow(data, signed);
}

async function dbDeleteAttachment(att) {
  const { error } = await supabase.from("task_attachments").delete().eq("id", att.id);
  if (error) throw error;
  if (att.storagePath) await removeStorageFiles([att.storagePath]);
}

// ---------- calendar events data layer ----------
function mapEventRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    eventType: row.event_type,
    eventDate: row.event_date,
    eventTime: row.event_time,
    location: row.location,
    confirmedAt: row.confirmed_at,
  };
}

async function dbFetchEvents() {
  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .order("event_date", { ascending: true });
  if (error) throw error;
  return data.map(mapEventRow);
}

async function dbInsertEvent(ev) {
  const { data, error } = await supabase
    .from("calendar_events")
    .insert({
      title: ev.title,
      description: ev.description || null,
      event_type: ev.eventType,
      event_date: ev.eventDate,
      event_time: ev.eventTime || null,
      location: ev.location || null,
    })
    .select()
    .single();
  if (error) throw error;
  return mapEventRow(data);
}

async function dbUpdateEvent(id, ev) {
  const { error } = await supabase
    .from("calendar_events")
    .update({
      title: ev.title,
      description: ev.description || null,
      event_type: ev.eventType,
      event_date: ev.eventDate,
      event_time: ev.eventTime || null,
      location: ev.location || null,
    })
    .eq("id", id);
  if (error) throw error;
}

// Sets (or clears, when confirmedAt is null) the "Xác nhận" timestamp on an event.
// A confirmed event is auto-deleted CONFIRMED_AUTO_DELETE_MS after this timestamp
// (see pruneExpiredConfirmedEvents in the main App component).
async function dbSetEventConfirmed(id, confirmedAt) {
  const { error } = await supabase.from("calendar_events").update({ confirmed_at: confirmedAt }).eq("id", id);
  if (error) throw error;
}

async function dbDeleteEvent(id) {
  const { error } = await supabase.from("calendar_events").delete().eq("id", id);
  if (error) throw error;
}

// ---------- danh mục lịch tự tạo (bảng event_categories) ----------
// 4 danh mục có sẵn nằm trong code (BASE_EVENT_TYPES); bảng này chỉ chứa danh mục người dùng tự thêm.
async function dbFetchCategories() {
  const { data, error } = await supabase.from("event_categories").select("key, label, color, soft_color").order("created_at", { ascending: true });
  if (error) throw error;
  const map = {};
  data.forEach((r) => {
    map[r.key] = { label: r.label, color: r.color, soft: r.soft_color };
  });
  return map;
}

async function dbInsertCategory(key, { label, color, soft }) {
  const { error } = await supabase.from("event_categories").insert({ key, label, color, soft_color: soft });
  if (error) throw error;
}

/* ==================== small presentational pieces (all module-scope: stable identity) ==================== */

function StatusPill({ status, size = "sm" }) {
  const s = STATUS[status];
  const Icon = s.Icon;
  const pad = size === "sm" ? "3px 9px" : "5px 12px";
  const font = size === "sm" ? 11 : 12.5;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: pad,
        borderRadius: 999,
        background: s.soft,
        color: s.color,
        fontSize: font,
        fontWeight: 600,
        fontFamily: FONT_SANS,
        whiteSpace: "nowrap",
      }}
    >
      <Icon size={size === "sm" ? 11 : 13} strokeWidth={2.5} />
      {s.label}
    </span>
  );
}

function StatCard({ label, value, color, mobile, small }) {
  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.line}`,
        borderRadius: 12,
        padding: mobile ? "14px 16px" : "18px 20px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontSize: mobile ? 11.5 : 12, color: C.inkSoft, fontFamily: FONT_SANS, fontWeight: 500 }}>{label}</span>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: color, flexShrink: 0 }} />
      </div>
      <div
        style={{
          marginTop: 10,
          fontFamily: FONT_MONO,
          fontSize: small ? (mobile ? 16 : 19) : mobile ? 22 : 24,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          color: C.ink,
          lineHeight: 1.25,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function EmptyState({ text, positive }) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "40px 20px",
        color: positive ? C.done : C.inkFaint,
        fontFamily: FONT_SANS,
        fontSize: 13.5,
        border: `1px dashed ${positive ? C.done : C.line}`,
        borderRadius: 12,
        background: positive ? C.doneSoft : C.glass,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      {positive && <PartyPopper size={20} />}
      {text}
    </div>
  );
}

function SectionCard({ title, mobile, children }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: mobile ? "16px" : "20px" }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: mobile ? 13 : 14, color: C.ink, marginBottom: 12 }}>
        {title}
      </div>
      {children}
    </div>
  );
}

/* task timer strip: a "burning fuse" whose ember position reflects real elapsed time */
function TaskTimerStrip({ task }) {
  let text, textColor, Icon;
  let percent = null;
  let emberColor = C.accent;
  let overdue = false;

  if (task.status === "todo") {
    Icon = Circle;
    textColor = C.inkFaint;
    text = "Chưa bắt đầu tính giờ";
  } else if (task.status === "doing") {
    Icon = Clock3;
    const elapsed = Date.now() - new Date(task.startedAt).getTime();
    overdue = elapsed >= DOING_FUSE_MS;
    percent = Math.max(2, Math.min(100, (elapsed / DOING_FUSE_MS) * 100));
    emberColor = overdue ? C.danger : C.accent;
    textColor = emberColor;
    text = `Đang thực hiện được ${formatDuration(elapsed)}${overdue ? " · đã quá 3 ngày" : ""}`;
  } else {
    Icon = CheckCircle2;
    textColor = C.done;
    percent = 100;
    emberColor = C.done;
    const dur = task.completedAtTs && task.startedAt ? task.completedAtTs - new Date(task.startedAt).getTime() : null;
    text = dur != null ? `Hoàn thành sau ${formatDuration(dur)}` : "Không rõ thời gian thực hiện";
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ height: 7, position: "relative" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: C.line }} />
        {percent != null && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              height: "100%",
              width: `${percent}%`,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${C.fuseStart}, ${emberColor})`,
              transition: "width 1.2s linear, background 0.4s linear",
            }}
          />
        )}
        {task.status === "doing" && (
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: `${percent}%`,
              transform: "translate(-50%, -50%)",
              width: 11,
              height: 11,
              borderRadius: 999,
              background: `radial-gradient(circle, #FFE3AC 0%, ${emberColor} 55%, transparent 78%)`,
              boxShadow: `0 0 7px 2px ${emberColor}66`,
              animation: "fuse-flicker 1.1s ease-in-out infinite",
              transition: "left 1.2s linear",
            }}
          />
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
        <Icon size={11} color={textColor} strokeWidth={2.5} />
        <span style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: textColor, fontWeight: overdue ? 600 : 400 }}>
          {text}
        </span>
      </div>
    </div>
  );
}

function DeviceToggle({ device, onChange, compact }) {
  return (
    <div style={{ display: "inline-flex", background: C.subtle, borderRadius: 8, padding: 3, gap: 2 }}>
      {[
        { key: "web", Icon: Monitor, label: "Web" },
        { key: "mobile", Icon: Smartphone, label: "App" },
      ].map(({ key, Icon, label }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            border: "none",
            cursor: "pointer",
            padding: compact ? "5px 8px" : "6px 12px",
            borderRadius: 6,
            background: device === key ? C.card : "transparent",
            color: device === key ? C.ink : C.inkSoft,
            boxShadow: device === key ? "0 1px 2px rgba(28,27,24,0.08)" : "none",
            fontFamily: FONT_SANS,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Icon size={13} strokeWidth={2.5} />
          {!compact && label}
        </button>
      ))}
    </div>
  );
}

/* simple description-only field used at task creation (no file — that only happens at completion) */
function EditTaskModal({ task, draft, onChange, onCancel, onConfirm, mobile }) {
  if (!task) return null;
  const set = (patch) => onChange({ ...draft, ...patch });
  const canConfirm = draft.title.trim().length > 0;
  const inputStyle = {
    width: "100%",
    marginTop: 6,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: "9px 12px",
    fontFamily: FONT_SANS,
    fontSize: 13,
    color: C.ink,
    outline: "none",
    boxSizing: "border-box",
    background: C.paper,
  };
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 50,
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: C.card, borderRadius: 16, padding: 22, width: 400, maxWidth: "100%", border: `1px solid ${C.line}`, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: C.accentSoft,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Pencil size={17} color={C.accent} strokeWidth={2.2} />
          </div>
          <div>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: C.ink }}>Chỉnh sửa công việc</div>
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Tên công việc</label>
          <textarea
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Nhập tên công việc..."
            rows={3}
            style={{
              width: "100%",
              marginTop: 6,
              border: `1px solid ${C.line}`,
              borderRadius: 8,
              padding: "10px 12px",
              fontFamily: FONT_SANS,
              fontSize: 13,
              color: C.ink,
              resize: "vertical",
              outline: "none",
              boxSizing: "border-box",
              background: C.paper,
              whiteSpace: "pre-wrap",
            }}
          />
        </div>

        {/* Trên app (mobile): flexWrap + minWidth cho mỗi cột — input ngày/giờ gốc của trình duyệt có
            bề ngang tối thiểu riêng, modal hẹp mà ép cứng "flex: 1" không cho co dưới mức đó thì 2 ô sẽ
            đè/tràn lên nhau; đủ chỗ thì vẫn nằm chung 1 hàng, hẹp quá thì tự xuống dòng. Trên web GIỮ
            NGUYÊN bố cục gốc ("flex: 1" cứng, không wrap) — không đổi gì ở web. */}
        {mobile ? (
          <div style={{ marginBottom: 14, display: "flex", flexWrap: "wrap", gap: 10 }}>
            <div style={{ flex: "1 1 150px", minWidth: 150 }}>
              <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Ngày hạn</label>
              <input type="date" value={draft.dueDate} onChange={(e) => set({ dueDate: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ flex: "1 1 150px", minWidth: 150 }}>
              <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Giờ hạn (không bắt buộc)</label>
              <input type="time" value={draft.dueTime} onChange={(e) => set({ dueTime: e.target.value })} style={inputStyle} />
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: 14, display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Ngày hạn</label>
              <input type="date" value={draft.dueDate} onChange={(e) => set({ dueDate: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Giờ hạn (không bắt buộc)</label>
              <input type="time" value={draft.dueTime} onChange={(e) => set({ dueTime: e.target.value })} style={inputStyle} />
            </div>
          </div>
        )}
        <p style={{ fontFamily: FONT_SANS, fontSize: 10.5, color: C.inkFaint, margin: "-8px 0 14px" }}>
          Để trống ngày hạn = hết hạn trong ngày tạo công việc.
        </p>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 18 }}>
          <button
            onClick={onCancel}
            style={{
              border: `1px solid ${C.line}`,
              background: "transparent",
              borderRadius: 8,
              padding: "8px 14px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              color: C.inkSoft,
              cursor: "pointer",
            }}
          >
            Huỷ
          </button>
          <button className={canConfirm ? "btn-primary" : undefined}
            disabled={!canConfirm}
            onClick={onConfirm}
            title={!canConfirm ? "Cần nhập tên công việc" : undefined}
            style={{
              border: "none",
              background: canConfirm ? C.fillAccent : C.line,
              color: canConfirm ? "#FFFFFF" : C.inkFaint,
              borderRadius: 8,
              padding: "8px 16px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: canConfirm ? "pointer" : "not-allowed",
            }}
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
}

/* full-size image viewer + download, opened from an attachment thumbnail (in Công việc / Lưu trữ) */
function ImageLightboxModal({ image, onClose }) {
  if (!image) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(28,27,24,0.86)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 60,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "100%", maxHeight: "100%", display: "flex", flexDirection: "column", gap: 10 }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              color: "#fff",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {image.name}
          </span>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <a
              href={image.url}
              download={image.name}
              target="_blank"
              rel="noopener noreferrer"
              title="Tải ảnh về"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                border: "none",
                borderRadius: 8,
                padding: "6px 10px",
                background: "rgba(255,255,255,0.15)",
                color: "#fff",
                fontFamily: FONT_SANS,
                fontSize: 11.5,
                fontWeight: 600,
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <Download size={13} strokeWidth={2.5} />
              Tải về
            </a>
            <button
              onClick={onClose}
              title="Đóng"
              style={{
                border: "none",
                borderRadius: 8,
                padding: "6px 8px",
                background: "rgba(255,255,255,0.15)",
                color: "#fff",
                cursor: "pointer",
                display: "flex",
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>
        <img
          src={image.url}
          alt={image.name}
          style={{
            maxWidth: "100%",
            maxHeight: "80vh",
            borderRadius: 12,
            objectFit: "contain",
            boxShadow: "0 20px 50px rgba(0,0,0,0.4)",
            display: "block",
          }}
        />
      </div>
    </div>
  );
}

/* shared form fields for creating/editing a calendar event */
function EventFormFields({ draft, onChange, idPrefix, eventTypes, onAddCategory, restrictPast = false }) {
  const set = (patch) => onChange({ ...draft, ...patch });
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const todayStr = todayISO();
  const isToday = draft.eventDate === todayStr;
  const minTime = restrictPast && isToday ? nowHM() : undefined;
  const inputStyle = {
    width: "100%",
    marginTop: 6,
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: "9px 12px",
    fontFamily: FONT_SANS,
    fontSize: 13,
    color: C.ink,
    outline: "none",
    boxSizing: "border-box",
    background: C.paper,
  };

  const confirmNewCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    const newKey = onAddCategory(name);
    if (newKey) set({ eventType: newKey });
    setAddingCategory(false);
    setNewCategoryName("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div>
        <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Tiêu đề</label>
        <textarea
          value={draft.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="VD: Họp nhóm dự án, Khám răng định kỳ..."
          rows={2}
          style={{ ...inputStyle, resize: "vertical", whiteSpace: "pre-wrap" }}
        />
      </div>

      <div>
        <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Loại lịch</label>
        <select
          value={draft.eventType}
          onChange={(e) => {
            if (e.target.value === NEW_CATEGORY_VALUE) {
              setAddingCategory(true);
              setNewCategoryName("");
            } else {
              set({ eventType: e.target.value });
            }
          }}
          style={{ ...inputStyle, cursor: "pointer" }}
        >
          {Object.entries(eventTypes).map(([key, t]) => (
            <option key={key} value={key}>
              {t.label}
            </option>
          ))}
          <option value={NEW_CATEGORY_VALUE}>+ Thêm danh mục mới</option>
        </select>

        {addingCategory && (
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input
              autoFocus
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  confirmNewCategory();
                }
              }}
              placeholder="Tên danh mục mới..."
              style={{ ...inputStyle, marginTop: 0, flex: 1 }}
            />
            <button className={newCategoryName.trim() ? "btn-primary" : undefined}
              onClick={confirmNewCategory}
              disabled={!newCategoryName.trim()}
              style={{
                border: "none",
                borderRadius: 8,
                padding: "0 14px",
                background: newCategoryName.trim() ? C.fillAccent : C.line,
                color: newCategoryName.trim() ? "#FFFFFF" : C.inkFaint,
                fontFamily: FONT_SANS,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: newCategoryName.trim() ? "pointer" : "not-allowed",
                flexShrink: 0,
              }}
            >
              Thêm
            </button>
            <button
              onClick={() => {
                setAddingCategory(false);
                setNewCategoryName("");
              }}
              style={{
                border: `1px solid ${C.line}`,
                borderRadius: 8,
                padding: "0 12px",
                background: "transparent",
                color: C.inkSoft,
                fontFamily: FONT_SANS,
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              Huỷ
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Ngày</label>
          <input
            type="date"
            value={draft.eventDate}
            min={restrictPast ? todayStr : undefined}
            onChange={(e) => {
              let v = e.target.value;
              if (restrictPast && v && v < todayStr) v = todayStr;
              const patch = { eventDate: v };
              // Landing on today with an already-past time selected: bump the time forward too,
              // so the pair (date, time) never ends up in the past together.
              if (restrictPast && v === todayStr && draft.eventTime && draft.eventTime < nowHM()) {
                patch.eventTime = nowHM();
              }
              set(patch);
            }}
            style={inputStyle}
          />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Giờ</label>
          <input
            type="time"
            value={draft.eventTime}
            min={minTime}
            onChange={(e) => {
              let v = e.target.value;
              if (restrictPast && isToday && v && v < nowHM()) v = nowHM();
              set({ eventTime: v });
            }}
            style={inputStyle}
          />
        </div>
      </div>
      {restrictPast && (
        <p style={{ fontFamily: FONT_SANS, fontSize: 10.5, color: C.inkFaint, margin: "-6px 0 0" }}>
          Không thể đặt lịch cho ngày/giờ đã qua.
        </p>
      )}

      <div>
        <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Địa điểm (không bắt buộc)</label>
        <input
          type="text"
          value={draft.location}
          onChange={(e) => set({ location: e.target.value })}
          placeholder="VD: Phòng họp A, Bệnh viện..."
          style={inputStyle}
        />
      </div>

      <div>
        <label style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, color: C.ink }}>Ghi chú (không bắt buộc)</label>
        <textarea
          value={draft.description}
          onChange={(e) => set({ description: e.target.value })}
          placeholder="Chi tiết thêm về lịch này..."
          rows={2}
          style={{ ...inputStyle, resize: "vertical" }}
        />
      </div>
    </div>
  );
}

/* modal used to edit an existing calendar event */
function EditEventModal({ event, draft, onChange, onCancel, onConfirm, onDelete, onToggleConfirm, eventTypes, onAddCategory }) {
  if (!event) return null;
  const canConfirm = draft.title.trim().length > 0 && draft.eventDate;
  const isConfirmed = !!event.confirmedAt;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 50,
        overflowY: "auto",
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: C.card, borderRadius: 16, padding: 22, width: 400, maxWidth: "100%", border: `1px solid ${C.line}`, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)", margin: "24px 0" }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: isConfirmed ? 10 : 16 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              background: C.accentSoft,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <CalendarClock size={18} color={C.accent} strokeWidth={2.2} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: C.ink }}>Chỉnh sửa lịch</div>
          </div>
          <button
            onClick={() => onDelete(event.id)}
            title="Xoá lịch này"
            style={{ border: "none", background: "transparent", color: C.danger, cursor: "pointer", padding: 4, flexShrink: 0 }}
          >
            <Trash2 size={16} />
          </button>
        </div>

        {isConfirmed && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: C.doneSoft,
              color: C.done,
              borderRadius: 8,
              padding: "7px 10px",
              marginBottom: 14,
              fontFamily: FONT_SANS,
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            <CheckCircle2 size={13} strokeWidth={2.5} />
            Đã xác nhận · tự động xoá sau 3 ngày kể từ lúc xác nhận
          </div>
        )}

        <EventFormFields draft={draft} onChange={onChange} idPrefix="edit-event" eventTypes={eventTypes} onAddCategory={onAddCategory} />

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 18, flexWrap: "wrap" }}>
          <button
            onClick={onCancel}
            style={{
              border: `1px solid ${C.line}`,
              background: "transparent",
              borderRadius: 8,
              padding: "8px 14px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              color: C.inkSoft,
              cursor: "pointer",
            }}
          >
            Huỷ
          </button>
          <button
            onClick={() => onToggleConfirm(event.id, !isConfirmed)}
            title={isConfirmed ? "Bỏ xác nhận" : "Đánh dấu đã xác nhận — lịch vẫn hiện, tự xoá sau 3 ngày"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              border: `1px solid ${isConfirmed ? C.line : C.done}`,
              background: isConfirmed ? "transparent" : C.doneSoft,
              borderRadius: 8,
              padding: "8px 14px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              color: isConfirmed ? C.inkSoft : C.done,
              cursor: "pointer",
            }}
          >
            <CheckCircle2 size={14} strokeWidth={2.5} />
            {isConfirmed ? "Bỏ xác nhận" : "Xác nhận"}
          </button>
          <button className={canConfirm ? "btn-primary" : undefined}
            disabled={!canConfirm}
            onClick={onConfirm}
            title={!canConfirm ? "Cần nhập tiêu đề và ngày" : undefined}
            style={{
              border: "none",
              background: canConfirm ? C.fillAccent : C.line,
              color: canConfirm ? "#FFFFFF" : C.inkFaint,
              borderRadius: 8,
              padding: "8px 16px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: canConfirm ? "pointer" : "not-allowed",
            }}
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
}

const MINI_WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/* Lịch dạng lưới-tháng ở Tổng quan (kiểu "Lịch giao dịch"): mỗi ô ngày hiện gọn các mục rơi
   đúng ngày đó (hạn công việc CHA + lịch tự tạo). Hoàn toàn tách biệt với tab "Lịch" (vẫn tuần/ngày
   như cũ) — đây chỉ là một khối trên Tổng quan, tự quản lý tháng đang xem bằng state riêng. */
function MonthAgendaCalendar({ mobile, agendaItems, onItemClick }) {
  const [monthDate, setMonthDate] = useState(() => new Date());

  const goPrev = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goNext = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => setMonthDate(new Date());

  const itemsByDate = useMemo(() => {
    const map = {};
    agendaItems.forEach((item) => {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    });
    return map;
  }, [agendaItems]);

  // Lưới Thứ Hai→Chủ Nhật phủ trọn tháng đang xem, có kéo thêm vài ngày đầu/cuối của
  // tháng trước/sau cho tròn tuần (những ngày đó hiển thị mờ, không phải trọng tâm).
  const gridDays = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7; // Chủ nhật(0) lùi 6, Thứ Hai(1) lùi 0...
    const start = addDays(firstOfMonth, -mondayOffset);
    const lastOfMonth = new Date(year, month + 1, 0);
    const sundayOffset = (7 - lastOfMonth.getDay()) % 7;
    const end = addDays(lastOfMonth, sundayOffset);
    const days = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthDate]);

  const todayIso = todayISO();
  const totalInMonth = gridDays.reduce(
    (sum, d) => (d.getMonth() === monthDate.getMonth() ? sum + (itemsByDate[localISODate(d)]?.length || 0) : sum),
    0
  );
  const maxVisiblePerCell = mobile ? 1 : 2;
  const navBtnStyle = {
    border: `1px solid ${C.line}`,
    background: C.card,
    borderRadius: 6,
    padding: "5px 6px",
    cursor: "pointer",
    color: C.inkSoft,
    display: "flex",
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: mobile ? 10 : 14, flexWrap: "wrap" }}>
        <button onClick={goPrev} title="Tháng trước" style={navBtnStyle}>
          <ChevronLeft size={14} />
        </button>
        <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: mobile ? 13.5 : 15, color: C.ink, minWidth: mobile ? 92 : 108 }}>
          Tháng {monthDate.getMonth() + 1}/{monthDate.getFullYear()}
        </span>
        <button onClick={goNext} title="Tháng sau" style={navBtnStyle}>
          <ChevronRight size={14} />
        </button>
        <button
          onClick={goToday}
          style={{ ...navBtnStyle, padding: "5px 10px", fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600 }}
        >
          Hôm nay
        </button>
        <span style={{ marginLeft: "auto", fontFamily: FONT_SANS, fontSize: mobile ? 11 : 12, color: C.inkFaint }}>
          {totalInMonth} mục trong tháng
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: mobile ? 3 : 6 }}>
        {MINI_WEEKDAYS.map((w) => (
          <div
            key={w}
            style={{ textAlign: "center", fontFamily: FONT_SANS, fontSize: mobile ? 10 : 11, fontWeight: 600, color: C.inkFaint, padding: "2px 0" }}
          >
            {w}
          </div>
        ))}
        {gridDays.map((d) => {
          const iso = localISODate(d);
          const inMonth = d.getMonth() === monthDate.getMonth();
          const isToday = iso === todayIso;
          const dayItems = itemsByDate[iso] || [];
          const hasOverdue = dayItems.some((it) => it.overdue);
          const cellBg = !inMonth ? "transparent" : hasOverdue ? C.dangerSoft : dayItems.length ? C.accentSoft : C.card;
          const visible = dayItems.slice(0, maxVisiblePerCell);
          const overflow = dayItems.length - visible.length;
          return (
            <div
              key={iso}
              style={{
                border: `1px solid ${isToday ? C.danger : C.line}`,
                borderRadius: 10,
                minHeight: mobile ? 50 : 72,
                // minWidth: 0 là chỗ sửa quan trọng: mặc định grid item co theo nội dung dài nhất
                // (min-content), nên 1 tên việc dài + whiteSpace:"nowrap" bên trong từng kéo giãn
                // cả CỘT của lưới tháng (ô ngày phình to lè ra ngoài). Ép về 0 thì cột giữ đúng 1fr,
                // và overflow/textOverflow ở nút bên trong mới có cơ hội cắt "..." như ý.
                minWidth: 0,
                maxWidth: "100%",
                overflow: "hidden",
                padding: mobile ? "4px 5px" : "6px 7px",
                background: cellBg,
                opacity: inMonth ? 1 : 0.4,
                display: "flex",
                flexDirection: "column",
                gap: 3,
                boxSizing: "border-box",
              }}
            >
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: mobile ? 10.5 : 11.5,
                  fontWeight: isToday ? 700 : 500,
                  color: isToday ? C.danger : inMonth ? C.ink : C.inkFaint,
                }}
              >
                {d.getDate()}
              </span>
              {visible.map((item) => {
                const itemColor = item.kind === "task" ? (item.overdue ? C.danger : C.accent) : item.typeColor || C.accent;
                return (
                  <button
                    key={item.id}
                    onClick={() => onItemClick(item)}
                    title={item.title}
                    style={{
                      textAlign: "left",
                      border: "none",
                      background: "transparent",
                      padding: 0,
                      cursor: "pointer",
                      font: "inherit",
                      fontFamily: FONT_SANS,
                      fontSize: mobile ? 9.5 : 10.5,
                      fontWeight: 600,
                      color: itemColor,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      width: "100%",
                    }}
                  >
                    {item.title}
                  </button>
                );
              })}
              {overflow > 0 && (
                <span style={{ fontFamily: FONT_SANS, fontSize: mobile ? 9 : 10, color: C.inkFaint }}>+{overflow} khác</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== tab content components ==================== */

function DashboardContent({ mobile, stats, statusChartData, trendData, eventsToday, eventsThisWeek, eventTypeChartData, agendaItems, onAgendaItemClick }) {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(5, 1fr)", gap: mobile ? 10 : 14 }}>
        <StatCard label="Tổng công việc" value={stats.total} color={C.ink} mobile={mobile} />
        <StatCard label="Chưa thực hiện" value={stats.todo} color={C.inkSoft} mobile={mobile} />
        <StatCard label="Đang thực hiện" value={stats.doing} color={C.accent} mobile={mobile} />
        <StatCard label="Đã hoàn thành" value={stats.done} color={C.done} mobile={mobile} />
        <StatCard label="Hoàn thành hôm nay" value={stats.doneToday} color={C.done} mobile={mobile} />
        <StatCard label="Tỷ lệ hoàn thành" value={`${stats.rate}%`} color={C.ink} mobile={mobile} />
        <StatCard label="Thời gian hoàn thành TB" value={stats.avgMs != null ? formatDuration(stats.avgMs) : "—"} color={C.accent} mobile={mobile} small />
        <StatCard label="Việc quá hạn" value={stats.overdue} color={stats.overdue ? C.danger : C.done} mobile={mobile} />
        <StatCard label="Lịch hôm nay" value={eventsToday} color={C.accent} mobile={mobile} />
        <StatCard label="Lịch tuần này" value={eventsThisWeek} color={C.amber} mobile={mobile} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: mobile ? 12 : 14, marginTop: mobile ? 18 : 22 }}>
        <SectionCard title="Phân bổ trạng thái" mobile={mobile}>
          {stats.total === 0 ? (
            <EmptyState text="Chưa có dữ liệu để hiển thị." />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: mobile ? 110 : 130, height: mobile ? 110 : 130, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusChartData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="none">
                      {statusChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [`${v} việc`, n]}
                      contentStyle={{ fontFamily: FONT_SANS, fontSize: 12, borderRadius: 8, border: `1px solid ${C.line}`, background: C.card, color: C.ink }}
                      labelStyle={{ color: C.inkSoft }}
                      cursor={{ fill: C.subtle }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {statusChartData.map((s) => (
                  <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: s.color }} />
                    <span style={{ fontFamily: FONT_SANS, fontSize: 12, color: C.inkSoft }}>{s.name}</span>
                    <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: C.ink, marginLeft: "auto" }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Phân bổ lịch theo danh mục" mobile={mobile}>
          {eventTypeChartData.length === 0 ? (
            <EmptyState text="Chưa có lịch nào để hiển thị." />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: mobile ? 110 : 130, height: mobile ? 110 : 130, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={eventTypeChartData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="none">
                      {eventTypeChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [`${v} lịch`, n]}
                      contentStyle={{ fontFamily: FONT_SANS, fontSize: 12, borderRadius: 8, border: `1px solid ${C.line}`, background: C.card, color: C.ink }}
                      labelStyle={{ color: C.inkSoft }}
                      cursor={{ fill: C.subtle }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
                {eventTypeChartData.map((s) => (
                  <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: s.color, flexShrink: 0 }} />
                    <span
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 12,
                        color: C.inkSoft,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {s.name}
                    </span>
                    <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: C.ink, marginLeft: "auto", flexShrink: 0 }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      <div style={{ marginTop: mobile ? 12 : 14 }}>
        <SectionCard title="Tạo mới &amp; hoàn thành trong 7 ngày qua" mobile={mobile}>
          <div style={{ display: "flex", gap: 14, marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: C.inkFaint }} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.inkSoft }}>Tạo mới</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: C.accent }} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.inkSoft }}>Hoàn thành</span>
            </div>
          </div>
          <div style={{ width: "100%", height: mobile ? 160 : 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 18, right: 4, left: -20, bottom: 0 }} barGap={4}>
                <CartesianGrid vertical={false} stroke={C.line} />
                <XAxis
                  dataKey="label"
                  tick={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.inkFaint }}
                  axisLine={{ stroke: C.line }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.inkFaint }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip
                  formatter={(v, n) => [`${v} việc`, n === "created" ? "Tạo mới" : "Hoàn thành"]}
                  contentStyle={{ fontFamily: FONT_SANS, fontSize: 12, borderRadius: 8, border: `1px solid ${C.line}`, background: C.card, color: C.ink }}
                      labelStyle={{ color: C.inkSoft }}
                      cursor={{ fill: C.subtle }}
                />
                <Bar dataKey="created" fill={C.inkFaint} radius={[4, 4, 0, 0]} maxBarSize={28}>
                  <LabelList dataKey="created" position="top" formatter={(v) => (v > 0 ? v : "")} style={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.inkSoft }} />
                </Bar>
                <Bar dataKey="completed" fill={C.accent} radius={[4, 4, 0, 0]} maxBarSize={28}>
                  <LabelList dataKey="completed" position="top" formatter={(v) => (v > 0 ? v : "")} style={{ fontFamily: FONT_MONO, fontSize: 10, fill: C.accent }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <div style={{ marginTop: mobile ? 14 : 18 }}>
        <SectionCard title="Lịch" mobile={mobile}>
          <MonthAgendaCalendar mobile={mobile} agendaItems={agendaItems} onItemClick={onAgendaItemClick} />
        </SectionCard>
      </div>
    </div>
  );
}

/* ---------- tài liệu đính kèm (tệp + liên kết) của một công việc ---------- */
// Một dòng tài liệu: liên kết → mở tab mới; tệp → mở bằng link ký tạm thời; ảnh có thêm hình thu nhỏ bấm để xem lớn.
function AttachmentRow({ att, onPreviewImage, onRemove, removing }) {
  const isLink = att.kind === "link";
  const canOpen = !!att.url;
  const Icon = isLink ? Link2 : att.isImage ? ImageIcon : FileText;
  const sub = isLink ? linkHost(att.url) : formatBytes(att.sizeBytes);
  return (
    <div>
      {!isLink && att.isImage && att.url && onPreviewImage && (
        <button
          onClick={() => onPreviewImage({ url: att.url, name: att.name })}
          title="Xem ảnh lớn"
          style={{ display: "block", width: "100%", border: "none", padding: 0, background: "transparent", cursor: "pointer" }}
        >
          <img
            src={att.url}
            alt={att.name}
            loading="lazy"
            style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 8, marginBottom: 4 }}
          />
        </button>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 8px",
          border: `1px solid ${C.line}`,
          borderRadius: 8,
          background: C.paper,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            background: C.accentSoft,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon size={12} color={C.accent} strokeWidth={2.2} />
        </div>
        <a
          href={canOpen ? att.url : undefined}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (!canOpen) e.preventDefault();
          }}
          title={canOpen ? (isLink ? "Mở liên kết" : "Mở tệp") : "Không mở được — thử tải lại trang"}
          style={{ flex: 1, minWidth: 0, textDecoration: "none", cursor: canOpen ? "pointer" : "default" }}
        >
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 12,
              fontWeight: 500,
              color: canOpen ? C.ink : C.inkFaint,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {att.name}
          </div>
          {sub && (
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 10,
                color: C.inkFaint,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {sub}
            </div>
          )}
        </a>
        {onRemove && (
          <button
            onClick={() => onRemove(att)}
            disabled={removing}
            title="Gỡ tài liệu này"
            style={{ border: "none", background: "transparent", color: C.inkFaint, cursor: removing ? "wait" : "pointer", padding: 3, flexShrink: 0, display: "flex" }}
          >
            {removing ? <Loader2 size={13} className="spin" /> : <X size={13} />}
          </button>
        )}
      </div>
    </div>
  );
}

function AttachmentList({ attachments, onPreviewImage, onRemove, removingId }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {attachments.map((a) => (
        <AttachmentRow key={a.id} att={a} onPreviewImage={onPreviewImage} onRemove={onRemove} removing={removingId === a.id} />
      ))}
    </div>
  );
}

// Khối "Tài liệu đính kèm" dưới mỗi thẻ công việc. Việc chưa xong (editable) thì thêm/gỡ được tệp và liên kết;
// việc đã xong chỉ xem (nếu có tài liệu). Mọi thao tác báo lỗi ngay tại khối này, không dùng alert.
function AttachmentPanel({ task, editable, onAddFiles, onAddLink, onRemove, onPreviewImage }) {
  const [open, setOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [pendingRemove, setPendingRemove] = useState(null); // tài liệu đang chờ xác nhận gỡ
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const attachments = task.attachments || [];
  const count = attachments.length;
  if (!editable && count === 0) return null;

  const pickFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    try {
      await onAddFiles(task.id, files);
    } catch (err) {
      setError(err.message || "Không tải được tệp lên.");
    } finally {
      setBusy(false);
    }
  };

  const saveLink = async () => {
    if (!linkUrl.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onAddLink(task.id, linkUrl, linkName);
      setLinkUrl("");
      setLinkName("");
      setLinkOpen(false);
    } catch (err) {
      setError(err.message || "Không lưu được liên kết.");
    } finally {
      setBusy(false);
    }
  };

  const performRemove = async () => {
    const att = pendingRemove;
    setPendingRemove(null);
    if (!att) return;
    setRemovingId(att.id);
    setError("");
    try {
      await onRemove(task.id, att);
    } catch (err) {
      setError(err.message || "Không gỡ được tài liệu.");
    } finally {
      setRemovingId(null);
    }
  };

  const smallBtn = {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    border: `1px solid ${C.line}`,
    background: "transparent",
    borderRadius: 8,
    padding: "5px 10px",
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: 600,
    color: C.inkSoft,
    cursor: busy ? "wait" : "pointer",
  };
  const inputStyle = {
    width: "100%",
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: "8px 10px",
    fontFamily: FONT_SANS,
    fontSize: 13,
    color: C.ink,
    outline: "none",
    background: C.paper,
    boxSizing: "border-box",
  };

  return (
    <div style={{ marginTop: 10, borderTop: `1px dashed ${C.line}`, paddingTop: 8 }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          border: "none",
          background: "transparent",
          padding: 0,
          cursor: "pointer",
          fontFamily: FONT_SANS,
          fontSize: 11.5,
          fontWeight: 600,
          color: C.inkSoft,
        }}
      >
        <Paperclip size={13} strokeWidth={2.3} />
        Tài liệu đính kèm
        {count > 0 && (
          <span style={{ background: C.accentSoft, color: C.accent, borderRadius: 999, padding: "1px 7px", fontSize: 10.5 }}>{count}</span>
        )}
        <ChevronDown size={13} style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }} />
      </button>

      {open && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 8 }}>
          {count === 0 && (
            <div style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.inkFaint, fontStyle: "italic" }}>
              Chưa có tài liệu nào — thêm tệp hoặc dán liên kết (VD: link cuộc trò chuyện, tài liệu đang đọc).
            </div>
          )}
          {count > 0 && (
            <AttachmentList
              attachments={attachments}
              onPreviewImage={onPreviewImage}
              onRemove={editable ? setPendingRemove : undefined}
              removingId={removingId}
            />
          )}

          {editable && (
            <>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button onClick={() => fileRef.current && fileRef.current.click()} disabled={busy} style={smallBtn}>
                  {busy && !linkOpen ? <Loader2 size={12} className="spin" /> : <UploadCloud size={12} strokeWidth={2.3} />}
                  {busy && !linkOpen ? "Đang tải lên..." : "Tải tệp lên"}
                </button>
                <button onClick={() => setLinkOpen((v) => !v)} disabled={busy} style={smallBtn}>
                  <Link2 size={12} strokeWidth={2.3} />
                  Thêm liên kết
                </button>
              </div>
              <input ref={fileRef} type="file" multiple onChange={pickFiles} style={{ display: "none" }} />

              {linkOpen && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 10, border: `1px dashed ${C.line}`, borderRadius: 8, background: C.glass }}>
                  <input
                    autoFocus
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveLink();
                      }
                    }}
                    placeholder="Dán liên kết vào đây..."
                    inputMode="url"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    style={inputStyle}
                  />
                  <input
                    value={linkName}
                    onChange={(e) => setLinkName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        saveLink();
                      }
                    }}
                    placeholder="Tên hiển thị (không bắt buộc)"
                    style={inputStyle}
                  />
                  <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                    <button
                      onClick={() => {
                        setLinkOpen(false);
                        setLinkUrl("");
                        setLinkName("");
                        setError("");
                      }}
                      style={{ ...smallBtn, cursor: "pointer" }}
                    >
                      Huỷ
                    </button>
                    <button className={linkUrl.trim() && !busy ? "btn-primary" : undefined}
                      onClick={saveLink}
                      disabled={busy || !linkUrl.trim()}
                      style={{
                        ...smallBtn,
                        border: "none",
                        background: linkUrl.trim() && !busy ? C.fillAccent : C.line,
                        color: linkUrl.trim() && !busy ? "#FFFFFF" : C.inkFaint,
                        cursor: linkUrl.trim() && !busy ? "pointer" : "not-allowed",
                      }}
                    >
                      {busy ? <Loader2 size={12} className="spin" /> : null}
                      Lưu liên kết
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {error && (
            <div style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.danger, whiteSpace: "pre-wrap" }}>{error}</div>
          )}
        </div>
      )}

      <ConfirmModal
        open={!!pendingRemove}
        title="Gỡ tài liệu"
        message={
          pendingRemove?.kind === "link"
            ? `Gỡ liên kết "${pendingRemove?.name}" khỏi công việc này? Trang web của liên kết không bị ảnh hưởng.`
            : `Gỡ tệp "${pendingRemove?.name}" khỏi công việc này? Tệp sẽ bị xoá vĩnh viễn và không thể khôi phục.`
        }
        confirmLabel="Gỡ"
        onConfirm={performRemove}
        onCancel={() => setPendingRemove(null)}
      />
    </div>
  );
}

/* card 1 task — dùng cho cả việc cha (có thể mở rộng/thêm con) và việc con (rút gọn) */
// TaskCard hỗ trợ CÂY công việc con lồng nhau ở BẤT KỲ độ sâu nào (con của con của con...),
// không giới hạn 1 cấp nữa. Mỗi thẻ tự tra childrenByParent[task.id] để lấy con trực tiếp của
// chính nó rồi tự gọi lại chính nó (đệ quy) để vẽ tiếp các cấp bên dưới. `depth` chỉ dùng để
// thụt lề / style — 0 = việc gốc (không có cha), >0 = việc con ở cấp bất kỳ.
function TaskCard({
  task,
  mobile,
  depth = 0,
  parentStatus = null,
  highlighted = false,
  childrenByParent,
  expandedTasks,
  onToggleExpand,
  onStatusClick,
  onDelete,
  onEdit,
  addingSubtaskFor,
  subtaskInput = "",
  onSubtaskInputChange,
  onOpenAddSubtask,
  onCancelAddSubtask,
  onConfirmAddSubtask,
  onAddFiles,
  onAddLink,
  onRemoveAttachment,
  onPreviewImage,
}) {
  const isChild = depth > 0;
  // Việc con "đã hoàn thành" được đẩy xuống dưới cùng danh sách con, còn "chưa thực hiện" /
  // "đang thực hiện" được đẩy lên trên — để không phải cuộn tìm việc còn dang dở. Thứ tự
  // tương đối giữa các việc cùng nhóm (chưa xong / đã xong) được giữ nguyên (sort ổn định).
  // Việc CHA đã xong thì đã bị lọc vào Lưu trữ từ trước nên không cần xử lý ở đây.
  const childTasks = useMemo(() => {
    const raw = childrenByParent[task.id] || [];
    return [...raw].sort((a, b) => (a.status === "done" ? 1 : 0) - (b.status === "done" ? 1 : 0));
  }, [childrenByParent, task.id]);
  const expanded = expandedTasks.has(task.id);
  const addingSubtask = addingSubtaskFor === task.id;
  const lockTodo = task.status === "doing";
  const hasChildren = childTasks.length > 0;
  const hasUnfinishedChild = childTasks.some((c) => c.status !== "done");
  // việc con chỉ được chuyển sang "Đang thực hiện" sau khi việc cha TRỰC TIẾP của nó đã được
  // bấm "Đang thực hiện" (hoặc cha đã "Đã hoàn thành") — áp dụng cho mọi cấp, không chỉ cấp 1
  const parentNotStarted = isChild && parentStatus !== "doing" && parentStatus !== "done";

  return (
    <div>
      <div
        id={`task-card-${task.id}`}
        style={{
          background: C.card,
          border: `1px solid ${C.line}`,
          borderLeft: `3px solid ${STATUS[task.status].color}`,
          borderRadius: 12,
          padding: mobile ? "12px" : "14px 16px",
          // Khi được nhảy tới từ mục "Lịch" bên Tổng quan: viền sáng accent + bóng đổ tạm thời để
          // mắt bắt được ngay đúng thẻ, rồi App tự tắt sau ~2.5s (xem useEffect highlightedTaskId).
          boxShadow: highlighted ? `0 0 0 3px ${C.fillAccent}` : "none",
          transition: "box-shadow 0.3s ease",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, minWidth: 0, flex: 1 }}>
            {hasChildren && (
              <button
                onClick={() => onToggleExpand(task.id)}
                title={expanded ? "Thu gọn công việc con" : "Mở rộng công việc con"}
                style={{
                  border: "none",
                  background: "transparent",
                  color: C.inkSoft,
                  cursor: "pointer",
                  padding: 2,
                  marginTop: 2,
                  flexShrink: 0,
                  display: "flex",
                }}
              >
                <ChevronDown
                  size={16}
                  style={{ transform: expanded ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }}
                />
              </button>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: mobile ? 13.5 : 14.5,
                  fontWeight: 500,
                  color: isChild && task.status === "done" ? C.inkSoft : C.ink,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  textDecoration: isChild && task.status === "done" ? "line-through" : "none",
                  textDecorationColor: C.inkFaint,
                }}
              >
                {task.title}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: C.inkFaint }}>
                  Tạo ngày {formatVN(task.createdAt)}
                </span>
                {task.dueDate && (() => {
                  const overdue = task.status !== "done" && isPastDateTime(task.dueDate, task.dueTime);
                  return (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        fontFamily: FONT_MONO,
                        fontSize: 10.5,
                        fontWeight: overdue ? 700 : 400,
                        color: overdue ? C.danger : C.inkFaint,
                      }}
                    >
                      <CalendarClock size={11} strokeWidth={2.5} />
                      Hạn {formatVN(task.dueDate)}
                      {task.dueTime ? ` · ${formatTimeHM(task.dueTime)}` : ""}
                      {overdue ? " · quá hạn" : ""}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
            <button
              onClick={() => onOpenAddSubtask(task.id)}
              style={{ border: "none", background: "transparent", color: C.inkFaint, cursor: "pointer", padding: 4 }}
              title="Thêm công việc con"
            >
              <Plus size={15} />
            </button>
            <button
              onClick={() => onEdit(task)}
              style={{ border: "none", background: "transparent", color: C.inkFaint, cursor: "pointer", padding: 4 }}
              title="Sửa công việc"
            >
              <Pencil size={15} />
            </button>
            <button
              onClick={() => onDelete(task.id)}
              style={{ border: "none", background: "transparent", color: C.inkFaint, cursor: "pointer", padding: 4 }}
              title={hasChildren ? "Xoá công việc này và toàn bộ việc con bên trong" : "Xoá công việc"}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
          {Object.keys(STATUS).map((s) => {
            // việc con đã hoàn thành thì khoá cứng cả 3 nút trạng thái — không cho đổi lại nữa
            const childLocked = isChild && task.status === "done";
            const disabledTodo = s === "todo" && lockTodo;
            const disabledDoneChildren = s === "done" && task.status !== "done" && hasUnfinishedChild;
            // không cho nhảy thẳng từ "Chưa thực hiện" sang "Đã hoàn thành" — phải qua "Đang thực hiện" trước
            const disabledDoneNotStarted = s === "done" && task.status === "todo";
            const disabledDone = disabledDoneChildren || disabledDoneNotStarted;
            const disabledDoingChild = s === "doing" && task.status !== "doing" && parentNotStarted;
            const disabled = childLocked || disabledTodo || disabledDone || disabledDoingChild;
            const active = task.status === s;
            return (
              <button
                key={s}
                onClick={() => !disabled && onStatusClick(task, s)}
                disabled={disabled}
                title={
                  childLocked
                    ? "Công việc con đã hoàn thành — không thể thay đổi"
                    : disabledDoneChildren
                    ? "Cần hoàn thành hết công việc con trước"
                    : disabledDoneNotStarted
                    ? "Cần chuyển sang \"Đang thực hiện\" trước khi hoàn thành"
                    : disabledDoingChild
                    ? "Cần bắt đầu \"Đang thực hiện\" ở công việc cha trước"
                    : disabledTodo
                    ? "Đã bắt đầu thực hiện — không thể quay lại"
                    : undefined
                }
                style={{
                  border: active ? "none" : `1px solid ${C.line}`,
                  cursor: disabled ? "not-allowed" : "pointer",
                  borderRadius: 999,
                  padding: "4px 10px",
                  background: active ? STATUS[s].fill : "transparent",
                  color: active ? "#fff" : disabled ? C.inkFaint : C.inkSoft,
                  opacity: disabled && !active ? 0.45 : 1,
                  fontFamily: FONT_SANS,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {STATUS[s].label}
              </button>
            );
          })}
        </div>

        <TaskTimerStrip task={task} />

        <AttachmentPanel
          task={task}
          editable={task.status !== "done"}
          onAddFiles={onAddFiles}
          onAddLink={onAddLink}
          onRemove={onRemoveAttachment}
          onPreviewImage={onPreviewImage}
        />
      </div>

      {addingSubtask && (
        <div
          style={{
            marginLeft: mobile ? 14 : 20,
            marginTop: 8,
            padding: mobile ? 12 : 14,
            marginBottom: 0,
            border: `1px dashed ${C.line}`,
            borderRadius: 8,
            background: C.glass,
          }}
        >
          <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 12, color: C.ink, marginBottom: 8 }}>
            Thêm công việc
          </div>
          <textarea
            autoFocus
            value={subtaskInput}
            onChange={(e) => onSubtaskInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onConfirmAddSubtask(task.id);
              }
            }}
            placeholder="Nhập công việc..."
            rows={1}
            style={{
              width: "100%",
              border: `1px solid ${C.line}`,
              borderRadius: 8,
              padding: "8px 10px",
              fontFamily: FONT_SANS,
              fontSize: 13,
              color: C.ink,
              outline: "none",
              background: C.paper,
              resize: "vertical",
              boxSizing: "border-box",
              whiteSpace: "pre-wrap",
            }}
          />
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 10 }}>
            <button
              onClick={onCancelAddSubtask}
              style={{
                border: `1px solid ${C.line}`,
                background: "transparent",
                borderRadius: 8,
                padding: "7px 12px",
                fontFamily: FONT_SANS,
                fontSize: 12,
                fontWeight: 600,
                color: C.inkSoft,
                cursor: "pointer",
              }}
            >
              Huỷ
            </button>
            <button className={subtaskInput.trim() ? "btn-primary" : undefined}
              onClick={() => onConfirmAddSubtask(task.id)}
              disabled={!subtaskInput.trim()}
              style={{
                border: "none",
                background: subtaskInput.trim() ? C.fillAccent : C.line,
                color: subtaskInput.trim() ? "#FFFFFF" : C.inkFaint,
                borderRadius: 8,
                padding: "7px 14px",
                fontFamily: FONT_SANS,
                fontSize: 12,
                fontWeight: 600,
                cursor: subtaskInput.trim() ? "pointer" : "not-allowed",
              }}
            >
              Thêm
            </button>
          </div>
        </div>
      )}

      {hasChildren && expanded && (
        <div
          style={{
            marginLeft: mobile ? 14 : 20,
            marginTop: 8,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            borderLeft: `2px solid ${C.line}`,
            paddingLeft: mobile ? 10 : 14,
          }}
        >
          {childTasks.map((c) => (
            <TaskCard
              key={c.id}
              task={c}
              mobile={mobile}
              depth={depth + 1}
              parentStatus={task.status}
              childrenByParent={childrenByParent}
              expandedTasks={expandedTasks}
              onToggleExpand={onToggleExpand}
              onStatusClick={onStatusClick}
              onDelete={onDelete}
              onEdit={onEdit}
              addingSubtaskFor={addingSubtaskFor}
              subtaskInput={subtaskInput}
              onSubtaskInputChange={onSubtaskInputChange}
              onOpenAddSubtask={onOpenAddSubtask}
              onCancelAddSubtask={onCancelAddSubtask}
              onConfirmAddSubtask={onConfirmAddSubtask}
              onAddFiles={onAddFiles}
              onAddLink={onAddLink}
              onRemoveAttachment={onRemoveAttachment}
              onPreviewImage={onPreviewImage}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TasksContent({
  mobile,
  input,
  onInputChange,
  dueDate,
  onDueDateChange,
  dueTime,
  onDueTimeChange,
  onAddTask,
  activeTasks,
  highlightedTaskId,
  childrenByParent,
  expandedTasks,
  onToggleExpand,
  addingSubtaskFor,
  subtaskInput,
  onSubtaskInputChange,
  onOpenAddSubtask,
  onCancelAddSubtask,
  onConfirmAddSubtask,
  onStatusClick,
  onDelete,
  onEdit,
  onAddFiles,
  onAddLink,
  onRemoveAttachment,
  onPreviewImage,
}) {
  const dateTimeInputStyle = {
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: mobile ? "7px 8px" : "8px 10px",
    fontFamily: FONT_SANS,
    fontSize: mobile ? 11.5 : 12.5,
    color: C.ink,
    outline: "none",
    background: C.card,
    boxSizing: "border-box",
  };
  const inlineLabelStyle = {
    fontFamily: FONT_SANS,
    fontSize: mobile ? 10.5 : 11,
    fontWeight: 600,
    color: C.inkSoft,
    whiteSpace: "nowrap",
  };
  return (
    <div>
      {/* Thanh thêm việc: trên app (mobile) xếp 2 hàng — tên việc ở trên, Hạn+Giờ cùng 1 hàng bên
          dưới, nút "Thêm" tách riêng bên phải cao bằng cả 2 hàng. Trên web (desktop) GIỮ NGUYÊN bố cục
          gốc: tên việc + Hạn + Giờ + nút Thêm chung 1 hàng flex-wrap — không đổi gì ở web. */}
      {mobile ? (
        <div style={{ marginBottom: 16, display: "flex", gap: 8, alignItems: "stretch" }}>
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <textarea
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onAddTask();
                }
              }}
              placeholder="Nhập công việc mới..."
              rows={1}
              style={{
                width: "100%",
                border: `1px solid ${C.line}`,
                borderRadius: 8,
                padding: "10px 12px",
                fontFamily: FONT_SANS,
                fontSize: 13,
                color: C.ink,
                outline: "none",
                background: C.card,
                resize: "vertical",
                minHeight: 38,
                boxSizing: "border-box",
                whiteSpace: "pre-wrap",
              }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, flex: "1 1 120px", minWidth: 0 }}>
                <span style={inlineLabelStyle}>Hạn</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => onDueDateChange(e.target.value)}
                  title="Hạn — ngày (để trống = hôm nay)"
                  style={{ ...dateTimeInputStyle, flex: 1, minWidth: 0, width: "auto" }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 5, flex: "1 1 90px", minWidth: 0 }}>
                <span style={inlineLabelStyle}>Giờ</span>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => onDueTimeChange(e.target.value)}
                  title="Giờ hạn (không bắt buộc)"
                  style={{ ...dateTimeInputStyle, flex: 1, minWidth: 0, width: "auto" }}
                />
              </div>
            </div>
          </div>
          <button className="btn-primary"
            onClick={onAddTask}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              border: "none",
              borderRadius: 8,
              padding: "0 16px",
              background: C.fillAccent,
              color: "#FFFFFF",
              fontFamily: FONT_SANS,
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <Plus size={18} strokeWidth={2.5} />
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: 20, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <textarea
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onAddTask();
              }
            }}
            placeholder="Nhập công việc mới..."
            rows={1}
            style={{
              flex: "1 1 150px",
              minWidth: 0,
              border: `1px solid ${C.line}`,
              borderRadius: 8,
              padding: "11px 14px",
              fontFamily: FONT_SANS,
              fontSize: 14,
              color: C.ink,
              outline: "none",
              background: C.card,
              resize: "vertical",
              minHeight: 42,
              boxSizing: "border-box",
              whiteSpace: "pre-wrap",
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
            <span style={inlineLabelStyle}>Hạn</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => onDueDateChange(e.target.value)}
              title="Hạn — ngày (để trống = hôm nay)"
              style={{ ...dateTimeInputStyle, width: 132 }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
            <span style={inlineLabelStyle}>Giờ</span>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => onDueTimeChange(e.target.value)}
              title="Giờ hạn (không bắt buộc)"
              style={{ ...dateTimeInputStyle, width: 96 }}
            />
          </div>
          <button className="btn-primary"
            onClick={onAddTask}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              border: "none",
              borderRadius: 8,
              padding: "11px 18px",
              background: C.fillAccent,
              color: "#FFFFFF",
              fontFamily: FONT_SANS,
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <Plus size={15} strokeWidth={2.5} />
            Thêm
          </button>
        </div>
      )}

      {activeTasks.length === 0 ? (
        <EmptyState text="Chưa có công việc nào đang chờ. Thêm việc đầu tiên của bạn ở trên." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {activeTasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              mobile={mobile}
              depth={0}
              highlighted={t.id === highlightedTaskId}
              childrenByParent={childrenByParent}
              expandedTasks={expandedTasks}
              onToggleExpand={onToggleExpand}
              onStatusClick={onStatusClick}
              onDelete={onDelete}
              onEdit={onEdit}
              addingSubtaskFor={addingSubtaskFor}
              subtaskInput={subtaskInput}
              onSubtaskInputChange={onSubtaskInputChange}
              onOpenAddSubtask={onOpenAddSubtask}
              onCancelAddSubtask={onCancelAddSubtask}
              onConfirmAddSubtask={onConfirmAddSubtask}
              onAddFiles={onAddFiles}
              onAddLink={onAddLink}
              onRemoveAttachment={onRemoveAttachment}
              onPreviewImage={onPreviewImage}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const CAL_ROW_H = { mobile: 40, desktop: 46 };
const CAL_TIME_COL_W = { mobile: 38, desktop: 52 };
const CAL_DAY_COL_W = { mobile: 84, desktop: 112 };
const CAL_HOURS = Array.from({ length: 24 }, (_, i) => i);

function WeekCalendarGrid({ mobile, weekStart, events, onEventClick, eventTypes }) {
  const scrollRef = React.useRef(null);
  const rowH = mobile ? CAL_ROW_H.mobile : CAL_ROW_H.desktop;
  const timeColW = mobile ? CAL_TIME_COL_W.mobile : CAL_TIME_COL_W.desktop;
  const dayColW = mobile ? CAL_DAY_COL_W.mobile : CAL_DAY_COL_W.desktop;
  const today = todayISO();

  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  // group events by day so each day column can lay itself out by exact hour+minute
  const eventsByDay = useMemo(() => {
    const map = {};
    events.forEach((ev) => {
      if (!ev.eventTime) return;
      if (!map[ev.eventDate]) map[ev.eventDate] = [];
      map[ev.eventDate].push(ev);
    });
    return map;
  }, [events]);

  // auto-scroll to a sensible starting hour whenever the visible week changes
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 6 * rowH;
  }, [weekStart, rowH]);

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", background: C.card }}>
      <div ref={scrollRef} style={{ maxHeight: mobile ? 440 : 560, overflow: "auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `${timeColW}px repeat(7, minmax(${dayColW}px, 1fr))`,
            gridTemplateRows: `auto repeat(24, minmax(${rowH}px, auto))`,
            minWidth: timeColW + dayColW * 7,
          }}
        >
          <div
            style={{
              gridColumn: 1,
              gridRow: 1,
              position: "sticky",
              top: 0,
              left: 0,
              zIndex: 3,
              background: C.card,
              borderBottom: `1px solid ${C.line}`,
              borderRight: `1px solid ${C.line}`,
            }}
          />
          {weekDates.map((d, i) => {
            const iso = localISODate(d);
            const isToday = iso === today;
            return (
              <div
                key={i}
                style={{
                  gridColumn: i + 2,
                  gridRow: 1,
                  position: "sticky",
                  top: 0,
                  zIndex: 2,
                  background: C.card,
                  borderBottom: `1px solid ${C.line}`,
                  borderLeft: `1px solid ${C.line}`,
                  textAlign: "center",
                  padding: "7px 4px",
                }}
              >
                <div style={{ fontFamily: FONT_SANS, fontSize: 10, fontWeight: 600, color: isToday ? C.accent : C.inkFaint }}>
                  {WEEKDAY_LABELS_SHORT[d.getDay()]}
                </div>
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: mobile ? 12.5 : 14,
                    fontWeight: 700,
                    color: isToday ? "#fff" : C.ink,
                    marginTop: 3,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: isToday ? C.fillAccent : "transparent",
                  }}
                >
                  {d.getDate()}
                </div>
              </div>
            );
          })}

          {CAL_HOURS.map((hour) => (
            <React.Fragment key={hour}>
              <div
                style={{
                  gridColumn: 1,
                  gridRow: hour + 2,
                  position: "sticky",
                  left: 0,
                  zIndex: 1,
                  background: C.card,
                  borderRight: `1px solid ${C.line}`,
                  borderTop: `1px solid ${C.line}`,
                  textAlign: "right",
                  padding: "2px 5px",
                  fontFamily: FONT_MONO,
                  fontSize: 9.5,
                  color: C.inkFaint,
                  whiteSpace: "nowrap",
                }}
              >
                {pad2(hour)}:00
              </div>
              {weekDates.map((d, di) => {
                const iso = localISODate(d);
                const isToday = iso === today;
                return (
                  <div
                    key={di}
                    style={{
                      gridColumn: di + 2,
                      gridRow: hour + 2,
                      borderTop: `1px solid ${C.line}`,
                      borderLeft: `1px solid ${C.line}`,
                      background: isToday ? C.todayWash : "transparent",
                      minHeight: rowH,
                    }}
                  />
                );
              })}
            </React.Fragment>
          ))}

          {/* overlay: one relative-positioned wrapper per day, spanning all 24 hour rows,
              so events can be placed by exact hour+minute instead of snapping to the hour */}
          {weekDates.map((d, di) => {
            const iso = localISODate(d);
            const positioned = layoutDayEvents(eventsByDay[iso] || [], rowH);
            if (positioned.length === 0) return null;
            return (
              <div key={`ov-${di}`} style={{ gridColumn: di + 2, gridRow: "2 / span 24", position: "relative", pointerEvents: "none" }}>
                {positioned.map(({ ev, top }) => {
                  const t = eventTypes[ev.eventType] || eventTypes.appointment;
                  const confirmed = !!ev.confirmedAt;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => onEventClick(ev)}
                      title={confirmed ? `${ev.title} · Đã xác nhận` : ev.title}
                      style={{
                        position: "absolute",
                        top: top + 1,
                        left: 2,
                        right: 2,
                        pointerEvents: "auto",
                        textAlign: "left",
                        border: confirmed ? `1px dashed ${t.color}` : "none",
                        cursor: "pointer",
                        borderRadius: 5,
                        padding: mobile ? "2px 4px" : "3px 6px",
                        background: confirmed ? "transparent" : t.soft,
                        color: t.color,
                        opacity: confirmed ? 0.6 : 1,
                        fontFamily: FONT_SANS,
                        fontSize: mobile ? 9.5 : 10.5,
                        fontWeight: 600,
                        lineHeight: 1.3,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        textDecoration: confirmed ? "line-through" : "none",
                        zIndex: 1,
                      }}
                    >
                      {confirmed ? "✓ " : ""}
                      {formatTimeHM(ev.eventTime)} {ev.title}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* mobile: compact 7-day selector strip shown above the day timeline */
function DayStrip({ weekDates, selectedDate, onSelect, events }) {
  const todayIso = todayISO();
  const selIso = localISODate(selectedDate);
  const datesWithEvents = useMemo(() => new Set(events.map((e) => e.eventDate)), [events]);
  return (
    <div style={{ display: "flex", gap: 3, marginBottom: 12 }}>
      {weekDates.map((d, i) => {
        const iso = localISODate(d);
        const isSel = iso === selIso;
        const isToday = iso === todayIso;
        return (
          <button
            key={i}
            onClick={() => onSelect(d)}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
              border: "none",
              cursor: "pointer",
              borderRadius: 8,
              padding: "6px 2px 7px",
              background: isSel ? C.fillAccent : "transparent",
            }}
          >
            <span
              style={{
                fontFamily: FONT_SANS,
                fontSize: 9.5,
                fontWeight: 600,
                color: isSel ? "#FFFFFF" : isToday ? C.accent : C.inkFaint,
              }}
            >
              {WEEKDAY_LABELS_SHORT[d.getDay()]}
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 700,
                color: isSel ? "#FFFFFF" : isToday ? C.accent : C.ink,
              }}
            >
              {d.getDate()}
            </span>
            <span
              style={{
                width: 4,
                height: 4,
                borderRadius: 999,
                background: datesWithEvents.has(iso) ? (isSel ? "#FFFFFF" : C.accent) : "transparent",
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

/* mobile: single-day hour-by-hour timeline (columns=day is implicit since there's only one) */
function DayTimeline({ selectedDate, events, onEventClick, eventTypes }) {
  const rowH = 52;
  const dateIso = localISODate(selectedDate);
  const isToday = dateIso === todayISO();

  const dayEvents = useMemo(() => events.filter((e) => e.eventDate === dateIso && e.eventTime), [events, dateIso]);

  // hide the quiet late-night/early-morning hours by default, but always show any hour that has an event
  const [expanded, setExpanded] = useState(false);
  const hasEventOutsideRange = dayEvents.some((ev) => {
    const h = parseInt(ev.eventTime.slice(0, 2), 10);
    return h < 6 || h > 21;
  });
  const visibleHours = expanded || hasEventOutsideRange ? CAL_HOURS : CAL_HOURS.filter((h) => h >= 6 && h <= 21);
  const startHour = visibleHours[0];
  const endHour = visibleHours[visibleHours.length - 1];

  // position events by exact hour+minute within the visible range (not snapped to the hour)
  const positioned = useMemo(() => {
    const inRange = dayEvents.filter((ev) => {
      const h = parseInt(ev.eventTime.slice(0, 2), 10);
      return h >= startHour && h <= endHour;
    });
    return layoutDayEvents(inRange, rowH).map((p) => ({ ...p, top: p.top - startHour * rowH }));
  }, [dayEvents, startHour, endHour]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
        <span style={{ fontFamily: FONT_SANS, fontSize: 14.5, fontWeight: 600, color: C.ink }}>
          {isToday ? "Hôm nay" : WEEKDAY_LABELS_FULL[selectedDate.getDay()]}, {selectedDate.getDate()} Thg {MONTHS[selectedDate.getMonth()]}
        </span>
        {dayEvents.length > 0 && (
          <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.inkFaint }}>{dayEvents.length} lịch</span>
        )}
      </div>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 12, overflow: "hidden", background: C.card }}>
        {!expanded && !hasEventOutsideRange && (
          <button
            onClick={() => setExpanded(true)}
            style={{
              width: "100%",
              border: "none",
              borderBottom: `1px solid ${C.line}`,
              background: "transparent",
              cursor: "pointer",
              padding: "6px 10px",
              fontFamily: FONT_SANS,
              fontSize: 10.5,
              fontWeight: 600,
              color: C.inkFaint,
              textAlign: "center",
            }}
          >
            Xem thêm giờ trong ngày (0:00–5:00, 22:00–23:00)
          </button>
        )}
        <div style={{ display: "flex" }}>
          <div style={{ width: 46, flexShrink: 0 }}>
            {visibleHours.map((hour, idx) => (
              <div
                key={hour}
                style={{
                  height: rowH,
                  borderTop: idx === 0 ? "none" : `1px solid ${C.line}`,
                  textAlign: "right",
                  padding: "3px 8px",
                  fontFamily: FONT_MONO,
                  fontSize: 10,
                  color: C.inkFaint,
                  boxSizing: "border-box",
                }}
              >
                {pad2(hour)}:00
              </div>
            ))}
          </div>
          <div style={{ flex: 1, position: "relative", borderLeft: `1px solid ${C.line}`, height: visibleHours.length * rowH }}>
            {visibleHours.map((hour, idx) => (
              <div
                key={hour}
                style={{
                  position: "absolute",
                  top: idx * rowH,
                  left: 0,
                  right: 0,
                  height: rowH,
                  borderTop: idx === 0 ? "none" : `1px solid ${C.line}`,
                  boxSizing: "border-box",
                }}
              />
            ))}
            {positioned.map(({ ev, top }) => {
              const t = eventTypes[ev.eventType] || eventTypes.appointment;
              const confirmed = !!ev.confirmedAt;
              return (
                <button
                  key={ev.id}
                  onClick={() => onEventClick(ev)}
                  style={{
                    position: "absolute",
                    top: top + 2,
                    left: 6,
                    right: 6,
                    textAlign: "left",
                    border: confirmed ? `1px dashed ${t.color}` : "none",
                    cursor: "pointer",
                    borderRadius: 8,
                    padding: "6px 9px",
                    background: confirmed ? "transparent" : t.soft,
                    opacity: confirmed ? 0.6 : 1,
                    fontFamily: FONT_SANS,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 700, color: t.color }}>
                    {confirmed && <CheckCircle2 size={11} strokeWidth={2.5} />}
                    {formatTimeHM(ev.eventTime)} · {t.label}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: C.ink,
                      marginTop: 2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      textDecoration: confirmed ? "line-through" : "none",
                    }}
                  >
                    {ev.title}
                  </div>
                  {ev.location && <div style={{ fontSize: 10.5, color: C.inkFaint, marginTop: 2 }}>{ev.location}</div>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarContent({ mobile, eventDraft, onEventDraftChange, onAddEvent, events, onEdit, eventTypes, onAddCategory }) {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [showAddForm, setShowAddForm] = useState(!mobile);
  const missingRequired = eventDraft.title.trim().length === 0 || !eventDraft.eventDate;
  const isPast = !missingRequired && isPastDateTime(eventDraft.eventDate, eventDraft.eventTime);
  const canAdd = !missingRequired && !isPast;

  // default the add-event panel to collapsed on mobile / expanded on web, but only
  // when switching between the two — the person can still toggle it manually after
  useEffect(() => {
    setShowAddForm(!mobile);
  }, [mobile]);

  const weekDates = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  // if the selected day ever falls outside the displayed week (e.g. after a reload), snap back to Monday
  useEffect(() => {
    const selIso = localISODate(selectedDate);
    if (!weekDates.some((d) => localISODate(d) === selIso)) setSelectedDate(weekDates[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);

  const goPrevWeek = () => {
    setWeekStart((w) => addDays(w, -7));
    setSelectedDate((d) => addDays(d, -7));
  };
  const goNextWeek = () => {
    setWeekStart((w) => addDays(w, 7));
    setSelectedDate((d) => addDays(d, 7));
  };
  const goToday = () => {
    setWeekStart(getWeekStart(new Date()));
    setSelectedDate(new Date());
  };

  const handleAdd = async () => {
    await onAddEvent();
    if (mobile) setShowAddForm(false);
  };

  const weekEnd = addDays(weekStart, 6);
  const rangeLabel =
    weekStart.getMonth() === weekEnd.getMonth()
      ? `${weekStart.getDate()} – ${weekEnd.getDate()} Thg ${MONTHS[weekStart.getMonth()]}, ${weekStart.getFullYear()}`
      : `${weekStart.getDate()} Thg ${MONTHS[weekStart.getMonth()]} – ${weekEnd.getDate()} Thg ${MONTHS[weekEnd.getMonth()]}, ${weekEnd.getFullYear()}`;

  return (
    <div>
      {mobile && !showAddForm ? (
        <button
          onClick={() => setShowAddForm(true)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            border: `1px dashed ${C.line}`,
            borderRadius: 8,
            padding: "10px 14px",
            background: C.card,
            color: C.accent,
            fontFamily: FONT_SANS,
            fontWeight: 600,
            fontSize: 12.5,
            cursor: "pointer",
            marginBottom: 16,
          }}
        >
          <Plus size={15} strokeWidth={2.5} />
          Thêm lịch mới
        </button>
      ) : (
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: mobile ? 16 : 20, marginBottom: mobile ? 16 : 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: mobile ? 13 : 14, color: C.ink }}>Thêm lịch mới</div>
            {mobile && (
              <button
                onClick={() => setShowAddForm(false)}
                title="Thu gọn"
                style={{ border: "none", background: "transparent", color: C.inkFaint, cursor: "pointer", padding: 2 }}
              >
                <ChevronLeft size={14} style={{ transform: "rotate(90deg)" }} />
              </button>
            )}
          </div>
          <EventFormFields draft={eventDraft} onChange={onEventDraftChange} idPrefix="new-event" eventTypes={eventTypes} onAddCategory={onAddCategory} restrictPast />
          <button className={canAdd ? "btn-primary" : undefined}
            onClick={handleAdd}
            disabled={!canAdd}
            title={!canAdd ? (missingRequired ? "Cần nhập tiêu đề và ngày" : "Không thể đặt lịch cho thời điểm đã qua") : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              border: "none",
              borderRadius: 8,
              padding: mobile ? "10px 14px" : "10px 16px",
              background: canAdd ? C.fillAccent : C.line,
              color: canAdd ? "#FFFFFF" : C.inkFaint,
              fontFamily: FONT_SANS,
              fontWeight: 600,
              fontSize: mobile ? 12.5 : 13.5,
              cursor: canAdd ? "pointer" : "not-allowed",
              marginTop: 14,
            }}
          >
            <Plus size={15} strokeWidth={2.5} />
            Thêm vào lịch
          </button>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: mobile ? 6 : 10, flexWrap: "wrap", gap: 8 }}>
        <span style={{ fontFamily: FONT_SANS, fontSize: mobile ? 13.5 : 16, fontWeight: 600, color: C.ink }}>{rangeLabel}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            onClick={goPrevWeek}
            title="Tuần trước"
            style={{ border: `1px solid ${C.line}`, background: C.card, borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: C.inkSoft, display: "flex" }}
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={goToday}
            style={{
              border: `1px solid ${C.line}`,
              background: C.card,
              borderRadius: 6,
              padding: "5px 10px",
              cursor: "pointer",
              color: C.inkSoft,
              fontFamily: FONT_SANS,
              fontSize: 11.5,
              fontWeight: 600,
            }}
          >
            Hôm nay
          </button>
          <button
            onClick={goNextWeek}
            title="Tuần sau"
            style={{ border: `1px solid ${C.line}`, background: C.card, borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: C.inkSoft, display: "flex" }}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {mobile ? (
        <>
          <DayStrip weekDates={weekDates} selectedDate={selectedDate} onSelect={setSelectedDate} events={events} />
          <DayTimeline selectedDate={selectedDate} events={events} onEventClick={onEdit} eventTypes={eventTypes} />
        </>
      ) : (
        <WeekCalendarGrid mobile={false} weekStart={weekStart} events={events} onEventClick={onEdit} eventTypes={eventTypes} />
      )}
    </div>
  );
}

// Danh sách việc con lồng nhau (bất kỳ độ sâu nào) trong Lưu trữ — mỗi việc con hiển thị
// kèm "Tạo ngày ..." và, nếu đã hoàn thành, "Hoàn thành ngày ..." để không bị mất thông tin
// thời gian khi xem lại việc cha đã lưu trữ.
function ArchiveChildList({ items, childrenByParent, expandedTasks, onToggleExpand, onPreviewImage }) {
  return (
    <div
      style={{
        marginTop: 6,
        marginLeft: 12,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        borderLeft: `2px solid ${C.line}`,
        paddingLeft: 10,
      }}
    >
      {items.map((c) => {
        const grandChildren = childrenByParent[c.id] || [];
        const hasGrandChildren = grandChildren.length > 0;
        const isExpanded = expandedTasks.has(c.id);
        return (
          <div key={c.id} style={{ fontFamily: FONT_SANS, fontSize: 12, color: C.inkSoft }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {hasGrandChildren && (
                <button
                  onClick={() => onToggleExpand(c.id)}
                  style={{ border: "none", background: "transparent", color: C.inkSoft, cursor: "pointer", padding: 0, display: "flex" }}
                  title={isExpanded ? "Thu gọn" : "Mở rộng"}
                >
                  <ChevronDown size={12} style={{ transform: isExpanded ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s ease" }} />
                </button>
              )}
              <span
                style={{
                  textDecoration: c.status === "done" ? "line-through" : "none",
                  textDecorationColor: C.inkFaint,
                  color: c.status === "done" ? C.inkSoft : C.ink,
                }}
              >
                {c.title}
              </span>
              {c.status !== "done" && <StatusPill status={c.status} />}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: C.inkFaint }}>Tạo ngày {formatVN(c.createdAt)}</span>
              {c.status === "done" && c.completedAt && (
                <span style={{ fontFamily: FONT_MONO, fontSize: 10, color: C.done }}>Hoàn thành ngày {formatVN(c.completedAt)}</span>
              )}
            </div>
            {(c.attachments || []).length > 0 && (
              <div style={{ marginTop: 6 }}>
                <AttachmentList attachments={c.attachments} onPreviewImage={onPreviewImage} />
              </div>
            )}
            {hasGrandChildren && isExpanded && (
              <ArchiveChildList items={grandChildren} childrenByParent={childrenByParent} expandedTasks={expandedTasks} onToggleExpand={onToggleExpand} onPreviewImage={onPreviewImage} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* Định dạng "9 Thg 4, 2026 · 15:44" cho created_at / last_sign_in_at trả về từ admin_list_users
   — cùng kiểu hiển thị với "Sổ Tài Chính" để 2 app trông đồng bộ. */
function formatDateTimeVN(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.getDate()} Thg ${MONTHS[d.getMonth()]}, ${d.getFullYear()} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function UserTag({ children, color, soft }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "2px 8px",
        borderRadius: 999,
        background: soft,
        color,
        fontSize: 10.5,
        fontWeight: 600,
        fontFamily: FONT_SANS,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
  );
}

// Màu vòng tròn avatar suy ra ổn định từ email (giống colorFor tô màu danh mục bên "Sổ Tài Chính"),
// để mỗi người dùng có 1 màu riêng, dễ phân biệt khi danh sách dài ra.
const USER_AVATAR_PALETTE = [C.accent, C.amber, CAT.blue, C.done, CAT.purple, CAT.slate];
function userColorFor(str) {
  let h = 0;
  for (let i = 0; i < (str || "").length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return USER_AVATAR_PALETTE[Math.abs(h) % USER_AVATAR_PALETTE.length];
}

function UserAvatar({ email, size = 36 }) {
  const letter = (email || "?").trim().charAt(0).toUpperCase();
  const color = userColorFor(email || "");
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: `color-mix(in srgb, ${color} 13%, transparent)`,
        color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: size * 0.4,
      }}
    >
      {letter}
    </div>
  );
}

// Thẻ số liệu KPI ở đầu tab — cùng khuôn với StatCard ở "Tổng quan" (nhãn + icon phía trên, số lớn bên dưới).
function UserStatCard({ icon: Icon, label, value, accent, mobile }) {
  return (
    <div
      style={{
        background: C.card,
        border: `1px solid ${C.line}`,
        borderRadius: 12,
        padding: mobile ? "14px 16px" : "18px 20px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontSize: mobile ? 11.5 : 12, color: C.inkSoft, fontFamily: FONT_SANS, fontWeight: 500 }}>{label}</span>
        <Icon size={16} color={accent} strokeWidth={2} style={{ flexShrink: 0 }} />
      </div>
      <div style={{ marginTop: 10, fontFamily: FONT_MONO, fontSize: mobile ? 22 : 24, fontWeight: 600, letterSpacing: "-0.02em", color: C.ink, lineHeight: 1.25 }}>
        {value}
      </div>
    </div>
  );
}

// Panel xác nhận xoá dùng chung — cùng khuôn với EditTaskModal/EditEventModal trong app này
// (thay cho window.confirm() mặc định của trình duyệt).
function ConfirmModal({ open, title = "Xác nhận xoá", message, confirmLabel = "Xoá", cancelLabel = "Hủy", onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: C.card, borderRadius: 16, padding: 22, width: 400, maxWidth: "100%", border: `1px solid ${C.line}`, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
      >
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: C.ink, marginBottom: 8 }}>{title}</div>
        <div style={{ fontFamily: FONT_SANS, fontSize: 13, color: C.inkSoft, lineHeight: 1.55, marginBottom: 18 }}>{message}</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            style={{
              border: `1px solid ${C.line}`,
              background: "transparent",
              borderRadius: 8,
              padding: "8px 14px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              color: C.inkSoft,
              cursor: "pointer",
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            style={{
              border: "none",
              background: C.fillDanger,
              color: "#fff",
              borderRadius: 8,
              padding: "8px 16px",
              fontFamily: FONT_SANS,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* tab "Người dùng" — chỉ hiện với tài khoản admin: xem/ xác nhận email hộ / cấp quyền admin / xoá tài khoản.
   Bố cục KPI card + tìm kiếm + lọc vai trò + phân trang, cùng khuôn với tab "Người dùng" bên app "Sổ Tài Chính". */
function UsersContent({ mobile, currentUserId, users, loading, error, actingId, onToggleAdmin, onConfirmEmail, onDelete }) {
  const [roleFilter, setRoleFilter] = useState("all"); // "all" | "user" | "admin"
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(null); // { id, email } | null
  const PAGE_SIZE = 5;

  const confirmedCount = users.filter((u) => !!u.email_confirmed_at).length;
  const pendingCount = users.length - confirmedCount;
  const adminCount = users.filter((u) => u.is_admin).length;

  // Chuẩn hoá chuỗi để tìm không phân biệt hoa/thường và không phân biệt dấu tiếng Việt
  // (VD: gõ "thang" vẫn tìm ra "Thắng") — cùng cách app "Sổ Tài Chính" xử lý ô tìm kiếm.
  const normalizeSearch = (s) =>
    (s || "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const searchNormalized = normalizeSearch(search.trim());

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter === "admin" && !u.is_admin) return false;
      if (roleFilter === "user" && u.is_admin) return false;
      if (!searchNormalized) return true;
      return (
        normalizeSearch(u.email).includes(searchNormalized) ||
        normalizeSearch(u.display_name || "").includes(searchNormalized)
      );
    });
  }, [users, roleFilter, searchNormalized]);

  useEffect(() => { setPage(1); }, [roleFilter, searchNormalized]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const pagedUsers = filteredUsers.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE);

  const segmentStyle = (active) => ({
    border: "none",
    cursor: "pointer",
    padding: "5px 12px",
    borderRadius: 6,
    background: active ? C.card : "transparent",
    color: active ? C.ink : C.inkSoft,
    boxShadow: active ? "0 1px 2px rgba(28,27,24,0.08)" : "none",
    fontFamily: FONT_SANS,
    fontSize: 11.5,
    fontWeight: 600,
    whiteSpace: "nowrap",
  });

  const performDelete = () => {
    const target = confirmDelete;
    setConfirmDelete(null);
    if (target) onDelete(target.id);
  };

  return (
    <div>
      {!loading && !error && users.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(4, 1fr)",
            gap: mobile ? 10 : 14,
            marginBottom: mobile ? 16 : 20,
          }}
        >
          <UserStatCard icon={Users} label="Tổng tài khoản" value={users.length} accent={C.accent} mobile={mobile} />
          <UserStatCard icon={BadgeCheck} label="Đã xác nhận email" value={confirmedCount} accent={C.done} mobile={mobile} />
          <UserStatCard icon={Mail} label="Chờ xác nhận" value={pendingCount} accent={pendingCount > 0 ? C.amber : C.inkFaint} mobile={mobile} />
          <UserStatCard icon={ShieldCheck} label="Quản trị viên" value={adminCount} accent={C.danger} mobile={mobile} />
        </div>
      )}

      <SectionCard
        title={
          <div
            style={{
              display: "flex",
              flexDirection: mobile ? "column" : "row",
              alignItems: mobile ? "stretch" : "center",
              justifyContent: "space-between",
              gap: mobile ? 10 : 12,
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <Users size={14} color={C.accent} strokeWidth={2.3} />
              Danh sách người dùng
            </span>
            <div
              style={{
                display: "flex",
                flexDirection: mobile ? "column" : "row",
                alignItems: mobile ? "stretch" : "center",
                gap: 8,
              }}
            >
              <div style={{ position: "relative", flex: mobile ? "none" : "0 0 220px" }}>
                <Search size={13} color={C.inkFaint} style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc email..."
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    border: `1px solid ${C.line}`,
                    borderRadius: 8,
                    padding: "7px 10px 7px 28px",
                    fontFamily: FONT_SANS,
                    fontSize: 12.5,
                    color: C.ink,
                    outline: "none",
                    background: C.card,
                  }}
                />
              </div>
              <div
                style={{
                  display: "inline-flex",
                  background: C.subtle,
                  borderRadius: 8,
                  padding: 4,
                  gap: 2,
                  alignSelf: mobile ? "stretch" : "auto",
                  justifyContent: mobile ? "space-between" : "flex-start",
                }}
              >
                {[
                  { key: "all", label: "Tất cả" },
                  { key: "user", label: "User" },
                  { key: "admin", label: "Admin" },
                ].map((opt) => (
                  <button key={opt.key} onClick={() => setRoleFilter(opt.key)} style={{ ...segmentStyle(roleFilter === opt.key), flex: mobile ? 1 : "none" }}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        }
        mobile={mobile}
      >
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.inkFaint, fontFamily: FONT_SANS, fontSize: 13, padding: "10px 0" }}>

            <Loader2 size={14} className="spin" />
            Đang tải danh sách người dùng...
          </div>
        ) : error ? (
          <div style={{ color: C.danger, fontFamily: FONT_SANS, fontSize: 12.5 }}>{error}</div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState text={users.length === 0 ? "Chưa có người dùng nào." : "Không có tài khoản nào khớp bộ lọc."} />
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {pagedUsers.map((u) => {
                const isSelf = u.id === currentUserId;
                const confirmed = !!u.email_confirmed_at;
                const acting = actingId === u.id;
                return (
                  <div
                    key={u.id}
                    style={{
                      border: `1px solid ${C.line}`,
                      borderRadius: 12,
                      padding: mobile ? "10px 12px" : "12px 14px",
                      display: "flex",
                      flexDirection: mobile ? "column" : "row",
                      alignItems: mobile ? "stretch" : "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
                      <UserAvatar email={u.email} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 13.5, color: C.ink, wordBreak: "break-all" }}>
                            {u.display_name || u.email}
                          </span>
                          {isSelf && <UserTag color={C.amber} soft={C.amberSoft}>Bạn</UserTag>}
                          {u.is_admin ? (
                            <UserTag color={C.accent} soft={C.accentSoft}>
                              <ShieldCheck size={10} strokeWidth={2.5} />
                              Admin
                            </UserTag>
                          ) : (
                            <UserTag color={C.inkSoft} soft={C.line}>
                              <UserRound size={10} strokeWidth={2.5} />
                              User
                            </UserTag>
                          )}
                          {confirmed ? (
                            <UserTag color={C.done} soft={C.doneSoft}>
                              <BadgeCheck size={10} strokeWidth={2.5} />
                              Đã xác nhận email
                            </UserTag>
                          ) : (
                            <UserTag color={C.danger} soft={C.dangerSoft}>Chưa xác nhận email</UserTag>
                          )}
                        </div>
                        {u.display_name && (
                          <div style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.inkSoft, marginTop: 2, wordBreak: "break-all" }}>
                            {u.email}
                          </div>
                        )}
                        <div
                          style={{
                            marginTop: 10,
                            paddingLeft: 8,
                            borderLeft: `2px solid ${C.line}`,
                            display: "flex",
                            flexDirection: "column",
                            gap: mobile ? 8 : 10,
                          }}
                        >
                          <div style={mobile ? { fontSize: 11 } : { display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
                            <span style={{ color: C.inkFaint, minWidth: mobile ? "auto" : 118, display: "block" }}>
                              Tham gia
                            </span>
                            <span style={{ fontFamily: FONT_MONO, color: C.ink, display: "block" }}>{formatDateTimeVN(u.created_at)}</span>
                          </div>
                          {u.last_sign_in_at && (
                            <div style={mobile ? { fontSize: 11 } : { display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
                              <span style={{ color: C.inkFaint, minWidth: mobile ? "auto" : 118, display: "block" }}>
                                Đăng nhập gần nhất
                              </span>
                              <span style={{ fontFamily: FONT_MONO, color: C.ink, display: "block" }}>{formatDateTimeVN(u.last_sign_in_at)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6, flexShrink: 0, flexWrap: "wrap", marginLeft: mobile ? 46 : 0 }}>
                      {!confirmed && (
                        <button
                          onClick={() => onConfirmEmail(u.id)}
                          disabled={acting}
                          title="Xác nhận email này hộ người dùng"
                          style={{
                            display: "flex", alignItems: "center", gap: 5,
                            border: `1px solid ${C.line}`, background: C.card, borderRadius: 8, padding: "6px 10px",
                            color: C.accent, cursor: acting ? "not-allowed" : "pointer",
                            fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600,
                          }}
                        >
                          {acting ? <Loader2 size={13} className="spin" /> : <MailCheck size={13} strokeWidth={2.3} />}
                          Xác nhận email
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          onClick={() => onToggleAdmin(u.id, !u.is_admin)}
                          disabled={acting}
                          title={u.is_admin ? "Thu hồi quyền admin" : "Cấp quyền admin"}
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "center",
                            width: 30, height: 30, border: `1px solid ${C.line}`, background: C.card, borderRadius: 8,
                            color: C.inkSoft, cursor: acting ? "not-allowed" : "pointer",
                          }}
                        >
                          {u.is_admin ? <ShieldOff size={14} strokeWidth={2.3} /> : <ShieldCheck size={14} strokeWidth={2.3} />}
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          onClick={() => setConfirmDelete({ id: u.id, email: u.email })}
                          disabled={acting}
                          title="Xoá tài khoản này"
                          style={{
                            display: "flex", alignItems: "center", justifyContent: "center",
                            width: 30, height: 30, border: `1px solid ${C.dangerSoft}`, background: C.card, borderRadius: 8,
                            color: C.danger, cursor: acting ? "not-allowed" : "pointer",
                          }}
                        >
                          <Trash2 size={14} strokeWidth={2.3} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredUsers.length > PAGE_SIZE && (
              <div
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
                  marginTop: 14, paddingTop: 12, borderTop: `1px solid ${C.line}`,
                  flexDirection: mobile ? "column" : "row",
                }}
              >
                <span style={{ fontFamily: FONT_SANS, fontSize: 11.5, color: C.inkFaint }}>
                  Trang {pageSafe}/{totalPages} · {filteredUsers.length} tài khoản
                </span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    disabled={pageSafe <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    style={{
                      border: `1px solid ${C.line}`, background: C.card, borderRadius: 8, padding: "6px 12px",
                      fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600, color: C.ink,
                      cursor: pageSafe <= 1 ? "not-allowed" : "pointer", opacity: pageSafe <= 1 ? 0.45 : 1,
                    }}
                  >
                    Trước
                  </button>
                  <button
                    disabled={pageSafe >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    style={{
                      border: `1px solid ${C.line}`, background: C.card, borderRadius: 8, padding: "6px 12px",
                      fontFamily: FONT_SANS, fontSize: 11.5, fontWeight: 600, color: C.ink,
                      cursor: pageSafe >= totalPages ? "not-allowed" : "pointer", opacity: pageSafe >= totalPages ? 0.45 : 1,
                    }}
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </SectionCard>

      <ConfirmModal
        open={!!confirmDelete}
        title="Xoá tài khoản"
        message={`Xoá vĩnh viễn tài khoản "${confirmDelete?.email}"? Toàn bộ công việc và lịch của tài khoản này sẽ bị xoá theo và không thể khôi phục.`}
        onConfirm={performDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

function ArchiveContent({ mobile, archiveGroups, onRestore, onDelete, childrenByParent, expandedTasks, onToggleExpand, onPreviewImage }) {
  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          background: C.accentSoft,
          color: C.accent,
          borderRadius: 8,
          padding: "7px 10px",
          marginBottom: 16,
          fontFamily: FONT_SANS,
          fontSize: 11.5,
          fontWeight: 600,
        }}
      >
        <Clock3 size={13} strokeWidth={2.5} />
        Chỉ lưu {ARCHIVE_RETENTION_DAYS} ngày gần nhất · việc hoàn thành quá {ARCHIVE_RETENTION_DAYS} ngày sẽ tự động bị xoá cùng tài liệu đính kèm
      </div>

      {archiveGroups.length === 0 ? (
        <EmptyState text="Chưa có công việc nào được lưu trữ. Hoàn thành một việc để lưu vào đây." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {archiveGroups.map(([date, items]) => (
            <div key={date}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8, borderBottom: `1px solid ${C.line}`, paddingBottom: 6 }}>
                <span style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: mobile ? 14 : 15.5, color: C.ink }}>{formatVN(date)}</span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 11, color: C.inkFaint }}>{items.length} việc</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {items.map((t) => (
                  <div key={t.id} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: mobile ? "10px 12px" : "11px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontFamily: FONT_SANS,
                            fontSize: mobile ? 13 : 14,
                            color: C.ink,
                            fontWeight: 500,
                            textDecoration: "line-through",
                            textDecorationColor: C.inkFaint,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                          }}
                        >
                          {t.title}
                        </div>
                        <div style={{ fontFamily: FONT_MONO, fontSize: 10.5, color: C.inkFaint, marginTop: 3 }}>Tạo {formatVN(t.createdAt)}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          onClick={() => onRestore(t.id)}
                          title="Khôi phục về đang thực hiện"
                          style={{ border: `1px solid ${C.line}`, background: "transparent", borderRadius: 6, padding: "5px 7px", cursor: "pointer", color: C.inkSoft }}
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          onClick={() => onDelete(t.id)}
                          title="Xoá vĩnh viễn"
                          style={{ border: `1px solid ${C.line}`, background: "transparent", borderRadius: 6, padding: "5px 7px", cursor: "pointer", color: C.danger }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <TaskTimerStrip task={t} />
                    {(t.attachments || []).length > 0 && (
                      <div style={{ marginTop: 8, padding: "8px 10px", background: C.doneSoft, borderRadius: 8 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            fontFamily: FONT_SANS,
                            fontSize: 11,
                            fontWeight: 600,
                            color: C.done,
                            marginBottom: 6,
                          }}
                        >
                          <Paperclip size={11} strokeWidth={2.5} />
                          Tài liệu đính kèm · {t.attachments.length}
                        </div>
                        <AttachmentList attachments={t.attachments} onPreviewImage={onPreviewImage} />
                      </div>
                    )}
                    {(childrenByParent[t.id] || []).length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <button
                          onClick={() => onToggleExpand(t.id)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            border: "none",
                            background: "transparent",
                            color: C.inkSoft,
                            cursor: "pointer",
                            padding: 0,
                            fontFamily: FONT_SANS,
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          <ChevronDown
                            size={13}
                            style={{
                              transform: expandedTasks.has(t.id) ? "rotate(0deg)" : "rotate(-90deg)",
                              transition: "transform 0.15s ease",
                            }}
                          />
                          {(childrenByParent[t.id] || []).length} việc con
                        </button>
                        {expandedTasks.has(t.id) && (
                          <ArchiveChildList
                            items={childrenByParent[t.id] || []}
                            childrenByParent={childrenByParent}
                            expandedTasks={expandedTasks}
                            onToggleExpand={onToggleExpand}
                            onPreviewImage={onPreviewImage}
                          />
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const GLOBAL_STYLE = `
  ${THEME_CSS}
  @keyframes fuse-flicker { 0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } 50% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.7; } }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .spin { animation: spin 1s linear infinite; }
  /* ---- PWA trên điện thoại: khi mở từ màn hình chính (standalone), chặn hiệu ứng
     cuộn nẩy (rubber-banding) làm lộ khoảng trắng phía sau, và chặn zoom 2 ngón tay ngoài ý muốn ---- */
  html, body {
    height: 100%;
    margin: 0;
    background: ${C.paper};
    color: ${C.ink};
    font-family: ${FONT_SANS};
    overscroll-behavior: none;
    touch-action: pan-x pan-y;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    -webkit-tap-highlight-color: transparent;
  }
  button, input, select, textarea { font-family: inherit; }
  ::selection { background: rgba(201, 100, 66, 0.2); }
  /* hiệu ứng nhẹ khi chuyển tab (giống app Nhật Ký Giao Dịch) */
  @keyframes tab-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  .animate-tab-in { animation: tab-in 180ms ease-out; }
  @media (prefers-reduced-motion: reduce) { .animate-tab-in { animation: none; } }
  /* mục điều hướng: nền nhạt khi rê chuột */
  .nav-item:not(.is-active):hover { background: ${C.subtle} !important; color: ${C.ink} !important; }
  .icon-btn:hover, .ghost-btn:hover { background: ${C.subtle} !important; }
  .btn-primary:hover { background: ${C.fillAccentHover} !important; }
  /* chiều cao khung nhìn: 100vh cho trình duyệt cũ, 100dvh (trừ thanh địa chỉ động) cho trình duyệt mới */
  .app-shell { height: 100vh; height: 100dvh; }
`;

// Hiển thị "Good morning/afternoon/evening, [tên hiển thị]" kèm icon Sun/CloudSun/Moon —
// tự cập nhật lại mỗi phút, phòng trường hợp người dùng mở app xuyên qua mốc chuyển buổi
// (VD: đang mở app từ 11h59 sáng sang 12h00 trưa) mà không cần tải lại trang.
function Greeting({ name, size = 13, style }) {
  const [period, setPeriod] = useState(() => getGreetingPeriod());
  useEffect(() => {
    const id = setInterval(() => setPeriod(getGreetingPeriod()), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  const { label, Icon, color } = period;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: FONT_SANS, ...style }}>
      <Icon size={size + 3} style={{ color, flexShrink: 0 }} />
      <span>
        <span style={{ fontWeight: 500, color: C.inkSoft }}>{label}</span>
        {", "}
        <span style={{ fontWeight: 600, color: C.ink }}>{name}</span>
      </span>
    </span>
  );
}

/* ==================== auth: login / register / forgot password ==================== */
function AuthScreen({ mobile, initialMode = "login" }) {
  // login | register | forgot | reset — "reset" là màn hình đặt mật khẩu MỚI sau khi bấm
  // vào link trong email "quên mật khẩu" (Supabase tự đưa app về đúng trạng thái này qua
  // sự kiện PASSWORD_RECOVERY, xem initialMode được App() truyền xuống).
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { setMode(initialMode); }, [initialMode]);

  const inputStyle = {
    width: "100%",
    border: `1px solid ${C.line}`,
    borderRadius: 8,
    padding: "10px 12px 10px 34px",
    fontFamily: FONT_SANS,
    fontSize: 13.5,
    color: C.ink,
    outline: "none",
    boxSizing: "border-box",
    background: C.card,
  };

  const resetMessages = () => {
    setError("");
    setMessage("");
  };

  const switchMode = (m) => {
    setMode(m);
    resetMessages();
    setPassword("");
    setConfirmPassword("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) {
      setError(err.message === "Invalid login credentials" ? "Email hoặc mật khẩu không đúng." : err.message);
      return;
    }
    localStorage.setItem(LOGIN_AT_KEY, String(Date.now()));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!displayNameInput.trim()) {
      setError("Vui lòng nhập tên hiển thị.");
      return;
    }
    if (!email.trim()) {
      setError("Vui lòng nhập email.");
      return;
    }
    const issues = passwordIssues(password);
    if (issues.length > 0) {
      setError("Mật khẩu cần có " + issues.join(", ") + ".");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }
    setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayNameInput.trim() } },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    // Nếu dự án Supabase KHÔNG bật "Confirm email", signUp trả về session ngay và
    // người dùng coi như đã đăng nhập luôn; nếu có bật, cần xác nhận qua email trước.
    if (data?.session) {
      localStorage.setItem(LOGIN_AT_KEY, String(Date.now()));
    } else {
      setMessage("Đăng ký thành công! Kiểm tra email để xác nhận tài khoản, sau đó đăng nhập.");
      setMode("login");
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim()) {
      setError("Vui lòng nhập email đã đăng ký.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setMessage("Đã gửi email đặt lại mật khẩu (nếu email này đã đăng ký). Vui lòng kiểm tra hộp thư.");
  };

  // "Quên mật khẩu" -> tạo mật khẩu MỚI và GHI ĐÈ trực tiếp lên mật khẩu cũ — người dùng
  // bấm vào link trong email, Supabase tự mở app ở đúng trạng thái "reset", rồi nhập mật
  // khẩu mới ở đây. Cùng cơ chế với app "Sổ Tài Chính".
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    const issues = passwordIssues(password);
    if (issues.length > 0) {
      setError("Mật khẩu cần có " + issues.join(", ") + ".");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError(err.message || "Không đặt lại được mật khẩu.");
      return;
    }
    setMessage("Đặt lại mật khẩu thành công! Bạn đã được đăng nhập bằng mật khẩu mới.");
  };

  const submitHandler =
    mode === "login" ? handleLogin : mode === "register" ? handleRegister : mode === "forgot" ? handleForgot : handleResetSubmit;

  const subtitles = {
    login: "Đăng nhập để tiếp tục",
    register: "Tạo tài khoản mới",
    forgot: "Khôi phục mật khẩu",
    reset: "Đặt mật khẩu mới",
  };

  return (
    <div style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: FONT_SANS }}>
      <style>{GLOBAL_STYLE}</style>
      <div style={{ width: 380, maxWidth: "100%", background: C.card, borderRadius: 16, padding: mobile ? 22 : 24, border: `1px solid ${C.line}`, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22, color: C.ink }}>Việc Của Tôi</div>
          <div style={{ fontSize: 12, color: C.inkFaint, marginTop: 4 }}>{subtitles[mode]}</div>
        </div>

        {error && (
          <div style={{ background: C.dangerSoft, color: C.danger, borderRadius: 8, padding: "8px 10px", fontSize: 12, marginBottom: 12 }}>{error}</div>
        )}
        {message && (
          <div style={{ background: C.doneSoft, color: C.done, borderRadius: 8, padding: "8px 10px", fontSize: 12, marginBottom: 12 }}>{message}</div>
        )}

        <form onSubmit={submitHandler} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode !== "reset" && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.inkFaint, display: "block", marginBottom: 4 }}>Email</label>
              <div style={{ position: "relative" }}>
                <Mail size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: C.inkFaint }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@gmail.com"
                  style={inputStyle}
                  autoComplete="username"
                />
              </div>
            </div>
          )}

          {mode === "register" && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.inkFaint, display: "block", marginBottom: 4 }}>Tên hiển thị</label>
              <div style={{ position: "relative" }}>
                <UserRound size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: C.inkFaint }} />
                <input
                  type="text"
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  placeholder="VD: Thắng Huỳnh"
                  style={inputStyle}
                  autoComplete="name"
                />
              </div>
            </div>
          )}

          {mode !== "forgot" && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.inkFaint, display: "block", marginBottom: 4 }}>
                {mode === "reset" ? "Mật khẩu mới" : "Mật khẩu"}
              </label>
              <div style={{ position: "relative" }}>
                <KeyRound size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: C.inkFaint }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{ ...inputStyle, paddingRight: 36 }}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: "none", background: "transparent", color: C.inkFaint, cursor: "pointer", display: "flex" }}
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {(mode === "register" || mode === "reset") && (
                <div style={{ fontSize: 10.5, color: C.inkFaint, marginTop: 5, lineHeight: 1.5 }}>
                  Tối thiểu 8 ký tự, gồm ít nhất 1 chữ HOA, 1 chữ số và 1 ký tự đặc biệt.
                </div>
              )}
            </div>
          )}

          {(mode === "register" || mode === "reset") && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: C.inkFaint, display: "block", marginBottom: 4 }}>Nhập lại mật khẩu</label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                style={{ ...inputStyle, paddingLeft: 12 }}
                autoComplete="new-password"
              />
            </div>
          )}

          {mode === "login" && (
            <div style={{ textAlign: "right" }}>
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                style={{ border: "none", background: "transparent", color: C.accent, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          <button className={loading ? undefined : "btn-primary"}
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              border: "none",
              borderRadius: 8,
              padding: "11px 14px",
              background: loading ? C.line : C.fillAccent,
              color: loading ? C.inkFaint : "#FFFFFF",
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: 13.5,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {loading && <Loader2 size={14} className="spin" />}
            {mode === "login" && (loading ? "Đang xử lý..." : "Đăng nhập")}
            {mode === "register" && (loading ? "Đang xử lý..." : "Đăng ký")}
            {mode === "forgot" && (loading ? "Đang xử lý..." : "Gửi email đặt lại mật khẩu")}
            {mode === "reset" && (loading ? "Đang xử lý..." : "Lưu mật khẩu mới")}
          </button>
        </form>

        {mode !== "reset" && (
          <div style={{ textAlign: "center", marginTop: 16, fontSize: 12, fontFamily: FONT_SANS, color: C.inkFaint }}>
            {mode === "login" && (
              <>
                Chưa có tài khoản?{" "}
                <button onClick={() => switchMode("register")} style={{ border: "none", background: "transparent", color: C.accent, fontWeight: 700, cursor: "pointer", padding: 0 }}>
                  Đăng ký
                </button>
              </>
            )}
            {mode === "register" && (
              <>
                Đã có tài khoản?{" "}
                <button onClick={() => switchMode("login")} style={{ border: "none", background: "transparent", color: C.accent, fontWeight: 700, cursor: "pointer", padding: 0 }}>
                  Đăng nhập
                </button>
              </>
            )}
            {mode === "forgot" && (
              <button onClick={() => switchMode("login")} style={{ border: "none", background: "transparent", color: C.accent, fontWeight: 700, cursor: "pointer", padding: 0 }}>
                ← Quay lại đăng nhập
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== main app: owns all state, renders layout + tabs ==================== */
export default function App() {
  // ---------- auth ----------
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false); // đã kiểm tra xong phiên đăng nhập ban đầu chưa
  // Ép màn hình đăng nhập về đúng chế độ "reset" (đặt mật khẩu mới) khi người dùng bấm vào
  // link trong email "quên mật khẩu" — cùng cơ chế với app "Sổ Tài Chính".
  const [authScreenMode, setAuthScreenMode] = useState("login");
  const user = session?.user || null;
  const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "";

  // ---------- profile (is_admin) + tab "Người dùng" ----------
  const [profile, setProfile] = useState(null); // { id, email, display_name, is_admin }
  const isAdmin = !!profile?.is_admin;
  const [userList, setUserList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [actingUserId, setActingUserId] = useState(null); // id đang xử lý (disable nút trong lúc chờ)

  const navItems = useMemo(() => (isAdmin ? [...NAV_ITEMS, USERS_NAV_ITEM] : NAV_ITEMS), [isAdmin]);

  const fetchUsers = async () => {
    setUsersLoading(true);
    setUsersError(null);
    const { data, error } = await supabase.rpc("admin_list_users");
    if (error) setUsersError(error.message);
    else setUserList(data || []);
    setUsersLoading(false);
  };

  const handleToggleAdmin = async (targetId, makeAdmin) => {
    setActingUserId(targetId);
    const { error } = await supabase.rpc("admin_set_admin", { target_id: targetId, make_admin: makeAdmin });
    setActingUserId(null);
    if (error) {
      alert("Không cập nhật được quyền admin: " + error.message);
      return;
    }
    setUserList((prev) => prev.map((u) => (u.id === targetId ? { ...u, is_admin: makeAdmin } : u)));
  };

  const handleConfirmEmail = async (targetId) => {
    setActingUserId(targetId);
    const { error } = await supabase.rpc("admin_confirm_email", { target_id: targetId });
    setActingUserId(null);
    if (error) {
      alert("Không xác nhận được email: " + error.message);
      return;
    }
    setUserList((prev) => prev.map((u) => (u.id === targetId ? { ...u, email_confirmed_at: new Date().toISOString() } : u)));
  };

  const handleDeleteUser = async (targetId) => {
    // đã được xác nhận bằng ConfirmModal trong UsersContent trước khi gọi tới đây
    setActingUserId(targetId);
    const { error } = await supabase.rpc("admin_delete_user", { target_id: targetId });
    setActingUserId(null);
    if (error) {
      alert("Không xoá được tài khoản: " + error.message);
      return;
    }
    setUserList((prev) => prev.filter((u) => u.id !== targetId));
  };

  useEffect(() => {
    // Kiểm tra phiên hiện có (nếu trước đó đã đăng nhập, Supabase tự lưu trong localStorage)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      setAuthChecked(true);
    });
    // Lắng nghe mọi thay đổi đăng nhập/đăng xuất/làm mới token
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === "SIGNED_IN" && !localStorage.getItem(LOGIN_AT_KEY)) {
        localStorage.setItem(LOGIN_AT_KEY, String(Date.now()));
      }
      if (event === "SIGNED_OUT") {
        localStorage.removeItem(LOGIN_AT_KEY);
      }
      if (event === "PASSWORD_RECOVERY") {
        setAuthScreenMode("reset");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Buộc đăng xuất sau đúng 24h kể từ lúc đăng nhập (không phải 24h kể từ lần mở app gần nhất) —
  // kiểm tra ngay khi mở app và mỗi phút sau đó.
  useEffect(() => {
    const checkExpiry = () => {
      const loginAt = Number(localStorage.getItem(LOGIN_AT_KEY) || 0);
      if (loginAt && Date.now() - loginAt >= SESSION_MAX_MS) {
        localStorage.removeItem(LOGIN_AT_KEY);
        supabase.auth.signOut();
      }
    };
    checkExpiry();
    const id = setInterval(checkExpiry, 60000);
    return () => clearInterval(id);
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem(LOGIN_AT_KEY);
    supabase.auth.signOut();
  };

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [view, setView] = useState("dashboard");

  // tải lại danh sách người dùng mỗi khi mở tab "Người dùng" (chỉ admin mới thấy tab này)
  useEffect(() => {
    if (view === "users" && isAdmin) fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, isAdmin]);

  // phòng trường hợp quyền admin bị thu hồi trong lúc đang mở tab này — tự chuyển về Tổng quan
  useEffect(() => {
    if (view === "users" && !isAdmin) setView("dashboard");
  }, [view, isAdmin]);
  const [device, setDevice] = useState(detectDevice);
  const [input, setInput] = useState("");
  // Hạn chót của công việc MỚI đang soạn trên thanh thêm việc — để trống thì addTask() tự điền
  // "ngày tạo" (xem addTask bên dưới), không ép người dùng phải chọn ngày mỗi lần thêm việc.
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskDueTime, setTaskDueTime] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: "", dueDate: "", dueTime: "" });
  // id việc đang được "nhảy tới" từ mục Lịch bên Tổng quan — chỉ dùng để cuộn + lóe sáng thẻ việc
  // trong tab Công việc; không mở modal gì cả (xem openAgendaItem + useEffect liên quan bên dưới).
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState(null); // việc đang chờ xác nhận xoá
  const [events, setEvents] = useState([]);
  const [eventDraft, setEventDraft] = useState(emptyEventForm);
  const [editingEventId, setEditingEventId] = useState(null);
  const [editEventDraft, setEditEventDraft] = useState(emptyEventForm);
  // sub-task / cha-con: task nào đang mở rộng để xem con, panel thêm con đang mở cho task nào
  const [expandedTasks, setExpandedTasks] = useState(() => new Set());
  // ảnh đang được xem lớn (lightbox) từ kết quả công việc trong Lưu trữ — { url, name } hoặc null
  const [previewImage, setPreviewImage] = useState(null);
  const [addingSubtaskFor, setAddingSubtaskFor] = useState(null);
  const [subtaskInput, setSubtaskInput] = useState("");
  // giao diện Sáng / Tối: nhớ trong trình duyệt, áp bằng class "dark" trên <html>
  const [theme, setTheme] = useState(readSavedTheme);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* bỏ qua nếu trình duyệt chặn localStorage */
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#181715" : "#FAF9F5");
  }, [theme]);
  const toggleTheme = () => setTheme((prev) => (prev === "light" ? "dark" : "light"));

  // thanh bên (bản web) thu gọn / mở rộng
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSavedSidebarCollapsed);
  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      /* bỏ qua nếu trình duyệt chặn localStorage */
    }
  }, [sidebarCollapsed]);
  const toggleSidebar = () => setSidebarCollapsed((v) => !v);
  const themeTitle = theme === "light" ? "Chuyển sang Giao diện Tối" : "Chuyển sang Giao diện Sáng";

  // user-created calendar categories, layered on top of BASE_EVENT_TYPES (see "+ Thêm danh mục mới");
  // được lưu trong bảng event_categories và nạp lại mỗi lần đăng nhập
  const [customEventTypes, setCustomEventTypes] = useState({});
  const eventTypes = useMemo(() => {
    const custom = {};
    Object.entries(customEventTypes).forEach(([key, def]) => {
      const color = resolveCategoryColor(def.color);
      custom[key] = { ...def, color, soft: softOf(color) };
    });
    return { ...BASE_EVENT_TYPES, ...custom };
  }, [customEventTypes]);
  const [, setTick] = useState(0);
  // Bản mới nhất của danh sách việc/lịch — để bộ đếm dọn dẹp mỗi phút đọc được mà không phải chạy
  // tác vụ phụ (xoá DB / Storage) bên trong hàm cập nhật state.
  const tasksRef = useRef([]);
  const eventsRef = useRef([]);
  tasksRef.current = tasks;
  eventsRef.current = events;
  // Theo dõi khi người dùng TỰ TAY bấm nút chuyển Web/App: nếu có, không tự động
  // ghi đè lựa chọn đó nữa mỗi khi cửa sổ đổi kích thước (giống cơ chế bên app "Sổ Tài Chính").
  const manualOverride = useRef(false);

  useEffect(() => {
    const onResize = () => { if (!manualOverride.current) setDevice(detectDevice()); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleDeviceChange = (v) => {
    manualOverride.current = true;
    setDevice(v);
  };

  // load tasks + calendar events from Supabase once the user is logged in (RLS lọc theo
  // user_id = auth.uid() nên chỉ cần đăng nhập là dbFetchTasks/dbFetchEvents tự trả đúng dữ liệu)
  useEffect(() => {
    if (!session) {
      // chưa đăng nhập (hoặc vừa đăng xuất): không gọi DB, dọn sạch state cũ
      setTasks([]);
      setEvents([]);
      setCustomEventTypes({});
      setProfile(null);
      setUserList([]);
      if (authChecked) setLoading(false);
      return;
    }
    supabase
      .from("profiles")
      .select("id, email, display_name, is_admin")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error) {
          // Log ra Console để dễ chẩn đoán (VD: RLS chặn đọc, bảng profiles thiếu cột,...)
          console.error("Không lấy được hồ sơ người dùng (profiles):", error.message);
          setProfile(null);
          return;
        }
        if (data) {
          setProfile(data);
          return;
        }
        // Chưa có dòng profiles cho tài khoản này (VD: tài khoản được tạo trước khi có
        // trigger on_auth_user_created) — gọi RPC để tự tạo bù (luôn is_admin = false;
        // chỉ admin khác mới cấp quyền được, xem admin_set_admin trong schema.sql).
        const { data: created, error: createErr } = await supabase.rpc("ensure_profile");
        if (createErr) {
          console.error("Không tạo được hồ sơ người dùng (profiles):", createErr.message);
          setProfile(null);
        } else {
          setProfile(created);
        }
      });
    setLoading(true);
    // danh mục lịch tự tạo không quan trọng bằng việc/lịch: nạp lỗi thì vẫn cho vào app, chỉ ghi log
    const loadCategories = dbFetchCategories().catch((err) => {
      console.warn("Không nạp được danh mục lịch tự tạo:", err.message);
      return {};
    });
    Promise.all([dbFetchTasks(), dbFetchEvents(), loadCategories])
      .then(([taskRows, eventRows, categoryMap]) => {
        // drop any archived (done) PARENT tasks that already fell outside the 7-day
        // retention window while the app was closed (and clean them up in storage too);
        // their children get dropped from state alongside them (DB cascades on delete)
        const { expiredRoots, doomedIds, paths } = findExpiredTasks(taskRows);
        if (expiredRoots.length > 0) {
          // xoá dòng trong DB trước, xong mới dọn tệp thật trong Storage (DB không tự xoá tệp)
          Promise.all(expiredRoots.map((t) => dbDeleteTask(t.id)))
            .then(() => removeStorageFiles(paths))
            .catch(() => {});
        }
        setTasks(taskRows.filter((t) => !doomedIds.has(t.id)));

        // drop any confirmed events that already passed their 3-day auto-delete window
        // while the app was closed (and clean them up in storage too)
        const expiredEvents = eventRows.filter(isConfirmedExpired);
        expiredEvents.forEach((ev) => dbDeleteEvent(ev.id).catch(() => {}));
        setEvents(eventRows.filter((ev) => !isConfirmedExpired(ev)));
        setCustomEventTypes(categoryMap);
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [session, authChecked]);

  // re-render every minute so live "doing" timers stay accurate, and sweep away
  // archived tasks past their 7-day retention window and confirmed calendar
  // events that have just crossed their 3-day auto-delete window
  useEffect(() => {
    const id = setInterval(() => {
      setTick((n) => n + 1);

      const { expiredRoots, doomedIds, paths } = findExpiredTasks(tasksRef.current);
      if (expiredRoots.length > 0) {
        setTasks((prev) => prev.filter((t) => !doomedIds.has(t.id)));
        Promise.all(expiredRoots.map((t) => dbDeleteTask(t.id)))
          .then(() => removeStorageFiles(paths))
          .catch(() => {});
      }

      const expiredEvents = eventsRef.current.filter(isConfirmedExpired);
      if (expiredEvents.length > 0) {
        const expiredEventIds = new Set(expiredEvents.map((ev) => ev.id));
        setEvents((prev) => prev.filter((ev) => !expiredEventIds.has(ev.id)));
        expiredEvents.forEach((ev) => dbDeleteEvent(ev.id).catch(() => {}));
      }
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const mobile = device === "mobile";

  // ---------- tài liệu đính kèm (tệp + liên kết) ----------
  // Các hàm này NÉM LỖI lên để AttachmentPanel hiện ngay tại thẻ công việc (không dùng alert).
  const patchTask = (taskId, fn) => setTasks((prev) => prev.map((t) => (t.id === taskId ? fn(t) : t)));

  const addTaskFiles = async (taskId, fileList) => {
    const errors = [];
    for (const file of Array.from(fileList || [])) {
      try {
        const att = await dbAddFileAttachment(taskId, file, user.id);
        patchTask(taskId, (t) => ({ ...t, attachments: [...(t.attachments || []), att] }));
      } catch (err) {
        errors.push(err.message);
      }
    }
    if (errors.length > 0) throw new Error(errors.join("\n"));
  };

  const addTaskLink = async (taskId, rawUrl, rawName) => {
    const url = normalizeLink(rawUrl);
    if (!url) {
      throw new Error("Liên kết không hợp lệ. Hãy dán địa chỉ web đầy đủ (VD: https://chatgpt.com/share/...).");
    }
    const name = (rawName || "").trim() || linkHost(url);
    const att = await dbAddLinkAttachment(taskId, { name, url });
    patchTask(taskId, (t) => ({ ...t, attachments: [...(t.attachments || []), att] }));
  };

  const removeTaskAttachment = async (taskId, att) => {
    await dbDeleteAttachment(att);
    patchTask(taskId, (t) => ({ ...t, attachments: (t.attachments || []).filter((a) => a.id !== att.id) }));
  };

  const addTask = async () => {
    const title = input.trim();
    if (!title) return;
    const createdAt = todayISO();
    // Hạn chót: để trống ngày thì hạn = ngày tạo (hôm nay); có ngày mà để trống giờ thì hiểu là
    // hạn trong cả ngày đó, không chốt giờ cụ thể.
    const dueDate = taskDueDate || createdAt;
    const dueTime = taskDueDate ? taskDueTime || null : null;
    const draft = {
      title,
      status: "todo",
      createdAt,
      dueDate,
      dueTime,
    };
    setInput("");
    setTaskDueDate("");
    setTaskDueTime("");
    try {
      const saved = await dbInsertTask(draft);
      setTasks((prev) => [saved, ...prev]);
    } catch (err) {
      alert("Không thêm được việc: " + err.message);
    }
  };

  const toggleExpand = (id) => {
    setExpandedTasks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddSubtask = (parentId) => {
    setAddingSubtaskFor(parentId);
    setSubtaskInput("");
    setExpandedTasks((prev) => new Set(prev).add(parentId));
  };
  const cancelAddSubtask = () => {
    setAddingSubtaskFor(null);
    setSubtaskInput("");
  };
  const confirmAddSubtask = async (parentId) => {
    const title = subtaskInput.trim();
    if (!title) return;
    const draft = {
      title,
      status: "todo",
      createdAt: todayISO(),
      parentId,
    };
    setSubtaskInput("");
    setAddingSubtaskFor(null);
    try {
      const saved = await dbInsertTask(draft);
      setTasks((prev) => [saved, ...prev]);
    } catch (err) {
      alert("Không thêm được việc con: " + err.message);
    }
  };

  const setStatus = async (id, newStatus) => {
    const current = tasks.find((t) => t.id === id);
    if (!current) return;
    const block = statusChangeBlock(tasks, current, newStatus);
    if (block) {
      if (block.message) alert(block.message);
      return;
    }
    let { startedAt, completedAt, completedAtTs } = current;
    if (newStatus === "doing" && !startedAt) startedAt = new Date().toISOString();
    if (newStatus === "done") {
      if (!startedAt) startedAt = new Date().toISOString();
      completedAt = todayISO();
      completedAtTs = Date.now();
    } else {
      completedAt = null;
      completedAtTs = null;
    }
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: newStatus, startedAt, completedAt, completedAtTs } : t)));
    try {
      await dbUpdateTaskStatus(id, { status: newStatus, startedAt, completedAt, completedAtTs });
    } catch (err) {
      alert("Không lưu được thay đổi: " + err.message);
    }
  };

  const handleStatusClick = (task, newStatus) => setStatus(task.id, newStatus);

  const restoreTask = (id) => setStatus(id, "doing");

  const deleteTask = async (id) => {
    // Xoá cả nhánh: task này + toàn bộ hậu duệ (con, cháu, chắt...) ở mọi cấp.
    // DB tự cascade xoá các dòng (kể cả dòng tài liệu); state cập nhật ngay cho khớp. Tệp thật trong
    // Storage thì DB KHÔNG tự xoá, nên gom đường dẫn trước rồi dọn sau khi xoá DB thành công.
    const doomedIds = new Set([id, ...collectDescendantIds(tasks, [id])]);
    const paths = storagePathsOf(tasks, doomedIds);
    setTasks((prev) => prev.filter((t) => !doomedIds.has(t.id)));
    try {
      await dbDeleteTask(id);
      removeStorageFiles(paths);
    } catch (err) {
      alert("Không xoá được việc: " + err.message);
    }
  };

  // Bấm nút xoá chỉ MỞ panel xác nhận; xoá thật chỉ chạy khi người dùng bấm "Xoá" trong panel.
  const requestDeleteTask = (id) => setConfirmDeleteTaskId(id);
  const performDeleteTask = () => {
    const id = confirmDeleteTaskId;
    setConfirmDeleteTaskId(null);
    if (id != null) deleteTask(id);
  };

  const openEditTask = (task) => {
    setEditDraft({ title: task.title, dueDate: task.dueDate || "", dueTime: task.dueTime || "" });
    setEditingTaskId(task.id);
  };

  const confirmEditTask = async () => {
    const title = editDraft.title.trim();
    if (!title) return;
    const id = editingTaskId;
    const current = tasks.find((t) => t.id === id);
    // Để trống ngày hạn = hết hạn trong ngày TẠO công việc (không phải ngày đang sửa), giống lúc tạo mới.
    const dueDate = editDraft.dueDate || current?.createdAt || todayISO();
    const dueTime = editDraft.dueDate ? editDraft.dueTime || null : null;

    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, title, dueDate, dueTime } : t)));
    setEditingTaskId(null);

    try {
      await dbUpdateTask(id, { title, dueDate, dueTime });
    } catch (err) {
      alert("Không lưu được thay đổi: " + err.message);
    }
  };

  const addEvent = async () => {
    const title = eventDraft.title.trim();
    if (!title || !eventDraft.eventDate) return;
    // Belt-and-suspenders: re-check here too, in case the form sat open long enough
    // for the originally-valid time to slip into the past before the button was pressed.
    if (isPastDateTime(eventDraft.eventDate, eventDraft.eventTime)) {
      alert("Không thể đặt lịch cho thời điểm đã qua. Vui lòng chọn lại ngày/giờ.");
      return;
    }
    const draft = {
      ...eventDraft,
      title,
      description: eventDraft.description.trim(),
      location: eventDraft.location.trim(),
    };
    setEventDraft(emptyEventForm());
    try {
      const saved = await dbInsertEvent(draft);
      setEvents((prev) => [...prev, saved]);
    } catch (err) {
      alert("Không thêm được lịch: " + err.message);
    }
  };

  // creates a new calendar category from the "+ Thêm danh mục mới" dropdown option
  // and returns its key so the form can select it immediately. Lưu vào bảng event_categories ở
  // nền; nếu lưu thất bại thì gỡ danh mục khỏi danh sách và báo lỗi.
  const addEventCategory = (name) => {
    const key = `custom_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const palette = CUSTOM_TYPE_PALETTE[Object.keys(customEventTypes).length % CUSTOM_TYPE_PALETTE.length];
    const def = { label: name, color: palette.color, soft: palette.soft };
    setCustomEventTypes((prev) => ({ ...prev, [key]: def }));
    dbInsertCategory(key, def).catch((err) => {
      setCustomEventTypes((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      alert("Không lưu được danh mục mới: " + err.message);
    });
    return key;
  };

  const openEditEvent = (event) => {
    setEditEventDraft({
      title: event.title,
      eventType: event.eventType,
      eventDate: event.eventDate,
      eventTime: event.eventTime ? formatTimeHM(event.eventTime) : "",
      location: event.location || "",
      description: event.description || "",
    });
    setEditingEventId(event.id);
  };

  const confirmEditEvent = async () => {
    const title = editEventDraft.title.trim();
    if (!title || !editEventDraft.eventDate) return;
    const id = editingEventId;
    const draft = { ...editEventDraft, title, description: editEventDraft.description.trim(), location: editEventDraft.location.trim() };

    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? {
              ...ev,
              title: draft.title,
              eventType: draft.eventType,
              eventDate: draft.eventDate,
              eventTime: draft.eventTime || null,
              location: draft.location || null,
              description: draft.description || null,
            }
          : ev
      )
    );
    setEditingEventId(null);

    try {
      await dbUpdateEvent(id, draft);
    } catch (err) {
      alert("Không lưu được thay đổi: " + err.message);
    }
  };

  const deleteEvent = async (id) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    setEditingEventId((cur) => (cur === id ? null : cur));
    try {
      await dbDeleteEvent(id);
    } catch (err) {
      alert("Không xoá được lịch: " + err.message);
    }
  };

  // marks/unmarks a calendar event as "Xác nhận" — the event keeps showing (with a
  // distinct look) rather than being deleted right away; it only auto-deletes
  // CONFIRMED_AUTO_DELETE_MS after confirmedAt (see the pruning effects above)
  const toggleEventConfirm = async (id, confirm) => {
    const confirmedAt = confirm ? new Date().toISOString() : null;
    setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, confirmedAt } : ev)));
    try {
      await dbSetEventConfirmed(id, confirmedAt);
    } catch (err) {
      alert("Không cập nhật được trạng thái xác nhận: " + err.message);
    }
  };

  // count of events today or later, used for the sidebar badge on the calendar tab
  const upcomingEventCount = useMemo(() => events.filter((ev) => ev.eventDate >= todayISO()).length, [events]);

  const childrenByParent = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (t.parentId) {
        if (!map[t.parentId]) map[t.parentId] = [];
        map[t.parentId].push(t);
      }
    });
    Object.values(map).forEach((arr) => arr.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
    return map;
  }, [tasks]);

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.status !== "done").sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [tasks]
  );
  // chỉ các việc CHA (không có parentId) đang chờ — dùng để render danh sách cấp cao nhất ở tab Công việc
  const activeTopLevelTasks = useMemo(() => activeTasks.filter((t) => !t.parentId), [activeTasks]);
  // chỉ tính việc CHA đã hoàn thành cho phần Lưu trữ — con hiển thị lồng bên trong, không tách riêng
  const doneTasks = useMemo(() => tasks.filter((t) => t.status === "done" && !t.parentId), [tasks]);

  // Tra cứu nhanh việc theo id — dùng để truy ngược lên việc GỐC (ông tổ cao nhất, không có parentId)
  // của 1 việc bất kỳ.
  const taskById = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tasks]);

  // 1 việc được coi là "kẹt vô hình trong Lưu trữ" nếu việc GỐC (ông tổ cao nhất) của nó đã "Đã hoàn
  // thành" trong khi bản thân việc này thì chưa — tức cả nhánh đã bị đẩy vào Lưu trữ, việc này chỉ còn
  // hiện dưới dạng StatusPill không thao tác được trong ArchiveChildList, không còn ở tab Công việc nữa
  // (đây là hệ quả còn sót lại của lỗi đã sửa ở statusChangeBlock — dữ liệu cũ tạo ra từ trước khi fix).
  // KPI ở Tổng quan không nên đếm việc "ma" kiểu này, nếu không số liệu sẽ không khớp với những gì người
  // dùng thực sự thấy được, dù badge sidebar/tab Công việc đã đúng rồi.
  const isStuckInArchive = (task) => {
    let cur = task;
    const seen = new Set();
    while (cur && cur.parentId && !seen.has(cur.id)) {
      seen.add(cur.id);
      cur = taskById[cur.parentId];
    }
    return !!cur && cur.id !== task.id && cur.status === "done";
  };

  const stats = useMemo(() => {
    // Loại bỏ những việc đang kẹt vô hình trong 1 nhánh đã lưu trữ (xem isStuckInArchive ở trên) trước
    // khi tính toàn bộ KPI — để các con số ở Tổng quan chỉ phản ánh đúng những việc còn thấy/thao tác
    // được (tab Công việc + việc cha trong Lưu trữ), không đếm nhầm việc mồ côi còn sót từ dữ liệu cũ.
    const reachable = tasks.filter((t) => !isStuckInArchive(t));
    const total = reachable.length;
    const todo = reachable.filter((t) => t.status === "todo").length;
    const doing = reachable.filter((t) => t.status === "doing").length;
    const done = reachable.filter((t) => t.status === "done").length;
    const doneToday = reachable.filter((t) => t.status === "done" && t.completedAt === todayISO()).length;
    const rate = total ? Math.round((done / total) * 100) : 0;
    const durations = reachable
      .filter((t) => t.status === "done" && t.completedAtTs && t.startedAt)
      .map((t) => t.completedAtTs - new Date(t.startedAt).getTime());
    const avgMs = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;
    // StatCard thứ 10, thay cho "Việc tồn đọng > 2 ngày" đã bỏ: đếm theo HẠN công việc thật sự
    // (due_date/due_time) thay vì số ngày trôi qua kể từ lúc tạo/bắt đầu như cơ chế cũ. Tính trên
    // mọi việc chưa xong (cả việc cha lẫn con), không chỉ việc cha như lưới "Lịch" ở dưới.
    const overdue = reachable.filter((t) => t.status !== "done" && t.dueDate && isPastDateTime(t.dueDate, t.dueTime)).length;
    return { total, todo, doing, done, doneToday, rate, avgMs, overdue };
  }, [tasks, taskById]);

  // "Lịch" ở Tổng quan: gộp HẠN của công việc CHA đang chờ/đang làm (due_date/due_time) với lịch tự
  // tạo (bảng calendar_events), sắp theo ngày giờ tăng dần. Việc CON cố tình bỏ qua ở đây — có thể rất
  // nhiều việc con nhỏ lẻ, hiện hết sẽ rối lưới tháng; muốn xem chi tiết thì mở việc cha trong tab
  // Công việc. Việc đã hoàn thành thì hạn không còn ý nghĩa nữa (đã nằm trong Lưu trữ) nên cũng bỏ qua.
  const agendaItems = useMemo(() => {
    const taskItems = tasks
      .filter((t) => t.status !== "done" && t.dueDate && !t.parentId)
      .map((t) => ({
        kind: "task",
        id: `task-${t.id}`,
        refId: t.id,
        date: t.dueDate,
        time: t.dueTime || null,
        title: t.title,
        status: t.status,
        overdue: isPastDateTime(t.dueDate, t.dueTime),
      }));
    const eventItems = events.map((ev) => ({
      kind: "event",
      id: `event-${ev.id}`,
      refId: ev.id,
      date: ev.eventDate,
      time: ev.eventTime || null,
      title: ev.title,
      typeLabel: eventTypes[ev.eventType]?.label,
      typeColor: eventTypes[ev.eventType]?.color,
      overdue: !ev.confirmedAt && isPastDateTime(ev.eventDate, ev.eventTime),
    }));
    return [...taskItems, ...eventItems].sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      const at = a.time || "99:99";
      const bt = b.time || "99:99";
      return at < bt ? -1 : at > bt ? 1 : 0;
    });
  }, [tasks, events, eventTypes]);

  // Bấm 1 mục trong "Lịch" ở Tổng quan: việc → CHUYỂN SANG tab Công việc và cuộn tới đúng thẻ việc đó
  // (không mở modal sửa — xem useEffect highlightedTaskId bên dưới để biết phần cuộn + tắt highlight);
  // lịch tự tạo → vẫn mở lịch đó để sửa bên tab Lịch như cũ.
  const openAgendaItem = (item) => {
    if (item.kind === "task") {
      const task = tasks.find((t) => t.id === item.refId);
      if (!task) return;
      setView("tasks");
      setHighlightedTaskId(task.id);
    } else {
      const ev = events.find((e) => e.id === item.refId);
      if (!ev) return;
      setView("calendar");
      openEditEvent(ev);
    }
  };

  // Sau khi setView("tasks") + setHighlightedTaskId ở trên (cùng 1 lượt render), DOM của tab Công
  // việc đã có thẻ #task-card-<id> — cuộn tới đó rồi tự tắt highlight sau ~2.5s.
  useEffect(() => {
    if (view !== "tasks" || !highlightedTaskId) return;
    const el = document.getElementById(`task-card-${highlightedTaskId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const timer = setTimeout(() => setHighlightedTaskId(null), 2500);
    return () => clearTimeout(timer);
  }, [view, highlightedTaskId]);

  const archiveGroups = useMemo(() => {
    const groups = {};
    doneTasks.forEach((t) => {
      const key = t.completedAt || "unknown";
      if (!groups[key]) groups[key] = [];
      groups[key].push(t);
    });
    return Object.entries(groups).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [doneTasks]);

  const statusChartData = useMemo(
    () => [
      { name: "Chưa thực hiện", value: stats.todo, color: C.inkSoft },
      { name: "Đang thực hiện", value: stats.doing, color: C.accent },
      { name: "Đã hoàn thành", value: stats.done, color: C.done },
    ],
    [stats]
  );

  const trendData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = localISODate(d);
      days.push({
        iso,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        created: tasks.filter((t) => t.createdAt === iso).length,
        completed: tasks.filter((t) => t.completedAt === iso).length,
      });
    }
    return days;
  }, [tasks]);

  // calendar stats for the dashboard: today / this-week counts, category breakdown
  const eventsToday = useMemo(() => events.filter((ev) => ev.eventDate === todayISO()).length, [events]);
  const eventsThisWeek = useMemo(() => {
    const start = getWeekStart(new Date());
    const startIso = localISODate(start);
    const endIso = localISODate(addDays(start, 6));
    return events.filter((ev) => ev.eventDate >= startIso && ev.eventDate <= endIso).length;
  }, [events]);

  const eventTypeChartData = useMemo(
    () =>
      Object.entries(eventTypes)
        .map(([key, t]) => ({ name: t.label, value: events.filter((ev) => ev.eventType === key).length, color: t.color }))
        .filter((d) => d.value > 0),
    [events, eventTypes]
  );

  const titleFor = (key) => navItems.find((n) => n.key === key)?.label;

  const renderView = () => {
    if (view === "dashboard")
      return (
        <DashboardContent
          mobile={mobile}
          stats={stats}
          statusChartData={statusChartData}
          trendData={trendData}
          eventsToday={eventsToday}
          eventsThisWeek={eventsThisWeek}
          eventTypeChartData={eventTypeChartData}
          agendaItems={agendaItems}
          onAgendaItemClick={openAgendaItem}
        />
      );
    if (view === "tasks")
      return (
        <TasksContent
          mobile={mobile}
          input={input}
          onInputChange={setInput}
          dueDate={taskDueDate}
          onDueDateChange={setTaskDueDate}
          dueTime={taskDueTime}
          onDueTimeChange={setTaskDueTime}
          onAddTask={addTask}
          activeTasks={activeTopLevelTasks}
          highlightedTaskId={highlightedTaskId}
          childrenByParent={childrenByParent}
          expandedTasks={expandedTasks}
          onToggleExpand={toggleExpand}
          addingSubtaskFor={addingSubtaskFor}
          subtaskInput={subtaskInput}
          onSubtaskInputChange={setSubtaskInput}
          onOpenAddSubtask={openAddSubtask}
          onCancelAddSubtask={cancelAddSubtask}
          onConfirmAddSubtask={confirmAddSubtask}
          onStatusClick={handleStatusClick}
          onDelete={requestDeleteTask}
          onEdit={openEditTask}
          onAddFiles={addTaskFiles}
          onAddLink={addTaskLink}
          onRemoveAttachment={removeTaskAttachment}
          onPreviewImage={setPreviewImage}
        />
      );
    if (view === "calendar")
      return (
        <CalendarContent
          mobile={mobile}
          eventDraft={eventDraft}
          onEventDraftChange={setEventDraft}
          onAddEvent={addEvent}
          events={events}
          onEdit={openEditEvent}
          eventTypes={eventTypes}
          onAddCategory={addEventCategory}
        />
      );
    if (view === "users")
      return (
        <UsersContent
          mobile={mobile}
          currentUserId={user?.id}
          users={userList}
          loading={usersLoading}
          error={usersError}
          actingId={actingUserId}
          onToggleAdmin={handleToggleAdmin}
          onConfirmEmail={handleConfirmEmail}
          onDelete={handleDeleteUser}
        />
      );
    return (
      <ArchiveContent
        mobile={mobile}
        archiveGroups={archiveGroups}
        onRestore={restoreTask}
        onDelete={requestDeleteTask}
        childrenByParent={childrenByParent}
        expandedTasks={expandedTasks}
        onToggleExpand={toggleExpand}
        onPreviewImage={setPreviewImage}
      />
    );
  };

  const editingTask = editingTaskId != null ? tasks.find((t) => t.id === editingTaskId) : null;
  const deletingTask = confirmDeleteTaskId != null ? tasks.find((t) => t.id === confirmDeleteTaskId) : null;
  const editingEvent = editingEventId != null ? events.find((ev) => ev.id === editingEventId) : null;
  const modal = deletingTask ? (
    <ConfirmModal
      open
      title="Xoá công việc"
      message={describeTaskDeletion(tasks, deletingTask)}
      onConfirm={performDeleteTask}
      onCancel={() => setConfirmDeleteTaskId(null)}
    />
  ) : editingTask ? (
    <EditTaskModal
      task={editingTask}
      draft={editDraft}
      onChange={setEditDraft}
      onCancel={() => setEditingTaskId(null)}
      onConfirm={confirmEditTask}
      mobile={mobile}
    />
  ) : editingEvent ? (
    <EditEventModal
      event={editingEvent}
      draft={editEventDraft}
      onChange={setEditEventDraft}
      onCancel={() => setEditingEventId(null)}
      onConfirm={confirmEditEvent}
      onDelete={deleteEvent}
      onToggleConfirm={toggleEventConfirm}
      eventTypes={eventTypes}
      onAddCategory={addEventCategory}
    />
  ) : null;

  const lightbox = previewImage ? <ImageLightboxModal image={previewImage} onClose={() => setPreviewImage(null)} /> : null;

  // Chưa kiểm tra xong phiên đăng nhập ban đầu — tránh nháy màn hình đăng nhập rồi lại vào app
  if (!authChecked) {
    return (
      <div style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, color: C.inkSoft }}>
        <style>{GLOBAL_STYLE}</style>
        <Loader2 size={22} className="spin" style={{ color: C.inkFaint }} />
      </div>
    );
  }

  // Chưa đăng nhập — hiện màn hình đăng nhập/đăng ký/quên mật khẩu, chưa cho vào app
  if (!session) {
    return <AuthScreen mobile={mobile} initialMode={authScreenMode} />;
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, color: C.inkSoft }}>
        <style>{GLOBAL_STYLE}</style>
        Đang tải dữ liệu...
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={{ minHeight: "100vh", background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, padding: 24, textAlign: "center" }}>
        <style>{GLOBAL_STYLE}</style>
        <div style={{ maxWidth: 420 }}>
          <div style={{ fontWeight: 700, color: C.danger, marginBottom: 8 }}>Không tải được dữ liệu</div>
          <div style={{ color: C.inkSoft, fontSize: 13 }}>{loadError}</div>
          <div style={{ color: C.inkFaint, fontSize: 12, marginTop: 10 }}>
            Kiểm tra lại VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY trong file .env, và đảm bảo đã chạy schema.sql trong Supabase.
          </div>
        </div>
      </div>
    );
  }

  // ---------- Khung mobile ----------
  // Trên điện thoại thật (kể cả PWA standalone lẫn tab trình duyệt bình thường), hiển thị TRÀN MÀN HÌNH,
  // không còn khung/viền/bóng đổ giả lập điện thoại — vì bản thân màn hình đã là điện thoại rồi.
  // Khung mockup (viền đen bo tròn) chỉ giữ lại khi xem thử "App" trên trình duyệt máy tính, cho dễ hình dung.
  if (mobile) {
    const realDevice = isRealMobileDevice();

    const header = (
      <div
        style={{
          flexShrink: 0,
          minHeight: 56,
          padding: realDevice ? "env(safe-area-inset-top, 0px) 16px 0" : "0 16px",
          boxSizing: "border-box",
          borderBottom: `1px solid ${C.line}`,
          background: C.glassBar,
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ minWidth: 0, padding: "8px 0" }}>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: C.ink, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {titleFor(view)}
          </h1>
          <Greeting name={displayName} size={11} style={{ fontSize: 11.5, marginTop: 2, color: C.inkSoft }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {IS_DEV && <DeviceToggle device={device} onChange={handleDeviceChange} compact />}
          <button
            onClick={toggleTheme}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            title={themeTitle}
            className="icon-btn"
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `1px solid ${C.line}`,
              background: C.card,
              color: theme === "light" ? C.inkSoft : C.accent,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            onClick={handleSignOut}
            aria-label="Đăng xuất"
            title="Đăng xuất"
            className="icon-btn"
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: `1px solid ${C.line}`,
              background: C.card,
              color: C.danger,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    );

    const bottomNav = (
      <nav
        aria-label="Điều hướng di động"
        style={{
          flexShrink: 0,
          borderTop: `1px solid ${C.line}`,
          background: C.glassBar,
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
          paddingBottom: realDevice ? "env(safe-area-inset-bottom, 0px)" : 0,
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${navItems.length}, 1fr)`, height: 64, alignItems: "center" }}>
          {navItems.map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                minHeight: 44,
                padding: 0,
                color: view === key ? C.accent : C.inkSoft,
              }}
            >
              <Icon size={20} strokeWidth={2} />
              <span style={{ fontSize: 10, fontWeight: 500, maxWidth: "100%", padding: "0 4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
            </button>
          ))}
        </div>
      </nav>
    );

    if (realDevice) {
      return (
        <div style={{ position: "fixed", inset: 0, background: C.paper, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: FONT_SANS }}>
          <style>{GLOBAL_STYLE}</style>
          {header}
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehaviorY: "none", padding: "20px 16px 24px" }}>
            <div key={view} className="animate-tab-in">{renderView()}</div>
          </div>
          {bottomNav}
          {modal}
          {lightbox}
        </div>
      );
    }

    // ---- Preview trên desktop: giữ khung bezel điện thoại giả lập, giống hệt app "Sổ Tài Chính" ----
    return (
      <div style={{ minHeight: "100vh", background: C.paper, display: "flex", justifyContent: "center", padding: "24px 12px", fontFamily: FONT_SANS }}>
        <style>{GLOBAL_STYLE}</style>
        <div
          style={{
            width: 380,
            maxWidth: "100%",
            background: C.paper,
            borderRadius: 34,
            border: `8px solid ${C.ink}`,
            boxShadow: "0 12px 34px rgba(28,27,24,0.22)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {header}
          <div style={{ height: 560, overflowY: "auto", padding: "20px 16px 24px" }}>
            <div key={view} className="animate-tab-in">{renderView()}</div>
          </div>
          {bottomNav}
        </div>
        {modal}
        {lightbox}
      </div>
    );
  }

  return (
    <div className="app-shell" style={{ display: "flex", overflow: "hidden", background: C.paper, color: C.ink, fontFamily: FONT_SANS }}>
      <style>{GLOBAL_STYLE}</style>

      {/* Thanh bên trái cố định — thu gọn (chỉ icon) / mở rộng (đủ chữ) */}
      <aside
        style={{
          width: sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_OPEN,
          boxSizing: "border-box", // gồm cả đường viền phải: đúng 256px / 72px
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRight: `1px solid ${C.line}`,
          background: C.paper,
          transition: "width 0.2s ease",
        }}
      >
        <div
          style={{
            height: 56,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: sidebarCollapsed ? "center" : "space-between",
            gap: 8,
            padding: sidebarCollapsed ? "0 8px" : "0 16px",
            borderBottom: `1px solid ${C.line}`,
          }}
        >
          {!sidebarCollapsed && (
            <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Việc Của Tôi</span>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            aria-label={sidebarCollapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            aria-expanded={!sidebarCollapsed}
            className="icon-btn"
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              borderRadius: 8,
              background: "transparent",
              color: C.inkSoft,
              cursor: "pointer",
            }}
          >
            <PanelLeftIcon open={sidebarCollapsed} />
          </button>
        </div>

        <nav aria-label="Điều hướng chính" style={{ flex: 1, padding: "16px 12px", display: "flex", flexDirection: "column", gap: 4, overflowY: "auto", overflowX: "hidden" }}>
          {navItems.map(({ key, label, Icon }) => {
            const isActive = view === key;
            // Đếm theo activeTopLevelTasks (việc CHA đang chờ) chứ không phải activeTasks (gồm cả việc
            // con) — số này phải khớp với số thẻ người dùng THẬT SỰ thấy khi bấm vào tab Công việc,
            // nếu không sẽ gây hiểu lầm kiểu "badge báo có 1 việc mà vào tab lại trống trơn".
            const count = key === "tasks" ? activeTopLevelTasks.length : key === "archive" ? doneTasks.length : key === "calendar" ? upcomingEventCount : 0;
            return (
              <button
                key={key}
                onClick={() => setView(key)}
                title={sidebarCollapsed ? label : undefined}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                className={`nav-item${isActive ? " is-active" : ""}`}
                style={{
                  position: "relative",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: sidebarCollapsed ? "center" : "flex-start",
                  gap: sidebarCollapsed ? 0 : 10,
                  minHeight: 40,
                  padding: sidebarCollapsed ? 0 : "0 12px",
                  borderRadius: 8,
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: FONT_SANS,
                  fontSize: 14,
                  fontWeight: isActive ? 600 : 500,
                  background: isActive ? C.card : "transparent",
                  border: `1px solid ${isActive ? C.line : "transparent"}`,
                  color: isActive ? C.ink : C.inkSoft,
                  transition: "background 0.15s, color 0.15s",
                }}
              >
                <Icon size={16} strokeWidth={2} style={{ flexShrink: 0, color: isActive ? C.accent : C.inkSoft }} />
                {!sidebarCollapsed && <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>}
                {count > 0 &&
                  (sidebarCollapsed ? (
                    // thu gọn: số lượng thành huy hiệu nhỏ ở góc icon để không mất thông tin
                    <span
                      style={{
                        position: "absolute",
                        top: 2,
                        right: 4,
                        minWidth: 16,
                        height: 16,
                        padding: "0 4px",
                        boxSizing: "border-box",
                        borderRadius: 999,
                        background: C.subtle,
                        border: `1px solid ${C.line}`,
                        color: C.inkSoft,
                        fontFamily: FONT_MONO,
                        fontSize: 9.5,
                        lineHeight: "14px",
                        textAlign: "center",
                      }}
                    >
                      {count}
                    </span>
                  ) : (
                    <span style={{ marginLeft: "auto", fontFamily: FONT_MONO, fontSize: 10.5, color: C.inkFaint }}>{count}</span>
                  ))}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 12, borderTop: `1px solid ${C.line}`, display: "flex", flexDirection: "column", gap: 12 }}>
          {IS_DEV && !sidebarCollapsed && (
            <div>
              <div style={{ fontSize: 11, color: C.inkFaint, marginBottom: 6, fontWeight: 600 }}>KIỂU HIỂN THỊ</div>
              <DeviceToggle device={device} onChange={handleDeviceChange} />
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            title={themeTitle}
            aria-label="Chuyển đổi giao diện Sáng / Tối"
            className="ghost-btn"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: sidebarCollapsed ? "center" : "space-between",
              minHeight: 40,
              padding: sidebarCollapsed ? 0 : "0 12px",
              border: `1px solid ${C.line}`,
              background: C.card,
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: FONT_SANS,
              fontSize: 12,
              fontWeight: 500,
              color: C.ink,
            }}
          >
            {!sidebarCollapsed && <span style={{ whiteSpace: "nowrap" }}>{theme === "light" ? "Giao diện Sáng" : "Giao diện Tối"}</span>}
            {theme === "light" ? <Sun size={16} color={C.accent} style={{ flexShrink: 0 }} /> : <Moon size={16} color={C.accent} style={{ flexShrink: 0 }} />}
          </button>
        </div>
      </aside>

      {/* Cột nội dung: thanh tiêu đề cố định + vùng nội dung cuộn riêng */}
      <div style={{ flex: 1, minWidth: 0, height: "100%", display: "flex", flexDirection: "column" }}>
        <header
          style={{
            flexShrink: 0,
            height: 56,
            padding: "0 32px",
            borderBottom: `1px solid ${C.line}`,
            background: C.glassBar,
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            zIndex: 30,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: C.ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{titleFor(view)}</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <Greeting name={displayName} size={13} style={{ fontSize: 13 }} />
            <button
              onClick={handleSignOut}
              title="Đăng xuất"
              className="ghost-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                minHeight: 40,
                border: `1px solid ${C.line}`,
                background: C.card,
                borderRadius: 8,
                padding: "0 12px",
                color: C.danger,
                cursor: "pointer",
                fontFamily: FONT_SANS,
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              <LogOut size={14} />
              Đăng xuất
            </button>
          </div>
        </header>

        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehaviorY: "none" }}>
          <main key={view} className="animate-tab-in" style={{ maxWidth: 1280, width: "100%", margin: "0 auto", boxSizing: "border-box", padding: "20px 32px 32px" }}>
            {renderView()}
          </main>
        </div>
      </div>

      {modal}
      {lightbox}
    </div>
  );
}