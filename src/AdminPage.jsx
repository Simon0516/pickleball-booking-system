import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar,
  Wrench,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  DollarSign,
  Network,
  X,
  Check,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  CalendarRange,
} from 'lucide-react';
import { supabase } from './supabase';

const COURT_META = {
  1: {
    short: 'A',
    name: 'Court A',
    zoneEn: 'Standard Indoor',
    zoneBm: 'Gelanggang Tertutup Biasa',
    zoneZh: '标准室内球场',
  },
  2: {
    short: 'B',
    name: 'Court B',
    zoneEn: 'Standard Indoor',
    zoneBm: 'Gelanggang Tertutup Biasa',
    zoneZh: '标准室内球场',
  },
  3: {
    short: 'C',
    name: 'Court C',
    zoneEn: 'Full Air-Con',
    zoneBm: 'Berhawa Dingin Penuh',
    zoneZh: '全空调球场',
  },
  4: {
    short: 'D',
    name: 'Court D',
    zoneEn: 'VIP Air-Con',
    zoneBm: 'VIP Berhawa Dingin',
    zoneZh: 'VIP 空调球场',
  },
};

const I18N = {
  en: {
    adminPanel: 'Admin Panel',
    adminSub: 'Manage all court bookings',
    home: 'Home',
    bookings: 'Bookings',
    bookingsDesc: 'Approve & manage',
    maintenance: 'Maintenance',
    maintenanceDesc: 'Block court hours',
    analytics: 'Analytics',
    flowMindMap: 'Overview & graphs',
    refresh: 'Refresh',
    activeTab: 'Active tab',
    analyticsTitle: 'Analytics · Overview & Graphs',
    bookingsTitle: 'Bookings Management',
    maintenanceTitle: 'Court Maintenance',
    noBookings: 'No bookings found.',
    hideCancelled: 'Hide Cancelled',
    showCancelled: 'Show Cancelled',
    id: 'ID',
    customer: 'Customer',
    dateSlots: 'Date & Slots',
    amount: 'Amount',
    status: 'Status',
    actions: 'Actions',
    slip: 'Slip',
    confirm: 'Confirm',
    cancel: 'Cancel',
    addBlockTitle: 'Add Maintenance Block',
    addBlockSub: 'Select date, multiple courts, time window, and reason.',
    date: 'Date',
    courtsMulti: 'Courts (Multi-select)',
    all: 'All',
    clear: 'Clear',
    selectOneCourt: 'Please select at least one court.',
    startHour: 'Start Hour',
    endHour: 'End Hour',
    reason: 'Reason',
    reasonPlaceholder: 'e.g. Floor cleaning / AC check',
    saving: 'Saving...',
    addBlockBtn: (count) => `Add Block (${count})`,
    scheduledBlocks: 'Scheduled Blocks',
    scheduledSub: 'Active court maintenance windows',
    noBlocks: 'No maintenance blocks scheduled.',
    delete: 'Delete',
    confirmDeleteTitle: 'Delete this maintenance block?',
    deleting: 'Deleting...',
    yesDelete: 'Yes, Delete',
    totalBookings: 'Total Bookings',
    pending: 'Pending',
    inPipeline: 'in pipeline',
    confirmed: 'Confirmed',
    confirmedRevenue: 'Confirmed Revenue',
    ordersUnit: 'orders',
    monthlyConfirmed: 'Monthly Confirmed',
    mindMapTitle: 'Operations Summary & Break-Even',
    mindMapSub: 'Key order metrics, court usage, and monthly break-even progress',
    monthlyCostLabel: 'Monthly Cost (RM):',
    operationsHub: 'Court Operations',
    monthRev: 'Month Rev',
    breakEven: 'Break-Even',
    branch1Title: '1. Orders',
    pendingReview: 'Pending review',
    pendingValue: 'Pending value',
    branch2Title: '2. Courts & Slots',
    topCourt: 'Top court',
    peakSlots: 'Peak (17:00+)',
    offPeakSlots: 'Off-peak',
    slotsUnit: 'slots',
    branch3Title: '3. Break-Even',
    shortfall: 'Shortfall',
    approxPeakHrs: '≈ Peak hrs (RM30)',
    hrsUnit: 'hrs',
    breakEvenProgress: 'Break-even Progress',
    noConfirmedRev: 'No confirmed revenue yet.',
    graphsSectionTitle: 'Visual Graphs',
    graphsSectionSub: 'Daily revenue trend and court slot distribution',
    dailyTrendGraph: 'Daily Confirmed Revenue',
    dailyTrendSub: 'Confirmed revenue by date',
    courtMixGraph: 'Court Slot Distribution',
    courtMixSub: 'Booked slots per court',
    peakLabel: 'Peak',
    offPeakLabel: 'Off-Peak',
    avgDailyLabel: 'Daily Avg',
    peakDayLabel: 'Best Day',
    shareLabel: 'Share',
    totalSlotsLabel: 'Total Slots',
    hoverHint: 'Hover points or bars for details',
  },

  bm: {
    adminPanel: 'Panel Admin',
    adminSub: 'Urus semua tempahan gelanggang',
    home: 'Utama',
    bookings: 'Tempahan',
    bookingsDesc: 'Lulus & urus',
    maintenance: 'Penyelenggaraan',
    maintenanceDesc: 'Sekat waktu gelanggang',
    analytics: 'Analitik',
    flowMindMap: 'Ringkasan & graf',
    refresh: 'Muat Semula',
    activeTab: 'Tab aktif',
    analyticsTitle: 'Analitik · Ringkasan & Graf',
    bookingsTitle: 'Pengurusan Tempahan',
    maintenanceTitle: 'Penyelenggaraan Gelanggang',
    noBookings: 'Tiada rekod tempahan ditemui.',
    hideCancelled: 'Sembunyi Dibatalkan',
    showCancelled: 'Tunjuk Dibatalkan',
    id: 'ID',
    customer: 'Pelanggan',
    dateSlots: 'Tarikh & Slot',
    amount: 'Jumlah',
    status: 'Status',
    actions: 'Tindakan',
    slip: 'Resit',
    confirm: 'Sahkan',
    cancel: 'Batal',
    addBlockTitle: 'Tambah Sekatan Penyelenggaraan',
    addBlockSub: 'Pilih tarikh, satu atau lebih gelanggang, julat masa, dan sebab.',
    date: 'Tarikh',
    courtsMulti: 'Gelanggang (Pilih Pelbagai)',
    all: 'Semua',
    clear: 'Kosongkan',
    selectOneCourt: 'Sila pilih sekurang-kurangnya satu gelanggang.',
    startHour: 'Jam Mula',
    endHour: 'Jam Tamat',
    reason: 'Sebab',
    reasonPlaceholder: 'cth. Cuci lantai / Semak penghawa dingin',
    saving: 'Menyimpan...',
    addBlockBtn: (count) => `Tambah Sekatan (${count})`,
    scheduledBlocks: 'Sekatan Terjadual',
    scheduledSub: 'Waktu penyelenggaraan gelanggang aktif',
    noBlocks: 'Tiada jadual penyelenggaraan buat masa ini.',
    delete: 'Padam',
    confirmDeleteTitle: 'Padam rekod penyelenggaraan ini?',
    deleting: 'Memadam...',
    yesDelete: 'Ya, Padam',
    totalBookings: 'Jumlah Tempahan',
    pending: 'Menunggu',
    inPipeline: 'dalam proses',
    confirmed: 'Disahkan',
    confirmedRevenue: 'Hasil Disahkan',
    ordersUnit: 'tempahan',
    monthlyConfirmed: 'Disahkan Bulan Ini',
    mindMapTitle: 'Ringkasan Operasi & Pulang Modal',
    mindMapSub: 'Metrik tempahan utama, penggunaan gelanggang & kemajuan pulang modal',
    monthlyCostLabel: 'Kos Bulanan (RM):',
    operationsHub: 'Operasi Gelanggang',
    monthRev: 'Hasil Bulan',
    breakEven: 'Pulang Modal',
    branch1Title: '1. Tempahan',
    pendingReview: 'Menunggu semakan',
    pendingValue: 'Nilai menunggu',
    branch2Title: '2. Gelanggang & Slot',
    topCourt: 'Gelanggang teratas',
    peakSlots: 'Puncak (17:00+)',
    offPeakSlots: 'Luar puncak',
    slotsUnit: 'slot',
    branch3Title: '3. Pulang Modal',
    shortfall: 'Kekurangan',
    approxPeakHrs: '≈ Jam puncak (RM30)',
    hrsUnit: 'jam',
    breakEvenProgress: 'Kemajuan Pulang Modal',
    noConfirmedRev: 'Belum ada hasil yang disahkan.',
    graphsSectionTitle: 'Graf Visual',
    graphsSectionSub: 'Aliran hasil harian & taburan slot gelanggang',
    dailyTrendGraph: 'Hasil Harian Disahkan',
    dailyTrendSub: 'Hasil disahkan mengikut tarikh',
    courtMixGraph: 'Taburan Slot Gelanggang',
    courtMixSub: 'Jumlah slot ditempah setiap gelanggang',
    peakLabel: 'Puncak',
    offPeakLabel: 'Luar Puncak',
    avgDailyLabel: 'Purata Harian',
    peakDayLabel: 'Hari Tertinggi',
    shareLabel: 'Bahagian',
    totalSlotsLabel: 'Jumlah Slot',
    hoverHint: 'Arahkan pada titik atau bar untuk butiran',
  },

  zh: {
    adminPanel: '管理后台',
    adminSub: '管理所有球场预订与运营',
    home: '主页',
    bookings: '预订管理',
    bookingsDesc: '审核与状态更新',
    maintenance: '场地维护',
    maintenanceDesc: '封场与维修时段',
    analytics: '数据分析',
    flowMindMap: '运营概览与图表',
    refresh: '刷新数据',
    activeTab: '当前视图',
    analyticsTitle: '运营分析 · 概览与图表',
    bookingsTitle: '预订订单管理',
    maintenanceTitle: '球场维护管理',
    noBookings: '暂无预订记录。',
    hideCancelled: '隐藏已取消',
    showCancelled: '显示已取消',
    id: '单号',
    customer: '顾客',
    dateSlots: '日期与时段',
    amount: '金额',
    status: '状态',
    actions: '操作',
    slip: '收据',
    confirm: '确认',
    cancel: '取消',
    addBlockTitle: '新增维护时段',
    addBlockSub: '选择日期、一块或多块球场、时间段与原因。',
    date: '日期',
    courtsMulti: '选择球场（可多选）',
    all: '全选',
    clear: '清空',
    selectOneCourt: '请至少选择一块球场。',
    startHour: '开始时间',
    endHour: '结束时间',
    reason: '维护原因',
    reasonPlaceholder: '例如：清洁地垫 / 空调检修',
    saving: '保存中...',
    addBlockBtn: (count) => `添加维护时段 (${count})`,
    scheduledBlocks: '已设置的维护时段',
    scheduledSub: '当前已生效的球场维护排期',
    noBlocks: '目前没有维护时段。',
    delete: '删除',
    confirmDeleteTitle: '确定要删除这条维护记录吗？',
    deleting: '删除中...',
    yesDelete: '确认删除',
    totalBookings: '总预订数',
    pending: '待审核',
    inPipeline: '待核对金额',
    confirmed: '已确认订单',
    confirmedRevenue: '已确认总营收',
    ordersUnit: '单',
    monthlyConfirmed: '当月已确认收入',
    mindMapTitle: '运营摘要与回本进度',
    mindMapSub: '核心订单数据、球场热度与当月回本进度',
    monthlyCostLabel: '月度成本 (RM):',
    operationsHub: '球场运营总览',
    monthRev: '当月营收',
    breakEven: '回本进度',
    branch1Title: '1. 订单概况',
    pendingReview: '待审核订单',
    pendingValue: '待核对金额',
    branch2Title: '2. 球场与时段',
    topCourt: '最热门球场',
    peakSlots: '黄金时段 (17:00+)',
    offPeakSlots: '非黄金时段',
    slotsUnit: '段',
    branch3Title: '3. 回本进度',
    shortfall: '距离回本差额',
    approxPeakHrs: '≈ 黄金时段 (RM30)',
    hrsUnit: '小时',
    breakEvenProgress: '当月回本进度',
    noConfirmedRev: '暂无已确认营收记录。',
    graphsSectionTitle: '数据图表',
    graphsSectionSub: '每日营收走势与各球场预订段数对比',
    dailyTrendGraph: '每日已确认营收',
    dailyTrendSub: '按日期统计的已确认金额',
    courtMixGraph: '球场预订段数分布',
    courtMixSub: 'Court A–D 预订段数对比',
    peakLabel: '黄金时段',
    offPeakLabel: '非黄金时段',
    avgDailyLabel: '日均营收',
    peakDayLabel: '单日最高',
    shareLabel: '占比',
    totalSlotsLabel: '总时段数',
    hoverHint: '悬停数据点或柱体查看详情',
  },
};

const normalizeLang = (raw) => {
  if (!raw) return 'en';
  const lower = String(raw).toLowerCase();
  if (lower === 'bm' || lower === 'ms' || lower.startsWith('ms-')) return 'bm';
  if (lower === 'zh' || lower === 'cn' || lower.startsWith('zh-')) return 'zh';
  return 'en';
};

const getCourtZoneLabel = (meta, lang) => {
  if (!meta) return '';
  if (lang === 'bm') return meta.zoneBm;
  if (lang === 'zh') return meta.zoneZh;
  return meta.zoneEn;
};

const formatHourLabel = (h) => {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${ampm}`;
};

function DailyRevenueChartCard({ dailyEntries = [], confirmedRevenue = 0, t }) {
  const [hoveredDate, setHoveredDate] = useState(null);

  const entries = dailyEntries || [];
  const totalRev = Number(confirmedRevenue || 0);
  const dayCount = entries.length;
  const maxVal = Math.max(...entries.map(([, v]) => Number(v || 0)), 1);
  const bestEntry =
    dayCount > 0
      ? entries.reduce((best, cur) =>
          Number(cur[1] || 0) > Number(best[1] || 0) ? cur : best
        )
      : null;
  const avgVal = dayCount > 0 ? Math.round(totalRev / dayCount) : 0;

  const w = 460;
  const h = 185;
  const padX = 40;
  const padTop = 24;
  const padBottom = 30;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBottom;

  const pts = entries.map(([d, v], idx) => {
    const val = Number(v || 0);
    const x =
      dayCount === 1 ? padX + plotW / 2 : padX + (idx / (dayCount - 1)) * plotW;
    const y = padTop + plotH - (val / maxVal) * plotH;
    const sharePct = totalRev > 0 ? Math.round((val / totalRev) * 100) : 0;
    return { date: d, val, x, y, sharePct };
  });

  const activePt =
    pts.find((p) => p.date === hoveredDate) ||
    (pts.length > 0 ? pts[pts.length - 1] : null);

  const linePath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const areaPath =
    dayCount === 1
      ? `M ${pts[0].x - 28} ${padTop + plotH} L ${pts[0].x - 28} ${pts[0].y} L ${pts[0].x + 28} ${pts[0].y} L ${pts[0].x + 28} ${padTop + plotH} Z`
      : `${linePath} L ${pts[pts.length - 1].x} ${padTop + plotH} L ${pts[0].x} ${padTop + plotH} Z`;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50/70 to-white p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="text-sm font-black text-slate-900">{t.dailyTrendGraph}</h5>
          <p className="text-[11px] text-slate-500 mt-0.5">{t.dailyTrendSub}</p>
        </div>
        <span className="text-xs font-black text-[#2563EB] bg-blue-50 border border-blue-200 px-3 py-1 rounded-full whitespace-nowrap">
          RM {totalRev}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="bg-white rounded-xl border border-slate-200/80 px-3 py-2">
          <p className="text-[10px] font-bold text-slate-400">{t.avgDailyLabel}</p>
          <p className="font-black text-slate-800 mt-0.5">RM {avgVal}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 px-3 py-2">
          <p className="text-[10px] font-bold text-slate-400">{t.peakDayLabel}</p>
          <p className="font-black text-emerald-700 mt-0.5 truncate">
            {bestEntry ? `${bestEntry[0].slice(5)} · RM${bestEntry[1]}` : '-'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 px-3 py-2">
          <p className="text-[10px] font-bold text-slate-400">
            {activePt ? activePt.date : t.shareLabel}
          </p>
          <p className="font-black text-[#2563EB] mt-0.5 truncate">
            {activePt ? `RM ${activePt.val} (${activePt.sharePct}%)` : '-'}
          </p>
        </div>
      </div>

      {dayCount === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs font-semibold text-slate-400">
          {t.noConfirmedRev}
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-48 overflow-visible select-none"
          role="img"
          aria-label={t.dailyTrendGraph}
        >
          <defs>
            <linearGradient id="revAreaGradDetail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const gy = padTop + plotH * (1 - ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  y1={gy}
                  x2={w - padX}
                  y2={gy}
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padX - 8}
                  y={gy + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[9.5px] font-bold"
                >
                  RM {Math.round(maxVal * ratio)}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#revAreaGradDetail)" />
          {dayCount > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {pts.map((p) => {
            const isSelected = activePt && activePt.date === p.date;
            return (
              <g
                key={p.date}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredDate(p.date)}
                onClick={() => setHoveredDate(p.date)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 10 : 0}
                  fill="#2563EB"
                  fillOpacity="0.14"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5.5 : 4.2}
                  fill={isSelected ? '#1D4ED8' : '#2563EB'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={p.y - 10}
                  textAnchor="middle"
                  className="fill-slate-900 text-[10px] font-black"
                >
                  RM {p.val}
                </text>
                <text
                  x={p.x}
                  y={h - 6}
                  textAnchor="middle"
                  className={`text-[9.5px] ${
                    isSelected ? 'fill-[#2563EB] font-black' : 'fill-slate-500 font-bold'
                  }`}
                >
                  {p.date.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

function CourtMixChartCard({
  courtSlotCount = {},
  peakSlots = 0,
  offPeakSlots = 0,
  currentLang = 'en',
  t,
}) {
  const [hoveredCourtId, setHoveredCourtId] = useState(null);

  const courtColors = {
    1: '#2563EB',
    2: '#0EA5E9',
    3: '#10B981',
    4: '#6366F1',
  };

  const items = [1, 2, 3, 4].map((cId) => {
    const val = Number(courtSlotCount?.[cId] || 0);
    const meta = COURT_META[cId];
    return {
      id: cId,
      label: meta?.name || `Court ${cId}`,
      zone: getCourtZoneLabel(meta, currentLang),
      val,
      color: courtColors[cId] || '#2563EB',
    };
  });

  const totalSlots = items.reduce((sum, i) => sum + i.val, 0);
  const maxSlots = Math.max(...items.map((i) => i.val), 1);
  const peakVal = Number(peakSlots || 0);
  const offPeakVal = Number(offPeakSlots || 0);
  const slotSum = peakVal + offPeakVal;
  const peakPct = slotSum > 0 ? Math.round((peakVal / slotSum) * 100) : 0;

  const activeCourt =
    items.find((i) => i.id === hoveredCourtId) ||
    items.reduce((top, cur) => (cur.val > top.val ? cur : top), items[0]);

  const w = 460;
  const h = 185;
  const padX = 28;
  const padTop = 24;
  const padBottom = 30;
  const plotW = w - padX * 2;
  const plotH = h - padTop - padBottom;
  const barW = Math.min(56, (plotW / items.length) * 0.5);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50/70 to-white p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <h5 className="text-sm font-black text-slate-900">{t.courtMixGraph}</h5>
          <p className="text-[11px] text-slate-500 mt-0.5">{t.courtMixSub}</p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold flex-wrap">
          <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            {t.peakLabel}: {peakVal}
          </span>
          <span className="inline-flex items-center gap-1 text-blue-800 bg-blue-100/80 px-2.5 py-0.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
            {t.offPeakLabel}: {offPeakVal}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 px-3 py-2.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold gap-2">
          <span className="text-slate-600 whitespace-nowrap">
            {t.totalSlotsLabel}:{' '}
            <strong className="text-slate-900">
              {totalSlots} {t.slotsUnit}
            </strong>
          </span>
          {activeCourt && (
            <span className="text-[#2563EB] font-extrabold truncate">
              {activeCourt.label} ({activeCourt.zone}) · {activeCourt.val} {t.slotsUnit}
              {totalSlots > 0
                ? ` · ${Math.round((activeCourt.val / totalSlots) * 100)}% ${t.shareLabel}`
                : ''}
            </span>
          )}
        </div>
        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${peakPct}%` }}
            title={`${t.peakLabel}: ${peakPct}%`}
          />
          <div
            className="h-full bg-[#2563EB] transition-all duration-300"
            style={{ width: `${100 - peakPct}%` }}
            title={`${t.offPeakLabel}: ${100 - peakPct}%`}
          />
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-48 overflow-visible select-none"
        role="img"
        aria-label={t.courtMixGraph}
      >
        {[0, 0.5, 1].map((ratio) => {
          const gy = padTop + plotH * (1 - ratio);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={gy}
              x2={w - padX}
              y2={gy}
              stroke="#E2E8F0"
              strokeDasharray="4 4"
            />
          );
        })}

        {items.map((it, idx) => {
          const cx = padX + ((idx + 0.5) / items.length) * plotW;
          const bh = Math.max(6, (it.val / maxSlots) * plotH);
          const by = padTop + plotH - bh;
          const isSelected = activeCourt && activeCourt.id === it.id;
          const share = totalSlots > 0 ? Math.round((it.val / totalSlots) * 100) : 0;

          return (
            <g
              key={it.id}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredCourtId(it.id)}
              onClick={() => setHoveredCourtId(it.id)}
            >
              <rect
                x={cx - barW / 2}
                y={by}
                width={barW}
                height={bh}
                rx="9"
                fill={it.color}
                opacity={isSelected ? 1 : 0.88}
              />
              <text
                x={cx}
                y={by - 7}
                textAnchor="middle"
                className="fill-slate-900 text-[10px] font-black"
              >
                {it.val} {t.slotsUnit} ({share}%)
              </text>
              <text
                x={cx}
                y={h - 6}
                textAnchor="middle"
                className={`text-[10px] ${
                  isSelected ? 'fill-slate-950 font-black' : 'fill-slate-600 font-bold'
                }`}
              >
                {it.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminPage({ onBack, lang: propLang = 'en' }) {
  const [currentLang, setCurrentLang] = useState(() => normalizeLang(propLang));

  useEffect(() => {
    setCurrentLang(normalizeLang(propLang));
  }, [propLang]);

  const t = I18N[currentLang] || I18N.en;

  const [activeTab, setActiveTab] = useState('maintenance'); // 'bookings' | 'maintenance' | 'analytics'
  const [bookings, setBookings] = useState([]);
  const [hideCancelled, setHideCancelled] = useState(true);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthlyCost, setMonthlyCost] = useState(() => {
    const saved = localStorage.getItem('admin_monthly_cost');
    return saved ? Number(saved) : 480;
  });

  // 维护时段表单（支持球场多选）
  const [blockDate, setBlockDate] = useState(() => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
  });
  const [blockCourtIds, setBlockCourtIds] = useState([1, 2]);
  const [blockStartHour, setBlockStartHour] = useState(8);
  const [blockEndHour, setBlockEndHour] = useState(9);
  const [blockReason, setBlockReason] = useState('');
  const [submittingBlock, setSubmittingBlock] = useState(false);

  // 删除前确认弹窗状态
  const [pendingDeleteBlock, setPendingDeleteBlock] = useState(null);
  const [deletingBlock, setDeletingBlock] = useState(false);

  useEffect(() => {
    localStorage.setItem('admin_monthly_cost', String(monthlyCost));
  }, [monthlyCost]);

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: bookingsData, error: bErr }, { data: blocksData, error: blkErr }] =
        await Promise.all([
          supabase.from('bookings').select('*').order('created_at', { ascending: false }),
          supabase.from('court_blocks').select('*').order('block_date', { ascending: true }),
        ]);

      if (bErr) console.error('Fetch bookings error:', bErr);
      if (blkErr) console.error('Fetch blocks error:', blkErr);

      setBookings(bookingsData || []);
      setBlocks(blocksData || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const handleStatusChange = async (bookingId, nextStatus) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: nextStatus })
      .eq('id', bookingId);

    if (!error) {
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? { ...item, status: nextStatus } : item))
      );
    }
  };

  const visibleBookings = useMemo(() => {
    if (!hideCancelled) return bookings;
    return bookings.filter((b) => b.status !== 'cancelled');
  }, [bookings, hideCancelled]);

  const cancelledCountTotal = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled').length,
    [bookings]
  );

  const toggleBlockCourt = (courtId) => {
    setBlockCourtIds((prev) =>
      prev.includes(courtId) ? prev.filter((id) => id !== courtId) : [...prev, courtId]
    );
  };

  const handleAddBlock = async (e) => {
    e.preventDefault();
    if (blockCourtIds.length === 0 || blockEndHour <= blockStartHour) return;
    setSubmittingBlock(true);
    try {
      const rowsToInsert = blockCourtIds.map((cId) => ({
        block_date: blockDate,
        court_id: Number(cId),
        start_hour: Number(blockStartHour),
        end_hour: Number(blockEndHour),
        reason: blockReason.trim() || 'Court Maintenance',
      }));

      const { data, error } = await supabase
        .from('court_blocks')
        .insert(rowsToInsert)
        .select();

      if (!error && data) {
        setBlocks((prev) => [...prev, ...data]);
        setBlockReason('');
      }
    } finally {
      setSubmittingBlock(false);
    }
  };

  const handleConfirmDeleteBlock = async () => {
    if (!pendingDeleteBlock) return;
    setDeletingBlock(true);
    try {
      const { error } = await supabase
        .from('court_blocks')
        .delete()
        .eq('id', pendingDeleteBlock.id);

      if (!error) {
        setBlocks((prev) => prev.filter((b) => b.id !== pendingDeleteBlock.id));
        setPendingDeleteBlock(null);
      }
    } finally {
      setDeletingBlock(false);
    }
  };

  const analytics = useMemo(() => {
    const totalCount = bookings.length;
    const pendingList = bookings.filter((b) => b.status === 'pending');
    const confirmedList = bookings.filter((b) =>
      ['confirmed', 'completed'].includes(b.status)
    );
    const cancelledList = bookings.filter((b) => b.status === 'cancelled');

    const confirmedRevenue = confirmedList.reduce(
      (sum, b) => sum + Number(b.total_price || 0),
      0
    );
    const pendingPipelineValue = pendingList.reduce(
      (sum, b) => sum + Number(b.total_price || 0),
      0
    );

    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthConfirmedList = confirmedList.filter((b) =>
      (b.booking_date || '').startsWith(currentMonthPrefix)
    );
    const monthConfirmedRevenue = monthConfirmedList.reduce(
      (sum, b) => sum + Number(b.total_price || 0),
      0
    );

    const netBalance = monthConfirmedRevenue - Number(monthlyCost || 0);
    const shortfall = Math.max(0, Number(monthlyCost || 0) - monthConfirmedRevenue);
    const breakEvenPct =
      Number(monthlyCost) > 0
        ? Math.min(100, Math.round((monthConfirmedRevenue / Number(monthlyCost)) * 100))
        : 100;

    const courtSlotCount = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let peakSlots = 0;
    let offPeakSlots = 0;

    [...confirmedList, ...pendingList].forEach((b) => {
      const slotsArr = b.slots || [];
      slotsArr.forEach((slotStr) => {
        const [cIdRaw, hRaw] = slotStr.split('-');
        const cId = parseInt(cIdRaw, 10);
        const h = parseInt(hRaw, 10);
        if (courtSlotCount[cId] !== undefined) {
          courtSlotCount[cId] += 1;
        }
        if (h >= 17) peakSlots += 1;
        else offPeakSlots += 1;
      });
    });

    const topCourtId =
      Object.entries(courtSlotCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '1';

    const dailyMap = {};
    confirmedList.forEach((b) => {
      const d = b.booking_date || 'Unknown';
      dailyMap[d] = (dailyMap[d] || 0) + Number(b.total_price || 0);
    });
    const dailyEntries = Object.entries(dailyMap).sort((a, b) => a[0].localeCompare(b[0]));

    return {
      monthLabel: currentMonthPrefix,
      totalCount,
      pendingCount: pendingList.length,
      confirmedCount: confirmedList.length,
      cancelledCount: cancelledList.length,
      confirmedRevenue,
      pendingPipelineValue,
      monthConfirmedRevenue,
      netBalance,
      shortfall,
      breakEvenPct,
      courtSlotCount,
      topCourtId: Number(topCourtId),
      peakSlots,
      offPeakSlots,
      dailyEntries,
    };
  }, [bookings, monthlyCost]);

  const navItems = [
    {
      id: 'bookings',
      label: t.bookings,
      desc: t.bookingsDesc,
      icon: Calendar,
      badge: analytics.pendingCount,
    },
    {
      id: 'maintenance',
      label: t.maintenance,
      desc: t.maintenanceDesc,
      icon: Wrench,
      badge: blocks.length,
    },
    {
      id: 'analytics',
      label: t.analytics,
      desc: t.flowMindMap,
      icon: BarChart3,
      badge: null,
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 pb-12">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] min-h-[740px]">
        {/* 左侧边栏 */}
        <aside className="bg-slate-50/90 border-b lg:border-b-0 lg:border-r-2 border-slate-200 flex flex-col justify-between">
          <div>
            <div className="p-5 border-b-2 border-slate-200 bg-white">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">
                    {t.adminPanel}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">{t.adminSub}</p>
                </div>
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer"
                  >
                    {t.home}
                  </button>
                )}
              </div>
            </div>

            <nav className="divide-y-2 divide-slate-200/80" aria-label="Admin sections">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative w-full text-left px-5 py-4 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50/90 text-slate-950 font-black shadow-inner'
                        : 'bg-white/60 hover:bg-white text-slate-600 font-bold'
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-1.5 transition-all ${
                        isActive ? 'bg-emerald-600' : 'bg-transparent'
                      }`}
                    />

                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border flex-shrink-0 transition ${
                          isActive
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm truncate">{item.label}</p>
                        <p
                          className={`text-[11px] truncate ${
                            isActive
                              ? 'text-emerald-800 font-semibold'
                              : 'text-slate-400 font-medium'
                          }`}
                        >
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    {item.badge !== null && item.badge > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-black flex-shrink-0 ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t-2 border-slate-200 bg-slate-100/70 text-[11px] text-slate-500 font-medium">
            {t.activeTab}: {navItems.find((n) => n.id === activeTab)?.label || ''}
          </div>
        </aside>

        {/* 右侧主内容区 */}
        <section className="p-5 sm:p-7 bg-slate-50/40 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-slate-200">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                {activeTab.toUpperCase()} · {currentLang.toUpperCase()}
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-1">
                {activeTab === 'analytics'
                  ? t.analyticsTitle
                  : activeTab === 'bookings'
                  ? t.bookingsTitle
                  : t.maintenanceTitle}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              {activeTab === 'bookings' && cancelledCountTotal > 0 && (
                <button
                  type="button"
                  onClick={() => setHideCancelled((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer transition"
                >
                  {hideCancelled ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span>
                        {t.showCancelled} ({cancelledCountTotal})
                      </span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                      <span>{t.hideCancelled}</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={fetchAdminData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer transition"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>{t.refresh}</span>
              </button>
            </div>
          </div>

          {/* TAB 1: BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              {loading ? (
                <div className="p-10 text-center text-sm font-bold text-slate-400">Loading...</div>
              ) : visibleBookings.length === 0 ? (
                <div className="p-10 text-center text-sm font-bold text-slate-400">{t.noBookings}</div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200 bg-slate-50 text-xs font-black uppercase text-slate-500">
                      <th className="py-3.5 px-4">{t.id}</th>
                      <th className="py-3.5 px-4">{t.customer}</th>
                      <th className="py-3.5 px-4">{t.dateSlots}</th>
                      <th className="py-3.5 px-4">{t.amount}</th>
                      <th className="py-3.5 px-4">{t.status}</th>
                      <th className="py-3.5 px-4">{t.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                          {b.booking_id}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800">{b.user_name || b.user_email}</p>
                          <p className="text-xs text-slate-400">{b.phone || b.user_email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-700">{b.booking_date}</p>
                          <p className="text-xs text-slate-500">{(b.slots || []).join(', ')}</p>
                        </td>
                        <td className="py-3.5 px-4 font-black text-[#2563EB] whitespace-nowrap">
                          RM {b.total_price}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-md text-xs font-black uppercase ${
                              b.status === 'confirmed' || b.status === 'completed'
                                ? 'bg-emerald-100 text-emerald-700'
                                : b.status === 'pending'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {b.receipt_url && (
                              <a
                                href={b.receipt_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#2563EB] text-xs font-bold border border-blue-200 hover:bg-blue-100"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                {t.slip}
                              </a>
                            )}
                            {b.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(b.id, 'confirmed')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {t.confirm}
                              </button>
                            )}
                            {b.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(b.id, 'cancelled')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold border border-rose-200 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                {t.cancel}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 2: MAINTENANCE */}
          {activeTab === 'maintenance' && (
            <div className="grid grid-cols-1 xl:grid-cols-[460px_minmax(0,1fr)] gap-6 items-start">
              <form
                onSubmit={handleAddBlock}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-md overflow-hidden"
              >
                <div className="px-6 py-5 bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-emerald-50/70 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-lg leading-tight">
                        {t.addBlockTitle}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">{t.addBlockSub}</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2">
                      {t.date}
                    </label>
                    <input
                      type="date"
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      required
                      className="w-full border-2 border-slate-200 focus:border-[#2563EB] focus:bg-blue-50/20 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 outline-none transition"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                        {t.courtsMulti}
                      </label>
                      <div className="flex items-center gap-2 text-xs font-extrabold">
                        <button
                          type="button"
                          onClick={() => setBlockCourtIds([1, 2, 3, 4])}
                          className="text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          {t.all}
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setBlockCourtIds([])}
                          className="text-slate-500 hover:text-slate-700 hover:underline cursor-pointer"
                        >
                          {t.clear}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(COURT_META).map(([idStr, meta]) => {
                        const cId = Number(idStr);
                        const checked = blockCourtIds.includes(cId);
                        return (
                          <button
                            key={cId}
                            type="button"
                            onClick={() => toggleBlockCourt(cId)}
                            className={`flex items-start justify-between gap-2 p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                              checked
                                ? 'border-[#2563EB] bg-blue-50/90 text-slate-900 shadow-xs ring-2 ring-blue-500/15'
                                : 'border-slate-200/90 bg-slate-50/60 text-slate-600 hover:border-slate-300 hover:bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-black truncate">{meta.name}</p>
                              <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                                {getCourtZoneLabel(meta, currentLang)}
                              </p>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5 transition ${
                                checked
                                  ? 'bg-[#2563EB] text-white shadow-2xs'
                                  : 'border-2 border-slate-300 bg-white text-transparent'
                              }`}
                            >
                              ✓
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {blockCourtIds.length === 0 && (
                      <p className="text-xs text-rose-600 font-bold mt-2 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{t.selectOneCourt}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2">
                        {t.startHour}
                      </label>
                      <select
                        value={blockStartHour}
                        onChange={(e) => setBlockStartHour(Number(e.target.value))}
                        className="w-full border-2 border-slate-200 focus:border-[#2563EB] rounded-2xl px-3.5 py-3 text-sm font-bold text-slate-800 bg-white outline-none transition"
                      >
                        {Array.from({ length: 15 }, (_, i) => i + 8).map((h) => (
                          <option key={h} value={h}>
                            {formatHourLabel(h)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2">
                        {t.endHour}
                      </label>
                      <select
                        value={blockEndHour}
                        onChange={(e) => setBlockEndHour(Number(e.target.value))}
                        className="w-full border-2 border-slate-200 focus:border-[#2563EB] rounded-2xl px-3.5 py-3 text-sm font-bold text-slate-800 bg-white outline-none transition"
                      >
                        {Array.from({ length: 15 }, (_, i) => i + 9).map((h) => (
                          <option key={h} value={h}>
                            {formatHourLabel(h)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-2">
                      {t.reason}
                    </label>
                    <input
                      type="text"
                      placeholder={t.reasonPlaceholder}
                      value={blockReason}
                      onChange={(e) => setBlockReason(e.target.value)}
                      className="w-full border-2 border-slate-200 focus:border-[#2563EB] focus:bg-blue-50/20 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 outline-none transition"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingBlock || blockCourtIds.length === 0}
                    className="w-full py-3.5 bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white rounded-2xl text-sm font-black shadow-md shadow-blue-600/20 cursor-pointer transition disabled:opacity-50 disabled:shadow-none"
                  >
                    {submittingBlock ? t.saving : t.addBlockBtn(blockCourtIds.length)}
                  </button>
                </div>
              </form>

              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                      <CalendarRange className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-lg leading-tight">
                        {t.scheduledBlocks} ({blocks.length})
                      </h4>
                      <p className="text-xs text-slate-500 font-medium">{t.scheduledSub}</p>
                    </div>
                  </div>
                </div>

                {blocks.length === 0 ? (
                  <p className="text-sm text-slate-400 py-12 text-center font-semibold">
                    {t.noBlocks}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {blocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-amber-50/80 to-orange-50/50 border border-amber-200/90 hover:border-amber-300 transition"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-white border border-amber-200 text-xs font-black text-slate-800">
                              {blk.block_date}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-black">
                              {COURT_META[blk.court_id]?.name || `Court ${blk.court_id}`}
                            </span>
                            <span className="text-xs font-extrabold text-slate-700">
                              {formatHourLabel(blk.start_hour)} – {formatHourLabel(blk.end_hour)}
                            </span>
                          </div>
                          <p className="text-xs text-orange-800 font-semibold pl-0.5">
                            {blk.reason}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setPendingDeleteBlock(blk)}
                          className="p-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 shadow-2xs cursor-pointer transition flex-shrink-0"
                          title={t.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-5">
              {/* 顶部 4 项核心指标 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs relative overflow-hidden">
                  <span className="absolute inset-x-0 top-0 h-1 bg-[#2563EB]" />
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                        {t.totalBookings}
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">{analytics.totalCount}</p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-[#2563EB]">
                      <Calendar className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs relative overflow-hidden">
                  <span className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                        {t.pending}
                      </p>
                      <p className="text-3xl font-black text-amber-600 mt-2">{analytics.pendingCount}</p>
                      <p className="text-[11px] text-slate-500 font-semibold mt-1">
                        RM {analytics.pendingPipelineValue} {t.inPipeline}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs relative overflow-hidden">
                  <span className="absolute inset-x-0 top-0 h-1 bg-emerald-500" />
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                        {t.confirmed}
                      </p>
                      <p className="text-3xl font-black text-emerald-600 mt-2">
                        {analytics.confirmedCount}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs relative overflow-hidden">
                  <span className="absolute inset-x-0 top-0 h-1 bg-violet-500" />
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                        {t.confirmedRevenue}
                      </p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        RM {analytics.confirmedRevenue}
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-violet-50 border border-violet-200/80 flex items-center justify-center text-violet-600">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 精简运营摘要 + 回本进度 */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                      <Network className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-black text-slate-900">{t.mindMapTitle}</h4>
                      <p className="text-xs text-slate-500">{t.mindMapSub}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-1.5">
                    <span className="text-xs font-bold text-slate-600">{t.monthlyCostLabel}</span>
                    <input
                      type="number"
                      min="0"
                      value={monthlyCost}
                      onChange={(e) => setMonthlyCost(Math.max(0, Number(e.target.value)))}
                      className="w-20 bg-white border border-slate-300 rounded-xl px-2.5 py-1 text-xs font-black text-slate-800 text-right outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-5 items-center">
                  <div className="p-5 rounded-3xl bg-gradient-to-br from-[#2563EB] to-indigo-700 text-white shadow-md shadow-blue-600/15">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-100">
                      {analytics.monthLabel}
                    </span>
                    <h5 className="text-lg font-black mt-1 leading-snug">{t.operationsHub}</h5>
                    <div className="mt-4 pt-3 border-t border-white/20 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-blue-100">{t.monthRev}</span>
                        <span className="font-black text-[#A3E635]">
                          RM {analytics.monthConfirmedRevenue}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-100">{t.breakEven}</span>
                        <span className="font-black">{analytics.breakEvenPct}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-4 space-y-2 text-xs">
                      <h6 className="font-black text-slate-900">{t.branch1Title}</h6>
                      <div className="bg-white rounded-xl p-2.5 border border-amber-100 flex justify-between">
                        <span className="text-slate-600">{t.pendingReview}</span>
                        <strong className="text-amber-700">
                          {analytics.pendingCount} {t.ordersUnit}
                        </strong>
                      </div>
                      <div className="bg-white rounded-xl p-2.5 border border-amber-100 flex justify-between">
                        <span className="text-slate-600">{t.pendingValue}</span>
                        <strong className="text-slate-900">RM {analytics.pendingPipelineValue}</strong>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-blue-200/90 bg-blue-50/40 p-4 space-y-2 text-xs">
                      <h6 className="font-black text-slate-900">{t.branch2Title}</h6>
                      <div className="bg-white rounded-xl p-2.5 border border-blue-100 flex justify-between">
                        <span className="text-slate-600">{t.topCourt}</span>
                        <strong className="text-[#2563EB]">
                          {COURT_META[analytics.topCourtId]?.name}
                        </strong>
                      </div>
                      <div className="bg-white rounded-xl p-2.5 border border-blue-100 flex justify-between">
                        <span className="text-slate-600">
                          {t.peakSlots} / {t.offPeakSlots}
                        </span>
                        <strong className="text-slate-900">
                          {analytics.peakSlots} / {analytics.offPeakSlots} {t.slotsUnit}
                        </strong>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/40 p-4 space-y-2 text-xs">
                      <h6 className="font-black text-slate-900">{t.branch3Title}</h6>
                      <div className="bg-white rounded-xl p-2.5 border border-emerald-100 flex justify-between">
                        <span className="text-slate-600">{t.shortfall}</span>
                        <strong
                          className={
                            analytics.shortfall > 0 ? 'text-rose-600' : 'text-emerald-700'
                          }
                        >
                          RM {analytics.shortfall}
                        </strong>
                      </div>
                      <div className="bg-white rounded-xl p-2.5 border border-emerald-100 flex justify-between">
                        <span className="text-slate-600">{t.approxPeakHrs}</span>
                        <strong className="text-slate-900">
                          {Math.ceil(analytics.shortfall / 30)} {t.hrsUnit}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-extrabold mb-1.5">
                    <span className="text-slate-700">
                      {t.breakEvenProgress} ({analytics.monthLabel})
                    </span>
                    <span className="text-[#2563EB]">{analytics.breakEvenPct}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-[#2563EB] to-emerald-500 transition-all duration-500"
                      style={{ width: `${analytics.breakEvenPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 数据图表（每日营收趋势图 + 球场预订段数柱状图） */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-base font-black text-slate-900">{t.graphsSectionTitle}</h4>
                      <p className="text-xs text-slate-500">{t.graphsSectionSub}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 bg-slate-50 border border-slate-200/80 px-3 py-1 rounded-full">
                    {t.hoverHint}
                  </span>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <DailyRevenueChartCard
                    dailyEntries={analytics.dailyEntries}
                    confirmedRevenue={analytics.confirmedRevenue}
                    t={t}
                  />
                  <CourtMixChartCard
                    courtSlotCount={analytics.courtSlotCount}
                    peakSlots={analytics.peakSlots}
                    offPeakSlots={analytics.offPeakSlots}
                    currentLang={currentLang}
                    t={t}
                  />
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 删除维护时段确认弹窗 */}
      {pendingDeleteBlock && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-[120]">
          <div className="bg-white rounded-3xl shadow-2xl border border-rose-100 p-6 max-w-sm w-full text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-black text-slate-900">{t.confirmDeleteTitle}</h4>
            <p className="text-xs text-slate-600 font-semibold mt-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              {pendingDeleteBlock.block_date} ·{' '}
              {COURT_META[pendingDeleteBlock.court_id]?.name || `Court ${pendingDeleteBlock.court_id}`}{' '}
              ({formatHourLabel(pendingDeleteBlock.start_hour)} -{' '}
              {formatHourLabel(pendingDeleteBlock.end_hour)})
              <br />
              <span className="text-slate-400">{pendingDeleteBlock.reason}</span>
            </p>

            <div className="flex gap-3 mt-5">
              <button
                type="button"
                onClick={() => setPendingDeleteBlock(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={deletingBlock}
                onClick={handleConfirmDeleteBlock}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                {deletingBlock ? t.deleting : t.yesDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}