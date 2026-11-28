import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  User, 
  School, 
  Calendar, 
  Settings as SettingsIcon, 
  FileText, 
  CheckCircle,
  Clock,
  GraduationCap,
  PenTool,
  LayoutDashboard,
  X,
  Target,
  BookOpen,
  List,
  Wrench,
  Palette,
  ChevronDown,
  ExternalLink,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  XCircle,
  MessageSquare,
  History,
  ClipboardList,
  Download,
  Upload,
  Database,
  Tag,
  Info,
  Code,
  Award,
  Sun,
  Moon,
  Check,
  Sparkles,
  Monitor,
  Printer,
  ZoomIn,
  ZoomOut,
  PieChart as PieChartIcon,
  TrendingUp,
  CheckCircle2,
  ChevronUp,
  BarChart3,
  Percent,
  Activity,
  Layers,
  FileCheck,
  FileSpreadsheet,
  Edit3,
  Save,
  Plus,
  Trash2,
  Maximize2,
  Minimize2,
  ArrowRight,
  RotateCcw,
  Palmtree,
  Bell,
  BellRing,
  AlertTriangle
} from 'lucide-react';
import { DailyRecordRow, TeacherInfo, WeeklySlot, PostponeReason, PostponedSession, TermKey, SessionNote, WeeklyNote, SessionReminder } from './types';
import { WEEKLY_SCHEDULE, FIELD_NAME, ALL_LESSONS, TERMS, DEFAULT_TERM, getTerminalCompetency } from './constants';
import { formatDate, getDayName, getLessonForSlot, getTimeSortValue, formatTimeTo24Hour, formatGroupForDailySheet, isIntegrationLesson } from './utils';

// --- Custom App Icon Component (Signature Style) ---
const AppIcon = ({ size = 24, className = "" }: { size?: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 100 100" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <defs>
      <linearGradient id="iconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f97316" />
        <stop offset="100%" stopColor="#ea580c" />
      </linearGradient>
    </defs>
    <rect x="20" y="15" width="60" height="75" rx="8" fill="#1e293b" stroke="white" strokeWidth="1" strokeOpacity="0.2" />
    <rect x="32" y="35" width="36" height="3" rx="1.5" fill="white" fillOpacity="0.1" />
    <rect x="32" y="45" width="28" height="3" rx="1.5" fill="white" fillOpacity="0.1" />
    <rect x="32" y="55" width="32" height="3" rx="1.5" fill="white" fillOpacity="0.1" />
    <rect x="35" y="8" width="30" height="12" rx="4" fill="url(#iconGrad)" />
    <circle cx="50" cy="14" r="2" fill="white" />
    <g filter="drop-shadow(0 4px 8px rgba(0,0,0,0.4))">
      <path d="M78 58C78 51.3726 72.6274 46 66 46C59.3726 46 54 51.3726 54 58C54 64.6274 59.3726 70 66 70H83C85.7614 70 88 67.7614 88 65V61C88 59.3431 86.6569 58 85 58H78Z" fill="url(#iconGrad)" />
      <rect x="72" y="51" width="10" height="3" rx="1.5" fill="#ea580c" />
      <circle cx="66" cy="58" r="4" fill="#9a3412" />
    </g>
  </svg>
);

type NotificationType = 'success' | 'error' | 'info' | 'warning';
interface AppNotification {
  id: string;
  type: NotificationType;
  message: string;
  title: string;
}

interface ThemeDef {
  id: string;
  name: string;
  description: string;
  primary: string;
  bg: string;
  isLight: boolean;
  accent: string;
  badge: string;
}

const THEMES: Record<string, ThemeDef> = {
  white: { 
    id: "white",
    name: "ثيم أبيض (نهاري)", 
    description: "واجهة بيضاء ناصعة ومريحة للقراءة والطباعة النهارية", 
    primary: "#2563eb", 
    bg: "#f8fafc", 
    isLight: true,
    accent: "#f97316",
    badge: "فاتح نهاري"
  },
  black: { 
    id: "black",
    name: "ثيم أسود (داكن نقي)", 
    description: "واجهة سوداء داكنة وعميقة وموفرة للطاقة", 
    primary: "#38bdf8", 
    bg: "#000000", 
    isLight: false,
    accent: "#f97316",
    badge: "داكن نقي"
  },
  ocean: { 
    id: "ocean",
    name: "محيط أزرق (كحلي)", 
    description: "السمة الكلاسيكية الزرقاء الداكنة", 
    primary: "#3b82f6", 
    bg: "#0f172a", 
    isLight: false,
    accent: "#f97316",
    badge: "كلاسيكي"
  },
  emerald: { 
    id: "emerald",
    name: "غابة الزمرد (أخضر)", 
    description: "سمة خضراء زمردية هادئة تعزز التركيز", 
    primary: "#10b981", 
    bg: "#061f1a", 
    isLight: false,
    accent: "#14b8a6",
    badge: "طبيعي"
  },
  royal: { 
    id: "royal",
    name: "بنفسجي ملكي", 
    description: "سمة ملكية فخمة بألوان البنفسج الراقية", 
    primary: "#8b5cf6", 
    bg: "#1e1b4b", 
    isLight: false,
    accent: "#a855f7",
    badge: "ملكي"
  },
  sunset: { 
    id: "sunset",
    name: "غسق دافئ", 
    description: "سمة بلون الغسق الدافئ مع لمسات برتقالية", 
    primary: "#f43f5e", 
    bg: "#1a0f0f", 
    isLight: false,
    accent: "#fb923c",
    badge: "دافئ"
  }
};

type ThemeKey = keyof typeof THEMES;

const REASONS_MAP: Record<PostponeReason, string> = {
  half_day: "نصف يوم تعليمي",
  arbitration: "طلب تحكيم",
  competition: "منافسة رياضية",
  seminar: "ندوة تربوية",
  holiday: "عطلة مدرسية",
  other: "سبب آخر"
};

const ALGERIAN_HOLIDAYS = [
  { id: 'autumn', name: 'عطلة الخريف', icon: '🍂', desc: 'عطلة فصل الخريف' },
  { id: 'winter', name: 'عطلة الشتاء', icon: '❄️', desc: 'عطلة نهاية الفصل الأول' },
  { id: 'spring', name: 'عطلة الربيع', icon: '🌸', desc: 'عطلة نهاية الفصل الثاني' },
  { id: 'summer', name: 'عطلة الصيف', icon: '☀️', desc: 'عطلة نهاية السنة الدراسية' }
] as const;

const GlassPanel = ({ 
  children, 
  className = "", 
  id,
  isLight = false,
  isBlack = false
}: { 
  children?: React.ReactNode, 
  className?: string, 
  id?: string, 
  key?: React.Key,
  isLight?: boolean,
  isBlack?: boolean
}) => {
  const baseClasses = isLight 
    ? 'bg-white border border-slate-200/90 text-slate-800 shadow-md shadow-slate-200/40' 
    : isBlack 
      ? 'bg-[#0c0c0e] border border-zinc-800 text-white shadow-2xl'
      : 'bg-white/5 border border-white/10 text-white shadow-xl backdrop-blur-sm';

  return (
    <div id={id} className={`${baseClasses} rounded-[2rem] p-6 transition-all duration-300 ${className}`}>
      {children}
    </div>
  );
};

const IconButton = ({ 
  icon: Icon, 
  onClick, 
  active = false, 
  label = "", 
  color,
  isLight = false,
  isBlack = false
}: { 
  icon: React.ElementType, 
  onClick: () => void, 
  active?: boolean, 
  label?: string, 
  color: string,
  isLight?: boolean,
  isBlack?: boolean
}) => {
  let styleClasses = '';
  if (active) {
    styleClasses = isLight 
      ? 'bg-blue-50/90 border-2 font-black shadow-sm' 
      : isBlack
        ? 'bg-zinc-900 border border-zinc-700 font-black shadow-lg'
        : 'bg-white/10 border border-white/20 font-black';
  } else {
    styleClasses = isLight
      ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      : 'text-slate-400 hover:bg-white/5';
  }

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-4 w-full p-4 rounded-xl transition-all duration-300 ${styleClasses}`}
      style={active ? { borderColor: isLight ? `${color}` : `${color}77`, color: color } : {}}
    >
      <Icon size={20} />
      <span className="text-sm font-bold">{label}</span>
    </button>
  );
};

const ModernField = ({ 
  label, 
  icon: Icon, 
  value, 
  onChange, 
  type = "text", 
  color,
  isLight = false,
  isBlack = false
}: { 
  label: string, 
  icon: React.ElementType, 
  value: string, 
  onChange: (v: string) => void, 
  type?: string, 
  color: string,
  isLight?: boolean,
  isBlack?: boolean
}) => (
  <div className="flex flex-col gap-2 w-full">
    <label className={`text-[11px] font-black mr-2 flex items-center gap-2 uppercase ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
      <Icon size={13} style={{ color }} /> {label}
    </label>
    <input 
      type={type} 
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-5 py-4 rounded-xl outline-none text-sm font-bold transition-all ${
        isLight 
          ? 'bg-slate-50 border border-slate-300 text-slate-900 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100 shadow-sm'
          : isBlack
            ? 'bg-zinc-900/90 border border-zinc-700 text-white focus:border-sky-400 focus:bg-zinc-800'
            : 'bg-white/5 border border-white/10 text-white focus:border-blue-500 focus:bg-white/[0.08]'
      }`}
    />
  </div>
);

const Toast = ({ notification, onClose }: { notification: AppNotification, onClose: (id: string) => void }) => {
  const styles = {
    success: 'border-teal-500 bg-teal-500/10 text-teal-400',
    error: 'border-red-500 bg-red-500/10 text-red-400',
    info: 'border-blue-500 bg-blue-500/10 text-blue-400',
    warning: 'border-amber-500 bg-amber-500/10 text-amber-400'
  }[notification.type];

  const Icon = {
    success: CheckCircle,
    error: XCircle,
    info: Info,
    warning: AlertCircle
  }[notification.type];

  return (
    <div className={`flex items-start gap-4 p-4 min-w-[320px] border-r-4 rounded-xl shadow-2xl backdrop-blur-lg animate-in slide-in-from-right-full duration-500 ${styles}`}>
      <div className="p-2 rounded-lg bg-white/5">
        <Icon size={20} />
      </div>
      <div className="flex-1 text-right">
        <h4 className="text-sm font-bold text-white mb-0.5">{notification.title}</h4>
        <p className="text-[11px] text-slate-300 leading-tight">{notification.message}</p>
      </div>
      <button onClick={() => onClose(notification.id)} className="p-1 text-white/40 hover:text-white">
        <X size={14} />
      </button>
    </div>
  );
};

// --- Interactive SVG Donut Pie Chart Component ---
interface DonutPieChartProps {
  completed: number;
  postponed: number;
  size?: number;
  isLight?: boolean;
  isBlack?: boolean;
}

const DonutPieChart = ({
  completed,
  postponed,
  size = 170,
  isLight = false,
  isBlack = false
}: DonutPieChartProps) => {
  const [hoveredSlice, setHoveredSlice] = useState<'completed' | 'postponed' | null>(null);
  const total = completed + postponed;
  const completedRate = total > 0 ? (completed / total) * 100 : 0;
  const postponedRate = total > 0 ? (postponed / total) * 100 : 0;

  const cx = 85;
  const cy = 85;
  const outerR = 68;
  const innerR = 46;

  const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians)
    };
  };

  const describeDonutSlice = (startAngle: number, endAngle: number, expand: boolean) => {
    const rOut = expand ? outerR + 4 : outerR;
    const rIn = expand ? innerR - 2 : innerR;
    const span = endAngle - startAngle;
    if (span <= 0) return '';
    const adjustedEnd = span >= 359.99 ? startAngle + 359.99 : endAngle;
    const p1 = polarToCartesian(cx, cy, rOut, startAngle);
    const p2 = polarToCartesian(cx, cy, rOut, adjustedEnd);
    const p3 = polarToCartesian(cx, cy, rIn, adjustedEnd);
    const p4 = polarToCartesian(cx, cy, rIn, startAngle);
    const largeArc = adjustedEnd - startAngle > 180 ? 1 : 0;

    return [
      `M ${p1.x} ${p1.y}`,
      `A ${rOut} ${rOut} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
      `L ${p3.x} ${p3.y}`,
      `A ${rIn} ${rIn} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
      'Z'
    ].join(' ');
  };

  const gap = total > 1 && completed > 0 && postponed > 0 ? 3 : 0;
  const completedAngle = total > 0 ? (completed / total) * 360 : 0;

  const completedPath = completed > 0
    ? describeDonutSlice(
        gap / 2,
        postponed > 0 ? completedAngle - gap / 2 : 360,
        hoveredSlice === 'completed'
      )
    : '';

  const postponedPath = postponed > 0
    ? describeDonutSlice(
        completed > 0 ? completedAngle + gap / 2 : 0,
        completed > 0 ? 360 - gap / 2 : 360,
        hoveredSlice === 'postponed'
      )
    : '';

  const roundedRate = Math.round(completedRate);

  return (
    <div className="relative flex flex-col items-center select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 170 170"
        className="transition-transform duration-300 drop-shadow-lg overflow-visible"
      >
        <defs>
          <linearGradient id="compGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
          <linearGradient id="postGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
          <filter id="glowComp" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#10b981" floodOpacity="0.5" />
          </filter>
          <filter id="glowPost" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#ef4444" floodOpacity="0.5" />
          </filter>
        </defs>

        {/* Empty track */}
        <circle
          cx={cx}
          cy={cy}
          r={(outerR + innerR) / 2}
          fill="none"
          stroke={isLight ? '#e2e8f0' : isBlack ? '#1e1e24' : 'rgba(255, 255, 255, 0.08)'}
          strokeWidth={outerR - innerR}
        />

        {total === 0 && (
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill={isLight ? '#94a3b8' : '#64748b'}
            className="text-[11px] font-bold"
          >
            لا توجد حصص
          </text>
        )}

        {/* Completed Slice */}
        {completedPath && (
          <path
            d={completedPath}
            fill="url(#compGrad)"
            filter={hoveredSlice === 'completed' ? 'url(#glowComp)' : undefined}
            className="transition-all duration-300 cursor-pointer"
            onMouseEnter={() => setHoveredSlice('completed')}
            onMouseLeave={() => setHoveredSlice(null)}
          >
            <title>{`دروس منجزة: ${completed} (${completedRate.toFixed(1)}%)`}</title>
          </path>
        )}

        {/* Postponed Slice */}
        {postponedPath && (
          <path
            d={postponedPath}
            fill="url(#postGrad)"
            filter={hoveredSlice === 'postponed' ? 'url(#glowPost)' : undefined}
            className="transition-all duration-300 cursor-pointer"
            onMouseEnter={() => setHoveredSlice('postponed')}
            onMouseLeave={() => setHoveredSlice(null)}
          >
            <title>{`دروس مؤجلة: ${postponed} (${postponedRate.toFixed(1)}%)`}</title>
          </path>
        )}

        {/* Center Label */}
        {total > 0 && (
          <g className="pointer-events-none">
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              className={`font-black ${isLight ? 'fill-slate-900' : 'fill-white'}`}
              style={{ fontSize: roundedRate === 100 ? '24px' : '26px', fontFamily: "'Cairo', sans-serif" }}
            >
              {hoveredSlice === 'completed' 
                ? `${completed}` 
                : hoveredSlice === 'postponed' 
                  ? `${postponed}` 
                  : `${roundedRate}%`}
            </text>
            <text
              x={cx}
              y={cy + 16}
              textAnchor="middle"
              className="text-[9px] font-black fill-slate-400"
              style={{ fontFamily: "'Cairo', sans-serif" }}
            >
              {hoveredSlice === 'completed' 
                ? 'دروس منجزة' 
                : hoveredSlice === 'postponed' 
                  ? 'دروس مؤجلة' 
                  : 'نسبة الإنجاز'}
            </text>
          </g>
        )}
      </svg>

      {/* Dynamic hover badge */}
      {hoveredSlice && (
        <div className={`mt-2 px-3 py-1 rounded-full text-[10px] font-black shadow-lg transition-all animate-in fade-in zoom-in-95 ${
          hoveredSlice === 'completed' 
            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
        }`}>
          {hoveredSlice === 'completed'
            ? `المنجزة: ${completed} (${completedRate.toFixed(0)}%)`
            : `المؤجلة: ${postponed} (${postponedRate.toFixed(0)}%)`}
        </div>
      )}
    </div>
  );
};

export default function App() {
  const [activeView, setActiveView] = useState<'record' | 'desktop' | 'settings' | 'distribution' | 'notes' | 'weeklyReport'>('record');
  const [desktopSubView, setDesktopSubView] = useState<'sheet' | 'dashboard'>('sheet');
  const [sheetZoom, setSheetZoom] = useState<number>(100);
  const [isSheetFullscreen, setIsSheetFullscreen] = useState<boolean>(false);
  const [fullscreenZoom, setFullscreenZoom] = useState<number>(115);
  const [weeklySheetZoom, setWeeklySheetZoom] = useState<number>(100);
  const [showSignatureNames, setShowSignatureNames] = useState<boolean>(true);
  const [academicYear, setAcademicYear] = useState<string>("2025 / 2026");
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showWeeklyPrintModal, setShowWeeklyPrintModal] = useState<boolean>(false);
  const [printBlobUrl, setPrintBlobUrl] = useState<string | null>(null);
  const [expandedRowIndex, setExpandedRowIndex] = useState<number | null>(null);
  const [selectedRow, setSelectedRow] = useState<DailyRecordRow | null>(null);
  const [viewPdf, setViewPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  
  const [sessionNotes, setSessionNotes] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('session_notes');
    return saved ? JSON.parse(saved) : {};
  });

  const [weeklyNotes, setWeeklyNotes] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('weekly_notes');
    return saved ? JSON.parse(saved) : {};
  });

  const [sessionReminders, setSessionReminders] = useState<Record<string, SessionReminder>>(() => {
    const saved = localStorage.getItem('session_reminders');
    return saved ? JSON.parse(saved) : {};
  });

  const [reminderModalRow, setReminderModalRow] = useState<DailyRecordRow | null>(null);
  const [tempReminderText, setTempReminderText] = useState<string>('');
  const [tempReminderTools, setTempReminderTools] = useState<string>('');
  const [tempReminderPriority, setTempReminderPriority] = useState<'urgent' | 'important' | 'normal'>('important');

  const [noteModalSlot, setNoteModalSlot] = useState<{
    key: string;
    date: string;
    gradeSection: string;
    time: string;
    topic: string;
  } | null>(null);
  const [tempNoteText, setTempNoteText] = useState<string>('');
  const [editingWeeklyNoteModal, setEditingWeeklyNoteModal] = useState<boolean>(false);
  const [tempWeeklyNoteText, setTempWeeklyNoteText] = useState<string>('');

  const [dashboardScope, setDashboardScope] = useState<'week' | 'today'>('week');
  const [isDashboardOpen, setIsDashboardOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('dashboard_open');
    return saved !== null ? saved === 'true' : true;
  });

  const [postponeModalRow, setPostponeModalRow] = useState<DailyRecordRow | null>(null);
  const [tempReasonType, setTempReasonType] = useState<PostponeReason>('half_day');
  const [tempOtherText, setTempOtherText] = useState('');
  const [selectedHoliday, setSelectedHoliday] = useState<string>('عطلة الخريف');
  const [holidayStartDate, setHolidayStartDate] = useState<string>('');
  const [holidayEndDate, setHolidayEndDate] = useState<string>('');
  const [holidayScope, setHolidayScope] = useState<'all' | 'single'>('all');
  const [eventDayScope, setEventDayScope] = useState<'all' | 'single'>('all');
  const [revertConfirmSession, setRevertConfirmSession] = useState<PostponedSession | null>(null);

  const [themeKey, setThemeKey] = useState<ThemeKey>(() => {
    const saved = localStorage.getItem('app_theme');
    if (saved && saved in THEMES) return saved as ThemeKey;
    return 'ocean';
  });

  const currentTheme = THEMES[themeKey] || THEMES.ocean;
  const isLight = currentTheme.isLight;
  const isBlack = currentTheme.id === 'black';

  const [selectedTerm, setSelectedTerm] = useState<TermKey>(() => {
    const saved = localStorage.getItem('selected_term');
    if (saved && (saved === '1' || saved === '2' || saved === '3')) return saved as TermKey;
    return DEFAULT_TERM;
  });

  const currentTermConfig = TERMS[selectedTerm] || TERMS['1'];
  const currentFieldName = currentTermConfig.fieldName;

  const [semesterStart, setSemesterStart] = useState<string>(() => localStorage.getItem('semester_start') || "2026-01-04");
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  // Default teacher name is "الزايز محمد الطاهر", and default school is "ابتدائية العربي بني"
  const [teacherInfo, setTeacherInfo] = useState<TeacherInfo>(() => {
    const saved = localStorage.getItem('teacher_info');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.name || parsed.name === "الأستاذ الفاضل") {
          parsed.name = "الزايز محمد الطاهر";
        }
        if (!parsed.school || parsed.school.includes("بن مهيدي") || parsed.school.trim() === "") {
          parsed.school = "ابتدائية العربي بني";
        }
        return parsed;
      } catch {
        // fallback
      }
    }
    return { 
      name: "الزايز محمد الطاهر", 
      school: "ابتدائية العربي بني", 
      inspector: "السيد المفتش", 
      manager: "السيد المدير" 
    };
  });

  const [meetingsState, setMeetingsState] = useState<Record<string, 'completed' | 'incomplete'>>(() => {
    const saved = localStorage.getItem('meetings_state');
    return saved ? JSON.parse(saved) : {};
  });

  // Automatically normalize any previous "تعليمة نصف يوم" to "نصف يوم تعليمي"
  const [postponedSessions, setPostponedSessions] = useState<PostponedSession[]>(() => {
    const saved = localStorage.getItem('postponed_sessions');
    if (!saved) return [];
    try {
      const list = JSON.parse(saved);
      return list.map((item: PostponedSession) => ({
        ...item,
        reason: item.reason === "تعليمة نصف يوم" ? "نصف يوم تعليمي" : item.reason
      }));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      const splash = document.getElementById('splash-screen');
      if (splash) {
        splash.classList.add('hidden');
        setTimeout(() => { if (splash) splash.style.display = 'none'; }, 800);
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSheetFullscreen) {
        setIsSheetFullscreen(false);
      }
    };
    if (isSheetFullscreen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSheetFullscreen]);

  useEffect(() => {
    localStorage.setItem('selected_term', selectedTerm);
    localStorage.setItem('semester_start', semesterStart);
    localStorage.setItem('teacher_info', JSON.stringify(teacherInfo));
    localStorage.setItem('app_theme', themeKey);
    localStorage.setItem('meetings_state', JSON.stringify(meetingsState));
    localStorage.setItem('postponed_sessions', JSON.stringify(postponedSessions));
    localStorage.setItem('dashboard_open', String(isDashboardOpen));

    localStorage.setItem('session_notes', JSON.stringify(sessionNotes));
    localStorage.setItem('weekly_notes', JSON.stringify(weeklyNotes));
    localStorage.setItem('session_reminders', JSON.stringify(sessionReminders));

    document.body.style.backgroundColor = currentTheme.bg;
    if (currentTheme.isLight) {
      document.body.classList.add('light-mode');
      document.body.classList.remove('black-mode');
    } else if (currentTheme.id === 'black') {
      document.body.classList.add('black-mode');
      document.body.classList.remove('light-mode');
    } else {
      document.body.classList.remove('light-mode');
      document.body.classList.remove('black-mode');
    }
  }, [semesterStart, teacherInfo, themeKey, currentTheme, meetingsState, postponedSessions, selectedTerm, sessionNotes, weeklyNotes, sessionReminders]);

  const addNotification = (type: NotificationType, title: string, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications(prev => [{ id, type, title, message }, ...prev]);
    setTimeout(() => removeNotification(id), 5000);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const isBeforeSemesterStart = useMemo(() => {
    const d = new Date(targetDate);
    d.setHours(0, 0, 0, 0);
    const start = new Date(semesterStart);
    start.setHours(0, 0, 0, 0);
    return d < start;
  }, [targetDate, semesterStart]);

  const rows = useMemo(() => {
    const dateObj = new Date(targetDate);
    dateObj.setHours(0, 0, 0, 0);
    const startDate = new Date(semesterStart);
    startDate.setHours(0, 0, 0, 0);

    // إذا كان التاريخ يسبق تاريخ بداية الفصل الدراسي (عطلة صيفية/مدرسية)، لا توجد حصص
    if (dateObj < startDate) {
      return [];
    }
    
    const dayIndex = dateObj.getDay();
    const slotsToday = WEEKLY_SCHEDULE
      .filter(s => s.dayIndex === dayIndex)
      .sort((a, b) => getTimeSortValue(a.time) - getTimeSortValue(b.time));

    return slotsToday.map((slot): DailyRecordRow & { isIncomplete: boolean } => {
      const { lesson, isIncomplete } = getLessonForSlot(slot, startDate, dateObj, meetingsState, selectedTerm, postponedSessions);
      const dateFormatted = formatDate(dateObj);
      const slotKey = `${dateFormatted}_${slot.grade}_${slot.section}_${slot.time}`;
      return {
        date: dateFormatted,
        day: getDayName(dateObj),
        time: slot.time,
        gradeSection: `${slot.grade} (${slot.section})`,
        grade: slot.grade,
        section: slot.section,
        field: currentFieldName,
        topic: lesson.topic,
        terminalCompetency: getTerminalCompetency(slot.grade, selectedTerm),
        learnings: lesson.knowledgeResource,
        content: lesson.content,
        teachingSituation: lesson.teachingSituation,
        tools: lesson.tools,
        pdfUrl: lesson.pdfUrl,
        note: sessionNotes[slotKey] || "",
        reminder: sessionReminders[slotKey] || undefined,
        isIncomplete
      };
    });
  }, [targetDate, semesterStart, meetingsState, selectedTerm, currentFieldName, sessionNotes, postponedSessions, sessionReminders]);

  // --- Weekly & Today Statistics for Dashboard & Pie Chart ---
  const weekStats = useMemo(() => {
    const current = new Date(targetDate);
    const day = current.getDay(); // 0 is Sunday
    const sunday = new Date(current);
    sunday.setDate(current.getDate() - day);
    sunday.setHours(0, 0, 0, 0);

    const thursday = new Date(sunday);
    thursday.setDate(sunday.getDate() + 4);

    const startD = new Date(semesterStart);
    startD.setHours(0, 0, 0, 0);

    // School days with classes: Sunday (0), Monday (1), Wednesday (3), Thursday (4)
    const schoolDays = [0, 1, 3, 4].map(dayIdx => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + dayIdx);
      d.setHours(0, 0, 0, 0);
      const isBeforeStart = d < startD;
      const dateFormatted = formatDate(d);
      const dayName = getDayName(d);
      const dateISO = d.toISOString().split('T')[0];

      const daySlots = isBeforeStart 
        ? [] 
        : WEEKLY_SCHEDULE
            .filter(s => s.dayIndex === dayIdx)
            .sort((a, b) => getTimeSortValue(a.time) - getTimeSortValue(b.time));

      const slotsWithStatus = daySlots.map(s => {
        const key = `${dateFormatted}_${s.grade}_${s.section}_${s.time}`;
        const isIncomplete = meetingsState[key] === 'incomplete';
        return {
          slot: s,
          key,
          isIncomplete,
          dateFormatted
        };
      });

      const total = slotsWithStatus.length;
      const postponed = slotsWithStatus.filter(s => s.isIncomplete).length;
      const completed = Math.max(0, total - postponed);
      const isSelected = targetDate === dateISO;

      return {
        dayIdx,
        dayName,
        date: d,
        dateFormatted,
        dateISO,
        isBeforeStart,
        slots: slotsWithStatus,
        total,
        completed,
        postponed,
        isSelected
      };
    });

    const totalSlots = schoolDays.reduce((acc, d) => acc + d.total, 0);
    const totalPostponed = schoolDays.reduce((acc, d) => acc + d.postponed, 0);
    const totalCompleted = Math.max(0, totalSlots - totalPostponed);
    const rate = totalSlots > 0 ? Math.round((totalCompleted / totalSlots) * 100) : 100;

    return {
      sunday,
      thursday,
      sundayFormatted: formatDate(sunday),
      thursdayFormatted: formatDate(thursday),
      schoolDays,
      totalSlots,
      totalCompleted,
      totalPostponed,
      rate
    };
  }, [targetDate, semesterStart, meetingsState]);

  const todayStats = useMemo(() => {
    const total = rows.length;
    const postponed = rows.filter(r => r.isIncomplete).length;
    const completed = Math.max(0, total - postponed);
    const rate = total > 0 ? Math.round((completed / total) * 100) : 100;
    return {
      total,
      completed,
      postponed,
      rate
    };
  }, [rows]);

  // --- Comprehensive Weekly Report Data (إحصائيات الدروس المنجزة والمؤجلة مع قائمة الملاحظات) ---
  const weeklyReportData = useMemo(() => {
    const current = new Date(targetDate);
    const day = current.getDay(); // 0 is Sunday
    const sunday = new Date(current);
    sunday.setDate(current.getDate() - day);
    sunday.setHours(0, 0, 0, 0);

    const thursday = new Date(sunday);
    thursday.setDate(sunday.getDate() + 4);

    const sundayFormatted = formatDate(sunday);
    const thursdayFormatted = formatDate(thursday);
    const weekKey = `${sundayFormatted}_${thursdayFormatted}`;

    const startD = new Date(semesterStart);
    startD.setHours(0, 0, 0, 0);

    // School days with classes: Sunday (0), Monday (1), Wednesday (3), Thursday (4)
    const schoolDaysData = [0, 1, 3, 4].map(dayIdx => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + dayIdx);
      d.setHours(0, 0, 0, 0);
      const isBeforeStart = d < startD;
      const dateFormatted = formatDate(d);
      const dayName = getDayName(d);
      const dateISO = d.toISOString().split('T')[0];

      const daySlots = isBeforeStart
        ? []
        : WEEKLY_SCHEDULE
            .filter(s => s.dayIndex === dayIdx)
            .sort((a, b) => getTimeSortValue(a.time) - getTimeSortValue(b.time));

      const slots = daySlots.map(slot => {
        const key = `${dateFormatted}_${slot.grade}_${slot.section}_${slot.time}`;
        const { lesson, isIncomplete } = getLessonForSlot(
          slot,
          new Date(semesterStart),
          d,
          meetingsState,
          selectedTerm,
          postponedSessions
        );
        const postponeEntry = postponedSessions.find(
          p => p.key === key || (p.date === dateFormatted && p.gradeSection.includes(slot.grade) && p.gradeSection.includes(slot.section))
        );
        const note = sessionNotes[key] || '';
        return {
          slot,
          key,
          dateFormatted,
          dateISO,
          dayName,
          time: slot.time,
          grade: slot.grade,
          section: slot.section,
          gradeSection: `${slot.grade} (${slot.section})`,
          topic: lesson.topic,
          terminalCompetency: getTerminalCompetency(slot.grade, selectedTerm),
          learnings: lesson.knowledgeResource,
          content: lesson.content,
          teachingSituation: lesson.teachingSituation,
          tools: lesson.tools,
          isIncomplete,
          postponeReason: postponeEntry?.reason || (isIncomplete ? 'نصف يوم تعليمي' : ''),
          postponeReasonType: postponeEntry?.reasonType,
          note
        };
      });

      const total = slots.length;
      const postponed = slots.filter(s => s.isIncomplete).length;
      const completed = Math.max(0, total - postponed);

      return {
        dayIdx,
        dayName,
        date: d,
        dateFormatted,
        dateISO,
        slots,
        total,
        completed,
        postponed
      };
    });

    const allWeekSlots = schoolDaysData.flatMap(d => d.slots);
    const totalSlots = allWeekSlots.length;
    const postponedSlots = allWeekSlots.filter(s => s.isIncomplete).length;
    const completedSlots = Math.max(0, totalSlots - postponedSlots);
    const rate = totalSlots > 0 ? Math.round((completedSlots / totalSlots) * 100) : 100;

    const gradeStats = ['1', '2', '3', '4', '5'].map(grade => {
      const gradeSlots = allWeekSlots.filter(s => s.grade === grade);
      const total = gradeSlots.length;
      const postponed = gradeSlots.filter(s => s.isIncomplete).length;
      const completed = Math.max(0, total - postponed);
      const gradeRate = total > 0 ? Math.round((completed / total) * 100) : 100;
      return {
        grade,
        gradeLabel: grade === '1' ? 'السنة الأولى' : grade === '2' ? 'السنة الثانية' : grade === '3' ? 'السنة الثالثة' : grade === '4' ? 'السنة الرابعة' : 'السنة الخامسة',
        total,
        completed,
        postponed,
        rate: gradeRate,
        slots: gradeSlots
      };
    });

    const postponedList = allWeekSlots.filter(s => s.isIncomplete);
    const notesList = allWeekSlots.filter(s => s.note && s.note.trim());
    const generalNote = weeklyNotes[weekKey] || '';

    return {
      sunday,
      thursday,
      sundayFormatted,
      thursdayFormatted,
      weekKey,
      schoolDaysData,
      allWeekSlots,
      totalSlots,
      completedSlots,
      postponedSlots,
      rate,
      gradeStats,
      postponedList,
      notesList,
      generalNote
    };
  }, [targetDate, semesterStart, meetingsState, postponedSessions, sessionNotes, weeklyNotes, selectedTerm]);

  const handleBackup = () => {
    try {
      const backupData = {
        version: "1.3",
        teacherInfo,
        meetingsState,
        postponedSessions,
        sessionNotes,
        weeklyNotes,
        sessionReminders,
        semesterStart,
        selectedTerm,
        appTheme: themeKey,
        backupDate: new Date().toLocaleString('ar-DZ')
      };
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `SmarteRecord_${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      addNotification('success', 'نجاح النسخ الاحتياطي', 'تم حفظ بياناتك وملاحظاتك بأمان في ملف خارجي.');
    } catch {
      addNotification('error', 'فشل العملية', 'حدث خطأ تقني أثناء محاولة النسخ.');
    }
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.teacherInfo) setTeacherInfo(data.teacherInfo);
        if (data.meetingsState) setMeetingsState(data.meetingsState);
        if (data.sessionNotes) setSessionNotes(data.sessionNotes);
        if (data.weeklyNotes) setWeeklyNotes(data.weeklyNotes);
        if (data.sessionReminders) setSessionReminders(data.sessionReminders);
        if (data.postponedSessions) {
          // ensure reason normalization on restore
          const list = data.postponedSessions.map((item: PostponedSession) => ({
            ...item,
            reason: item.reason === "تعليمة نصف يوم" ? "نصف يوم تعليمي" : item.reason
          }));
          setPostponedSessions(list);
        }
        if (data.semesterStart) setSemesterStart(data.semesterStart);
        if (data.selectedTerm && (data.selectedTerm === '1' || data.selectedTerm === '2' || data.selectedTerm === '3')) {
          setSelectedTerm(data.selectedTerm);
        }
        if (data.appTheme && data.appTheme in THEMES) setThemeKey(data.appTheme);
        addNotification('success', 'استعادة البيانات', 'تمت مزامنة كافة الملاحظات والتأجيلات من الملف المرفوع.');
      } catch {
        addNotification('error', 'ملف غير صالح', 'الرجاء التأكد من اختيار ملف النسخة الاحتياطية الصحيح.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePostponeClick = (row: DailyRecordRow) => {
    const key = `${row.date}_${row.gradeSection.replace(' (', '_').replace(')', '')}_${row.time}`;
    if (meetingsState[key] === 'incomplete') {
      const existing = postponedSessions.find(s => s.key === key);
      setRevertConfirmSession(existing || {
        key,
        date: row.date,
        gradeSection: row.gradeSection,
        time: row.time,
        lessonTopic: row.topic,
        reason: 'حصة مؤجلة',
        reasonType: 'other'
      });
    } else {
      setPostponeModalRow(row);
      setTempReasonType('half_day');
      setTempOtherText('');
      setSelectedHoliday('عطلة الخريف');
      setHolidayStartDate(targetDate);
      const d = new Date(targetDate);
      d.setDate(d.getDate() + 14);
      setHolidayEndDate(d.toISOString().split('T')[0]);
      setHolidayScope('all');
      setEventDayScope('all');
    }
  };

  const handleOpenEventDayModal = (reason: 'seminar' | 'competition' = 'seminar') => {
    if (rows.length === 0) return;
    setPostponeModalRow(rows[0]);
    setTempReasonType(reason);
    setTempOtherText('');
    setEventDayScope('all');
    setHolidayStartDate(targetDate);
    setHolidayEndDate(targetDate);
    setHolidayScope('all');
  };

  const handleRevertDayPostpone = (dateFormatted: string) => {
    const dayKeys = rows.map(r => `${r.date}_${r.gradeSection.replace(' (', '_').replace(')', '')}_${r.time}`);
    setMeetingsState(prev => {
      const next = { ...prev };
      dayKeys.forEach(k => delete next[k]);
      return next;
    });
    setPostponedSessions(prev => prev.filter(s => !dayKeys.includes(s.key) && s.date !== dateFormatted));
    addNotification('info', 'تم إلغاء تأجيل اليوم', `تمت استعادة جميع حصص يوم ${dateFormatted} كحصص مبرمجة.`);
  };

  const handleConfirmRevertPostpone = () => {
    if (!revertConfirmSession) return;
    const key = revertConfirmSession.key;
    setMeetingsState(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setPostponedSessions(prev => prev.filter(s => s.key !== key));
    addNotification('info', 'تم التراجع عن التأجيل', `تمت إعادة حصة السنة ${revertConfirmSession.gradeSection} كحصة مكتملة ومبرمجة.`);
    setRevertConfirmSession(null);
  };

  const confirmPostpone = () => {
    if (!postponeModalRow) return;

    if (tempReasonType === 'holiday') {
      const hName = selectedHoliday || 'عطلة مدرسية';
      const startStr = holidayStartDate || postponeModalRow.date;
      const endStr = holidayEndDate || startStr;
      const startD = new Date(startStr);
      const endD = new Date(endStr);
      
      const newMeetings: Record<string, 'incomplete'> = {};
      const newPostponed: PostponedSession[] = [];

      const cur = new Date(startD);
      cur.setHours(0, 0, 0, 0);
      const limit = new Date(endD);
      limit.setHours(0, 0, 0, 0);

      while (cur <= limit) {
        const dIdx = cur.getDay();
        const curDateFormatted = formatDate(cur);
        const daySlots = WEEKLY_SCHEDULE.filter(s => {
          if (holidayScope === 'single') {
            return s.grade === postponeModalRow.grade && s.section === postponeModalRow.section && s.dayIndex === dIdx;
          }
          return s.dayIndex === dIdx;
        });

        daySlots.forEach(s => {
          const sKey = `${curDateFormatted}_${s.grade}_${s.section}_${s.time}`;
          newMeetings[sKey] = 'incomplete';
          
          const { lesson } = getLessonForSlot(s, new Date(semesterStart), cur, meetingsState, selectedTerm, postponedSessions);
          
          newPostponed.push({
            key: sKey,
            date: curDateFormatted,
            gradeSection: `${s.grade} (${s.section})`,
            time: s.time,
            lessonTopic: lesson.topic,
            reason: `${hName} (من ${startStr} إلى ${endStr})`,
            reasonType: 'holiday',
            holidayName: hName,
            holidayStartDate: startStr,
            holidayEndDate: endStr
          });
        });

        cur.setDate(cur.getDate() + 1);
      }

      setMeetingsState(prev => ({ ...prev, ...newMeetings }));
      setPostponedSessions(prev => {
        const existingKeys = new Set(newPostponed.map(np => np.key));
        const filtered = prev.filter(p => !existingKeys.has(p.key));
        return [...filtered, ...newPostponed];
      });

      addNotification('info', 'تسجيل عطلة رسمية', `تم تسجيل ${hName} وتأجيل الحصص طيلة العطلة دون حذف أي حصة إدماجية.`);
      setPostponeModalRow(null);
      return;
    }

    // في حالة أي سبب غير العطلة (نصف يوم تعليمي، طلب تحكيم، منافسة رياضية، ندوة تربوية، أو سبب آخر) عند تطبيقه على كامل اليوم
    if (tempReasonType !== 'holiday' && eventDayScope === 'all') {
      const dayDateObj = new Date(targetDate);
      dayDateObj.setHours(0, 0, 0, 0);
      const dIdx = dayDateObj.getDay();
      const curDateFormatted = postponeModalRow.date;
      const daySlots = WEEKLY_SCHEDULE
        .filter(s => s.dayIndex === dIdx)
        .sort((a, b) => getTimeSortValue(a.time) - getTimeSortValue(b.time));

      const baseReason = tempReasonType === 'other'
        ? (tempOtherText.trim() || 'سبب آخر')
        : REASONS_MAP[tempReasonType];

      const newMeetings: Record<string, 'incomplete'> = {};
      const newPostponed: PostponedSession[] = [];

      daySlots.forEach(s => {
        const sKey = `${curDateFormatted}_${s.grade}_${s.section}_${s.time}`;
        newMeetings[sKey] = 'incomplete';
        const { lesson } = getLessonForSlot(s, new Date(semesterStart), dayDateObj, meetingsState, selectedTerm, postponedSessions);
        newPostponed.push({
          key: sKey,
          date: curDateFormatted,
          gradeSection: `${s.grade} (${s.section})`,
          time: s.time,
          lessonTopic: lesson.topic,
          reason: `${baseReason} (يوم بدون تدريس)`,
          reasonType: tempReasonType
        });
      });

      setMeetingsState(prev => ({ ...prev, ...newMeetings }));
      setPostponedSessions(prev => {
        const existingKeys = new Set(newPostponed.map(np => np.key));
        const filtered = prev.filter(p => !existingKeys.has(p.key));
        return [...filtered, ...newPostponed];
      });

      addNotification(
        'warning',
        `تعيين يوم بدون تدريس (${baseReason})`,
        `تم إلغاء التدريس ليوم ${curDateFormatted} (${newPostponed.length} حصص): الحصص العادية أُعيدت للحصة الموالية مع حذف الإدماجية المتبقية (الأولى ثم الثانية عند التكرار)، والحصص الإدماجية حُذفت نهائياً.`
      );
      setPostponeModalRow(null);
      return;
    }

    const key = `${postponeModalRow.date}_${postponeModalRow.gradeSection.replace(' (', '_').replace(')', '')}_${postponeModalRow.time}`;
    const reasonValue = tempReasonType === 'other' ? tempOtherText : REASONS_MAP[tempReasonType];
    setMeetingsState(prev => ({ ...prev, [key]: 'incomplete' }));
    setPostponedSessions(prev => [
      ...prev.filter(s => s.key !== key),
      {
        key,
        date: postponeModalRow.date,
        gradeSection: postponeModalRow.gradeSection,
        time: postponeModalRow.time,
        lessonTopic: postponeModalRow.topic,
        reason: reasonValue || "غير محدد",
        reasonType: tempReasonType
      }
    ]);
    addNotification('warning', 'حصة مؤجلة', `تم تسجيل عدم اكتمال حصة ${postponeModalRow.gradeSection} بسبب: ${reasonValue}.`);
    setPostponeModalRow(null);
  };

  const changeDay = (offset: number) => {
    const d = new Date(targetDate);
    d.setDate(d.getDate() + offset);
    setTargetDate(d.toISOString().split('T')[0]);
  };

  const generatePrintableHtml = () => {
    const sheetEl = document.getElementById('printable-daily-sheet');
    let sheetContent = sheetEl ? sheetEl.innerHTML : '';
    
    if (!sheetContent) {
      const rowsHtml = rows.map(r => `
        <tr style="border-bottom: 1px solid #000; min-height: 34px; ${r.isIncomplete ? 'background-color: #fee2e2;' : ''}">
          <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold; text-align: center; font-size: 11px;">${r.date}</td>
          <td style="border: 1px solid #000; padding: 4px 6px; font-weight: 900; text-align: center; font-size: 13px;">${formatGroupForDailySheet(r)}</td>
          <td style="border: 1px solid #000; padding: 4px 6px; font-weight: 900; text-align: center; direction: ltr; font-size: 12px; font-family: 'Dubai', sans-serif;">${formatTimeTo24Hour(r.time)}</td>
          <td style="border: 1px solid #000; padding: 4px 8px; font-weight: bold; text-align: right; font-size: 11px; line-height: 1.3;">${r.terminalCompetency || ''}</td>
          <td style="border: 1px solid #000; padding: 4px 8px; text-align: right; font-size: 11px; line-height: 1.3;">
            ${r.topic ? `<strong style="display:block; margin-bottom:2px; font-weight:900; color:#000;">${r.topic}</strong>` : ''}
            <span style="font-weight:600; color:#222;">${r.learnings}</span>
          </td>
          <td style="border: 1px solid #000; padding: 4px 8px; font-weight: bold; text-align: right; font-size: 11px; line-height: 1.3;">${r.content}</td>
          <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold; text-align: center; color: ${r.isIncomplete ? '#b91c1c' : '#000'}; font-size: 11px;">
            ${r.isIncomplete ? `مؤجلة (${postponedSessions.find(p => p.key === `${r.date}_${r.gradeSection.replace(' (', '_').replace(')', '')}_${r.time}` || (p.date === r.date && p.gradeSection === r.gradeSection))?.reason || 'نصف يوم تعليمي'})` : ''}
          </td>
        </tr>
      `).join('');

      const emptyRows = Array.from({ length: Math.max(0, 24 - rows.length) }).map(() => `
        <tr style="border-bottom: 1px solid #000; height: 34px;">
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
          <td style="border: 1px solid #000;">&nbsp;</td>
        </tr>
      `).join('');

      sheetContent = `
        <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 12px;">
          <div style="text-align: right; font-weight: 900; font-size: 15px;">المؤسسة : ${teacherInfo.school}</div>
          <div style="text-align: center;">
            <div style="background: #000; color: #fff; padding: 6px 36px; border-radius: 9999px; font-weight: 900; font-size: 18px; display: inline-block;">الدفتر اليومي</div>
          </div>
          <div style="text-align: left; font-weight: 900; font-size: 15px;" dir="ltr">السنة الدراسية : ${academicYear}</div>
        </div>
        <table style="width: 100%; border-collapse: collapse; border: 2px solid #000; text-align: center; font-size: 12px; margin-top: 12px;">
          <thead>
            <tr style="border-bottom: 2px solid #000; background: #f8fafc; font-weight: 900;">
              <th style="border: 1px solid #000; padding: 6px; width: 10%;">التاريخ</th>
              <th style="border: 1px solid #000; padding: 6px; width: 9%;">الفوج</th>
              <th style="border: 1px solid #000; padding: 6px; width: 11%;">الساعة</th>
              <th style="border: 1px solid #000; padding: 6px; width: 22%;">الكفاءة الختامية</th>
              <th style="border: 1px solid #000; padding: 6px; width: 22%;">التعلمات ـ الأهداف</th>
              <th style="border: 1px solid #000; padding: 6px; width: 17%;">محتوى الانجاز</th>
              <th style="border: 1px solid #000; padding: 6px; width: 9%;">الملاحظة</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            ${emptyRows}
          </tbody>
        </table>
        <div style="display: flex; justify-content: space-between; margin-top: 30px; font-weight: 900; font-size: 14px;">
          <div>الأستاذ: ${showSignatureNames ? (teacherInfo.name || 'الزايز محمد الطاهر') : '.............................'}</div>
          <div>المفتش: ${showSignatureNames ? (teacherInfo.inspector || 'السيد المفتش') : '.............................'}</div>
          <div>المدير: ${showSignatureNames ? (teacherInfo.manager || 'السيد المدير') : '.............................'}</div>
        </div>
      `;
    }

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>الدفتر اليومي - ${teacherInfo.name || 'الزايز محمد الطاهر'} - ${targetDate}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 8mm 6mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Cairo', -apple-system, BlinkMacSystemFont, sans-serif;
      direction: rtl;
      text-align: right;
      background: #ffffff;
      color: #000000;
      padding: 10px;
      margin: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .print-sheet {
      width: 100%;
      max-width: 850px;
      margin: 0 auto;
      background: #ffffff;
      color: #000000;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 1080px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 2px solid #000000;
      text-align: center;
      font-size: 12px;
      margin-top: 10px;
    }
    th, td {
      border: 1px solid #000000;
      padding: 4px 4px;
      vertical-align: middle;
    }
    th {
      font-weight: 900;
      background-color: #f8fafc;
    }
    .action-bar-top {
      position: fixed;
      top: 15px;
      left: 15px;
      z-index: 1000;
      display: flex;
      gap: 10px;
      background: rgba(15, 23, 42, 0.85);
      padding: 8px 14px;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      backdrop-filter: blur(8px);
    }
    .btn-print {
      background: #2563eb;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      border-radius: 8px;
      font-weight: bold;
      font-size: 13px;
      cursor: pointer;
      font-family: 'Cairo', sans-serif;
    }
    @media print {
      .action-bar-top {
        display: none !important;
      }
      body {
        padding: 0 !important;
      }
      .print-sheet {
        min-height: auto !important;
        max-width: 100% !important;
      }
    }
  </style>
  <script>
    window.addEventListener('DOMContentLoaded', function() {
      setTimeout(function() {
        try {
          window.print();
        } catch(e) {}
      }, 500);
    });
  </script>
</head>
<body>
  <div class="action-bar-top">
    <button class="btn-print" onclick="window.print()">🖨️ طباعة الآن (A4)</button>
  </div>
  <div class="print-sheet">
    ${sheetContent}
  </div>
</body>
</html>`;
  };

  const handleDownloadPrintFile = () => {
    try {
      const html = generatePrintableHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `الدفتر_اليومي_${targetDate}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      addNotification('success', 'تم تحميل ورقة الكراس', 'تم تنزيل ملف A4 للطباعة. افتحه في المتصفح وسيتم إطلاق أمر الطباعة مباشرة.');
    } catch {
      addNotification('error', 'فشل التحميل', 'تعذر تجهيز ملف الطباعة.');
    }
  };

  const handlePrintSheet = () => {
    try {
      // Ensure we switch to desktop sheet view so the DOM is ready
      setActiveView('desktop');
      setDesktopSubView('sheet');

      const html = generatePrintableHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      setPrintBlobUrl(url);

      // Open print assistant modal so the user gets immediate visual feedback and a guaranteed 1-click fallback
      setShowPrintModal(true);

      // Attempt direct window.print()
      try {
        window.print();
      } catch (err) {
        console.warn("Direct window.print() failed:", err);
      }

      // Also attempt iframe printing
      try {
        let iframe = document.getElementById('print-virtual-iframe') as HTMLIFrameElement;
        if (iframe) {
          iframe.remove();
        }
        iframe = document.createElement('iframe');
        iframe.id = 'print-virtual-iframe';
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.visibility = 'hidden';
        iframe.src = url;
        document.body.appendChild(iframe);
        iframe.onload = () => {
          setTimeout(() => {
            try {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
            } catch (e) {
              console.warn("Iframe print blocked:", e);
            }
          }, 300);
        };
      } catch (err) {
        console.warn("Could not append print iframe:", err);
      }

      addNotification('info', 'طباعة الكراس', 'تم تجهيز ورقة الكراس وفتح خيارات الطباعة A4 بنجاح.');
    } catch {
      addNotification('error', 'خطأ في الطباعة', 'تعذر تجهيز أمر الطباعة.');
    }
  };

  const changeWeek = (offsetWeeks: number) => {
    const d = new Date(targetDate);
    d.setDate(d.getDate() + offsetWeeks * 7);
    setTargetDate(d.toISOString().split('T')[0]);
  };

  const resetToCurrentWeek = () => {
    setTargetDate(new Date().toISOString().split('T')[0]);
  };

  const handleOpenNoteModal = (slot: {
    key: string;
    date: string;
    gradeSection: string;
    time: string;
    topic: string;
  }) => {
    setNoteModalSlot(slot);
    setTempNoteText(sessionNotes[slot.key] || '');
  };

  const handleSaveNote = () => {
    if (!noteModalSlot) return;
    const trimmed = tempNoteText.trim();
    setSessionNotes(prev => {
      const next = { ...prev };
      if (trimmed) {
        next[noteModalSlot.key] = trimmed;
      } else {
        delete next[noteModalSlot.key];
      }
      return next;
    });
    addNotification('success', 'تم حفظ الملاحظة', `تم تسجيل الملاحظة لحصة ${noteModalSlot.gradeSection}.`);
    setNoteModalSlot(null);
    setTempNoteText('');
  };

  const handleSaveSessionNote = handleSaveNote;

  const handleDeleteNote = (key: string) => {
    setSessionNotes(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    addNotification('info', 'تم حذف الملاحظة', 'تم حذف الملاحظة بنجاح.');
  };

  const handleOpenReminderModal = (row: DailyRecordRow) => {
    const slotKey = `${row.date}_${row.gradeSection.replace(' (', '_').replace(')', '')}_${row.time}`;
    const existing = sessionReminders[slotKey];
    setReminderModalRow(row);
    if (existing) {
      setTempReminderText(existing.text);
      setTempReminderTools(existing.toolsNeeded);
      setTempReminderPriority(existing.priority);
    } else {
      setTempReminderTools(row.tools || '');
      setTempReminderText(`تجهيز عتاد ووسائل حصة (${row.topic}) والتأكد من سلامة أرضية الملعب.`);
      setTempReminderPriority('important');
    }
  };

  const handleSaveReminder = () => {
    if (!reminderModalRow) return;
    const slotKey = `${reminderModalRow.date}_${reminderModalRow.gradeSection.replace(' (', '_').replace(')', '')}_${reminderModalRow.time}`;
    const trimmedTools = tempReminderTools.trim();
    const trimmedText = tempReminderText.trim();
    
    if (!trimmedTools && !trimmedText) {
      handleDeleteReminder(slotKey);
      return;
    }

    const newReminder: SessionReminder = {
      key: slotKey,
      date: reminderModalRow.date,
      gradeSection: reminderModalRow.gradeSection,
      time: reminderModalRow.time,
      toolsNeeded: trimmedTools || reminderModalRow.tools || 'وسائل حصة التربية البدنية',
      text: trimmedText || 'تجهيز الوسائل الميدانية قبل دخول التلاميذ',
      priority: tempReminderPriority,
      isPrepared: sessionReminders[slotKey]?.isPrepared || false,
      createdAt: new Date().toISOString()
    };

    setSessionReminders(prev => ({
      ...prev,
      [slotKey]: newReminder
    }));

    addNotification('success', 'تم حفظ التذكير', `تم إعداد تنبيه تجهيز الوسائل لحصة ${reminderModalRow.gradeSection}.`);
    setReminderModalRow(null);
  };

  const handleDeleteReminder = (key: string) => {
    setSessionReminders(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    addNotification('info', 'تم إلغاء التنبيه', 'تم حذف تذكير تحضير الوسائل لهذه الحصة.');
    if (reminderModalRow) {
      setReminderModalRow(null);
    }
  };

  const handleToggleReminderPrepared = (key: string) => {
    setSessionReminders(prev => {
      const existing = prev[key];
      if (!existing) return prev;
      const updatedStatus = !existing.isPrepared;
      if (updatedStatus) {
        addNotification('success', 'جاهزية العتاد', `تم تأكيد تجهيز وسائل حصة ${existing.gradeSection} بنجاح!`);
      } else {
        addNotification('info', 'تحديث الجاهزية', `تمت إعادة تنبيه تجهيز وسائل حصة ${existing.gradeSection} كقيد الإعداد.`);
      }
      return {
        ...prev,
        [key]: {
          ...existing,
          isPrepared: updatedStatus
        }
      };
    });
  };

  const handleSaveWeeklyGeneralNote = (text: string) => {
    const weekKey = weeklyReportData.weekKey;
    setWeeklyNotes(prev => ({
      ...prev,
      [weekKey]: text
    }));
    addNotification('success', 'تم التحديث', 'تم حفظ الملاحظة الأسبوعية العامة بنجاح.');
    setEditingWeeklyNoteModal(false);
  };

  const handleSaveWeeklyNote = () => {
    handleSaveWeeklyGeneralNote(tempWeeklyNoteText);
  };

  const generateWeeklyReportHtml = () => {
    const rData = weeklyReportData;
    const weekRange = `من الأحد ${rData.sundayFormatted} إلى الخميس ${rData.thursdayFormatted}`;
    
    // Rows of all sessions in the week
    const sessionRowsHtml = rData.allWeekSlots.map((s, idx) => `
      <tr style="border-bottom: 1px solid #000; min-height: 32px; ${s.isIncomplete ? 'background-color: #fee2e2;' : (idx % 2 === 0 ? 'background-color: #ffffff;' : 'background-color: #f8fafc;')}">
        <td style="border: 1px solid #000; padding: 5px 3px; font-weight: bold; text-align: center; font-size: 11px;">
          <div style="font-weight: 900;">${s.dayName}</div>
          <div style="font-size: 9.5px; color: #475569;">${s.dateFormatted}</div>
        </td>
        <td style="border: 1px solid #000; padding: 5px 3px; font-weight: 900; text-align: center; font-family: 'Dubai', sans-serif; font-size: 13px; color: #b45309;" dir="ltr">
          ${s.time}
        </td>
        <td style="border: 1px solid #000; padding: 5px 3px; font-weight: 900; text-align: center; font-size: 11px;">
          السنة ${s.gradeSection}
        </td>
        <td style="border: 1px solid #000; padding: 5px 6px; text-align: right; font-size: 10.5px; line-height: 1.35;">
          ${s.topic ? `<div style="font-weight: 900; color: #1e3a8a; margin-bottom: 2px;">${s.topic}</div>` : ''}
          <div style="color: #475569; font-size: 10px;">${s.terminalCompetency || ''}</div>
        </td>
        <td style="border: 1px solid #000; padding: 5px 6px; text-align: right; font-size: 10.5px; line-height: 1.35;">
          <div style="font-weight: 700; color: #0f172a;">${s.learnings}</div>
          <div style="color: #475569; font-size: 10px; margin-top: 2px;">${s.content}</div>
        </td>
        <td style="border: 1px solid #000; padding: 5px 4px; text-align: center; font-size: 10.5px;">
          ${s.isIncomplete 
            ? `<span style="display: inline-block; padding: 2px 6px; border-radius: 4px; background: #fee2e2; color: #b91c1c; font-weight: 900; font-size: 9.5px; border: 1px solid #f87171;">مؤجلة (${s.postponeReason || 'نصف يوم تعليمي'})</span>`
            : `<span style="display: inline-block; padding: 2px 6px; border-radius: 4px; background: #dcfce7; color: #15803d; font-weight: 900; font-size: 9.5px; border: 1px solid #86efac;">منجزة ✓</span>`}
        </td>
        <td style="border: 1px solid #000; padding: 5px 6px; text-align: right; font-size: 10px; font-weight: 600;">
          ${s.note ? `<div style="color: #d97706; font-weight: 900;">📝 ${s.note}</div>` : ''}
          ${s.isIncomplete && s.postponeReason ? `<div style="color: #dc2626; font-size: 9.5px; font-weight: 700;">سبب التأجيل: ${s.postponeReason}</div>` : ''}
          ${!s.note && !s.isIncomplete ? '<span style="color: #94a3b8;">سير عادي</span>' : ''}
        </td>
      </tr>
    `).join('');

    // Grade breakdown table rows
    const gradeRowsHtml = rData.gradeStats.map(g => `
      <tr style="border-bottom: 1px solid #000; text-align: center; font-size: 11px;">
        <td style="border: 1px solid #000; padding: 5px 6px; font-weight: 900; background: #f8fafc;">${g.gradeLabel}</td>
        <td style="border: 1px solid #000; padding: 5px 6px; font-weight: bold;">${g.total}</td>
        <td style="border: 1px solid #000; padding: 5px 6px; font-weight: 900; color: #15803d; background: #f0fdf4;">${g.completed}</td>
        <td style="border: 1px solid #000; padding: 5px 6px; font-weight: 900; color: ${g.postponed > 0 ? '#b91c1c' : '#64748b'}; background: ${g.postponed > 0 ? '#fef2f2' : '#ffffff'};">${g.postponed}</td>
        <td style="border: 1px solid #000; padding: 5px 6px; font-weight: 900;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; ${g.rate >= 90 ? 'background:#dcfce7; color:#166534;' : g.rate >= 70 ? 'background:#fef9c3; color:#854d0e;' : 'background:#fee2e2; color:#991b1b;'}">
            ${g.rate}%
          </span>
        </td>
      </tr>
    `).join('');

    // Postponed list rows
    const postponedListHtml = rData.postponedList.length > 0 
      ? rData.postponedList.map((p, pIdx) => `
        <tr style="border-bottom: 1px solid #000; font-size: 11px;">
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">${pIdx + 1}</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">${p.dayName} (${p.dateFormatted})</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">السنة ${p.gradeSection}</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-family: 'Dubai', sans-serif; font-size: 12px; font-weight: 900;" dir="ltr">${p.time}</td>
          <td style="border: 1px solid #000; padding: 5px 8px; text-align: right; font-weight: bold;">${p.topic} — ${p.learnings}</td>
          <td style="border: 1px solid #000; padding: 5px 8px; text-align: right; font-weight: 900; color: #b91c1c; background: #fff1f2;">${p.postponeReason || 'نصف يوم تعليمي'}</td>
        </tr>
      `).join('')
      : `<tr><td colspan="6" style="border: 1px solid #000; padding: 10px; text-align: center; color: #15803d; font-weight: 900; background: #f0fdf4;">✓ لا توجد أي حصص مؤجلة خلال هذا الأسبوع — تم تنفيذ كافة الحصص بنسبة 100%.</td></tr>`;

    // Notes list rows
    const notesListHtml = rData.notesList.length > 0
      ? rData.notesList.map((n, nIdx) => `
        <tr style="border-bottom: 1px solid #000; font-size: 11px;">
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">${nIdx + 1}</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">${n.dayName} (${n.dateFormatted})</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-weight: bold;">السنة ${n.gradeSection}</td>
          <td style="border: 1px solid #000; padding: 5px; text-align: center; font-family: 'Dubai', sans-serif; font-size: 12px; font-weight: 900;" dir="ltr">${n.time}</td>
          <td style="border: 1px solid #000; padding: 5px 8px; text-align: right; font-weight: bold;">${n.topic}</td>
          <td style="border: 1px solid #000; padding: 5px 8px; text-align: right; font-weight: 700; color: #92400e; background: #fffbeb;">${n.note}</td>
        </tr>
      `).join('')
      : `<tr><td colspan="6" style="border: 1px solid #000; padding: 10px; text-align: center; color: #475569; font-weight: bold; background: #f8fafc;">لم تسجل أي ملاحظات خاصة بالحرج أو صعوبات التعلم خلال هذا الأسبوع.</td></tr>`;

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>التقرير الأسبوعي الشامل - ${teacherInfo.name || 'الزايز محمد الطاهر'} - ${weekRange}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
  <link href="https://fonts.cdnfonts.com/css/dubai" rel="stylesheet">
  <style>
    @font-face {
      font-family: 'Dubai';
      src: local('Dubai'),
           url('https://cdn.jsdelivr.net/gh/rtaibah/dubai-font-cdn@master/fonts/Dubai-Bold.woff2') format('woff2');
      font-weight: 700 900;
      font-style: normal;
      font-display: swap;
    }
    @page {
      size: A4 portrait;
      margin: 8mm 6mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Cairo', -apple-system, BlinkMacSystemFont, sans-serif;
      direction: rtl;
      text-align: right;
      background: #ffffff;
      color: #000000;
      padding: 10px;
      margin: 0;
    }
    .report-sheet {
      width: 100%;
      max-width: 850px;
      margin: 0 auto;
      background: #ffffff;
      color: #000000;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 2px solid #000000;
      text-align: center;
      font-size: 11px;
      margin-top: 6px;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #000000;
      vertical-align: middle;
    }
    th {
      font-weight: 900;
      background-color: #f1f5f9;
      color: #000000;
    }
    .action-bar-top {
      position: fixed;
      top: 15px;
      left: 15px;
      z-index: 1000;
      display: flex;
      gap: 10px;
      background: rgba(15, 23, 42, 0.9);
      padding: 8px 16px;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      backdrop-filter: blur(8px);
    }
    .btn-print {
      background: #2563eb;
      color: #ffffff;
      border: none;
      padding: 8px 20px;
      border-radius: 8px;
      font-weight: 900;
      font-size: 13px;
      cursor: pointer;
      font-family: 'Cairo', sans-serif;
    }
    @media print {
      .action-bar-top {
        display: none !important;
      }
      body {
        padding: 0 !important;
      }
      .report-sheet {
        max-width: 100% !important;
      }
    }
  </style>
  <script>
    window.addEventListener('DOMContentLoaded', function() {
      setTimeout(function() {
        try { window.print(); } catch(e) {}
      }, 500);
    });
  </script>
</head>
<body>
  <div class="action-bar-top">
    <button class="btn-print" onclick="window.print()">🖨️ طباعة التقرير الآن (A4 / PDF)</button>
  </div>
  <div class="report-sheet">
    <!-- Official Algerian Header -->
    <div style="border-bottom: 2px solid #000000; padding-bottom: 8px; margin-bottom: 10px;">
      <div style="text-align: center; font-weight: 900; font-size: 12.5px; line-height: 1.35;">
        الجمهورية الجزائرية الديمقراطية الشعبية<br>
        وزارة التربية الوطنية<br>
        مديرية التربية — مفتشية التعليم الابتدائي للتربية البدنية والرياضية
      </div>
      <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 8px; font-size: 11.5px; font-weight: 900;">
        <div style="text-align: right;">
          <div>المؤسسة: <strong>${teacherInfo.school}</strong></div>
          <div>أستاذ المادة: <strong>${teacherInfo.name || 'الزايز محمد الطاهر'}</strong></div>
        </div>
        <div style="text-align: center;">
          <div style="background: #000000; color: #ffffff; padding: 5px 24px; border-radius: 9999px; font-size: 14px; font-weight: 900; display: inline-block;">
            التقرير الأسبوعي الشامل لتنفيذ المنهاج
          </div>
          <div style="font-size: 11px; font-weight: 900; color: #1e3a8a; margin-top: 3px;">
            ${weekRange}
          </div>
        </div>
        <div style="text-align: left;" dir="ltr">
          <div>السنة الدراسية: <strong>${academicYear}</strong></div>
          <div>الميدان: <strong>${currentTermConfig.shortFieldName}</strong></div>
        </div>
      </div>
    </div>

    <!-- Section 1: KPI Statistics Summary -->
    <div style="margin-bottom: 12px;">
      <div style="font-weight: 900; font-size: 12px; border-right: 4px solid #2563eb; padding-right: 8px; margin-bottom: 5px; color: #1e3a8a;">
        أولاً: الحصيلة الإحصائية العامة للأسبوع (المخطط والمنجز والمؤجل):
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; text-align: center;">
        <div style="border: 1.5px solid #000; padding: 5px; border-radius: 6px; background: #f8fafc;">
          <div style="font-size: 9.5px; font-weight: 900; color: #475569;">إجمالي الحصص المبرمجة</div>
          <div style="font-size: 18px; font-weight: 900; color: #0f172a;">${rData.totalSlots}</div>
          <div style="font-size: 9px; color: #64748b;">4 أيام (16 حصة)</div>
        </div>
        <div style="border: 1.5px solid #16a34a; padding: 5px; border-radius: 6px; background: #f0fdf4;">
          <div style="font-size: 9.5px; font-weight: 900; color: #166534;">الحصص المنجزة بنجاح</div>
          <div style="font-size: 18px; font-weight: 900; color: #15803d;">${rData.completedSlots}</div>
          <div style="font-size: 9px; font-weight: bold; color: #166534;">نسبة ${(rData.totalSlots > 0 ? (rData.completedSlots / rData.totalSlots * 100).toFixed(0) : 0)}%</div>
        </div>
        <div style="border: 1.5px solid ${rData.postponedSlots > 0 ? '#dc2626' : '#94a3b8'}; padding: 5px; border-radius: 6px; background: ${rData.postponedSlots > 0 ? '#fef2f2' : '#f8fafc'};">
          <div style="font-size: 9.5px; font-weight: 900; color: ${rData.postponedSlots > 0 ? '#991b1b' : '#64748b'};">الحصص المؤجلة</div>
          <div style="font-size: 18px; font-weight: 900; color: ${rData.postponedSlots > 0 ? '#b91c1c' : '#64748b'};">${rData.postponedSlots}</div>
          <div style="font-size: 9px; font-weight: bold; color: ${rData.postponedSlots > 0 ? '#991b1b' : '#64748b'};">نسبة ${(rData.totalSlots > 0 ? (rData.postponedSlots / rData.totalSlots * 100).toFixed(0) : 0)}%</div>
        </div>
        <div style="border: 1.5px solid #2563eb; padding: 5px; border-radius: 6px; background: #eff6ff;">
          <div style="font-size: 9.5px; font-weight: 900; color: #1e40af;">نسبة الإنجاز العامة</div>
          <div style="font-size: 18px; font-weight: 900; color: #1d4ed8;">${rData.rate}%</div>
          <div style="font-size: 9px; font-weight: bold; color: #1e40af;">${rData.rate >= 90 ? 'إنجاز ممتاز' : rData.rate >= 75 ? 'أداء جيد' : 'يحتاج استدراك'}</div>
        </div>
      </div>
    </div>

    <!-- Section 2: Grade Level Breakdown -->
    <div style="margin-bottom: 12px;">
      <div style="font-weight: 900; font-size: 11.5px; border-right: 4px solid #10b981; padding-right: 8px; margin-bottom: 4px; color: #065f46;">
        ثانياً: تفصيل الإنجاز والتأجيل حسب المستويات والأفواج التربوية:
      </div>
      <table>
        <thead>
          <tr style="background: #f1f5f9; font-weight: 900;">
            <th style="padding: 4px 6px; width: 28%;">المستوى الدراسي</th>
            <th style="padding: 4px 6px; width: 18%;">الحصص المبرمجة</th>
            <th style="padding: 4px 6px; width: 18%;">الحصص المنجزة</th>
            <th style="padding: 4px 6px; width: 18%;">الحصص المؤجلة</th>
            <th style="padding: 4px 6px; width: 18%;">نسبة الإنجاز</th>
          </tr>
        </thead>
        <tbody>
          ${gradeRowsHtml}
        </tbody>
      </table>
    </div>

    <!-- Section 3: Detailed Class Schedule & Execution Table -->
    <div style="margin-bottom: 12px;">
      <div style="font-weight: 900; font-size: 11.5px; border-right: 4px solid #f97316; padding-right: 8px; margin-bottom: 4px; color: #9a3412;">
        ثالثاً: الجدول التفصيلي لحصص الأسبوع وحالة إنجازها:
      </div>
      <table>
        <thead>
          <tr style="background: #f8fafc; font-weight: 900;">
            <th style="padding: 4px 3px; width: 10%;">اليوم/التاريخ</th>
            <th style="padding: 4px 3px; width: 11%;">الساعة</th>
            <th style="padding: 4px 3px; width: 10%;">الفوج</th>
            <th style="padding: 4px 5px; width: 21%;">نوع الحصة والكفاءة</th>
            <th style="padding: 4px 5px; width: 25%;">التعلمات ومحتوى الإنجاز</th>
            <th style="padding: 4px 3px; width: 10%;">الحالة</th>
            <th style="padding: 4px 5px; width: 13%;">الملاحظة</th>
          </tr>
        </thead>
        <tbody>
          ${sessionRowsHtml}
        </tbody>
      </table>
    </div>

    <!-- Section 4: Postponed List & Observations Section -->
    <div style="margin-bottom: 12px;">
      <div style="font-weight: 900; font-size: 11.5px; border-right: 4px solid #ef4444; padding-right: 8px; margin-bottom: 4px; color: #991b1b;">
        رابعاً: قائمة الحصص المؤجلة ومبررات التأجيل خلال الأسبوع:
      </div>
      <table>
        <thead>
          <tr style="background: #fef2f2; font-weight: 900; color: #991b1b;">
            <th style="padding: 4px; width: 5%;">#</th>
            <th style="padding: 4px; width: 16%;">اليوم والتاريخ</th>
            <th style="padding: 4px; width: 12%;">القسم</th>
            <th style="padding: 4px; width: 11%;">التوقيت</th>
            <th style="padding: 4px; width: 33%;">الحصة والمورد المعرفي</th>
            <th style="padding: 4px; width: 23%;">سبب ومبرر التأجيل</th>
          </tr>
        </thead>
        <tbody>
          ${postponedListHtml}
        </tbody>
      </table>
    </div>

    <!-- Section 5: Pedagogical Notes Recorded During Week -->
    <div style="margin-bottom: 12px;">
      <div style="font-weight: 900; font-size: 11.5px; border-right: 4px solid #8b5cf6; padding-right: 8px; margin-bottom: 4px; color: #5b21b6;">
        خامساً: قائمة الملاحظات البيداغوجية والتقييمية المسجلة خلال الأسبوع:
      </div>
      <table>
        <thead>
          <tr style="background: #faf5ff; font-weight: 900; color: #5b21b6;">
            <th style="padding: 4px; width: 5%;">#</th>
            <th style="padding: 4px; width: 16%;">اليوم والتاريخ</th>
            <th style="padding: 4px; width: 12%;">القسم</th>
            <th style="padding: 4px; width: 11%;">التوقيت</th>
            <th style="padding: 4px; width: 26%;">الموضوع</th>
            <th style="padding: 4px; width: 30%;">الملاحظة البيداغوجية</th>
          </tr>
        </thead>
        <tbody>
          ${notesListHtml}
        </tbody>
      </table>
    </div>

    <!-- Section 6: Weekly Pedagogical General Note -->
    <div style="margin-bottom: 14px; border: 1.5px solid #000; border-radius: 6px; padding: 8px; background: #fafaf9;">
      <div style="font-weight: 900; font-size: 11px; color: #1e3a8a; margin-bottom: 3px;">
        سادساً: التوجيه والملاحظات الأسبوعية العامة للأستاذ:
      </div>
      <p style="font-size: 10.5px; font-weight: 700; line-height: 1.5; color: #1c1917;">
        ${rData.generalNote || 'سير بيداغوجي منتظم للدروس وفق المنهاج والتوزيع الفصلي المعتمد. تم التركيز على قواعد الأمن والسلامة أثناء الألعاب، وتفاعل التلاميذ إيجابي مع مختلف الوضعيات الحركية والعتاد البيداغوجي.'}
      </p>
    </div>

    <!-- Signatures Block -->
    <div style="margin-top: 16px; padding-top: 8px; border-top: 2px solid #000000; display: flex; justify-content: space-between; align-items: flex-start; font-size: 11.5px; font-weight: 900;">
      <div style="text-align: center; width: 30%;">
        <div>أستاذ مادة التربية البدنية</div>
        <div style="margin-top: 20px; color: #000;">${showSignatureNames ? (teacherInfo.name || 'الزايز محمد الطاهر') : '.............................'}</div>
      </div>
      <div style="text-align: center; width: 30%;">
        <div>تأشيرة وختم السيد المدير</div>
        <div style="margin-top: 20px; color: #000;">${showSignatureNames ? (teacherInfo.manager || 'السيد المدير') : '.............................'}</div>
      </div>
      <div style="text-align: center; width: 30%;">
        <div>تأشيرة وملاحظات السيد المفتش</div>
        <div style="margin-top: 20px; color: #000;">${showSignatureNames ? (teacherInfo.inspector || 'السيد المفتش') : '.............................'}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
  };

  const handleDownloadWeeklyReportFile = () => {
    try {
      const html = generateWeeklyReportHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `التقرير_الأسبوعي_${weeklyReportData.sundayFormatted}_إلى_${weeklyReportData.thursdayFormatted}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      addNotification('success', 'تم تحميل التقرير الأسبوعي', 'تم تنزيل ملف التقرير بتنسيق A4 للطباعة أو الحفظ كـ PDF.');
    } catch {
      addNotification('error', 'فشل التحميل', 'تعذر تجهيز ملف التقرير الأسبوعي.');
    }
  };

  const handlePrintWeeklyReport = () => {
    try {
      setActiveView('weeklyReport');
      const html = generateWeeklyReportHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      setShowWeeklyPrintModal(true);

      // Attempt direct print
      try {
        window.print();
      } catch (e) {
        console.warn("Direct window.print() failed:", e);
      }

      // Iframe fallback
      try {
        let iframe = document.getElementById('print-weekly-iframe') as HTMLIFrameElement;
        if (iframe) iframe.remove();
        iframe = document.createElement('iframe');
        iframe.id = 'print-weekly-iframe';
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.visibility = 'hidden';
        iframe.src = url;
        document.body.appendChild(iframe);
        iframe.onload = () => {
          setTimeout(() => {
            try {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
            } catch (err) {
              console.warn("Iframe print blocked:", err);
            }
          }, 300);
        };
      } catch (err) {
        console.warn("Could not append weekly print iframe:", err);
      }

      addNotification('info', 'طباعة التقرير الأسبوعي', 'تم تجهيز التقرير الأسبوعي الشامل وفتح خيارات الطباعة / الحفظ كـ PDF.');
    } catch {
      addNotification('error', 'خطأ في الطباعة', 'تعذر إطلاق أمر طباعة التقرير.');
    }
  };

  return (
    <div className={`min-h-screen flex flex-col md:flex-row overflow-hidden transition-colors duration-400 ${
      isLight ? 'bg-slate-100 text-slate-800' : isBlack ? 'bg-black text-white' : 'bg-slate-900 text-white'
    }`}>
      
      {/* --- Notification Overlays --- */}
      <div className="fixed top-8 right-8 z-[999] flex flex-col gap-3 pointer-events-none">
        {notifications.map(n => (
          <div key={n.id} className="pointer-events-auto">
            <Toast notification={n} onClose={removeNotification} />
          </div>
        ))}
      </div>

      {/* --- Sidebar (Navigation) --- */}
      <nav className={`hidden md:flex flex-col w-72 p-6 z-50 transition-colors duration-300 ${
        isLight 
          ? 'bg-white border-l border-slate-200 shadow-sm' 
          : isBlack 
            ? 'bg-[#09090b] border-l border-zinc-800' 
            : 'bg-slate-950/50 border-l border-white/10'
      }`}>
        <div className="flex items-center gap-4 mb-12 group cursor-pointer">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-xl shadow-orange-600/20 ring-4 ring-orange-500/10 group-hover:scale-110 transition-transform duration-500">
            <AppIcon size={32} />
          </div>
          <div>
            <h1 className={`text-xl font-black tracking-tight group-hover:text-orange-500 transition-colors ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}>الدفتر الذكي</h1>
            <p className="text-[8px] text-slate-500 uppercase font-black tracking-widest">Digital PE Office</p>
          </div>
        </div>
        <div className="flex-1 space-y-2">
          <IconButton icon={FileText} label="جدول اليوم" active={activeView === 'record'} onClick={() => setActiveView('record')} color={currentTheme.primary} isLight={isLight} isBlack={isBlack} />
          
          {/* الكمبيوتر with sub-options */}
          <div className="space-y-1">
            <IconButton 
              icon={Monitor} 
              label="الكمبيوتر" 
              active={activeView === 'desktop'} 
              onClick={() => {
                setActiveView('desktop');
              }} 
              color={currentTheme.primary} 
              isLight={isLight} 
              isBlack={isBlack} 
            />
            
            {/* Sub-menu options under الكمبيوتر */}
            <div className="mr-5 pr-3 border-r-2 border-slate-200/60 dark:border-white/10 space-y-1 my-1">
              <button
                onClick={() => {
                  setActiveView('desktop');
                  setDesktopSubView('sheet');
                }}
                className={`flex items-center gap-2.5 w-full py-2 px-3 rounded-xl text-xs font-black transition-all ${
                  activeView === 'desktop' && desktopSubView === 'sheet'
                    ? 'bg-blue-500/15 text-blue-500 font-black shadow-sm'
                    : isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <FileText size={15} />
                <span>عرض الكراس اليومي</span>
              </button>

              <button
                onClick={() => {
                  setActiveView('desktop');
                  setDesktopSubView('dashboard');
                }}
                className={`flex items-center justify-between w-full py-2 px-3 rounded-xl text-xs font-black transition-all ${
                  activeView === 'desktop' && desktopSubView === 'dashboard'
                    ? 'bg-blue-500/15 text-blue-500 font-black shadow-sm'
                    : isLight ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <BarChart3 size={15} />
                  <span>لوحة متابعة الإنجاز والدروس</span>
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-black">
                  {weekStats.rate}%
                </span>
              </button>
            </div>
          </div>

          <IconButton 
            icon={FileCheck} 
            label="التقرير الأسبوعي (PDF)" 
            active={activeView === 'weeklyReport'} 
            onClick={() => setActiveView('weeklyReport')} 
            color={currentTheme.primary} 
            isLight={isLight} 
            isBlack={isBlack} 
          />
          <IconButton icon={MessageSquare} label="الملاحظات" active={activeView === 'notes'} onClick={() => setActiveView('notes')} color={currentTheme.primary} isLight={isLight} isBlack={isBlack} />
          <IconButton icon={List} label="توزيع الحصص" active={activeView === 'distribution'} onClick={() => setActiveView('distribution')} color={currentTheme.primary} isLight={isLight} isBlack={isBlack} />
          <IconButton icon={SettingsIcon} label="الإعدادات والثيمات" active={activeView === 'settings'} onClick={() => setActiveView('settings')} color={currentTheme.primary} isLight={isLight} isBlack={isBlack} />
        </div>
        
        {/* --- Signature Footer --- */}
        <div className={`mt-auto pt-6 border-t space-y-4 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
           <div className={`p-4 rounded-2xl border transition-all ${
             isLight 
               ? 'bg-slate-50 border-slate-200 hover:border-orange-400/50' 
               : 'bg-white/5 border-white/5 hover:border-orange-500/30'
           }`}>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-500 font-black">
                  <User size={16} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">أستاذ المادة</p>
                  <p className={`text-[12px] font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {teacherInfo.name || "الزايز محمد الطاهر"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-slate-500 font-bold border-t pt-2 mt-2 border-slate-200/50">
                 <Code size={10} className="text-blue-500" /> <span>تصميم وبرمجة: الزايز محمد الطاهر</span>
              </div>
           </div>
        </div>
      </nav>

      {/* --- Main Dashboard Area --- */}
      <main className="flex-1 overflow-y-auto px-6 py-8 md:px-12 md:py-10 space-y-10">
        <header className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-5">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border shadow-lg group hover:border-orange-500/50 transition-colors ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-800 border-white/10'
            }`}>
              <AppIcon size={40} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {teacherInfo.name || "الزايز محمد الطاهر"}
                </h2>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-orange-500/10 text-orange-500 font-black border border-orange-500/20">
                  أستاذ ت.ب.ر
                </span>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black border ${
                  isLight 
                    ? 'bg-blue-50 border-blue-200 text-blue-700' 
                    : isBlack
                      ? 'bg-zinc-900 border-zinc-700 text-sky-400'
                      : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                }`}>
                  {currentTermConfig.name} • {currentTermConfig.shortFieldName}
                </span>
              </div>
              <p className={`text-sm flex items-center gap-1.5 mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                <School size={14} className="text-orange-500" /> {teacherInfo.school}
              </p>
            </div>
          </div>
          
          {(activeView === 'record' || activeView === 'desktop') && (
            <div className={`flex items-center gap-2 p-1.5 rounded-2xl border shadow-inner ${
              isLight ? 'bg-white border-slate-200 shadow-slate-200/50' : 'bg-white/5 border-white/10'
            }`}>
              <button onClick={() => changeDay(-1)} className={`p-3 rounded-xl transition-colors ${
                isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/10 text-slate-400'
              }`} title="اليوم السابق">
                <ChevronRight size={24} />
              </button>
              <div className="text-center min-w-[160px] px-2">
                <p className="text-[9px] font-black text-orange-500 uppercase tracking-widest mb-0.5">{getDayName(new Date(targetDate))}</p>
                <p className={`text-sm font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{formatDate(new Date(targetDate))}</p>
              </div>
              <button onClick={() => changeDay(1)} className={`p-3 rounded-xl transition-colors ${
                isLight ? 'hover:bg-slate-100 text-slate-600' : 'hover:bg-white/10 text-slate-400'
              }`} title="اليوم التالي">
                <ChevronLeft size={24} />
              </button>
            </div>
          )}
        </header>

        <div className="pb-28">
          {activeView === 'settings' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Profile Card showing current teacher name */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 border-t-4 border-t-orange-500 lg:col-span-2 flex flex-col md:flex-row items-center gap-8 bg-gradient-to-br from-orange-500/5 to-transparent">
                 <div className={`w-24 h-24 rounded-3xl ${isLight ? 'bg-orange-50 border-2 border-orange-200' : 'bg-slate-800 border-2 border-orange-500/20'} flex items-center justify-center shadow-2xl relative group overflow-hidden`}>
                    <div className="absolute inset-0 bg-orange-500 opacity-0 group-hover:opacity-10 transition-opacity"></div>
                    <AppIcon size={56} />
                 </div>
                 <div className="flex-1 text-center md:text-right">
                    <h3 className={`text-3xl font-black mb-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {teacherInfo.name || "الزايز محمد الطاهر"}
                    </h3>
                    <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-4">
                       <span className="px-4 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs font-black text-blue-500 flex items-center gap-2">
                         <Award size={14} /> أستاذ التربية البدنية والرياضية
                       </span>
                       <span className="px-4 py-1.5 bg-orange-500/10 border border-orange-500/20 rounded-xl text-xs font-black text-orange-500 flex items-center gap-2">
                         <Palette size={14} /> مصمم ومطور النظام: الزايز محمد الطاهر
                       </span>
                    </div>
                    <p className={`text-sm mt-6 leading-relaxed font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      تم ضبط وتخصيص هذا الدفتر اليومي الرقمي للأستاذ <strong className={isLight ? 'text-blue-700' : 'text-blue-400'}>{teacherInfo.name || "الزايز محمد الطاهر"}</strong> في {teacherInfo.school}. يتم تحديث الاسم وبيانات الإشراف تلقائياً في كافة مذكرات وبطاقات الدفتر اليومي.
                    </p>
                 </div>
              </GlassPanel>

              {/* NEW & PROMINENT: Theme Selection Card (ثيم أبيض و أسود) */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-6 lg:col-span-2 border-t-4 border-t-blue-500">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className={`text-2xl font-black flex items-center gap-3 ${isLight ? 'text-blue-600' : 'text-blue-400'}`}>
                      <Palette size={26} /> ثيمات ومظهر التطبيق (ثيم أبيض وأسود)
                    </h3>
                    <p className={`text-xs mt-1 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      اختر المظهر المفضل: ثيم أبيض نهاري ناصع ومريح للقراءة والطباعة، أو ثيم أسود داكن نقي وفخم، أو السمات الملونة.
                    </p>
                  </div>
                  <span className={`px-4 py-1.5 rounded-xl text-xs font-black border flex items-center gap-2 ${
                    isLight ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                  }`}>
                    <Sparkles size={14} /> المظهر المفعّل: {currentTheme.name}
                  </span>
                </div>

                {/* Primary Dual Selector: White Theme vs Black Theme */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  {/* White Theme Card */}
                  <button
                    onClick={() => {
                      setThemeKey('white');
                      addNotification('info', 'تغيير المظهر', 'تم تفعيل ثيم أبيض (النهاري الناصع) بنجاح');
                    }}
                    className={`p-6 rounded-2xl border-2 text-right transition-all flex items-start gap-5 relative overflow-hidden group ${
                      themeKey === 'white'
                        ? 'border-blue-600 bg-blue-50/80 shadow-xl shadow-blue-500/15 ring-4 ring-blue-500/15'
                        : isLight
                          ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white border border-slate-300 shadow-md flex items-center justify-center shrink-0">
                      <Sun className="text-amber-500 group-hover:rotate-45 transition-transform duration-500" size={32} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>ثيم أبيض (نهاري ناصع)</span>
                        {themeKey === 'white' && (
                          <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-black flex items-center gap-1 shadow-sm">
                            <Check size={12} /> مفعّل حالياً
                          </span>
                        )}
                      </div>
                      <p className={`text-xs leading-relaxed font-bold ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                        خلفية بيضاء نقية مع نصوص سوداء واضحة جداً، مريح للعين في النهار ومناسب للمطالعة والطباعة.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <span className="w-4 h-4 rounded-full bg-white border border-slate-300 shadow-inner"></span>
                        <span className="w-4 h-4 rounded-full bg-blue-600"></span>
                        <span className="w-4 h-4 rounded-full bg-slate-900"></span>
                        <span className="text-[10px] font-bold text-slate-400 mr-2">أبيض ناصع • تباين عالٍ</span>
                      </div>
                    </div>
                  </button>

                  {/* Black Theme Card */}
                  <button
                    onClick={() => {
                      setThemeKey('black');
                      addNotification('info', 'تغيير المظهر', 'تم تفعيل ثيم أسود (الداكن النقي) بنجاح');
                    }}
                    className={`p-6 rounded-2xl border-2 text-right transition-all flex items-start gap-5 relative overflow-hidden group ${
                      themeKey === 'black'
                        ? 'border-sky-500 bg-zinc-900 shadow-2xl shadow-sky-500/15 ring-4 ring-sky-500/15'
                        : isLight
                          ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-black border border-zinc-700 shadow-md flex items-center justify-center shrink-0">
                      <Moon className="text-sky-400 group-hover:-rotate-12 transition-transform duration-500" size={32} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>ثيم أسود (داكن نقي)</span>
                        {themeKey === 'black' && (
                          <span className="px-2.5 py-1 rounded-lg bg-sky-500 text-black text-[10px] font-black flex items-center gap-1 shadow-sm">
                            <Check size={12} /> مفعّل حالياً
                          </span>
                        )}
                      </div>
                      <p className={`text-xs leading-relaxed font-bold ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                        خلفية سوداء عميقة ناصعة السواد OLED مع عناصر رمادية راقية ولمسات زرقاء ساطعة.
                      </p>
                      <div className="flex items-center gap-2 mt-4">
                        <span className="w-4 h-4 rounded-full bg-black border border-zinc-700 shadow-inner"></span>
                        <span className="w-4 h-4 rounded-full bg-sky-400"></span>
                        <span className="w-4 h-4 rounded-full bg-zinc-800"></span>
                        <span className="text-[10px] font-bold text-slate-400 mr-2">أسود خالص • فخم وعصري</span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Additional Vibrant Themes */}
                <div className="pt-2">
                  <p className={`text-xs font-black uppercase mb-3 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>سمات لونية إضافية:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(['ocean', 'emerald', 'royal', 'sunset'] as ThemeKey[]).map((key) => {
                      const theme = THEMES[key];
                      const isSelected = themeKey === key;
                      return (
                        <button
                          key={key}
                          onClick={() => {
                            setThemeKey(key);
                            addNotification('info', 'تغيير المظهر', `تم تفعيل ${theme.name}`);
                          }}
                          className={`p-3.5 rounded-xl border transition-all text-right flex items-center gap-3 ${
                            isSelected
                              ? 'border-2 shadow-lg'
                              : isLight
                                ? 'border-slate-200 bg-slate-50 hover:bg-white'
                                : 'border-white/10 bg-white/5 hover:bg-white/10'
                          }`}
                          style={isSelected ? { borderColor: theme.primary, backgroundColor: `${theme.primary}15` } : {}}
                        >
                          <div 
                            className="w-7 h-7 rounded-lg shrink-0 border border-white/20 shadow-sm"
                            style={{ backgroundColor: theme.primary }}
                          />
                          <div className="overflow-hidden">
                            <p className={`text-xs font-black truncate ${isLight ? 'text-slate-800' : 'text-white'}`}>{theme.name}</p>
                            <p className="text-[9px] text-slate-500 truncate">{theme.badge}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </GlassPanel>

              {/* Official Professional Info (Teacher Name input) */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-8 lg:col-span-2 border-t-4 border-t-indigo-500">
                <div className="flex items-center justify-between">
                  <h3 className={`text-xl font-black flex items-center gap-3 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>
                    <User size={24} /> المعلومات المهنية الرسمية (اسم الأستاذ والمؤسسة)
                  </h3>
                  <span className="text-xs text-slate-500 font-bold">يتم اعتمادها فوراً في كافة وثائق الدفتر</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <ModernField 
                    label="اسم الأستاذ" 
                    icon={User} 
                    value={teacherInfo.name} 
                    onChange={(v) => setTeacherInfo({...teacherInfo, name: v})} 
                    color={currentTheme.primary} 
                    isLight={isLight} 
                    isBlack={isBlack} 
                  />
                  <ModernField 
                    label="المدرسة الابتدائية" 
                    icon={School} 
                    value={teacherInfo.school} 
                    onChange={(v) => setTeacherInfo({...teacherInfo, school: v})} 
                    color={currentTheme.primary} 
                    isLight={isLight} 
                    isBlack={isBlack} 
                  />
                  <ModernField 
                    label="السيد المفتش" 
                    icon={CheckCircle} 
                    value={teacherInfo.inspector} 
                    onChange={(v) => setTeacherInfo({...teacherInfo, inspector: v})} 
                    color={currentTheme.primary} 
                    isLight={isLight} 
                    isBlack={isBlack} 
                  />
                  <ModernField 
                    label="السيد المدير" 
                    icon={GraduationCap} 
                    value={teacherInfo.manager} 
                    onChange={(v) => setTeacherInfo({...teacherInfo, manager: v})} 
                    color={currentTheme.primary} 
                    isLight={isLight} 
                    isBlack={isBlack} 
                  />
                </div>
              </GlassPanel>

              {/* Time Configuration & Term Selection */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-8 border-t-4 border-t-blue-500">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h3 className={`text-xl font-black flex items-center gap-3 ${isLight ? 'text-blue-600' : 'text-blue-400'}`}>
                    <Calendar size={24} /> الإعدادات الزمنية واختيار الفصل
                  </h3>
                  <span className={`px-4 py-1.5 rounded-full text-xs font-black border flex items-center gap-2 self-start sm:self-auto ${
                    isLight 
                      ? 'bg-blue-50 border-blue-200 text-blue-700' 
                      : isBlack 
                        ? 'bg-zinc-900 border-zinc-700 text-sky-400' 
                        : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                  }`}>
                    <Target size={14} /> الميدان النشط: {currentTermConfig.shortFieldName}
                  </span>
                </div>

                {/* Term / Field Selector */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      اختيار الفصل الدراسي
                    </label>
                    <span className={`text-[11px] font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      الميدان المعتمد أوتوماتيكياً: <strong className={isLight ? 'text-blue-700' : 'text-blue-400'}>{currentTermConfig.fieldName}</strong>
                    </span>
                  </div>

                  {/* Dropdown Menu (قائمة منسدلة لاختيار الفصل) */}
                  <div className="relative">
                    <select
                      value={selectedTerm}
                      onChange={(e) => {
                        const termKey = e.target.value as TermKey;
                        setSelectedTerm(termKey);
                        addNotification(
                          'success',
                          `تم تفعيل ${TERMS[termKey].name}`,
                          `الميدان المعتمد أوتوماتيكياً: «${TERMS[termKey].fieldName}»`
                        );
                      }}
                      className={`w-full py-4 pr-12 pl-12 rounded-2xl border text-sm font-black appearance-none cursor-pointer transition-all ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300 focus:bg-white focus:border-blue-500 shadow-sm'
                          : isBlack
                            ? 'bg-zinc-900 border-zinc-800 text-white hover:border-zinc-700 focus:border-sky-500'
                            : 'bg-white/5 border-white/10 text-white hover:border-white/20 focus:border-blue-400'
                      }`}
                    >
                      <option value="1" className={isLight ? 'text-slate-900 bg-white' : 'text-white bg-slate-900'}>
                        الفصل الأول
                      </option>
                      <option value="2" className={isLight ? 'text-slate-900 bg-white' : 'text-white bg-slate-900'}>
                        الفصل الثاني
                      </option>
                      <option value="3" className={isLight ? 'text-slate-900 bg-white' : 'text-white bg-slate-900'}>
                        الفصل الثالث
                      </option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-blue-500">
                      <Calendar size={20} />
                    </div>
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      <ChevronDown size={20} />
                    </div>
                  </div>

                  {/* Quick Select Buttons: الفصل الأول / الفصل الثاني / الفصل الثالث فقط */}
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {(Object.keys(TERMS) as TermKey[]).map((termKey) => {
                      const term = TERMS[termKey];
                      const isSelected = selectedTerm === termKey;
                      return (
                        <button
                          key={termKey}
                          type="button"
                          onClick={() => {
                            setSelectedTerm(termKey);
                            addNotification(
                              'success',
                              `تم تفعيل ${term.name}`,
                              `الميدان المعتمد أوتوماتيكياً: «${term.fieldName}»`
                            );
                          }}
                          className={`py-3.5 px-3 rounded-2xl text-xs md:text-sm font-black transition-all duration-200 text-center cursor-pointer border ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/30 ring-2 ring-blue-500/20'
                              : isLight
                                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                : isBlack
                                  ? 'bg-zinc-900 border-zinc-800 text-slate-300 hover:bg-zinc-800 hover:text-white'
                                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {term.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date Fields */}
                <div className="space-y-4 pt-4 border-t border-slate-200/60 dark:border-white/10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <ModernField 
                      label="تاريخ بداية الفصل الدراسي (انطلاق الحصص)" 
                      type="date" 
                      icon={Calendar} 
                      value={semesterStart} 
                      onChange={(val) => {
                        setSemesterStart(val);
                        addNotification('success', 'تاريخ بداية الفصل', `تم ضبط تاريخ انطلاق الحصص: ${val}`);
                      }} 
                      color={currentTheme.primary} 
                      isLight={isLight} 
                      isBlack={isBlack} 
                    />
                    <ModernField 
                      label="تاريخ معاينة الدفتر" 
                      type="date" 
                      icon={Clock} 
                      value={targetDate} 
                      onChange={setTargetDate} 
                      color={currentTheme.primary} 
                      isLight={isLight} 
                      isBlack={isBlack} 
                    />
                  </div>
                  
                  {/* Pedagogical Rule Box */}
                  <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-1.5 ${
                    isLight ? 'bg-blue-50/80 border-blue-200 text-blue-900' : 'bg-blue-500/10 border-blue-500/20 text-blue-200'
                  }`}>
                    <div className="font-black flex items-center gap-2 text-blue-600 dark:text-blue-400">
                      <Sparkles size={15} />
                      <span>قاعدة انطلاق وتسيير الحصص البيداغوجية:</span>
                    </div>
                    <p className="text-[11px] font-bold opacity-90 leading-normal">
                      • <strong>تاريخ بداية الفصل:</strong> هو أول تاريخ رسمي لانطلاق الحصص. كل ما يسبق هذا التاريخ يعتبر <strong>عطلة صيفية / مدرسية</strong> ولا تُكتب به أي حصة.
                    </p>
                    <p className="text-[11px] font-bold opacity-90 leading-normal">
                      • <strong>ترتيب الحصص الصارم:</strong> الحصة الأولى لكل فوج هي دائماً <strong>«حصة التعارف والتنظيم والاتصال»</strong>، تليها في اللقاء الثاني مباشرة <strong>«التقويم التشخيصي»</strong>، ثم تليها <strong>الوحدات التعليمية</strong> بالتسلسل.
                    </p>
                  </div>
                </div>
              </GlassPanel>

              {/* Data Backup & Restore */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-8 border-t-4 border-t-orange-500">
                <div className="flex items-center justify-between">
                  <h3 className={`text-xl font-black flex items-center gap-3 ${isLight ? 'text-orange-600' : 'text-orange-400'}`}>
                    <Database size={24} /> إدارة البيانات
                  </h3>
                  <div className="p-2 bg-orange-500/10 text-orange-500 rounded-lg"><Info size={18} /></div>
                </div>
                <div className="space-y-6">
                  <p className={`text-xs leading-relaxed font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    قم بتصدير مذكراتك وملاحظاتك المهنية لحفظها خارج التطبيق أو استعادتها عند تغيير المتصفح.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button onClick={handleBackup} className="flex items-center justify-center gap-3 py-5 bg-orange-600 text-white rounded-2xl hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/20 group">
                      <Download size={20} className="group-hover:-translate-y-1 transition-transform" />
                      <span className="text-sm font-black">نسخ احتياطي</span>
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className={`flex items-center justify-center gap-3 py-5 rounded-2xl border transition-all group ${
                      isLight 
                        ? 'bg-slate-50 border-slate-300 hover:bg-slate-100 text-slate-800' 
                        : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                    }`}>
                      <Upload size={20} className="text-orange-500 group-hover:translate-y-1 transition-transform" />
                      <span className="text-sm font-black">استرجاع النسخة</span>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleRestore} className="hidden" accept=".json" />
                  </div>
                </div>
              </GlassPanel>

            </div>
          ) : activeView === 'notes' ? (
            <div className="space-y-8">
              <div className={`flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6 ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}>
                <h3 className={`text-3xl font-black flex items-center gap-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  <History className="text-blue-500" size={32} /> السجل والملاحظات
                </h3>
                <div className="px-5 py-2.5 bg-red-500/10 text-red-500 rounded-2xl text-xs font-black border border-red-500/20 shadow-lg shadow-red-500/5">
                  إجمالي الحصص المؤجلة: {postponedSessions.length}
                </div>
              </div>
              {postponedSessions.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {postponedSessions.map((ps, idx) => (
                    <GlassPanel 
                      key={idx} 
                      isLight={isLight} 
                      isBlack={isBlack} 
                      className={`p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all group rounded-3xl ${
                        ps.reasonType === 'holiday' 
                          ? 'border-r-8 border-r-purple-500' 
                          : (ps.reasonType === 'seminar' || ps.reasonType === 'competition')
                            ? 'border-r-8 border-r-amber-500'
                            : 'border-r-8 border-r-red-500'
                      }`}
                    >
                      <div className="flex-1 text-right space-y-3">
                        {/* Meta tags: Date, Grade/Section, Time, Badge */}
                        <div className="flex flex-wrap items-center gap-2.5 text-xs font-black">
                          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                            isLight ? 'bg-slate-100 border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-200'
                          }`}>
                            <Calendar size={13} className="text-blue-500" />
                            <span>التاريخ: {ps.date}</span>
                          </span>

                          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                            isLight ? 'bg-slate-100 border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-200'
                          }`}>
                            <School size={13} className="text-emerald-500" />
                            <span>القسم: {ps.gradeSection}</span>
                          </span>

                          {ps.time && (
                            <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-dubai font-bold ${
                              isLight ? 'bg-slate-100 border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-200'
                            }`} dir="ltr" style={{ fontFamily: "'Dubai', sans-serif" }}>
                              <Clock size={13} className="text-amber-500" />
                              <span>{formatTimeTo24Hour(ps.time)}</span>
                            </span>
                          )}

                          {ps.reasonType === 'holiday' ? (
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400 font-black text-[11px]">
                              <span>🌴 عطلة رسمية (لا تحذف الإدماج)</span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-black text-[11px]">
                              <span>
                                {(ps.lessonTopic?.includes('إدماجية') || ps.lessonTopic?.includes('ادماجية'))
                                  ? '🗑️ حصة إدماجية (حُذفت ولا تُعاد)'
                                  : '🔄 تُعاد في الحصة الموالية + حذف إدماجية قادمة'}
                              </span>
                            </span>
                          )}
                        </div>

                        {/* Lesson Topic (نوع الحصة: الحصة التعليمية كذا كذا) */}
                        <div className="flex items-center gap-2.5 pt-1">
                          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0 border border-blue-500/20">
                            <BookOpen size={18} />
                          </div>
                          <div>
                            <span className="text-[11px] font-bold text-slate-400 block">نوع الحصة:</span>
                            <h4 className={`text-base md:text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              {ps.lessonTopic || "حصة تعليمية مبرمجة"}
                            </h4>
                          </div>
                        </div>

                        {/* Postponement Reason (سبب التأجيل) */}
                        <div className="flex items-start gap-2.5 pt-1">
                          <div className={`p-2 rounded-xl shrink-0 border ${
                            ps.reasonType === 'holiday' 
                              ? 'bg-purple-500/10 text-purple-500 border-purple-500/20' 
                              : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          }`}>
                            <AlertCircle size={18} />
                          </div>
                          <div>
                            <span className="text-[11px] font-bold text-slate-400 block">سبب التأجيل:</span>
                            <p className={`text-sm md:text-base font-black ${
                              ps.reasonType === 'holiday' ? 'text-purple-600 dark:text-purple-300' : isLight ? 'text-red-700' : 'text-red-400'
                            }`}>
                              {ps.reason}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Revert Postpone Button (زر للتراجع عن التأجيل) */}
                      <div className="w-full md:w-auto shrink-0 flex justify-end">
                        <button
                          onClick={() => setRevertConfirmSession(ps)}
                          className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs md:text-sm shadow-lg shadow-blue-600/25 transition-all active:scale-95 cursor-pointer"
                          title="التراجع عن التأجيل واستعادة الحصة كحصة مبرمجة ومكتملة"
                        >
                          <RotateCcw size={16} />
                          <span>التراجع عن التأجيل</span>
                        </button>
                      </div>
                    </GlassPanel>
                  ))}
                </div>
              ) : (
                <div className="py-40 text-center opacity-40">
                  <ClipboardList size={80} className={`mx-auto mb-6 ${isLight ? 'text-slate-400' : 'text-slate-600'}`} />
                  <p className={`text-2xl font-black ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>لا توجد أي ملاحظات أو تأجيلات حالياً</p>
                  <p className={`text-sm mt-2 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>سجل اليومي سليم بنسبة 100%</p>
                </div>
              )}
            </div>
          ) : activeView === 'distribution' ? (
            <GlassPanel isLight={isLight} isBlack={isBlack} className="p-10 border-t-4 border-t-blue-500">
               <div className="flex items-center gap-4 mb-10">
                  <List className="text-blue-500" size={32} />
                  <h3 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>جدول توزيع الحصص الرسمي</h3>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-sm">
                   <thead>
                     <tr className={`border-b font-black ${isLight ? 'border-slate-200 text-slate-600' : 'border-white/10 text-slate-400'}`}>
                       <th className="py-6 text-right px-4">اليوم</th>
                       <th className="text-right px-4">التوقيت</th>
                       <th className="text-right px-4">المستوى</th>
                       <th className="text-right px-4">الفوج</th>
                     </tr>
                   </thead>
                   <tbody>
                     {WEEKLY_SCHEDULE.map((slot, i) => (
                       <tr key={i} className={`border-b transition-colors group ${
                         isLight ? 'border-slate-100 hover:bg-slate-50' : 'border-white/5 hover:bg-white/5'
                       }`}>
                         <td className={`py-6 font-black px-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>{slot.dayName}</td>
                         <td className="font-dubai text-amber-500 dark:text-amber-400 px-4 font-black text-sm" dir="ltr" style={{ fontFamily: "'Dubai', sans-serif" }}>{slot.time}</td>
                         <td className={`px-4 font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>السنة {slot.grade} ابتدائي</td>
                         <td className="px-4 font-black text-slate-500 group-hover:text-blue-500">({slot.section})</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </GlassPanel>
          ) : activeView === 'desktop' ? (
            /* Desktop / Computer View with Sub-options: Sheet or Dashboard */
            <div className="space-y-6">
              {/* Top Sub-Navigation Header under "الكمبيوتر" */}
              <div className={`p-6 rounded-3xl border flex flex-col md:flex-row items-center justify-between gap-6 no-print ${
                isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
              }`}>
                <div className="flex items-center gap-4 text-right w-full md:w-auto">
                  <div className="p-3.5 rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20 shrink-0">
                    <Monitor size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        الكمبيوتر
                      </h3>
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-black border border-blue-500/20">
                        {desktopSubView === 'sheet' ? 'عرض الكراس اليومي' : 'لوحة متابعة الإنجاز والدروس'}
                      </span>
                    </div>
                    <p className={`text-xs font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      {desktopSubView === 'sheet'
                        ? 'ورقة نموذجية مطابقة للدفتر اليومي الورقي الرسمي (معاينة وطباعة A4 لليوم الحالي)'
                        : 'متابعة بصرية دقيقة لإحصائيات ونسب إنجاز الدروس الأسبوعية واليومية'}
                    </p>
                  </div>
                </div>

                {/* Sub-view switcher tabs */}
                <div className={`p-1.5 rounded-2xl border flex items-center gap-1.5 w-full md:w-auto justify-center md:justify-end ${
                  isLight ? 'bg-slate-100 border-slate-200' : isBlack ? 'bg-black border-zinc-800' : 'bg-white/5 border-white/10'
                }`}>
                  <button
                    onClick={() => setDesktopSubView('sheet')}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${
                      desktopSubView === 'sheet'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <FileText size={16} />
                    <span>عرض الكراس اليومي</span>
                  </button>

                  <button
                    onClick={() => setDesktopSubView('dashboard')}
                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${
                      desktopSubView === 'dashboard'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <BarChart3 size={16} />
                    <span>لوحة متابعة الإنجاز والدروس</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                      desktopSubView === 'dashboard' ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-500'
                    }`}>
                      {weekStats.rate}%
                    </span>
                  </button>
                </div>
              </div>

              {/* Sub-view Content: Sheet or Dashboard */}
              {desktopSubView === 'sheet' ? (
                <div className="space-y-6">
                  {/* Action & Control Bar */}
                  <div className={`p-6 rounded-3xl border flex flex-col lg:flex-row items-center justify-between gap-6 no-print ${
                    isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
                  }`}>
                    <div className="flex items-center gap-4 text-right w-full lg:w-auto">
                      <div className="p-3 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20 shrink-0">
                        <FileText size={24} />
                      </div>
                      <div>
                        <h4 className={`text-base font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          ورقة الكراس اليومي (معاينة وطباعة A4)
                        </h4>
                        <p className={`text-xs font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          ليوم {getDayName(new Date(targetDate))} — {formatDate(new Date(targetDate))} ({rows.length} حصص مبرمجة)
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
                      {/* Date Selector */}
                      <div className={`flex items-center gap-1 p-1 rounded-xl border ${
                        isLight ? 'bg-slate-50 border-slate-200' : isBlack ? 'bg-black border-zinc-800' : 'bg-slate-900 border-white/10'
                      }`}>
                        <button 
                          onClick={() => changeDay(-1)} 
                          className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                          title="اليوم السابق"
                        >
                          <ChevronRight size={18} />
                        </button>
                        <input 
                          type="date" 
                          value={targetDate} 
                          onChange={(e) => setTargetDate(e.target.value)}
                          className={`bg-transparent text-xs font-black px-2 py-1 outline-none cursor-pointer ${
                            isLight ? 'text-slate-900' : 'text-white'
                          }`}
                        />
                        <button 
                          onClick={() => changeDay(1)} 
                          className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                          title="اليوم التالي"
                        >
                          <ChevronLeft size={18} />
                        </button>
                      </div>

                      {/* Zoom Controls */}
                      <div className={`hidden sm:flex items-center gap-1 p-1 rounded-xl border ${
                        isLight ? 'bg-slate-50 border-slate-200' : isBlack ? 'bg-black border-zinc-800' : 'bg-slate-900 border-white/10'
                      }`}>
                        <button 
                          onClick={() => setSheetZoom(prev => Math.max(70, prev - 10))}
                          className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                          title="تصغير الورقة"
                        >
                          <ZoomOut size={16} />
                        </button>
                        <span className={`text-[11px] font-black px-2 font-mono ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                          {sheetZoom}%
                        </span>
                        <button 
                          onClick={() => setSheetZoom(prev => Math.min(130, prev + 10))}
                          className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                          title="تكبير الورقة"
                        >
                          <ZoomIn size={16} />
                        </button>
                      </div>

                      {/* Toggle Signatures */}
                      <button
                        onClick={() => setShowSignatureNames(!showSignatureNames)}
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-black border transition-all ${
                          showSignatureNames
                            ? isLight ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-blue-500/20 border-blue-500/30 text-blue-400'
                            : isLight ? 'bg-slate-100 border-slate-300 text-slate-600' : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                        title="تبديل إظهار الأسماء أو أسطر النقط للتوقيع اليدوي"
                      >
                        {showSignatureNames ? 'أسماء التوقيع: ظاهرة' : 'أسماء التوقيع: منقطة'}
                      </button>

                      {/* Download Print File (A4) */}
                      <button
                        onClick={handleDownloadPrintFile}
                        className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-black border transition-all ${
                          isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                        }`}
                        title="تحميل ملف ورقة الكراس كصفحة A4 للطباعة"
                      >
                        <Download size={15} />
                        <span>تحميل ملف A4</span>
                      </button>

                      {/* Fullscreen Button */}
                      <button
                        onClick={() => setIsSheetFullscreen(true)}
                        className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-600/30 active:scale-95 cursor-pointer"
                        title="عرض ورقة الدفتر اليومي على الشاشة كاملة لتكبيرها وقراءتها بوضوح"
                      >
                        <Maximize2 size={16} />
                        <span>عرض ملء الشاشة</span>
                      </button>

                      {/* Print Button - Calls handlePrintSheet to trigger print and open assistant */}
                      <button
                        onClick={handlePrintSheet}
                        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-blue-600/30 active:scale-95"
                      >
                        <Printer size={16} />
                        <span>طباعة الكراس (A4)</span>
                      </button>
                    </div>
                  </div>

                  {/* Paper Canvas Display (Simulating Computer Desktop screen with physical A4 Paper) */}
                  <div className={`p-4 md:p-10 rounded-[2.5rem] border overflow-x-auto flex justify-center sheet-container-wrapper transition-all ${
                    isLight ? 'bg-slate-200/80 border-slate-300/80 shadow-inner' : isBlack ? 'bg-[#09090b] border-zinc-900' : 'bg-slate-950/60 border-white/5 shadow-inner'
                  }`}>
                    <div 
                      style={{ transform: `scale(${sheetZoom / 100})`, transformOrigin: 'top center' }}
                      className="transition-transform duration-200 w-full flex justify-center sheet-scale-wrapper"
                    >
                      <div 
                        id="printable-daily-sheet"
                        className="bg-white text-black w-full max-w-[850px] min-h-[1180px] p-8 md:p-12 shadow-2xl rounded-sm border border-slate-300 relative text-right flex flex-col justify-between"
                        style={{ fontFamily: "'Cairo', sans-serif" }}
                      >
                        {/* Quick Fullscreen Button directly on the white sheet as requested */}
                        <div className="absolute top-4 left-4 no-print z-10">
                          <button
                            onClick={() => setIsSheetFullscreen(true)}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
                            title="عرض الورقة على الشاشة كاملة لتكبيرها وقراءتها بوضوح تام"
                          >
                            <Maximize2 size={14} />
                            <span>عرض على الشاشة كاملة</span>
                          </button>
                        </div>

                        {/* Sheet Header */}
                        <div>
                          <div className="flex items-center justify-between pb-3">
                            <div className="text-right">
                              <span className="text-sm md:text-base font-black text-black">
                                المؤسسة : {teacherInfo.school}
                              </span>
                            </div>
                            <div className="text-center">
                              <div className="bg-black text-white px-9 py-2 rounded-full font-black text-lg md:text-xl tracking-wider shadow-sm inline-block">
                                الدفتر اليومي
                              </div>
                            </div>
                            <div className="text-left" dir="ltr">
                              <span className="text-sm md:text-base font-black text-black">
                                السنة الدراسية : {academicYear}
                              </span>
                            </div>
                          </div>

                          {/* Sheet Table */}
                          <div className="mt-4 overflow-hidden">
                            <table className="w-full border-collapse border-2 border-black text-center text-[12px] md:text-[13px] leading-tight text-black">
                              <thead>
                                <tr className="border-b-2 border-black bg-slate-50 font-black">
                                  <th className="border border-black py-2.5 px-1.5 w-[10%] text-black font-black">التاريخ</th>
                                  <th className="border border-black py-2.5 px-1.5 w-[9%] text-black font-black">الفوج</th>
                                  <th className="border border-black py-2.5 px-1.5 w-[11%] text-black font-black">الساعة</th>
                                  <th className="border border-black py-2.5 px-2 w-[22%] text-black font-black">الكفاءة الختامية</th>
                                  <th className="border border-black py-2.5 px-2 w-[22%] text-black font-black">التعلمات ـ الأهداف</th>
                                  <th className="border border-black py-2.5 px-2 w-[17%] text-black font-black">محتوى الانجاز</th>
                                  <th className="border border-black py-2.5 px-1.5 w-[9%] text-black font-black">الملاحظة</th>
                                </tr>
                              </thead>
                              <tbody>
                                {/* Rows with actual sessions for today */}
                                {rows.map((row, idx) => (
                                  <tr key={`session-${idx}`} className={`border-b border-black min-h-[34px] ${row.isIncomplete ? 'bg-red-50/70' : ''}`}>
                                    <td className="border border-black py-2 px-1 font-bold text-center text-[11px] md:text-xs">{row.date}</td>
                                    <td className="border border-black py-2 px-1 font-black text-center text-xs md:text-sm">{formatGroupForDailySheet(row)}</td>
                                    <td className="border border-black py-2 px-1 font-dubai font-black text-xs md:text-sm text-center" dir="ltr" style={{ fontFamily: "'Dubai', sans-serif" }}>{formatTimeTo24Hour(row.time)}</td>
                                    <td className="border border-black py-2 px-2 font-bold text-right leading-snug text-[10.5px] md:text-[11.5px]">{row.terminalCompetency}</td>
                                    <td className="border border-black py-2 px-2 text-right leading-snug text-[10.5px] md:text-[11.5px]">
                                      {row.topic && <div className="font-black text-black mb-0.5">{row.topic}</div>}
                                      <div className="font-semibold text-neutral-800">{row.learnings}</div>
                                    </td>
                                    <td className="border border-black py-2 px-2 font-bold text-right leading-snug text-[10.5px] md:text-[11.5px]">{row.content}</td>
                                    <td className="border border-black py-2 px-1 text-[11px] font-bold text-center">
                                      {row.isIncomplete ? (
                                        <span className="text-red-700 font-black">
                                          مؤجلة ({postponedSessions.find(p => p.date === row.date && p.gradeSection === row.gradeSection)?.reason || 'نصف يوم تعليمي'})
                                        </span>
                                      ) : (
                                        ''
                                      )}
                                    </td>
                                  </tr>
                                ))}

                                {/* Empty filler rows to complete the classic paper sheet layout identical to PDF / user template */}
                                {Array.from({ length: Math.max(0, 24 - rows.length) }).map((_, fIdx) => (
                                  <tr key={`empty-${fIdx}`} className="border-b border-black h-[34px]">
                                    <td className="border border-black py-2 px-1">&nbsp;</td>
                                    <td className="border border-black py-2 px-1">&nbsp;</td>
                                    <td className="border border-black py-2 px-1">&nbsp;</td>
                                    <td className="border border-black py-2 px-2">&nbsp;</td>
                                    <td className="border border-black py-2 px-2">&nbsp;</td>
                                    <td className="border border-black py-2 px-2">&nbsp;</td>
                                    <td className="border border-black py-2 px-1">&nbsp;</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Sheet Footer Signatures */}
                        <div className="pt-8 pb-4 flex justify-between items-center text-sm md:text-base font-black text-black">
                          <div className="text-right">
                            الأستاذ: {showSignatureNames ? (teacherInfo.name || "الزايز محمد الطاهر") : "............................."}
                          </div>
                          <div className="text-center">
                            المفتش: {showSignatureNames ? (teacherInfo.inspector || "السيد المفتش") : "............................."}
                          </div>
                          <div className="text-left">
                            المدير: {showSignatureNames ? (teacherInfo.manager || "السيد المدير") : "............................."}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Sub-View: Complete Dashboard (لوحة متابعة الإنجاز والدروس) */
                <div className="space-y-8 animate-in fade-in duration-300">
                  <div className={`rounded-[2.5rem] border transition-all duration-300 overflow-hidden shadow-xl ${
                    isLight 
                      ? 'bg-white/95 border-slate-200/90 shadow-slate-200/60' 
                      : isBlack 
                        ? 'bg-[#0c0c0e] border-zinc-800 shadow-2xl' 
                        : 'bg-white/5 border-white/10 backdrop-blur-md shadow-2xl'
                  }`}>
                    {/* Dashboard Header Bar */}
                    <div className={`p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b ${
                      isLight ? 'border-slate-100 bg-slate-50/60' : isBlack ? 'border-zinc-800/80 bg-zinc-900/30' : 'border-white/5 bg-white/[0.02]'
                    }`}>
                      <div className="flex items-center gap-4">
                        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25 ring-4 ring-blue-500/10 shrink-0">
                          <BarChart3 size={24} />
                        </div>
                        <div>
                          <div className="flex items-center gap-3">
                            <h3 className={`text-xl md:text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              لوحة متابعة الإنجاز والدروس
                            </h3>
                            <span className="hidden sm:inline-flex px-3 py-1 rounded-full text-[10px] font-black bg-blue-500/10 text-blue-500 border border-blue-500/20">
                              {dashboardScope === 'week' ? 'إحصائيات أسبوعية' : 'إحصائيات يومية'}
                            </span>
                          </div>
                          <p className={`text-xs mt-1 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            {dashboardScope === 'week' 
                              ? `الأسبوع الجاري: من ${weekStats.sundayFormatted} إلى ${weekStats.thursdayFormatted} (16 حصة مبرمجة)`
                              : `اليوم المختار: ${getDayName(new Date(targetDate))} ${formatDate(new Date(targetDate))} (${rows.length} حصص)`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 self-end md:self-auto">
                        {/* Scope Selector: Week vs Day */}
                        <div className={`p-1 rounded-xl border flex items-center gap-1 ${
                          isLight ? 'bg-white border-slate-200' : isBlack ? 'bg-black border-zinc-800' : 'bg-white/5 border-white/10'
                        }`}>
                          <button
                            onClick={() => setDashboardScope('week')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                              dashboardScope === 'week'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            الأسبوع الحالي
                          </button>
                          <button
                            onClick={() => setDashboardScope('today')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                              dashboardScope === 'today'
                                ? 'bg-blue-600 text-white shadow-sm'
                                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            اليوم المحدد
                          </button>
                        </div>

                        {/* Quick Jump to Sheet button */}
                        <button
                          onClick={() => setDesktopSubView('sheet')}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md shadow-blue-600/20 transition-all active:scale-95"
                        >
                          <FileText size={15} />
                          <span>معاينة ورقة الكراس لهذا اليوم</span>
                        </button>
                      </div>
                    </div>

                    {/* Dashboard Body */}
                    <div className="p-6 md:p-8 space-y-8 animate-in fade-in duration-300">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        
                        {/* Left Side: Interactive Pie Chart (4 cols) */}
                        <div className={`lg:col-span-4 p-6 rounded-3xl border flex flex-col items-center text-center justify-center relative ${
                          isLight 
                            ? 'bg-slate-50/80 border-slate-200' 
                            : isBlack 
                              ? 'bg-zinc-900/60 border-zinc-800' 
                              : 'bg-white/[0.03] border-white/5'
                        }`}>
                          <div className="w-full flex items-center justify-between mb-2">
                            <span className={`text-xs font-black flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                              <PieChartIcon size={16} className="text-blue-500" />
                              مخطط توزيع الحصص
                            </span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              (dashboardScope === 'week' ? weekStats.rate : todayStats.rate) >= 80
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            }`}>
                              {(dashboardScope === 'week' ? weekStats.rate : todayStats.rate) >= 90
                                ? '🌟 إنجاز ممتاز'
                                : (dashboardScope === 'week' ? weekStats.rate : todayStats.rate) >= 75
                                  ? '👍 أداء جيد جداً'
                                  : '⚠️ يحتاج متابعة'}
                            </span>
                          </div>

                          {/* Donut Chart */}
                          <div className="my-2">
                            <DonutPieChart
                              completed={dashboardScope === 'week' ? weekStats.totalCompleted : todayStats.completed}
                              postponed={dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed}
                              size={165}
                              isLight={isLight}
                              isBlack={isBlack}
                            />
                          </div>

                          {/* Chart Legend */}
                          <div className="w-full grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-200/40 dark:border-white/5">
                            <div className={`p-2 rounded-xl flex flex-col items-center ${isLight ? 'bg-white border border-slate-200/60' : 'bg-white/5'}`}>
                              <div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-500">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                                <span>منجزة</span>
                              </div>
                              <span className={`text-sm font-black mt-0.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {dashboardScope === 'week' ? weekStats.totalCompleted : todayStats.completed}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">
                                {dashboardScope === 'week' 
                                  ? `${weekStats.totalSlots > 0 ? ((weekStats.totalCompleted / weekStats.totalSlots) * 100).toFixed(0) : 0}%` 
                                  : `${todayStats.total > 0 ? ((todayStats.completed / todayStats.total) * 100).toFixed(0) : 0}%`}
                              </span>
                            </div>

                            <div className={`p-2 rounded-xl flex flex-col items-center ${isLight ? 'bg-white border border-slate-200/60' : 'bg-white/5'}`}>
                              <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-500">
                                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                                <span>مؤجلة</span>
                              </div>
                              <span className={`text-sm font-black mt-0.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">
                                {dashboardScope === 'week' 
                                  ? `${weekStats.totalSlots > 0 ? ((weekStats.totalPostponed / weekStats.totalSlots) * 100).toFixed(0) : 0}%` 
                                  : `${todayStats.total > 0 ? ((todayStats.postponed / todayStats.total) * 100).toFixed(0) : 0}%`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Side: 4 KPI Cards (8 cols) */}
                        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                          
                          {/* KPI 1: معدل الإنجاز */}
                          <div className={`p-6 rounded-3xl border transition-all ${
                            isLight 
                              ? 'bg-gradient-to-br from-blue-50/80 to-white border-blue-200/70 shadow-sm' 
                              : isBlack 
                                ? 'bg-zinc-900/80 border-zinc-800' 
                                : 'bg-white/[0.04] border-white/10'
                          }`}>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[11px] font-black text-blue-500 uppercase tracking-wider">معدل الإنجاز</span>
                              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                                <TrendingUp size={18} />
                              </div>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {dashboardScope === 'week' ? `${weekStats.rate}%` : `${todayStats.rate}%`}
                              </span>
                              <span className="text-xs font-bold text-slate-400">من المستهدف</span>
                            </div>
                            <div className="w-full bg-slate-200/60 dark:bg-white/10 h-2 rounded-full mt-4 overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-700"
                                style={{ width: `${dashboardScope === 'week' ? weekStats.rate : todayStats.rate}%` }}
                              />
                            </div>
                            <p className={`text-[10px] mt-2 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              {dashboardScope === 'week' ? 'نسبة تنفيذ المنهاج الأسبوعي بدون تأخير' : 'نسبة حصص هذا اليوم المنفذة'}
                            </p>
                          </div>

                          {/* KPI 2: الدروس المنجزة */}
                          <div className={`p-6 rounded-3xl border transition-all ${
                            isLight 
                              ? 'bg-gradient-to-br from-emerald-50/80 to-white border-emerald-200/70 shadow-sm' 
                              : isBlack 
                                ? 'bg-zinc-900/80 border-zinc-800' 
                                : 'bg-white/[0.04] border-white/10'
                          }`}>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">الدروس المنجزة</span>
                              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                                <CheckCircle2 size={18} />
                              </div>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {dashboardScope === 'week' ? weekStats.totalCompleted : todayStats.completed}
                              </span>
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                حصة مثبتة بالدفتر
                              </span>
                            </div>
                            <div className="mt-4 flex items-center gap-1.5 text-xs font-black text-emerald-600 dark:text-emerald-400">
                              <Check size={14} />
                              <span>سير بيداغوجي وفق التوزيع</span>
                            </div>
                            <p className={`text-[10px] mt-1 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              الحصص المنفذة ميدانياً حسب الخطط
                            </p>
                          </div>

                          {/* KPI 3: الدروس المؤجلة */}
                          <div className={`p-6 rounded-3xl border transition-all ${
                            isLight 
                              ? 'bg-gradient-to-br from-rose-50/80 to-white border-rose-200/70 shadow-sm' 
                              : isBlack 
                                ? 'bg-zinc-900/80 border-zinc-800' 
                                : 'bg-white/[0.04] border-white/10'
                          }`}>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[11px] font-black text-rose-500 uppercase tracking-wider">الدروس المؤجلة</span>
                              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                                <AlertCircle size={18} />
                              </div>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${
                                (dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed) > 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : isLight ? 'text-slate-900' : 'text-white'
                              }`}>
                                {dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed}
                              </span>
                              <span className="text-xs font-bold text-slate-400">حصة مؤجلة</span>
                            </div>
                            <div className="mt-4 flex items-center gap-1.5 text-xs font-black text-rose-500">
                              {(dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed) > 0 ? (
                                <span>تم تعويض التوزيع وحذف الإدماج آلياً</span>
                              ) : (
                                <span className="text-emerald-500">لا توجد حصص مؤجلة 👍</span>
                              )}
                            </div>
                            <p className={`text-[10px] mt-1 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              {(dashboardScope === 'week' ? weekStats.totalPostponed : todayStats.postponed) > 0
                                ? 'نصف يوم تعليمي أو منافسات أو أسباب أخرى'
                                : 'جدول منتظم بنسبة 100%'}
                            </p>
                          </div>

                          {/* KPI 4: إجمالي الحصص */}
                          <div className={`p-6 rounded-3xl border transition-all ${
                            isLight 
                              ? 'bg-gradient-to-br from-slate-50 to-white border-slate-200/80 shadow-sm' 
                              : isBlack 
                                ? 'bg-zinc-900/80 border-zinc-800' 
                                : 'bg-white/[0.04] border-white/10'
                          }`}>
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">إجمالي الحصص</span>
                              <div className="p-2 rounded-xl bg-slate-500/10 text-slate-500">
                                <Calendar size={18} />
                              </div>
                            </div>
                            <div className="flex items-baseline gap-2">
                              <span className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {dashboardScope === 'week' ? weekStats.totalSlots : todayStats.total}
                              </span>
                              <span className="text-xs font-bold text-slate-400">حصة مبرمجة</span>
                            </div>
                            <div className="mt-4 flex items-center gap-1.5 text-xs font-black text-slate-500">
                              <Activity size={14} />
                              <span>
                                {dashboardScope === 'week' ? '4 أيام دراسة (16 حصة)' : 'حسب جدول اليوم الحالي'}
                              </span>
                            </div>
                            <p className={`text-[10px] mt-1 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                              توزيع الحصص المعتمد مع الأفواج
                            </p>
                          </div>

                        </div>
                      </div>

                      {/* Day-by-Day Navigator for this Week */}
                      <div className="pt-4 border-t border-slate-200/50 dark:border-white/5">
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-xs font-black flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                            <Calendar size={14} className="text-blue-500" />
                            متابعة الإنجاز اليومي لأيام الأسبوع (اضغط للانتقال لأي يوم مباشرة):
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            الأسبوع: {weekStats.sundayFormatted} — {weekStats.thursdayFormatted}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {weekStats.schoolDays.map((d, dIdx) => (
                            <button
                              key={dIdx}
                              onClick={() => setTargetDate(d.dateISO)}
                              className={`p-4 rounded-2xl border text-right transition-all group flex flex-col justify-between ${
                                d.isSelected
                                  ? isLight
                                    ? 'border-blue-600 bg-blue-50/90 shadow-md ring-2 ring-blue-500/20'
                                    : 'border-blue-500 bg-blue-500/10 shadow-lg ring-2 ring-blue-500/30'
                                  : isLight
                                    ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                                    : isBlack
                                      ? 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                                      : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.06]'
                              }`}
                            >
                              <div className="flex items-center justify-between w-full mb-2">
                                <span className={`text-xs font-black ${
                                  d.isSelected ? 'text-blue-600 dark:text-blue-400' : isLight ? 'text-slate-800' : 'text-white'
                                }`}>
                                  {d.dayName}
                                </span>
                                <span className="text-[10px] font-mono font-bold text-slate-400">
                                  {d.dateFormatted.split('/')[0]}/{d.dateFormatted.split('/')[1]}
                                </span>
                              </div>

                              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/40 dark:border-white/5">
                                <span className="text-[11px] font-bold text-slate-500">
                                  {d.total} حصص
                                </span>
                                {d.postponed > 0 ? (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-500/15 text-rose-500 border border-rose-500/20">
                                    {d.postponed} مؤجلة
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                                    <Check size={10} /> مكتمل
                                  </span>
                                )}
                              </div>

                              {d.isSelected && (
                                <div className="mt-2 text-center text-[9px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                                  • معروض حالياً في الجدول •
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : activeView === 'weeklyReport' ? (
            /* Comprehensive Weekly Report View (التقرير الأسبوعي الشامل) */
            <div className="space-y-8">
              {/* Header & Controls Bar */}
              <div className={`p-6 md:p-8 rounded-[2.5rem] border flex flex-col lg:flex-row items-center justify-between gap-6 no-print ${
                isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
              }`}>
                <div className="flex items-center gap-4 text-right w-full lg:w-auto">
                  <div className="p-4 rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20 shrink-0">
                    <FileCheck size={32} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        التقرير الأسبوعي الشامل (A4 / PDF)
                      </h3>
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 font-black border border-blue-500/20">
                        متابعة تربوية رسمية
                      </span>
                    </div>
                    <p className={`text-xs font-bold mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      للأسبوع من: <strong className="text-blue-600 dark:text-blue-400">{weeklyReportData.sundayFormatted}</strong> إلى: <strong className="text-blue-600 dark:text-blue-400">{weeklyReportData.thursdayFormatted}</strong> • {academicYear}
                    </p>
                  </div>
                </div>

                {/* Week Selector & Export Actions */}
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
                  {/* Week Navigator */}
                  <div className={`flex items-center gap-1 p-1 rounded-xl border ${
                    isLight ? 'bg-slate-50 border-slate-200' : isBlack ? 'bg-black border-zinc-800' : 'bg-slate-900 border-white/10'
                  }`}>
                    <button 
                      onClick={() => changeDay(-7)} 
                      className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                      title="الأسبوع السابق"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <button
                      onClick={() => setTargetDate(new Date().toISOString().split('T')[0])}
                      className={`px-3 py-1 rounded-lg text-xs font-black transition-colors ${
                        isLight ? 'hover:bg-slate-200 text-slate-800' : 'hover:bg-white/10 text-white'
                      }`}
                    >
                      هذا الأسبوع
                    </button>
                    <button 
                      onClick={() => changeDay(7)} 
                      className={`p-2 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-700' : 'hover:bg-white/10 text-slate-300'}`}
                      title="الأسبوع التالي"
                    >
                      <ChevronLeft size={18} />
                    </button>
                  </div>

                  {/* General Weekly Note Button */}
                  <button
                    onClick={() => {
                      setTempWeeklyNoteText(weeklyReportData.generalNote);
                      setEditingWeeklyNoteModal(true);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                      weeklyReportData.generalNote 
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' 
                        : isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                    }`}
                  >
                    <MessageSquare size={15} />
                    <span>{weeklyReportData.generalNote ? 'تعديل ملاحظة الأسبوع' : 'إضافة ملاحظة الأسبوع'}</span>
                  </button>

                  {/* Download HTML/A4 */}
                  <button
                    onClick={handleDownloadWeeklyReportFile}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                      isLight ? 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                    }`}
                  >
                    <Download size={15} />
                    <span>تحميل ملف A4</span>
                  </button>

                  {/* Print / Export PDF */}
                  <button
                    onClick={handlePrintWeeklyReport}
                    className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-blue-600/30 active:scale-95"
                  >
                    <Printer size={16} />
                    <span>طباعة التقرير (A4 / PDF)</span>
                  </button>
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* KPI 1: إجمالي الحصص */}
                <div className={`p-6 rounded-3xl border transition-all ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black text-slate-400 uppercase">إجمالي الحصص المبرمجة</span>
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500"><Calendar size={18} /></div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {weeklyReportData.totalSlots}
                    </span>
                    <span className="text-xs font-bold text-slate-400">حصة بالأسبوع</span>
                  </div>
                  <p className={`text-[10px] mt-2 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    4 أيام دراسية (الأحد، الاثنين، الأربعاء، الخميس)
                  </p>
                </div>

                {/* KPI 2: الحصص المنجزة */}
                <div className={`p-6 rounded-3xl border transition-all ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black text-emerald-500 uppercase">الحصص المنجزة بنجاح</span>
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500"><CheckCircle size={18} /></div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-3xl font-black text-emerald-600 dark:text-emerald-400`}>
                      {weeklyReportData.completedSlots}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">حصة مثبتة</span>
                  </div>
                  <p className={`text-[10px] mt-2 font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    حسب التسلسل البيداغوجي المعتمد في الدفتر
                  </p>
                </div>

                {/* KPI 3: الحصص المؤجلة */}
                <div className={`p-6 rounded-3xl border transition-all ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black text-rose-500 uppercase">الحصص المؤجلة</span>
                    <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500"><AlertCircle size={18} /></div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-3xl font-black ${weeklyReportData.postponedSlots > 0 ? 'text-rose-600 dark:text-rose-400' : isLight ? 'text-slate-900' : 'text-white'}`}>
                      {weeklyReportData.postponedSlots}
                    </span>
                    <span className="text-xs font-bold text-slate-400">حصة مؤجلة</span>
                  </div>
                  <p className={`text-[10px] mt-2 font-bold ${weeklyReportData.postponedSlots > 0 ? 'text-rose-500 font-bold' : isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {weeklyReportData.postponedSlots > 0 ? 'تم تعويض التأخير آلياً بحذف الإدماج' : 'جدول منتظم بنسبة 100%'}
                  </p>
                </div>

                {/* KPI 4: نسبة الإنجاز */}
                <div className={`p-6 rounded-3xl border transition-all ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : isBlack ? 'bg-zinc-900 border-zinc-800' : 'bg-white/5 border-white/10'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black text-blue-500 uppercase">نسبة الإنجاز الأسبوعية</span>
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500"><Award size={18} /></div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-blue-600 dark:text-blue-400">
                      {weeklyReportData.rate}%
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      weeklyReportData.rate >= 90 ? 'bg-emerald-500/15 text-emerald-500' : weeklyReportData.rate >= 75 ? 'bg-blue-500/15 text-blue-500' : 'bg-amber-500/15 text-amber-500'
                    }`}>
                      {weeklyReportData.rate >= 90 ? 'إنجاز ممتاز' : weeklyReportData.rate >= 75 ? 'أداء جيد' : 'يحتاج استدراك'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-white/10 h-2 rounded-full mt-3 overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${weeklyReportData.rate}%` }}></div>
                  </div>
                </div>
              </div>

              {/* Section 1: تفصيل الإنجاز والتأجيل حسب المستويات والأفواج */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <Layers size={22} className="text-emerald-500" />
                    <div>
                      <h4 className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        تفصيل الإنجاز حسب المستويات والأفواج التربوية
                      </h4>
                      <p className="text-xs font-bold text-slate-400">
                        متابعة نسب إنجاز مذكرات التربية البدنية والرياضية من السنة الأولى إلى الخامسة
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    5 مستويات دراسية
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs md:text-sm">
                    <thead>
                      <tr className={`border-b font-black ${isLight ? 'border-slate-200 text-slate-700 bg-slate-50' : 'border-white/10 text-slate-300 bg-white/5'}`}>
                        <th className="py-3 px-4">المستوى الدراسي</th>
                        <th className="py-3 px-4 text-center">الحصص المبرمجة</th>
                        <th className="py-3 px-4 text-center">الحصص المنجزة</th>
                        <th className="py-3 px-4 text-center">الحصص المؤجلة</th>
                        <th className="py-3 px-4 text-center">نسبة الإنجاز</th>
                        <th className="py-3 px-4 w-44">مؤشر التقدم</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyReportData.gradeStats.map((gs, i) => (
                        <tr key={i} className={`border-b transition-colors ${
                          isLight ? 'border-slate-100 hover:bg-slate-50/80' : 'border-white/5 hover:bg-white/[0.02]'
                        }`}>
                          <td className="py-3.5 px-4 font-black">
                            <span className="text-blue-600 dark:text-blue-400 ml-2">●</span>
                            {gs.gradeLabel}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold">{gs.total}</td>
                          <td className="py-3.5 px-4 text-center font-black text-emerald-600 dark:text-emerald-400">{gs.completed}</td>
                          <td className="py-3.5 px-4 text-center font-black text-rose-500">
                            {gs.postponed > 0 ? `${gs.postponed} مؤجلة` : '—'}
                          </td>
                          <td className="py-3.5 px-4 text-center font-black">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${
                              gs.rate >= 90 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                            }`}>
                              {gs.rate}%
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="w-full bg-slate-200 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${gs.rate === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`} style={{ width: `${gs.rate}%` }}></div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </GlassPanel>

              {/* Section 2: الحصص المؤجلة ومبرراتها */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <AlertCircle size={22} className="text-rose-500" />
                    <div>
                      <h4 className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        قائمة الحصص المؤجلة ومبررات التأجيل خلال الأسبوع
                      </h4>
                      <p className="text-xs font-bold text-slate-400">
                        بيان الأسباب الرسمية (نصف يوم تعليمي، منافسات، أو غيرها) وإجراءات المعالجة البيداغوجية
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                    weeklyReportData.postponedList.length > 0 
                      ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' 
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  }`}>
                    {weeklyReportData.postponedList.length > 0 ? `${weeklyReportData.postponedList.length} حصص مؤجلة` : 'لا توجد تأجيلات'}
                  </span>
                </div>

                {weeklyReportData.postponedList.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs md:text-sm">
                      <thead>
                        <tr className={`border-b font-black ${isLight ? 'border-rose-200 text-rose-900 bg-rose-50' : 'border-rose-900/40 text-rose-300 bg-rose-950/20'}`}>
                          <th className="py-3 px-4">اليوم والتاريخ</th>
                          <th className="py-3 px-4">القسم</th>
                          <th className="py-3 px-4">التوقيت</th>
                          <th className="py-3 px-4">الحصة والمورد المعرفي</th>
                          <th className="py-3 px-4">سبب ومبرر التأجيل</th>
                          <th className="py-3 px-4">الإجراء البيداغوجي</th>
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyReportData.postponedList.map((slot, i) => (
                          <tr key={i} className={`border-b ${isLight ? 'border-slate-100' : 'border-white/5'}`}>
                            <td className="py-3 px-4 font-black">{slot.dayName} {slot.dateFormatted}</td>
                            <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">السنة {slot.gradeSection}</td>
                            <td className="py-3 px-4 font-mono font-bold" dir="ltr">{slot.time}</td>
                            <td className="py-3 px-4 font-bold max-w-xs">{slot.topic} — {slot.learnings}</td>
                            <td className="py-3 px-4 font-black text-rose-600 dark:text-rose-400">
                              <span className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20">
                                {slot.postponeReason || 'نصف يوم تعليمي'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-[11px] font-bold text-slate-500">
                              حذف حصة إدماج لتعويض التأخير دون الإخلال بالمقرر
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center opacity-60">
                    <CheckCircle size={48} className="mx-auto mb-3 text-emerald-500" />
                    <p className={`text-base font-black ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      لم تسجل أي حصص مؤجلة خلال هذا الأسبوع 👍
                    </p>
                    <p className="text-xs text-slate-400 mt-1">سير بيداغوجي كامل بنسبة 100% لكافة الأفواج التربوية</p>
                  </div>
                )}
              </GlassPanel>

              {/* Section 3: قائمة الملاحظات المسجلة للحصص */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <MessageSquare size={22} className="text-blue-500" />
                    <div>
                      <h4 className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        سجل ملاحظات الحصص المسجلة للأفواج
                      </h4>
                      <p className="text-xs font-bold text-slate-400">
                        الملاحظات الميدانية المسجلة لكل حصة حول انضباط التلاميذ، الوسائل، والظروف الجوية
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                    {weeklyReportData.notesList.length} ملاحظات مسجلة
                  </span>
                </div>

                {weeklyReportData.notesList.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {weeklyReportData.notesList.map((slot, i) => (
                      <div key={i} className={`p-4 rounded-2xl border ${
                        isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-200'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-black text-blue-600 dark:text-blue-400">
                            السنة {slot.gradeSection} • {slot.dayName} {slot.dateFormatted}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{slot.time}</span>
                        </div>
                        <p className="text-xs font-bold leading-relaxed">{slot.note}</p>
                        <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-white/5 flex justify-end">
                          <button
                            onClick={() => handleOpenNoteModal({
                              key: slot.key,
                              date: slot.dateFormatted,
                              gradeSection: slot.gradeSection,
                              time: slot.time,
                              topic: slot.topic
                            })}
                            className="text-[11px] font-black text-blue-500 hover:underline"
                          >
                            تعديل الملاحظة
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center opacity-60">
                    <ClipboardList size={48} className="mx-auto mb-3 text-slate-400" />
                    <p className={`text-base font-black ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                      لا توجد ملاحظات مسجلة للحصص هذا الأسبوع
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      يمكنك تسجيل ملاحظات عند عرض الحصص اليومية بالنقر على زر «تدوين ملاحظة»
                    </p>
                  </div>
                )}
              </GlassPanel>

              {/* Section 4: الملاحظة البيداغوجية والتوجيهات العامة للأسبوع */}
              <GlassPanel isLight={isLight} isBlack={isBlack} className="p-8 space-y-4 border-t-4 border-t-amber-500">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <PenTool size={22} className="text-amber-500" />
                    <h4 className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      ملاحظة الأسبوع العامة وتأشيرة الإشراف التربوي
                    </h4>
                  </div>
                  <button
                    onClick={() => {
                      setTempWeeklyNoteText(weeklyReportData.generalNote);
                      setEditingWeeklyNoteModal(true);
                    }}
                    className="px-4 py-1.5 rounded-xl text-xs font-black bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-all cursor-pointer"
                  >
                    {weeklyReportData.generalNote ? 'تعديل النص' : 'كتابة ملاحظة الأسبوع'}
                  </button>
                </div>
                <div className={`p-5 rounded-2xl border text-sm leading-relaxed font-bold ${
                  isLight ? 'bg-amber-50/70 border-amber-200 text-amber-950' : 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                }`}>
                  {weeklyReportData.generalNote || "لا توجد ملاحظة عامة مضافة لهذا الأسبوع. اضغط على الزر أعلاه لإضافة تقييم الأستاذ أو ملاحظات الإدارة والمفتشية التربوية."}
                </div>
              </GlassPanel>

              {/* Section 5: معاينة ورقة التقرير الأسبوعي A4 المجهزة للطباعة */}
              <div className="space-y-4 pt-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Printer size={22} className="text-blue-500" />
                    <div>
                      <h4 className={`text-lg font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        معاينة التقرير الأسبوعي الرسمي (A4)
                      </h4>
                      <p className="text-xs font-bold text-slate-400">
                        نموذج مطابق لنسخة الطباعة والتصدير كـ PDF مع خانات التأشيرات والأختام
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handlePrintWeeklyReport}
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer"
                    >
                      <Printer size={15} />
                      <span>طباعة / حفظ كـ PDF</span>
                    </button>
                    <button
                      onClick={handleDownloadWeeklyReportFile}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black border flex items-center gap-2 cursor-pointer ${
                        isLight ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                      }`}
                    >
                      <Download size={15} />
                      <span>تحميل ملف التقرير</span>
                    </button>
                  </div>
                </div>

                {/* Printable container view */}
                <div className={`p-4 md:p-8 rounded-[2.5rem] border overflow-x-auto flex justify-center ${
                  isLight ? 'bg-slate-200/70 border-slate-300' : isBlack ? 'bg-[#09090b] border-zinc-900' : 'bg-slate-950/60 border-white/5'
                }`}>
                  <div 
                    id="printable-weekly-report"
                    className="bg-white text-black w-full max-w-[850px] p-8 md:p-10 shadow-2xl rounded-sm border border-slate-300 text-right flex flex-col justify-between"
                    style={{ fontFamily: "'Cairo', sans-serif" }}
                  >
                    {/* Header */}
                    <div className="border-b-2 border-black pb-3 mb-4">
                      <div className="flex justify-between items-center text-xs font-bold mb-2">
                        <div>الجمهورية الجزائرية الديمقراطية الشعبية</div>
                        <div>وزارة التربية الوطنية</div>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold pb-2">
                        <div>المؤسسة: <strong>{teacherInfo.school}</strong></div>
                        <div className="text-base font-black text-center bg-black text-white px-6 py-1 rounded-full">
                          تقرير المتابعة البيداغوجية الأسبوعي
                        </div>
                        <div>السنة الدراسية: <strong>{academicYear}</strong></div>
                      </div>
                      <div className="flex justify-between items-center text-xs font-bold pt-1 border-t border-slate-300">
                        <div>الأستاذ: <strong>{teacherInfo.name || "الزايز محمد الطاهر"}</strong></div>
                        <div>الأسبوع: من <strong>{weeklyReportData.sundayFormatted}</strong> إلى <strong>{weeklyReportData.thursdayFormatted}</strong></div>
                        <div>الميدان: <strong>{currentTermConfig.shortFieldName}</strong></div>
                      </div>
                    </div>

                    {/* Table 1: KPI summary */}
                    <div className="mb-4">
                      <div className="font-black text-xs border-r-4 border-blue-600 pr-2 mb-2">
                        أولاً: الحصيلة الإحصائية العامة للأسبوع:
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="border border-black p-2 bg-slate-50">
                          <div className="text-[10px] text-slate-600 font-bold">المبرمجة</div>
                          <div className="text-base font-black">{weeklyReportData.totalSlots}</div>
                        </div>
                        <div className="border border-black p-2 bg-emerald-50">
                          <div className="text-[10px] text-emerald-800 font-bold">المنجزة</div>
                          <div className="text-base font-black text-emerald-700">{weeklyReportData.completedSlots}</div>
                        </div>
                        <div className="border border-black p-2 bg-rose-50">
                          <div className="text-[10px] text-rose-800 font-bold">المؤجلة</div>
                          <div className="text-base font-black text-rose-700">{weeklyReportData.postponedSlots}</div>
                        </div>
                        <div className="border border-black p-2 bg-blue-50">
                          <div className="text-[10px] text-blue-800 font-bold">نسبة الإنجاز</div>
                          <div className="text-base font-black text-blue-700">{weeklyReportData.rate}%</div>
                        </div>
                      </div>
                    </div>

                    {/* Table 2: Level breakdown */}
                    <div className="mb-4">
                      <div className="font-black text-xs border-r-4 border-emerald-600 pr-2 mb-2">
                        ثانياً: تفصيل الإنجاز حسب المستويات:
                      </div>
                      <table className="w-full border-collapse border border-black text-center text-[11px] leading-tight">
                        <thead>
                          <tr className="bg-slate-100 font-black border-b border-black">
                            <th className="border border-black p-1.5">المستوى</th>
                            <th className="border border-black p-1.5">الحصص المبرمجة</th>
                            <th className="border border-black p-1.5">الحصص المنجزة</th>
                            <th className="border border-black p-1.5">الحصص المؤجلة</th>
                            <th className="border border-black p-1.5">النسبة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {weeklyReportData.gradeStats.map((gs, i) => (
                            <tr key={i} className="border-b border-black">
                              <td className="border border-black p-1 font-bold">{gs.gradeLabel}</td>
                              <td className="border border-black p-1">{gs.total}</td>
                              <td className="border border-black p-1 font-bold text-emerald-700">{gs.completed}</td>
                              <td className="border border-black p-1 text-rose-700">{gs.postponed > 0 ? gs.postponed : '—'}</td>
                              <td className="border border-black p-1 font-black">{gs.rate}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Table 3: Postponed sessions if any */}
                    {weeklyReportData.postponedList.length > 0 && (
                      <div className="mb-4">
                        <div className="font-black text-xs border-r-4 border-rose-600 pr-2 mb-2">
                          ثالثاً: قائمة الحصص المؤجلة ومبررات التأجيل:
                        </div>
                        <table className="w-full border-collapse border border-black text-center text-[10.5px]">
                          <thead>
                            <tr className="bg-rose-50 font-black border-b border-black">
                              <th className="border border-black p-1">اليوم/التاريخ</th>
                              <th className="border border-black p-1">الفوج</th>
                              <th className="border border-black p-1">الحصة والموضوع</th>
                              <th className="border border-black p-1">سبب ومبرر التأجيل</th>
                            </tr>
                          </thead>
                          <tbody>
                            {weeklyReportData.postponedList.map((slot, i) => (
                              <tr key={i} className="border-b border-black">
                                <td className="border border-black p-1">{slot.dayName} {slot.dateFormatted}</td>
                                <td className="border border-black p-1 font-bold">السنة {slot.gradeSection}</td>
                                <td className="border border-black p-1 text-right">{slot.topic} — {slot.learnings}</td>
                                <td className="border border-black p-1 font-bold text-rose-700">{slot.postponeReason || 'نصف يوم تعليمي'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Table 4: Notes if any */}
                    {weeklyReportData.notesList.length > 0 && (
                      <div className="mb-4">
                        <div className="font-black text-xs border-r-4 border-blue-600 pr-2 mb-2">
                          رابعاً: ملاحظات الحصص المسجلة خلال الأسبوع:
                        </div>
                        <table className="w-full border-collapse border border-black text-right text-[10.5px]">
                          <thead>
                            <tr className="bg-slate-100 font-black border-b border-black">
                              <th className="border border-black p-1 w-1/4 text-center">اليوم / الفوج</th>
                              <th className="border border-black p-1 w-3/4">الملاحظة التربوية</th>
                            </tr>
                          </thead>
                          <tbody>
                            {weeklyReportData.notesList.map((slot, i) => (
                              <tr key={i} className="border-b border-black">
                                <td className="border border-black p-1 text-center font-bold">السنة {slot.gradeSection} ({slot.dayName})</td>
                                <td className="border border-black p-1">{slot.note}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* General Note */}
                    <div className="mb-6 p-2.5 border border-black text-xs bg-slate-50">
                      <div className="font-black mb-1">خامساً: ملاحظة الأسبوع العامة:</div>
                      <div className="font-bold">{weeklyReportData.generalNote || "سير تربوي منتظم وتنفيذ تام للبرنامج المسطر وفق التوزيع السنوي الرسمي."}</div>
                    </div>

                    {/* Signatures */}
                    <div className="grid grid-cols-3 gap-6 text-center text-xs font-black pt-4 border-t-2 border-black">
                      <div>
                        <div className="mb-10">أستاذ المادة</div>
                        <div>{showSignatureNames ? (teacherInfo.name || "الزايز محمد الطاهر") : "..................................."}</div>
                      </div>
                      <div>
                        <div className="mb-10">السيد المدير</div>
                        <div>{showSignatureNames ? (teacherInfo.manager || "السيد المدير") : "..................................."}</div>
                      </div>
                      <div>
                        <div className="mb-10">السيد المفتش</div>
                        <div>{showSignatureNames ? (teacherInfo.inspector || "السيد المفتش") : "..................................."}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Record View (جدول اليوم: Daily Lessons) */
            <div className="space-y-8">
              {/* Daily Lessons List Section */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <h3 className={`text-xl font-black flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  <FileText className="text-blue-500" size={22} />
                  حصص اليوم: {getDayName(new Date(targetDate))} ({rows.length} حصص)
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {!isBeforeSemesterStart && rows.length > 0 && !rows.every(r => r.isIncomplete) && (
                    <button
                      type="button"
                      onClick={() => handleOpenEventDayModal('seminar')}
                      className={`px-4 py-2 rounded-xl text-xs font-black border transition-all flex items-center gap-2 cursor-pointer active:scale-95 ${
                        isLight
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
                          : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/30'
                      }`}
                      title="تعيين هذا اليوم كاملاً كيوم بدون تدريس (ندوة، تحكيم، منافسة، نصف يوم، أو عطلة)"
                    >
                      <Award size={15} />
                      <span>تعيين يوم بدون تدريس</span>
                    </button>
                  )}
                  <span className="text-xs font-bold text-slate-400 hidden lg:inline">
                    انقر على أيقونة الحالة لتأجيل الحصة أو زر الملاحظة للتدوين والتنبيهات
                  </span>
                </div>
              </div>

              {/* Full-day Event Banner (يوم بدون تدريس) */}
              {!isBeforeSemesterStart && rows.length > 0 && rows.every(r => r.isIncomplete) && (() => {
                const todayFormatted = rows[0].date;
                const firstPostponed = postponedSessions.find(ps => ps.date === todayFormatted);
                const isHolidayDay = firstPostponed?.reasonType === 'holiday';
                const reasonLabel = firstPostponed?.reason || 'يوم بدون تدريس';
                return (
                  <div className={`p-5 rounded-3xl border-2 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg ${
                    isHolidayDay
                      ? (isLight ? 'bg-purple-50 border-purple-300 text-purple-950' : 'bg-purple-950/30 border-purple-500/40 text-purple-100')
                      : (isLight ? 'bg-amber-50 border-amber-300 text-amber-950' : 'bg-amber-950/30 border-amber-500/40 text-amber-100')
                  }`}>
                    <div className="flex items-start gap-3.5 text-right">
                      <div className={`p-3 rounded-2xl text-white shrink-0 ${isHolidayDay ? 'bg-purple-600' : 'bg-amber-500'}`}>
                        {isHolidayDay ? <Palmtree size={22} /> : <Award size={22} />}
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-base font-black">
                          {isHolidayDay ? `عطلة مدرسية: ${reasonLabel}` : `يوم بدون تدريس — ${reasonLabel}`}
                        </h4>
                        <p className={`text-xs font-bold leading-relaxed ${
                          isHolidayDay
                            ? (isLight ? 'text-purple-900/80' : 'text-purple-200/90')
                            : (isLight ? 'text-amber-900/80' : 'text-amber-200/90')
                        }`}>
                          {isHolidayDay
                            ? `جميع حصص هذا اليوم (${rows.length} حصص) مؤجلة بسبب العطلة وتُستأنف بعدها دون حذف الحصص الإدماجية.`
                            : `جميع حصص هذا اليوم (${rows.length} حصص) غير مُدرّسة: الحصص العادية تُعاد في الحصة الموالية لكل قسم مع حذف الحصة الإدماجية القادمة (الأولى، ثم الثانية عند التكرار)، والحصص الإدماجية التي صادفت اليوم حُذفت ولا تُعاد.`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevertDayPostpone(todayFormatted)}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center gap-2 shrink-0 cursor-pointer shadow-md"
                    >
                      <RotateCcw size={15} />
                      <span>إلغاء تأجيل اليوم</span>
                    </button>
                  </div>
                );
              })()}

              {/* Equipment Preparation Alert Overview (تنبيهات تحضير الوسائل لليوم) */}
              {!isBeforeSemesterStart && rows.some(r => r.reminder) && (() => {
                const totalReminders = rows.filter(r => r.reminder).length;
                const pendingReminders = rows.filter(r => r.reminder && !r.reminder.isPrepared).length;
                const hasUrgent = rows.some(r => r.reminder && !r.reminder.isPrepared && r.reminder.priority === 'urgent');

                return (
                  <div className={`p-5 rounded-3xl border-2 flex flex-col md:flex-row items-center justify-between gap-4 transition-all shadow-lg ${
                    pendingReminders > 0
                      ? hasUrgent
                        ? isLight 
                          ? 'bg-gradient-to-r from-red-50 via-rose-50/70 to-white border-red-300 shadow-red-500/10' 
                          : 'bg-red-950/25 border-red-500/40 text-red-100 ring-1 ring-red-500/30'
                        : isLight
                          ? 'bg-gradient-to-r from-amber-50 via-orange-50/60 to-white border-amber-300 shadow-amber-500/10'
                          : 'bg-amber-950/25 border-amber-500/40 text-amber-100 ring-1 ring-amber-500/30'
                      : isLight
                        ? 'bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border-emerald-300 text-emerald-950'
                        : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-100'
                  }`}>
                    <div className="flex items-center gap-4 text-right">
                      <div className={`p-3.5 rounded-2xl shrink-0 ${
                        pendingReminders > 0
                          ? hasUrgent 
                            ? 'bg-red-600 text-white animate-bounce' 
                            : 'bg-amber-500 text-white animate-pulse'
                          : 'bg-emerald-600 text-white'
                      }`}>
                        {pendingReminders > 0 ? (hasUrgent ? <AlertTriangle size={24} /> : <BellRing size={24} />) : <CheckCircle size={24} />}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h4 className={`text-base font-black ${
                            pendingReminders > 0 
                              ? (hasUrgent ? 'text-red-600 dark:text-red-400' : 'text-amber-700 dark:text-amber-300')
                              : 'text-emerald-700 dark:text-emerald-300'
                          }`}>
                            {pendingReminders > 0
                              ? `تنبيه: يوجد ${pendingReminders} حصص تتطلب تحضيراً مسبقاً للوسائل الرياضية اليوم!`
                              : 'تم تجهيز وسائل كافة حصص اليوم بنجاح ✓'}
                          </h4>
                          <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                            pendingReminders > 0 ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {totalReminders - pendingReminders} من {totalReminders} جاهزة
                          </span>
                        </div>
                        <p className={`text-xs font-bold leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                          {pendingReminders > 0
                            ? 'يُرجى تجهيز الميدان والأدوات (رماح، كرات طبية، مسالك...) قبل حضور التلاميذ لضمان انطلاق الحصص بأمان.'
                            : 'كافة الأدوات والمعدات المطلوبة لحصص اليوم جاهزة للاستعمال في الساحة الرياضية.'}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Vacation Notice: Before Semester Start */}
              {isBeforeSemesterStart ? (
                <div className={`p-10 md:p-14 rounded-[2.5rem] border-2 text-center space-y-6 ${
                  isLight 
                    ? 'bg-gradient-to-br from-amber-50/90 via-orange-50/60 to-white border-amber-300 shadow-xl text-slate-800' 
                    : isBlack 
                      ? 'bg-zinc-900 border-amber-500/30 text-white' 
                      : 'bg-amber-950/20 border-amber-500/30 text-white'
                }`}>
                  <div className="w-24 h-24 mx-auto rounded-3xl bg-amber-500/15 text-amber-500 flex items-center justify-center border-2 border-amber-500/30 shadow-xl shadow-amber-500/10">
                    <Sun size={48} className="animate-spin-slow" />
                  </div>
                  <div className="max-w-2xl mx-auto space-y-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-black border border-amber-500/30">
                      <Sparkles size={14} /> فترة عطلة صيفية / مدرسية رسمية
                    </div>
                    <h3 className={`text-2xl sm:text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      التاريخ المحدد يسبق بداية الفصل الدراسي ({formatDate(new Date(targetDate))})
                    </h3>
                    <p className={`text-sm leading-relaxed font-bold ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                      لا يتم تسجيل أو كتابة أي حصص قبل تاريخ بداية الفصل المعتمد في الإعدادات: <strong className="text-blue-600 dark:text-blue-400 underline font-black">{semesterStart}</strong>.
                    </p>
                    <div className={`p-5 rounded-2xl border text-xs font-bold leading-relaxed mt-4 text-right ${
                      isLight ? 'bg-white/90 border-amber-200 text-slate-700 shadow-sm' : 'bg-black/40 border-white/10 text-slate-300'
                    }`}>
                      <div className="flex items-center gap-2 font-black text-amber-600 dark:text-amber-400 mb-1">
                        <Info size={16} />
                        <span>التسلسل البيداغوجي المعتمد:</span>
                      </div>
                      <p>
                        تبدأ الحصص رسمياً من أول يوم دراسي في الفصل بحصة 
                        <strong className="text-amber-600 dark:text-amber-400"> «التعارف والتنظيم والاتصال»</strong>، تليها في الحصة الموالية 
                        <strong className="text-blue-600 dark:text-blue-400"> «التقويم التشخيصي»</strong>، ثم تليها الوحدات التعليمية تباعاً بحسب التوزيع السنوي.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
                    <button
                      onClick={() => setTargetDate(semesterStart)}
                      className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm transition-all shadow-xl shadow-blue-600/30 flex items-center gap-2.5 active:scale-95 cursor-pointer"
                    >
                      <Calendar size={18} />
                      <span>الانتقال فوراً لتاريخ بداية الفصل ({semesterStart})</span>
                    </button>
                    <button
                      onClick={() => setActiveView('settings')}
                      className={`px-6 py-3.5 rounded-2xl font-black text-sm border transition-all flex items-center gap-2.5 cursor-pointer ${
                        isLight ? 'bg-white border-slate-300 hover:bg-slate-50 text-slate-700' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                      }`}
                    >
                      <SettingsIcon size={18} />
                      <span>تعديل تاريخ بداية الفصل في الإعدادات</span>
                    </button>
                  </div>
                </div>
              ) : rows.length > 0 ? rows.map((row, idx) => (
                <div 
                  key={idx} 
                  className={`border-2 rounded-[2.5rem] overflow-hidden transition-all duration-300 ${
                    row.isIncomplete 
                      ? 'border-red-500/40 bg-red-500/10 shadow-lg shadow-red-500/5' 
                      : isLight
                        ? 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-lg'
                        : isBlack
                          ? 'border-zinc-800 bg-[#0e0e11] hover:border-zinc-700'
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="p-8 flex flex-col md:flex-row items-center gap-8">
                    <div className="flex flex-col gap-3 shrink-0">
                      <div className={`w-44 sm:w-52 lg:w-56 py-4 px-3 rounded-3xl border-2 text-center shadow-xl flex flex-col items-center justify-center gap-1.5 transition-all ${
                        isLight 
                          ? 'bg-gradient-to-br from-amber-50/95 via-orange-50/80 to-amber-100/70 border-amber-300 shadow-orange-500/10' 
                          : isBlack 
                            ? 'bg-gradient-to-br from-amber-950/25 via-zinc-900 to-black border-amber-500/40 shadow-2xl ring-1 ring-amber-500/20' 
                            : 'bg-gradient-to-br from-amber-950/20 via-slate-900 to-slate-950 border-amber-500/40 shadow-xl ring-1 ring-amber-500/20'
                      }`}>
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-500">
                          <Clock size={16} className="text-amber-500" />
                          <span>توقيت الحصة</span>
                        </div>
                        <div 
                          className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-black font-dubai tracking-wider transition-colors ${
                            isLight 
                              ? 'text-amber-950 drop-shadow-sm' 
                              : 'text-amber-300 drop-shadow-[0_2px_14px_rgba(251,191,36,0.35)]'
                          }`} 
                          dir="ltr"
                          style={{ fontFamily: "'Dubai', sans-serif" }}
                        >
                          {formatTimeTo24Hour(row.time)}
                        </div>
                      </div>
                      <div className={`w-40 sm:w-48 lg:w-52 py-2 rounded-xl text-center text-xs font-black uppercase tracking-tight border shadow-sm ${
                        row.topic.includes("تعارف")
                          ? 'bg-purple-500/15 border-purple-500/30 text-purple-500'
                          : row.topic.includes("تقويم") 
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-500' 
                            : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400'
                      }`}>
                        {row.topic.includes("تعارف") ? "تعارف وتنظيم" : row.topic.includes("تقويم") ? "تقويم تشخيصي" : "وحدة تعليمية"}
                      </div>
                    </div>
                    <div className="flex-1 text-right">
                      <div className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-2 mb-2">
                        <PenTool size={12} /> {row.field} | <School size={12} /> السنة {row.gradeSection}
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <Tag size={16} className="text-amber-500" />
                        <span className="text-sm font-black text-amber-500/90 uppercase tracking-wide">نوع الحصة: {row.topic}</span>
                      </div>
                      <div className={`mb-3 p-3 rounded-xl border flex items-start gap-2.5 text-xs font-bold ${
                        isLight ? 'bg-amber-50/80 border-amber-200 text-amber-950' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                      }`}>
                        <Award size={16} className="text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-black ml-1">الكفاءة الختامية للسنة {row.gradeSection}:</span>
                          <span>{row.terminalCompetency}</span>
                        </div>
                      </div>
                      <h4 className={`text-2xl font-black mb-4 leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {row.learnings}
                      </h4>
                      <div className={`mt-4 p-5 rounded-2xl border-r-4 ${
                        isLight ? 'bg-teal-50 border-teal-600 text-teal-950' : 'bg-teal-500/5 border-teal-500 text-teal-50/90'
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                          <BookOpen size={16} className={isLight ? 'text-teal-700' : 'text-teal-400'} />
                          <span className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-teal-700' : 'text-teal-400'}`}>
                            محتوى التعلم المستهدف:
                          </span>
                        </div>
                        <p className="text-md font-bold leading-relaxed">{row.content}</p>
                      </div>

                      {/* Display Note Pill if present */}
                      {row.note && (
                        <div className={`mt-3 p-3.5 rounded-xl border flex items-center justify-between text-xs font-bold ${
                          isLight ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-blue-500/10 border-blue-500/30 text-blue-300'
                        }`}>
                          <div className="flex items-center gap-2">
                            <MessageSquare size={15} className="text-blue-500 shrink-0" />
                            <span>ملاحظة الحصة: {row.note}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const slotKey = `${row.date}_${row.gradeSection.replace(' (', '_').replace(')', '')}_${row.time}`;
                              handleOpenNoteModal({
                                key: slotKey,
                                date: row.date,
                                gradeSection: row.gradeSection,
                                time: row.time,
                                topic: row.topic
                              });
                            }}
                            className="text-[10px] underline text-blue-600 dark:text-blue-400 font-black hover:opacity-80"
                          >
                            تعديل
                          </button>
                        </div>
                      )}

                      {/* Visual Equipment Reminder Banner (تنبيه تحضير الوسائل قبل موعد الحصة) */}
                      {row.reminder && (
                        <div className={`mt-3.5 p-4 sm:p-4.5 rounded-2xl border-2 transition-all ${
                          row.reminder.isPrepared
                            ? isLight 
                              ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-sm' 
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                            : row.reminder.priority === 'urgent'
                              ? isLight 
                                ? 'bg-red-50/95 border-red-400 text-red-950 shadow-md ring-2 ring-red-400/25' 
                                : 'bg-red-950/30 border-red-500/60 text-red-200 ring-2 ring-red-500/20'
                              : row.reminder.priority === 'important'
                                ? isLight 
                                  ? 'bg-amber-50/95 border-amber-400 text-amber-950 shadow-sm ring-1 ring-amber-400/30' 
                                  : 'bg-amber-950/30 border-amber-500/50 text-amber-200 ring-1 ring-amber-500/20'
                                : isLight
                                  ? 'bg-sky-50/90 border-sky-300 text-sky-950'
                                  : 'bg-sky-950/20 border-sky-500/40 text-sky-200'
                        }`}>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                                row.reminder.isPrepared
                                  ? 'bg-emerald-500 text-white'
                                  : row.reminder.priority === 'urgent'
                                    ? 'bg-red-600 text-white animate-pulse'
                                    : row.reminder.priority === 'important'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-sky-500 text-white'
                              }`}>
                                {row.reminder.isPrepared ? <CheckCircle size={18} /> : row.reminder.priority === 'urgent' ? <AlertTriangle size={18} /> : <BellRing size={18} />}
                              </div>
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                    row.reminder.isPrepared
                                      ? 'bg-emerald-600 text-white'
                                      : row.reminder.priority === 'urgent'
                                        ? 'bg-red-600 text-white'
                                        : row.reminder.priority === 'important'
                                          ? 'bg-amber-500 text-white'
                                          : 'bg-sky-500 text-white'
                                  }`}>
                                    {row.reminder.isPrepared 
                                      ? 'تم التجهيز مسبقاً ✓' 
                                      : row.reminder.priority === 'urgent'
                                        ? 'تنبيه عاجل: تحضير خاص للوسائل'
                                        : row.reminder.priority === 'important'
                                          ? 'تذكير مهم: تحضير العتاد'
                                          : 'تذكير: تحضير وسائل الحصة'}
                                  </span>
                                  {row.reminder.toolsNeeded && (
                                    <span className="text-xs font-black">
                                      الأدوات: <strong className="underline underline-offset-2">{row.reminder.toolsNeeded}</strong>
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-bold leading-relaxed opacity-90">
                                  {row.reminder.text}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const slotKey = `${row.date}_${row.gradeSection.replace(' (', '_').replace(')', '')}_${row.time}`;
                                  handleToggleReminderPrepared(slotKey);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                                  row.reminder.isPrepared
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-95'
                                }`}
                              >
                                {row.reminder.isPrepared ? (
                                  <>
                                    <CheckCircle size={14} />
                                    <span>جاهز (إلغاء)</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle size={14} />
                                    <span>تأكيد التجهيز ✓</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenReminderModal(row);
                                }}
                                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                                  isLight ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300' : 'bg-black/20 hover:bg-white/10 text-slate-200 border-white/20'
                                }`}
                              >
                                تعديل
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {row.isIncomplete && (
                        <div className="mt-5 flex flex-wrap gap-3">
                          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-red-600 text-white rounded-xl shadow-xl shadow-red-600/20 text-xs font-black animate-pulse">
                            <AlertCircle size={14} /> الحصة لم تكتمل
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                       <button 
                         type="button"
                         onClick={() => handlePostponeClick(row)} 
                         className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center gap-2 ${
                           row.isIncomplete 
                             ? 'bg-red-600 border-red-500 text-white shadow-xl shadow-red-600/30' 
                             : isLight
                               ? 'bg-slate-50 border-slate-200 text-slate-500 hover:text-green-600 hover:border-green-500/40'
                               : 'bg-white/5 border-white/10 text-slate-500 hover:text-green-500 hover:border-green-500/30'
                         }`}
                         title={row.isIncomplete ? 'الحصة مؤجلة (اضغط للإلغاء)' : 'اضغط للتأجيل وتحديد السبب'}
                       >
                         {row.isIncomplete ? <XCircle size={28} /> : <CheckCircle size={28} />}
                         <span className="text-[10px] font-black uppercase tracking-wider">{row.isIncomplete ? 'مؤجلة' : 'تمت بنجاح'}</span>
                       </button>

                       {/* Session Note button */}
                       <button 
                         type="button"
                         onClick={(e) => {
                           e.stopPropagation();
                           const slotKey = `${row.date}_${row.gradeSection.replace(' (', '_').replace(')', '')}_${row.time}`;
                           handleOpenNoteModal({
                             key: slotKey,
                             date: row.date,
                             gradeSection: row.gradeSection,
                             time: row.time,
                             topic: row.topic
                           });
                         }} 
                         className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center gap-2 ${
                           row.note 
                             ? 'bg-blue-600 border-blue-500 text-white shadow-xl shadow-blue-600/30' 
                             : isLight
                               ? 'bg-slate-50 border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50'
                               : 'bg-white/5 border-white/10 text-slate-400 hover:text-blue-400 hover:border-blue-500/40'
                         }`}
                         title={row.note ? `الملاحظة: ${row.note}` : "إضافة ملاحظة على هذه الحصة"}
                       >
                         <MessageSquare size={28} />
                         <span className="text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                           {row.note ? 'ملاحظة' : 'تدوين'}
                         </span>
                       </button>

                       {/* Equipment Preparation Reminder Button (تنبيه وسائل) */}
                       <button 
                         type="button"
                         onClick={(e) => {
                           e.stopPropagation();
                           handleOpenReminderModal(row);
                         }} 
                         className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center gap-2 cursor-pointer ${
                           row.reminder
                             ? row.reminder.isPrepared
                               ? 'bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-600/30'
                               : row.reminder.priority === 'urgent'
                                 ? 'bg-red-600 border-red-500 text-white shadow-xl shadow-red-600/30 animate-pulse'
                                 : 'bg-amber-500 border-amber-600 text-white shadow-xl shadow-amber-500/30'
                             : isLight
                               ? 'bg-slate-50 border-slate-200 text-slate-500 hover:text-amber-600 hover:border-amber-400 hover:bg-amber-50'
                               : 'bg-white/5 border-white/10 text-slate-400 hover:text-amber-400 hover:border-amber-500/40'
                         }`}
                         title={
                           row.reminder 
                             ? `تنبيه الوسائل (${row.reminder.priority === 'urgent' ? 'عاجل' : 'مهم'}): ${row.reminder.toolsNeeded}` 
                             : "إضافة تنبيه بصري لتحضير وسائل هذه الحصة قبل موعدها"
                         }
                       >
                         {row.reminder && !row.reminder.isPrepared ? <BellRing size={28} /> : <Bell size={28} />}
                         <span className="text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                           {row.reminder ? (row.reminder.isPrepared ? 'العتاد جاهز' : 'تنبيه وسائل') : 'تذكير وسائل'}
                         </span>
                       </button>

                       <button 
                         type="button"
                         onClick={(e) => {
                           e.stopPropagation();
                           setExpandedRowIndex(expandedRowIndex === idx ? null : idx);
                         }} 
                         className={`p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center gap-2 ${
                           expandedRowIndex === idx 
                             ? 'bg-orange-500 border-orange-600 text-white shadow-xl shadow-orange-500/30 scale-105' 
                             : isLight
                               ? 'bg-slate-50 border-slate-200 text-slate-600 hover:text-orange-600 hover:border-orange-400 hover:bg-orange-50'
                               : 'bg-white/5 border-white/10 text-slate-300 hover:text-orange-400 hover:border-orange-500/40 hover:bg-orange-500/10'
                         }`}
                         title={expandedRowIndex === idx ? "إغلاق التفاصيل" : "عرض شرح الألعاب والعتاد"}
                       >
                         <ChevronDown size={28} className={`transition-transform duration-300 ${expandedRowIndex === idx ? 'rotate-180 text-white' : ''}`} />
                         <span className="text-[10px] font-black uppercase tracking-wider whitespace-nowrap">
                           {expandedRowIndex === idx ? 'إخفاء الشرح' : 'شرح الألعاب'}
                         </span>
                       </button>
                    </div>
                  </div>
                  {expandedRowIndex === idx && (
                    <div className={`p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-300 border-t ${
                      isLight ? 'bg-slate-50/90 border-slate-200' : 'bg-black/30 border-white/10'
                    }`}>
                      {/* Top Header Badge */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/10">
                        <div className="flex items-center gap-2.5">
                          <BookOpen size={24} className="text-orange-500 shrink-0" />
                          <div>
                            <h5 className={`text-lg sm:text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              تفاصيل الحصة: شرح المواقف والألعاب والعتاد البيداغوجي
                            </h5>
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              نصوص رسمية مستخرجة حرفياً من مذكرات التربية البدنية والرياضية المعتمدة
                            </p>
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-3.5 py-1.5 rounded-full border self-start sm:self-auto shadow-sm ${
                          isLight ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                        }`}>
                          الأستاذ: {teacherInfo?.name || "الزايز محمد الطاهر"} • السنة {row.gradeSection}
                        </span>
                      </div>

                      {/* Main Grid: 2 Distinct Dedicated Sections */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                         
                         {/* SECTION 1: شرح الموقف والألعاب حرفياً (8 columns on desktop) */}
                         <div className={`lg:col-span-8 p-6 rounded-3xl border-r-4 space-y-4 shadow-sm ${
                           isLight ? 'bg-emerald-50/90 border-emerald-600 text-slate-900' : 'bg-emerald-950/20 border-emerald-500 text-emerald-50/95'
                         }`}>
                           <div className="flex items-center justify-between pb-3 border-b border-emerald-200/70 dark:border-emerald-500/20">
                             <div className="flex items-center gap-2.5">
                               <Layers size={22} className={isLight ? 'text-emerald-800' : 'text-emerald-400'} />
                               <span className={`text-base font-black tracking-wide ${isLight ? 'text-emerald-900' : 'text-emerald-300'}`}>
                                 قسم شرح الموقف والألعاب التعليمية (حرفياً من المذكرة):
                                </span>
                             </div>
                             <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-emerald-600/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                               سير الألعاب والقواعد
                             </span>
                           </div>

                           <div className="space-y-3.5 pt-1">
                             {(row.teachingSituation || "لا توجد تفاصيل إضافية مسجلة لهذه الحصة.")
                               .split('\n')
                               .filter(line => line && line.trim())
                               .map((line, lineIdx) => {
                                 const trimmed = line.trim();
                                 const isHeader = trimmed.startsWith('- الموقف') || 
                                                  trimmed.startsWith('- موقف') || 
                                                  trimmed.startsWith('الموقف') || 
                                                  trimmed.startsWith('- المحطة') || 
                                                  trimmed.startsWith('وضعية مشكلة') || 
                                                  trimmed.startsWith('مسلك فني') || 
                                                  trimmed.includes('لعبة');
                                 return (
                                   <div 
                                     key={lineIdx} 
                                     className={`p-4 rounded-2xl border transition-all ${
                                       isHeader 
                                         ? isLight 
                                           ? 'bg-white border-emerald-300/80 shadow-sm text-slate-900' 
                                           : 'bg-white/10 border-emerald-500/40 text-white' 
                                         : isLight 
                                           ? 'bg-white/80 border-slate-200 text-slate-800' 
                                           : 'bg-black/25 border-white/5 text-slate-300'
                                     }`}
                                   >
                                     <div className="flex items-start gap-2.5">
                                       <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-2 shrink-0"></span>
                                       <p className="text-sm font-bold leading-relaxed whitespace-pre-wrap">{trimmed}</p>
                                     </div>
                                   </div>
                                 );
                               })}
                           </div>
                         </div>

                         {/* SECTION 2: العتاد والوسائل اللازمة (4 columns on desktop) */}
                         <div className={`lg:col-span-4 p-6 rounded-3xl border-r-4 flex flex-col justify-between shadow-sm space-y-4 ${
                           isLight ? 'bg-amber-50/90 border-amber-600 text-slate-900' : 'bg-amber-950/20 border-amber-500 text-amber-50/95'
                         }`}>
                           <div className="space-y-4">
                             <div className="flex items-center justify-between pb-3 border-b border-amber-200/70 dark:border-amber-500/20">
                               <div className="flex items-center gap-2">
                                 <Wrench size={22} className={isLight ? 'text-amber-800' : 'text-amber-400'} />
                                 <span className={`text-base font-black tracking-wide ${isLight ? 'text-amber-900' : 'text-amber-300'}`}>
                                   قسم العتاد والوسائل اللازمة:
                                 </span>
                               </div>
                               <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-amber-600/10 border border-amber-500/30 text-amber-700 dark:text-amber-400">
                                 تجهيز الورشة
                               </span>
                             </div>
                             
                             {/* Literal Full Text of Required Tools */}
                             <div className="bg-white dark:bg-black/40 p-4 rounded-2xl border border-amber-300/80 dark:border-amber-500/30 shadow-sm">
                               <span className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-400 block mb-1.5">
                                 العتاد المطلوب حسب المذكرة:
                               </span>
                               <p className="text-sm font-black leading-relaxed text-amber-950 dark:text-amber-100">
                                 {row.tools || "شواخص، أقماع، كرات، حلقات، سلم أرضي."}
                               </p>
                             </div>

                             {/* Equipment Item Chips / Checklist */}
                             <div className="space-y-2 pt-1">
                               <span className="text-xs font-black text-slate-500 dark:text-slate-400 block">
                                 قائمة مفردات العتاد للتفقد والتحضير:
                               </span>
                               <div className="flex flex-wrap gap-2">
                                 {(row.tools || "شواخص، أقماع، كرات، حلقات")
                                   .split(/[،,؛;\.]/)
                                   .map(t => t.trim())
                                   .filter(Boolean)
                                   .map((toolName, toolIdx) => (
                                     <span 
                                       key={toolIdx} 
                                       className={`px-3 py-1.5 rounded-xl text-xs font-black border flex items-center gap-1.5 shadow-sm ${
                                         isLight 
                                           ? 'bg-amber-100/90 border-amber-300 text-amber-950' 
                                           : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                       }`}
                                     >
                                       <span className="text-emerald-500 font-black">✓</span>
                                       <span>{toolName}</span>
                                     </span>
                                   ))}
                               </div>
                             </div>
                           </div>

                           <div className="pt-4 border-t border-amber-200/60 dark:border-amber-500/20">
                             <div className={`p-3 rounded-2xl text-center text-xs font-bold border ${
                               isLight ? 'bg-white/80 border-slate-200 text-slate-700' : 'bg-black/30 border-white/10 text-slate-300'
                             }`}>
                               تأكد من إحضار وتفقد الوسائل المذكورة أعلاه في ساحة المدرسة قبل صافرة الانطلاق
                             </div>
                           </div>
                         </div>
                      </div>

                      <button 
                        type="button"
                        onClick={() => { setSelectedRow(row); setViewPdf(false); }} 
                        className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm uppercase flex items-center justify-center gap-3 transition-all shadow-xl shadow-blue-600/30 group active:scale-95 cursor-pointer"
                      >
                        فتح بطاقة إعداد الحصة الكاملة للمعايير <ExternalLink size={18} className="group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  )}
                </div>
              )) : (
                <div className="py-40 text-center opacity-30">
                  <Calendar size={100} className="mx-auto mb-6 text-slate-500" />
                  <p className={`text-2xl font-black ${isLight ? 'text-slate-700' : 'text-slate-400'}`}>
                    لا توجد حصص مبرمجة ليوم {getDayName(new Date(targetDate))}
                  </p>
                  <button onClick={() => changeDay(1)} className="mt-6 text-sm font-black text-blue-500 underline decoration-2 underline-offset-8">
                    انتقل إلى اليوم الدراسي القادم
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* --- Mobile Tab Bar --- */}
      <nav className={`md:hidden fixed bottom-0 left-0 w-full backdrop-blur-xl border-t px-2 py-3 flex justify-around items-center z-[100] shadow-2xl ${
        isLight ? 'bg-white/95 border-slate-200 text-slate-700' : isBlack ? 'bg-black/95 border-zinc-800 text-white' : 'bg-slate-950/95 border-white/10 text-white'
      }`}>
        <button onClick={() => setActiveView('record')} className={`flex flex-col items-center gap-1 transition-colors ${activeView === 'record' ? 'text-blue-500' : 'text-slate-500'}`}>
          <LayoutDashboard size={20} />
          <span className="text-[9px] font-black">الجدول</span>
        </button>
        <button onClick={() => setActiveView('desktop')} className={`flex flex-col items-center gap-1 transition-colors ${activeView === 'desktop' ? 'text-blue-500' : 'text-slate-500'}`}>
          <Monitor size={20} />
          <span className="text-[9px] font-black">الكمبيوتر</span>
        </button>
        <button onClick={() => setActiveView('weeklyReport')} className={`flex flex-col items-center gap-1 transition-colors ${activeView === 'weeklyReport' ? 'text-blue-500' : 'text-slate-500'}`}>
          <FileCheck size={20} />
          <span className="text-[9px] font-black">التقرير</span>
        </button>
        <button onClick={() => setActiveView('notes')} className={`flex flex-col items-center gap-1 transition-colors ${activeView === 'notes' ? 'text-blue-500' : 'text-slate-500'}`}>
          <MessageSquare size={20} />
          <span className="text-[9px] font-black">السجل</span>
        </button>
        <button onClick={() => setActiveView('settings')} className={`flex flex-col items-center gap-1 transition-colors ${activeView === 'settings' ? 'text-blue-500' : 'text-slate-500'}`}>
          <SettingsIcon size={20} />
          <span className="text-[9px] font-black">الإعدادات</span>
        </button>
      </nav>

      {/* --- Fullscreen Daily Logbook Sheet Viewer (عرض ورقة الدفتر اليومي ملء الشاشة) --- */}
      {isSheetFullscreen && (
        <div className="fixed inset-0 z-[220] bg-slate-950/95 backdrop-blur-md flex flex-col no-print animate-in fade-in duration-200">
          {/* Top Sticky Header */}
          <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-white/10 px-4 md:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-xl text-right">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                <Maximize2 size={22} />
              </div>
              <div>
                <h3 className="text-sm md:text-base font-black text-white flex items-center gap-2">
                  <span>ورقة الدفتر اليومي — وضع ملء الشاشة المكبر</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    معاينة A4 واضحة
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-bold">
                  {getDayName(new Date(targetDate))} — {formatDate(new Date(targetDate))} ({rows.length} حصص مبرمجة)
                </p>
              </div>
            </div>

            {/* Actions & Return to App Button */}
            <div className="flex flex-wrap items-center gap-2 md:gap-3">
              {/* Zoom Controls */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800 border border-white/10">
                <button
                  onClick={() => setFullscreenZoom(prev => Math.max(70, prev - 10))}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  title="تصغير الورقة"
                >
                  <ZoomOut size={16} />
                </button>
                <span className="text-xs font-mono font-black text-white px-2">
                  {fullscreenZoom}%
                </span>
                <button
                  onClick={() => setFullscreenZoom(prev => Math.min(160, prev + 10))}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  title="تكبير الورقة"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  onClick={() => setFullscreenZoom(115)}
                  className="px-2 py-1 text-[10px] font-black text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
                  title="الحجم الافتراضي"
                >
                  افتراضي
                </button>
              </div>

              {/* Download print file */}
              <button
                onClick={handleDownloadPrintFile}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-black border border-white/10 transition-all active:scale-95 cursor-pointer"
                title="تحميل ملف الورقة A4"
              >
                <Download size={15} />
                <span className="hidden sm:inline">تحميل A4</span>
              </button>

              {/* Print Button */}
              <button
                onClick={handlePrintSheet}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-lg shadow-blue-600/30 transition-all active:scale-95 cursor-pointer"
                title="طباعة الدفتر اليومي"
              >
                <Printer size={15} />
                <span className="hidden sm:inline">طباعة الكراس</span>
              </button>

              {/* Return to App Button - Requested by user */}
              <button
                onClick={() => setIsSheetFullscreen(false)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white rounded-xl text-xs md:text-sm font-black shadow-lg shadow-red-600/30 transition-all active:scale-95 cursor-pointer"
                title="العودة إلى صفحة التطبيق (أو اضغط Esc)"
              >
                <ArrowRight size={17} />
                <span>العودة إلى التطبيق</span>
                <span className="hidden md:inline-block text-[10px] bg-black/30 border border-white/20 px-1.5 py-0.5 rounded font-mono">
                  Esc
                </span>
              </button>
            </div>
          </header>

          {/* Scrollable Center Canvas */}
          <div className="flex-1 overflow-y-auto overflow-x-auto p-4 md:p-10 flex justify-center items-start">
            <div
              style={{
                transform: `scale(${fullscreenZoom / 100})`,
                transformOrigin: 'top center',
                marginBottom: `${Math.max(60, (fullscreenZoom - 100) * 12)}px`
              }}
              className="transition-transform duration-150 w-full flex justify-center"
            >
              {/* Pristine Large White Sheet */}
              <div
                className="bg-white text-black w-full max-w-[960px] min-h-[1250px] p-8 md:p-14 shadow-2xl rounded-sm border-2 border-slate-300 relative text-right flex flex-col justify-between"
                style={{ fontFamily: "'Cairo', sans-serif" }}
              >
                {/* Secondary Quick Return Button right on top corner of the paper */}
                <div className="absolute top-4 left-4 no-print z-10">
                  <button
                    onClick={() => setIsSheetFullscreen(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-black shadow-md transition-all active:scale-95 cursor-pointer"
                    title="العودة إلى صفحة التطبيق"
                  >
                    <ArrowRight size={14} />
                    <span>العودة للتطبيق</span>
                  </button>
                </div>

                {/* Sheet Header */}
                <div>
                  <div className="flex items-center justify-between pb-4">
                    <div className="text-right">
                      <span className="text-base md:text-lg font-black text-black">
                        المؤسسة : {teacherInfo.school}
                      </span>
                    </div>
                    <div className="text-center">
                      <div className="bg-black text-white px-10 py-2.5 rounded-full font-black text-xl md:text-2xl tracking-wider shadow-md inline-block">
                        الدفتر اليومي
                      </div>
                    </div>
                    <div className="text-left" dir="ltr">
                      <span className="text-base md:text-lg font-black text-black">
                        السنة الدراسية : {academicYear}
                      </span>
                    </div>
                  </div>

                  {/* Sheet Table */}
                  <div className="mt-5 overflow-hidden">
                    <table className="w-full border-collapse border-2 border-black text-center text-[13px] md:text-[14px] leading-snug text-black">
                      <thead>
                        <tr className="border-b-2 border-black bg-slate-100 font-black">
                          <th className="border border-black py-3 px-1.5 w-[10%] text-black font-black">التاريخ</th>
                          <th className="border border-black py-3 px-1.5 w-[9%] text-black font-black">الفوج</th>
                          <th className="border border-black py-3 px-1.5 w-[11%] text-black font-black">الساعة</th>
                          <th className="border border-black py-3 px-2 w-[22%] text-black font-black">الكفاءة الختامية</th>
                          <th className="border border-black py-3 px-2 w-[22%] text-black font-black">التعلمات ـ الأهداف</th>
                          <th className="border border-black py-3 px-2 w-[17%] text-black font-black">محتوى الانجاز</th>
                          <th className="border border-black py-3 px-1.5 w-[9%] text-black font-black">الملاحظة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, idx) => (
                          <tr key={`fs-row-${idx}`} className={`border-b border-black min-h-[38px] ${row.isIncomplete ? 'bg-red-50/70' : ''}`}>
                            <td className="border border-black py-2.5 px-1 font-bold text-center text-xs md:text-sm">{row.date}</td>
                            <td className="border border-black py-2.5 px-1 font-black text-center text-xs md:text-sm">{formatGroupForDailySheet(row)}</td>
                            <td className="border border-black py-2.5 px-1 font-dubai font-black text-xs md:text-base text-center" dir="ltr" style={{ fontFamily: "'Dubai', sans-serif" }}>{formatTimeTo24Hour(row.time)}</td>
                            <td className="border border-black py-2.5 px-2 font-bold text-right leading-snug text-[11px] md:text-[12.5px]">{row.terminalCompetency}</td>
                            <td className="border border-black py-2.5 px-2 text-right leading-snug text-[11px] md:text-[12.5px]">
                              {row.topic && <div className="font-black text-black mb-0.5">{row.topic}</div>}
                              <div className="font-semibold text-neutral-800">{row.learnings}</div>
                            </td>
                            <td className="border border-black py-2.5 px-2 font-bold text-right leading-snug text-[11px] md:text-[12.5px]">{row.content}</td>
                            <td className="border border-black py-2.5 px-1 text-xs font-bold text-center">
                              {row.isIncomplete ? (
                                <span className="text-red-700 font-black">
                                  مؤجلة ({postponedSessions.find(p => p.date === row.date && p.gradeSection === row.gradeSection)?.reason || 'نصف يوم تعليمي'})
                                </span>
                              ) : (
                                ''
                              )}
                            </td>
                          </tr>
                        ))}

                        {/* Filler rows */}
                        {Array.from({ length: Math.max(0, 24 - rows.length) }).map((_, fIdx) => (
                          <tr key={`fs-filler-${fIdx}`} className="border-b border-black h-[36px]">
                            <td className="border border-black py-2 px-1">&nbsp;</td>
                            <td className="border border-black py-2 px-1">&nbsp;</td>
                            <td className="border border-black py-2 px-1">&nbsp;</td>
                            <td className="border border-black py-2 px-2">&nbsp;</td>
                            <td className="border border-black py-2 px-2">&nbsp;</td>
                            <td className="border border-black py-2 px-2">&nbsp;</td>
                            <td className="border border-black py-2 px-1">&nbsp;</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Signatures */}
                <div className="pt-10 pb-4 flex justify-between items-center text-sm md:text-base font-black text-black">
                  <div className="text-right">
                    الأستاذ: {showSignatureNames ? (teacherInfo.name || "الزايز محمد الطاهر") : "............................."}
                  </div>
                  <div className="text-center">
                    المفتش: {showSignatureNames ? (teacherInfo.inspector || "السيد المفتش") : "............................."}
                  </div>
                  <div className="text-left">
                    المدير: {showSignatureNames ? (teacherInfo.manager || "السيد المدير") : "............................."}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Print Assistant & Options Modal --- */}
      {showPrintModal && (
        <div className="fixed inset-0 z-[250] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-xl overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            {/* Header */}
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setShowPrintModal(false)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Printer size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">طباعة ورقة الكراس اليومي (A4)</h3>
                  <p className="text-[11px] text-slate-400 font-bold">جاهز للإرسال إلى الطابعة أو التصدير كملف PDF</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 md:p-8 space-y-6">
              {/* Info summary */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-bold ${
                isLight ? 'bg-blue-50/70 border-blue-200 text-blue-900' : 'bg-white/5 border-white/10 text-slate-300'
              }`}>
                <div>
                  <span className="text-slate-500 block text-[10px]">تاريخ الورقة المطبوعة:</span>
                  <span className="font-black text-sm">{getDayName(new Date(targetDate))} — {formatDate(new Date(targetDate))}</span>
                </div>
                <div className="text-left" dir="ltr">
                  <span className="text-slate-500 block text-[10px]">المؤسسة:</span>
                  <span className="font-black text-sm">{teacherInfo.school}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    try {
                      window.print();
                    } catch (e) {
                      console.warn(e);
                    }
                  }}
                  className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-3 shadow-xl shadow-blue-600/30 transition-all active:scale-95"
                >
                  <Printer size={20} />
                  <span>إطلاق أمر الطباعة الآن (Window Print)</span>
                </button>

                <button
                  onClick={handleDownloadPrintFile}
                  className={`w-full py-4 px-6 rounded-2xl font-black text-sm border flex items-center justify-center gap-3 transition-all ${
                    isLight 
                      ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800' 
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                  }`}
                >
                  <Download size={20} />
                  <span>تحميل ملف ورقة الكراس (HTML / A4) للطباعة بأي وقت</span>
                </button>
              </div>

              {/* Print Guidelines Advice Box */}
              <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                isLight ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
              }`}>
                <div className="font-black flex items-center gap-2">
                  <Info size={15} />
                  <span>إرشادات الطباعة الورقية المثالية:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] font-bold opacity-90">
                  <li>في نافذة الطباعة، اختر مقاس الورقة: <strong>A4</strong> والاتجاه: <strong>عمودي (Portrait)</strong>.</li>
                  <li>تأكد من تفعيل خيار <strong>رسومات الخلفية (Background graphics)</strong> لإظهار التنسيقات.</li>
                  <li>قم بإلغاء تفعيل خيار <strong>الرؤوس والتذييلات (Headers and footers)</strong> لتبدو الورقة رسمية ونظيفة.</li>
                </ul>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black transition-colors ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}
                >
                  إغلاق النافذة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Weekly Report Print Modal --- */}
      {showWeeklyPrintModal && (
        <div className="fixed inset-0 z-[250] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-xl overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setShowWeeklyPrintModal(false)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Printer size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">طباعة التقرير الأسبوعي الشامل (A4 / PDF)</h3>
                  <p className="text-[11px] text-slate-400 font-bold">جاهز للإرسال للطابعة أو الحفظ كملف PDF</p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-bold ${
                isLight ? 'bg-blue-50/70 border-blue-200 text-blue-900' : 'bg-white/5 border-white/10 text-slate-300'
              }`}>
                <div>
                  <span className="text-slate-500 block text-[10px]">الأسبوع المطبوع:</span>
                  <span className="font-black text-sm">{weeklyReportData.sundayFormatted} — {weeklyReportData.thursdayFormatted}</span>
                </div>
                <div className="text-left" dir="ltr">
                  <span className="text-slate-500 block text-[10px]">نسبة الإنجاز:</span>
                  <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">{weeklyReportData.rate}%</span>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => {
                    try {
                      window.print();
                    } catch (e) {
                      console.warn(e);
                    }
                  }}
                  className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-3 shadow-xl shadow-blue-600/30 transition-all active:scale-95 cursor-pointer"
                >
                  <Printer size={20} />
                  <span>إطلاق أمر الطباعة الآن (Window Print)</span>
                </button>

                <button
                  onClick={handleDownloadWeeklyReportFile}
                  className={`w-full py-4 px-6 rounded-2xl font-black text-sm border flex items-center justify-center gap-3 transition-all cursor-pointer ${
                    isLight 
                      ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800' 
                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                  }`}
                >
                  <Download size={20} />
                  <span>تحميل ملف التقرير الأسبوعي (HTML / A4) للطباعة بأي وقت</span>
                </button>
              </div>

              <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                isLight ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
              }`}>
                <div className="font-black flex items-center gap-2">
                  <Info size={15} />
                  <span>إرشادات تصدير التقرير كملف PDF:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] font-bold opacity-90">
                  <li>في نافذة الطباعة، اختر الوجهة: <strong>حفظ بتنسيق PDF (Save as PDF)</strong>.</li>
                  <li>تأكد من اختيار مقاس الورقة: <strong>A4</strong>، والاتجاه: <strong>عمودي (Portrait)</strong>.</li>
                  <li>فعّل خيار <strong>رسومات الخلفية (Background graphics)</strong> لإظهار التنسيقات والجداول بوضوح.</li>
                </ul>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowWeeklyPrintModal(false)}
                  className={`px-6 py-2.5 rounded-xl text-xs font-black transition-colors ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}
                >
                  إغلاق النافذة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Session Note Modal (تدوين ملاحظة على الحصة) --- */}
      {noteModalSlot && (
        <div className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setNoteModalSlot(null)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <MessageSquare size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">تدوين ملاحظة على الحصة</h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    السنة {noteModalSlot.gradeSection} • {noteModalSlot.date} ({noteModalSlot.time})
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div className="space-y-2">
                <label className={`block text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  نص الملاحظة التربوية أو الميدانية:
                </label>
                <textarea
                  value={tempNoteText}
                  onChange={(e) => setTempNoteText(e.target.value)}
                  placeholder="اكتب ملاحظاتك عن انضباط الفوج، جاهزية العتاد، الظروف الجوية، أو أي نقاط بيداغوجية خاصة..."
                  rows={4}
                  className={`w-full p-4 rounded-2xl border text-sm font-bold outline-none transition-all resize-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500'
                      : isBlack
                        ? 'bg-zinc-900 border-zinc-800 text-white focus:border-sky-500'
                        : 'bg-white/5 border-white/10 text-white focus:border-blue-400'
                  }`}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleSaveSessionNote}
                  className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-blue-600/30 transition-all active:scale-95 cursor-pointer"
                >
                  حفظ الملاحظة
                </button>
                <button
                  onClick={() => setNoteModalSlot(null)}
                  className={`py-4 px-6 rounded-2xl font-black text-sm border transition-colors cursor-pointer ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                  }`}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Editing Weekly Note Modal (تحرير ملاحظة الأسبوع العامة) --- */}
      {editingWeeklyNoteModal && (
        <div className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setEditingWeeklyNoteModal(false)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <PenTool size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">تحرير ملاحظة الأسبوع العامة</h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    للأسبوع: {weeklyReportData.sundayFormatted} — {weeklyReportData.thursdayFormatted}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <div className="space-y-2">
                <label className={`block text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  نص الملاحظة العامة (تظهر في التقرير الأسبوعي الرسمي A4):
                </label>
                <textarea
                  value={tempWeeklyNoteText}
                  onChange={(e) => setTempWeeklyNoteText(e.target.value)}
                  placeholder="مثال: تم إنجاز البرنامج المسطر بنجاح، مشاركة ممتازة للتلاميذ، تم استدراك حصة سابقة..."
                  rows={5}
                  className={`w-full p-4 rounded-2xl border text-sm font-bold outline-none transition-all resize-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-amber-500'
                      : isBlack
                        ? 'bg-zinc-900 border-zinc-800 text-white focus:border-amber-500'
                        : 'bg-white/5 border-white/10 text-white focus:border-amber-400'
                  }`}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleSaveWeeklyNote}
                  className="flex-1 py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-amber-600/30 transition-all active:scale-95 cursor-pointer"
                >
                  حفظ ملاحظة الأسبوع
                </button>
                <button
                  onClick={() => setEditingWeeklyNoteModal(false)}
                  className={`py-4 px-6 rounded-2xl font-black text-sm border transition-colors cursor-pointer ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                  }`}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Modals: Postpone and Full Record Sheet --- */}
      {postponeModalRow && (
        <div className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 overflow-y-auto">
          <div className={`border rounded-[2.5rem] w-full max-w-xl overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.5)] my-8 ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-white/5'}`}>
              <button onClick={() => setPostponeModalRow(null)} className={`p-2 rounded-xl ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}>
                <X size={24} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <AlertCircle size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">تأجيل حصة السنة {postponeModalRow.gradeSection}</h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    {postponeModalRow.date} • {postponeModalRow.topic}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              <p className={`text-sm font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                لماذا تعذر إتمام هذه الحصة في وقتها المبرمج؟
              </p>

              {/* Reasons Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(REASONS_MAP) as PostponeReason[]).map((r) => (
                  <button 
                    key={r} 
                    onClick={() => setTempReasonType(r)} 
                    className={`p-4 rounded-2xl text-xs md:text-sm font-black border-2 transition-all text-right flex items-center justify-between ${
                      tempReasonType === r 
                        ? r === 'holiday' 
                          ? 'bg-purple-600 border-purple-400 text-white shadow-xl shadow-purple-600/20' 
                          : (r === 'seminar' || r === 'competition')
                            ? 'bg-amber-600 border-amber-400 text-white shadow-xl shadow-amber-600/20'
                            : 'bg-blue-600 border-blue-400 text-white shadow-xl shadow-blue-600/20' 
                        : isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-300'
                          : 'bg-white/5 border-white/5 text-white hover:border-white/20'
                    } ${r === 'holiday' ? 'sm:col-span-2' : ''}`}
                  >
                    <div className="flex items-center gap-2.5">
                      {r === 'holiday' && <Palmtree size={18} className="text-amber-300" />}
                      {(r === 'seminar' || r === 'competition') && <Award size={18} className={tempReasonType === r ? 'text-amber-200' : 'text-amber-500'} />}
                      <span>{REASONS_MAP[r]}</span>
                      {r === 'holiday' && (
                        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
                          لا تحذف الإدماج
                        </span>
                      )}
                      {(r === 'seminar' || r === 'competition') && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          tempReasonType === r ? 'bg-white/20 text-white' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}>
                          بدون تدريس
                        </span>
                      )}
                    </div>
                    {tempReasonType === r && <CheckCircle size={20} />}
                  </button>
                ))}
              </div>

              {/* All Non-Holiday Reasons: Day-Wide No-Teaching Scope & Rules */}
              {tempReasonType !== 'holiday' && (
                <div className="space-y-4 p-5 rounded-3xl border border-amber-500/30 bg-amber-500/5 animate-in slide-in-from-top-3 duration-300 text-right">
                  {tempReasonType === 'other' && (
                    <div className="pb-1">
                      <ModernField 
                        label="اكتب السبب بوضوح" 
                        icon={PenTool} 
                        value={tempOtherText} 
                        onChange={setTempOtherText} 
                        color={currentTheme.primary} 
                        isLight={isLight} 
                        isBlack={isBlack} 
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className={`block text-xs font-black ${isLight ? 'text-slate-800' : 'text-white'}`}>
                      نطاق تطبيق ({tempReasonType === 'other' ? (tempOtherText.trim() || 'سبب آخر') : REASONS_MAP[tempReasonType]}):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEventDayScope('all')}
                        className={`p-3 rounded-xl text-xs font-black text-right border transition-all cursor-pointer ${
                          eventDayScope === 'all'
                            ? 'bg-amber-600 text-white border-amber-400 shadow-md'
                            : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        ✓ كامل اليوم (جميع حصص اليوم لن تُدرس — {rows.length} حصص)
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventDayScope('single')}
                        className={`p-3 rounded-xl text-xs font-black text-right border transition-all cursor-pointer ${
                          eventDayScope === 'single'
                            ? 'bg-amber-600 text-white border-amber-400 shadow-md'
                            : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        ✓ حصة السنة {postponeModalRow.gradeSection} فقط
                      </button>
                    </div>
                  </div>

                  <div className={`p-3.5 rounded-2xl border text-xs font-bold leading-relaxed space-y-1.5 ${
                    isLight ? 'bg-white border-amber-200 text-amber-950' : 'bg-black/30 border-amber-500/20 text-amber-200'
                  }`}>
                    <div className="font-black text-amber-600 dark:text-amber-400">
                      📌 قاعدة البرمجة التلقائية للأقسام عند عدم وجود تدريس:
                    </div>
                    <p>• <strong>أول يوم بدون تدريس:</strong> تُعاد برمجة الحصة العادية في الحصة الموالية للقسم وتُحذف <strong>الحصة الإدماجية الأولى</strong> المتبقية.</p>
                    <p>• <strong>في حال تكرار يوم آخر بدون تدريس:</strong> تُعاد برمجة الحصة العادية في الحصة الموالية وتُحذف <strong>الحصة الإدماجية الثانية</strong>.</p>
                    <p>• <strong>الحصة الإدماجية نفسها:</strong> إذا صادفت الحصة الإدماجية يوم توقف، تُحذف نهائياً ويستمر البرنامج لأن الإدماجية لا تُعاد.</p>
                  </div>

                  {eventDayScope === 'all' && rows.length > 0 && (
                    <div className="space-y-1.5">
                      <div className={`text-[11px] font-black ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                        الحصص التي سيشملها التعليق اليوم ({postponeModalRow.date}):
                      </div>
                      <div className="max-h-32 overflow-y-auto space-y-1 pl-1">
                        {rows.map((r, idx) => {
                          const isInt = isIntegrationLesson({ id: '', topic: r.topic, knowledgeResource: '', content: '' });
                          return (
                            <div
                              key={idx}
                              className={`px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 ${
                                isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-200'
                              }`}
                            >
                              <span>السنة {r.gradeSection} — {r.topic}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                                isInt ? 'bg-rose-500/15 text-rose-500' : 'bg-blue-500/15 text-blue-500'
                              }`}>
                                {isInt ? 'إدماجية: تُحذف ولا تُعاد' : 'تُعاد + حذف إدماجية'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Holiday specific configuration (العطلة المدرسية) */}
              {tempReasonType === 'holiday' && (
                <div className="space-y-5 p-5 rounded-3xl border border-purple-500/30 bg-purple-500/5 animate-in slide-in-from-top-3 duration-300">
                  <div className="text-right">
                    <label className={`block text-xs font-black mb-2.5 ${isLight ? 'text-slate-800' : 'text-white'}`}>
                      1. حدد العطلة الرسمية:
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ALGERIAN_HOLIDAYS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setSelectedHoliday(h.name)}
                          className={`p-3 rounded-2xl text-center border transition-all ${
                            selectedHoliday === h.name
                              ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30 font-black'
                              : isLight
                                ? 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 font-bold'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 font-bold'
                          }`}
                        >
                          <div className="text-xl mb-1">{h.icon}</div>
                          <div className="text-xs">{h.name}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Holiday Dates: Start and End Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-right">
                    <div className="space-y-1.5">
                      <label className={`block text-xs font-black ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        تاريخ بداية العطلة:
                      </label>
                      <input
                        type="date"
                        value={holidayStartDate}
                        onChange={(e) => setHolidayStartDate(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-xs font-black outline-none ${
                          isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-black/40 border-white/10 text-white'
                        }`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className={`block text-xs font-black ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                        تاريخ نهاية العطلة:
                      </label>
                      <input
                        type="date"
                        value={holidayEndDate}
                        onChange={(e) => setHolidayEndDate(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-xs font-black outline-none ${
                          isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-black/40 border-white/10 text-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Holiday Scope */}
                  <div className="space-y-2 text-right">
                    <label className={`block text-xs font-black ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      نطاق تطبيق العطلة:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setHolidayScope('all')}
                        className={`p-3 rounded-xl text-xs font-black text-right border transition-all ${
                          holidayScope === 'all'
                            ? 'bg-purple-600 text-white border-purple-400'
                            : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        ✓ جميع حصص المؤسسة خلال العطلة
                      </button>
                      <button
                        type="button"
                        onClick={() => setHolidayScope('single')}
                        className={`p-3 rounded-xl text-xs font-black text-right border transition-all ${
                          holidayScope === 'single'
                            ? 'bg-purple-600 text-white border-purple-400'
                            : isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        ✓ حصص السنة {postponeModalRow.gradeSection} فقط
                      </button>
                    </div>
                  </div>

                  {/* Integration Lesson Guarantee Note */}
                  <div className={`p-3.5 rounded-2xl border text-xs font-bold leading-relaxed ${
                    isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  }`}>
                    💡 <strong>خاصية العطل المدرسية:</strong> عند اختيار العطلة، تؤجل الحصص فقط حتى انتهاء فترة العطلة، <strong>ولا يتم حذف الحصة الإدماجية الأولى أو الثانية</strong> كباقي الأسباب العادية.
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                 <button 
                   onClick={confirmPostpone} 
                   className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-black text-sm uppercase shadow-xl shadow-blue-600/30 transition-transform active:scale-95 cursor-pointer"
                 >
                   {tempReasonType === 'holiday'
                     ? `تأكيد تسجيل ${selectedHoliday}`
                     : eventDayScope === 'all'
                       ? `تأكيد يوم بدون تدريس (${tempReasonType === 'other' ? (tempOtherText.trim() || 'سبب آخر') : REASONS_MAP[tempReasonType]})`
                       : 'تأكيد التأجيل'}
                 </button>
                 <button 
                   onClick={() => setPostponeModalRow(null)} 
                   className={`flex-1 py-4 rounded-2xl font-black text-sm uppercase transition-colors cursor-pointer ${
                     isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-white'
                   }`}
                 >
                   إلغاء
                 </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Confirmation Modal: Revert Postponement (نافذة تأكيد التراجع عن التأجيل نعم / لا) --- */}
      {revertConfirmSession && (
        <div className="fixed inset-0 z-[280] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-200 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            {/* Header */}
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setRevertConfirmSession(null)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <RotateCcw size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">التراجع عن تأجيل الحصة</h3>
                  <p className="text-[11px] text-slate-400 font-bold">تأكيد استعادة الحصة كحصة مبرمجة ومكتملة</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 md:p-8 space-y-6">
              <div className={`p-5 rounded-2xl border text-sm font-bold leading-relaxed ${
                isLight ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
              }`}>
                <p className="text-base font-black mb-1">
                  هل تريد التأكيد أنك سوف تتراجع عن هذا التأجيل؟
                </p>
                <p className="text-xs opacity-90">
                  سيتم إلغاء حالة التأجيل وإعادة الحصة كحصة منجزة ومكتملة في الدفتر اليومي والجدول الأسبوعي.
                </p>
              </div>

              {/* Session summary */}
              <div className={`p-4 rounded-2xl border space-y-2 text-xs font-bold ${
                isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-white/5 border-white/10 text-slate-300'
              }`}>
                <div className="flex justify-between items-center py-1 border-b border-black/5 dark:border-white/5">
                  <span className="text-slate-400 font-medium">تاريخ الحصة:</span>
                  <span className="font-black text-blue-500">{revertConfirmSession.date}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-black/5 dark:border-white/5">
                  <span className="text-slate-400 font-medium">القسم / الفوج:</span>
                  <span className="font-black">{revertConfirmSession.gradeSection}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-black/5 dark:border-white/5">
                  <span className="text-slate-400 font-medium">نوع الحصة:</span>
                  <span className="font-black text-emerald-500">{revertConfirmSession.lessonTopic || 'حصة تعليمية'}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-400 font-medium">سبب التأجيل المسجل:</span>
                  <span className="font-black text-rose-500">{revertConfirmSession.reason}</span>
                </div>
              </div>

              {/* Action Buttons: نعم / لا */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleConfirmRevertPostpone}
                  className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-sm uppercase shadow-xl shadow-emerald-600/30 transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Check size={18} />
                  <span>نعم، تراجع عن التأجيل</span>
                </button>
                <button
                  onClick={() => setRevertConfirmSession(null)}
                  className={`flex-1 py-4 rounded-2xl font-black text-sm uppercase transition-colors cursor-pointer ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}
                >
                  لا، إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Session Equipment Preparation Reminder Modal (تذكير وتحضير الوسائل قبل موعد الحصة) --- */}
      {reminderModalRow && (
        <div className="fixed inset-0 z-[270] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 md:p-6 text-right animate-in fade-in duration-300 no-print">
          <div className={`border rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl ${
            isLight ? 'bg-white border-slate-200 text-slate-900' : isBlack ? 'bg-[#0e0e11] border-zinc-800 text-white' : 'bg-slate-900 border-white/10 text-white'
          }`}>
            {/* Header */}
            <div className={`p-6 md:p-8 border-b flex justify-between items-center ${
              isLight ? 'border-slate-200 bg-slate-50' : isBlack ? 'border-zinc-800 bg-zinc-900/60' : 'border-white/10 bg-white/5'
            }`}>
              <button 
                onClick={() => setReminderModalRow(null)} 
                className={`p-2.5 rounded-xl transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500' : 'hover:bg-white/10 text-slate-400'}`}
              >
                <X size={22} />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <BellRing size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">تذكير تجهيز الوسائل الميدانية</h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    السنة {reminderModalRow.gradeSection} • {reminderModalRow.date} ({reminderModalRow.time})
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6">
              {/* Priority Selection */}
              <div className="space-y-2">
                <label className={`block text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  مستوى الأهمية والاستعجال:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setTempReminderPriority('urgent')}
                    className={`py-3 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                      tempReminderPriority === 'urgent'
                        ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-600/30'
                        : isLight ? 'bg-slate-50 hover:bg-red-50 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-red-500/10 text-slate-300 border-white/10'
                    }`}
                  >
                    <AlertTriangle size={16} />
                    <span>عاجل جداً</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTempReminderPriority('important')}
                    className={`py-3 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                      tempReminderPriority === 'important'
                        ? 'bg-amber-500 text-white border-amber-600 shadow-lg shadow-amber-500/30'
                        : isLight ? 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-amber-500/10 text-slate-300 border-white/10'
                    }`}
                  >
                    <BellRing size={16} />
                    <span>مهم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTempReminderPriority('normal')}
                    className={`py-3 px-2 rounded-xl text-xs font-black border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                      tempReminderPriority === 'normal'
                        ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-600/30'
                        : isLight ? 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-blue-500/10 text-slate-300 border-white/10'
                    }`}
                  >
                    <Bell size={16} />
                    <span>عادي</span>
                  </button>
                </div>
              </div>

              {/* Tools list */}
              <div className="space-y-2">
                <label className={`block text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  الوسائل والأدوات المطلوبة مسبقاً:
                </label>
                <input
                  type="text"
                  value={tempReminderTools}
                  onChange={(e) => setTempReminderTools(e.target.value)}
                  placeholder="مثال: رماح الكيدز، كرات طبية، أبسطة جمباز، أقماع وشواخص..."
                  className={`w-full p-3.5 rounded-2xl border text-sm font-bold outline-none transition-all ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-amber-500'
                      : isBlack
                        ? 'bg-zinc-900 border-zinc-800 text-white focus:border-amber-400'
                        : 'bg-white/5 border-white/10 text-white focus:border-amber-400'
                  }`}
                />

                {/* Quick Presets */}
                <div className="pt-1">
                  <div className="text-[10px] font-bold text-slate-400 mb-1.5">اقتراحات سريعة للإضافة:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {['رماح الكيدز', 'كرات طبية', 'أبسطة جمباز', 'أقماع وشواخص', 'حواجز ومسالك', 'أطواق وحلقات', 'سلالم التوافق', 'صحون ملونة'].map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setTempReminderTools(prev => prev ? `${prev}، ${item}` : item);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700' : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
                        }`}
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Reminder text */}
              <div className="space-y-2">
                <label className={`block text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  نص التنبيه والتعليمات قبل موعد الحصة:
                </label>
                <textarea
                  value={tempReminderText}
                  onChange={(e) => setTempReminderText(e.target.value)}
                  placeholder="اكتب توجيهات التحضير الميداني، توقيت نصب الأدوات، أو تجهيز المحطات..."
                  rows={3}
                  className={`w-full p-3.5 rounded-2xl border text-sm font-bold outline-none transition-all resize-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-amber-500'
                      : isBlack
                        ? 'bg-zinc-900 border-zinc-800 text-white focus:border-amber-400'
                        : 'bg-white/5 border-white/10 text-white focus:border-amber-400'
                  }`}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveReminder}
                  className="flex-1 py-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-amber-500/30 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <BellRing size={18} />
                  <span>حفظ التذكير البصري</span>
                </button>

                {reminderModalRow && sessionReminders[`${reminderModalRow.date}_${reminderModalRow.gradeSection.replace(' (', '_').replace(')', '')}_${reminderModalRow.time}`] && (
                  <button
                    type="button"
                    onClick={() => {
                      const key = `${reminderModalRow.date}_${reminderModalRow.gradeSection.replace(' (', '_').replace(')', '')}_${reminderModalRow.time}`;
                      handleDeleteReminder(key);
                    }}
                    className={`py-4 px-4 rounded-2xl font-black text-sm border text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer border-red-500/20`}
                    title="حذف هذا التذكير"
                  >
                    حذف
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setReminderModalRow(null)}
                  className={`py-4 px-5 rounded-2xl font-black text-sm border transition-colors cursor-pointer ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                  }`}
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedRow && (
        <div className="fixed inset-0 z-[300] bg-slate-950 flex flex-col animate-in fade-in duration-300">
          <header className="p-6 border-b border-white/10 flex justify-between items-center bg-slate-900 shadow-2xl">
             <div className="flex items-center gap-6">
                <button onClick={() => setSelectedRow(null)} className="p-3 hover:bg-white/10 rounded-2xl text-slate-400 transition-colors"><X size={32} /></button>
                <div className="text-right">
                   <h3 className="text-lg font-black text-white">{selectedRow.learnings}</h3>
                   <p className="text-[11px] text-slate-400 font-black uppercase tracking-widest">السنة {selectedRow.gradeSection} • الميدان {selectedRow.field}</p>
                </div>
             </div>
             <div className="flex gap-3">
                <button onClick={() => setViewPdf(false)} className={`px-6 py-3 rounded-xl text-xs font-black transition-all ${!viewPdf ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'bg-white/5 text-slate-400 hover:text-white'}`}>البيانات الرقمية</button>
                <button onClick={() => setViewPdf(true)} className={`px-6 py-3 rounded-xl text-xs font-black transition-all ${viewPdf ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' : 'bg-white/5 text-slate-400 hover:text-white'}`}>نسخة المذكرة الأصلية</button>
             </div>
          </header>
          <main className="flex-1 bg-slate-950 overflow-y-auto pattern-grid">
             {!viewPdf ? (
               <div className="max-w-6xl mx-auto p-6 md:p-16 text-right">
                  <div className="bg-white text-slate-900 p-12 md:p-20 rounded-2xl shadow-[0_50px_100px_rgba(0,0,0,0.3)] border-t-[12px] border-blue-600 space-y-16 relative overflow-hidden">
                     <div className="absolute top-10 left-10 opacity-[0.03] pointer-events-none rotate-12"><AppIcon size={400} /></div>
                     <div className="flex justify-between items-start border-b-2 border-slate-100 pb-12 relative">
                        <div className="text-xs font-black space-y-1 text-slate-500 uppercase">
                           <p>الميدان: <span className="text-slate-900">{selectedRow.field}</span></p>
                           <p>المستوى: <span className="text-slate-900">السنة {selectedRow.gradeSection}</span></p>
                        </div>
                        <div className="text-center">
                           <h2 className="text-4xl font-black mb-2 text-slate-900 tracking-tight">بطاقة إعداد الحصة</h2>
                           <p className="text-sm font-bold text-blue-600">التربية البدنية والرياضية - الطور الابتدائي</p>
                        </div>
                        <div className="text-xs font-black space-y-1 text-slate-500 text-left uppercase">
                           <p>الأستاذ: <span className="text-slate-900 font-black">{teacherInfo.name || "الزايز محمد الطاهر"}</span></p>
                           <p>المؤسسة: <span className="text-slate-900 font-black">{teacherInfo.school}</span></p>
                        </div>
                     </div>
                     <div className="bg-blue-50/80 p-6 rounded-3xl border-2 border-blue-100 flex items-center justify-between shadow-sm relative">
                        <div className="flex items-center gap-4">
                          <Tag size={28} className="text-blue-600" />
                          <span className="text-xl font-black text-blue-900 uppercase">نوع الحصة / الموضوع المبرمج:</span>
                        </div>
                        <span className="text-2xl font-black text-blue-700 underline underline-offset-8 decoration-4 decoration-blue-200">{selectedRow.topic}</span>
                     </div>
                     <div className="bg-amber-50/80 p-6 rounded-3xl border-2 border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm relative">
                        <div className="flex items-center gap-3">
                          <Award size={26} className="text-amber-700 shrink-0" />
                          <span className="text-lg font-black text-amber-950 uppercase">الكفاءة الختامية للمستوى (السنة {selectedRow.gradeSection}):</span>
                        </div>
                        <span className="text-lg font-bold text-amber-900 leading-relaxed">{selectedRow.terminalCompetency}</span>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                        <div className="space-y-4">
                           <h4 className="text-sm font-black text-blue-700 uppercase flex items-center gap-2"><Target size={18}/> المورد المعرفي المبرمج:</h4>
                           <p className="text-2xl leading-snug bg-slate-50 p-8 border-r-8 border-blue-600 rounded-lg font-bold shadow-sm">{selectedRow.learnings}</p>
                        </div>
                        <div className="space-y-4">
                           <h4 className="text-sm font-black text-teal-700 uppercase flex items-center gap-2"><BookOpen size={18}/> محتوى التعلم المنجز:</h4>
                           <p className="text-2xl leading-snug bg-slate-50 p-8 border-r-8 border-teal-600 rounded-lg font-bold shadow-sm">{selectedRow.content}</p>
                        </div>
                     </div>
                     <div className="space-y-6">
                        <h4 className="text-sm font-black text-emerald-700 uppercase flex items-center gap-2"><PenTool size={18}/> محتوى الإنجاز (المواقف التعليمية):</h4>
                        <div className="bg-emerald-50/50 p-10 border-r-8 border-emerald-600 rounded-lg shadow-sm">
                           <p className="text-xl leading-loose whitespace-pre-wrap font-bold text-slate-800">{selectedRow.teachingSituation || "يتم تنفيذ مسارات تعليمية تركز على المهارات الأساسية وتناسب الفئة العمرية."}</p>
                        </div>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t-2 border-slate-100 pt-12">
                        <div className="space-y-4">
                           <h4 className="text-sm font-black text-amber-700 uppercase flex items-center gap-2"><Wrench size={18}/> الوسائل البيداغوجية:</h4>
                           <p className="text-lg font-black italic text-slate-700 bg-amber-50 p-4 rounded-xl border border-amber-100">{selectedRow.tools || "سلم أرضي، شواخص، أقماع، كرات، حلقات."}</p>
                        </div>
                        <div className="flex items-end justify-between px-4 pb-4 border-b-2 border-slate-200">
                           <div className="text-center">
                              <p className="text-[10px] font-black text-slate-400 mb-8 uppercase">ختم وتأشيرة السيد المدير</p>
                              <div className="w-24 h-24 border-2 border-dashed border-slate-200 rounded-full mx-auto"></div>
                           </div>
                           <div className="text-center">
                              <p className="text-[10px] font-black text-slate-400 mb-8 uppercase">تأشيرة السيد المفتش</p>
                              <div className="w-24 h-24 border-2 border-dashed border-slate-200 rounded-full mx-auto"></div>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
             ) : (
               <div className="w-full h-full flex flex-col items-center justify-center p-10">
                  {selectedRow.pdfUrl && selectedRow.pdfUrl !== "#" ? (
                    <iframe src={`${selectedRow.pdfUrl}#toolbar=0`} className="w-full h-full border-none max-w-6xl rounded-2xl shadow-[0_0_100px_rgba(0,0,0,0.5)] bg-white" title="PDF Lesson View" />
                  ) : (
                    <div className="text-center space-y-10 max-w-xl animate-in zoom-in-90 duration-500">
                       <div className="w-32 h-32 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto ring-8 ring-blue-600/5">
                          <AlertCircle size={64} className="text-blue-500" />
                       </div>
                       <div>
                          <p className="text-3xl font-black text-white mb-4">ملف PDF غير مرتبط</p>
                          <p className="text-slate-400 text-lg leading-relaxed">لم يتم رفع المذكرة الورقية الأصلية لهذا الدرس بعد. يمكنك الاعتماد حالياً على البيانات الرقمية الكاملة الموضحة في التبويب السابق.</p>
                       </div>
                       <button onClick={() => setViewPdf(false)} className="px-12 py-5 bg-blue-600 rounded-2xl text-md font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/30 active:scale-95 text-white">الرجوع للبيانات الرقمية</button>
                    </div>
                  )}
               </div>
             )}
          </main>
        </div>
      )}
      
      {/* Credits Footer for Mobile in Settings */}
      {activeView === 'settings' && (
        <div className={`md:hidden w-full p-8 border-t text-center ${
          isLight ? 'bg-white border-slate-200' : 'bg-slate-950/50 border-white/5'
        }`}>
           <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">أستاذ المادة وتطوير النظام</p>
           <p className={`text-lg font-black mb-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
             {teacherInfo.name || "الزايز محمد الطاهر"}
           </p>
           <div className="flex items-center justify-center gap-3 text-[10px] text-slate-400 font-bold">
              <span className="flex items-center gap-1"><Award size={12} className="text-orange-500" /> أستاذ ت.ب.ر</span>
              <span className="flex items-center gap-1"><Code size={12} className="text-blue-500" /> برمجة وتطوير</span>
           </div>
        </div>
      )}
    </div>
  );
}
