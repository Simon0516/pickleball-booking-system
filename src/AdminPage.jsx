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
  Search,
  Download,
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
    zoneEn: 'Well-Ventilated', // 已修正
    zoneBm: 'Pengudaraan Baik', // 已修正
    zoneZh: '通风良好', // 已修正
  },
  4: {
    short: 'D',
    name: 'Court D',
    zoneEn: 'Well-Ventilated', // 已修正
    zoneBm: 'Pengudaraan Baik', // 已修正
    zoneZh: '通风良好', // 已修正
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
    hoverHint: 'Hover or click points & bars to inspect details',
    searchPlaceholder: 'Search ID, Name or Phone...',
    exportCsv: 'Export CSV',
    confirmStatusTitle: 'Are you sure?',
    confirmStatusDesc: (status, id) => `Do you want to change booking ${id} to ${status.toUpperCase()}?`,
    yesConfirm: 'Yes, proceed',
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
    hoverHint: 'Arah atau klik titik & bar untuk lihat butiran',
    searchPlaceholder: 'Cari ID, Nama atau Telefon...',
    exportCsv: 'Eksport CSV',
    confirmStatusTitle: 'Adakah anda pasti?',
    confirmStatusDesc: (status, id) => `Tukar tempahan ${id} kepada ${status.toUpperCase()}?`,
    yesConfirm: 'Ya, teruskan',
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
    hoverHint: '悬停或点击数据点与柱体查看详情',
    searchPlaceholder: '搜索单号、姓名或电话...',
    exportCsv: '导出 CSV',
    confirmStatusTitle: '确定执行此操作吗？',
    confirmStatusDesc: (status, id) => `您确定要将订单 ${id} 的状态改为 ${status.toUpperCase()} 吗？`,
    yesConfirm: '确定执行',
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

  const totalRev = Number(confirmedRevenue || 0);

  const seriesEntries = useMemo(() => {
    const rawMap = new Map((dailyEntries || []).map(([d, v]) => [d, Number(v || 0)]));
    const validDates = Array.from(rawMap.keys())
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();

    if (validDates.length === 0) {
      return (dailyEntries || []).map(([d, v]) => [d, Number(v || 0)]);
    }

    const start = new Date(`${validDates[0]}T00:00:00`);
    const end = new Date(`${validDates[validDates.length - 1]}T00:00:00`);

    const minDays = 5;
    const diffDays = Math.max(
      1,
      Math.round((end.getTime() - start.getTime()) / 86400000) + 1
    );
    const totalDays = Math.max(diffDays, minDays);

    const list = [];
    for (let i = 0; i < totalDays; i += 1) {
      const cur = new Date(start.getTime() + i * 86400000);
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, '0');
      const day = String(cur.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      list.push([key, rawMap.get(key) || 0]);
    }
    return list;
  }, [dailyEntries]);

  const dayCount = seriesEntries.length;
  const rawMax = Math.max(...seriesEntries.map(([, v]) => Number(v || 0)), 1);
  const maxVal = Math.ceil((rawMax * 1.2) / 10) * 10 || 10;

  const w = 480;
  const h = 190;
  const padLeft = 50;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 30;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - padBottom;

  const pts = seriesEntries.map(([d, v], idx) => {
    const val = Number(v || 0);
    const x =
      dayCount === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (dayCount - 1)) * plotW;
    const y = padTop + plotH - (val / maxVal) * plotH;
    const sharePct = totalRev > 0 ? Math.round((val / totalRev) * 100) : 0;
    return { date: d, val, x, y, sharePct };
  });

  const activePt = hoveredDate ? pts.find((p) => p.date === hoveredDate) : null;

  const linePath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h5 className="text-sm font-bold text-slate-900">{t.dailyTrendGraph}</h5>
          <p className="text-[11px] text-slate-500">{t.dailyTrendSub}</p>
        </div>
        <span className="text-xs font-bold text-slate-700 tabular-nums">
          RM {totalRev}
        </span>
      </div>

      {dayCount === 0 ? (
        <div className="h-48 flex items-center justify-center text-xs text-slate-400">
          {t.noConfirmedRev}
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-48 block select-none"
            preserveAspectRatio="none"
            role="img"
            aria-label={t.dailyTrendGraph}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const gy = padTop + plotH * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={padLeft}
                  y1={gy}
                  x2={w - padRight}
                  y2={gy}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={padTop + plotH}
              stroke="#64748B"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={padLeft}
              y1={padTop + plotH}
              x2={w - padRight}
              y2={padTop + plotH}
              stroke="#64748B"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />

            {dayCount > 1 && (
              <path
                d={linePath}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          <div className="pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between pt-4 pb-7 pr-1.5 text-[10px] text-slate-500 tabular-nums">
            <span>RM {maxVal}</span>
            <span>RM {Math.round(maxVal * 0.5)}</span>
            <span>RM 0</span>
          </div>

          <div className="relative -mt-48 h-48 w-full">
            {pts.map((p) => {
              const leftPct = (p.x / w) * 100;
              const topPct = (p.y / h) * 100;
              const isHovered = activePt && activePt.date === p.date;

              return (
                <div
                  key={p.date}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3"
                >
                  {isHovered && (
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-semibold whitespace-nowrap shadow-sm z-20">
                      {p.date} · RM {p.val} ({p.sharePct}%)
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredDate(p.date)}
                    onMouseLeave={() => setHoveredDate(null)}
                    onClick={() =>
                      setHoveredDate((prev) => (prev === p.date ? null : p.date))
                    }
                    className={`block w-3 h-3 rounded-full transition-transform duration-150 cursor-pointer focus:outline-none ${
                      p.val > 0
                        ? 'bg-[#0284C7] hover:scale-125'
                        : 'bg-slate-400 hover:scale-125'
                    }`}
                    title={`${p.date}: RM ${p.val}`}
                  />
                  <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 text-[10px] text-slate-600 tabular-nums whitespace-nowrap">
                    {p.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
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

  const barColors = {
    1: 'bg-[#2563EB] border-[#1D4ED8]',
    2: 'bg-[#E11D48] border-[#BE123C]',
    3: 'bg-[#EA580C] border-[#C2410C]',
    4: 'bg-[#16A34A] border-[#15803D]',
  };

  const items = [1, 2, 3, 4].map((cId) => {
    const val = Number(courtSlotCount?.[cId] || 0);
    const meta = COURT_META[cId];
    return {
      id: cId,
      label: meta?.name || `Court ${cId}`,
      zone: getCourtZoneLabel(meta, currentLang),
      val,
      colorClass: barColors[cId] || 'bg-[#2563EB] border-[#1D4ED8]',
    };
  });

  const totalSlots = items.reduce((sum, i) => sum + i.val, 0);
  const maxSlots = Math.max(...items.map((i) => i.val), 1);
  const activeCourt = items.find((i) => i.id === hoveredCourtId) || null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h5 className="text-sm font-bold text-slate-900">{t.courtMixGraph}</h5>
          <p className="text-[11px] text-slate-500">
            {t.totalSlotsLabel}: {totalSlots} {t.slotsUnit} · {t.peakLabel}: {peakSlots} /{' '}
            {t.offPeakLabel}: {offPeakSlots}
          </p>
        </div>
        {activeCourt && (
          <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded">
            {activeCourt.label} ({activeCourt.zone}): {activeCourt.val} {t.slotsUnit}
          </span>
        )}
      </div>

      <div className="pt-4 pb-1">
        <div className="h-44 px-3 border-l-2 border-b-2 border-slate-500 grid grid-cols-4 gap-4 sm:gap-6 items-end">
          {items.map((it) => {
            const pctHeight =
              it.val > 0 ? Math.max(6, Math.round((it.val / maxSlots) * 100)) : 0;
            const share = totalSlots > 0 ? Math.round((it.val / totalSlots) * 100) : 0;

            return (
              <button
                key={it.id}
                type="button"
                onMouseEnter={() => setHoveredCourtId(it.id)}
                onMouseLeave={() => setHoveredCourtId(null)}
                onClick={() =>
                  setHoveredCourtId((prev) => (prev === it.id ? null : it.id))
                }
                className="h-full flex flex-col items-center justify-end cursor-pointer focus:outline-none group"
              >
                <span className="mb-1.5 text-[10px] font-bold text-slate-700 tabular-nums whitespace-nowrap">
                  {it.val} ({share}%)
                </span>
                <div className="w-full max-w-[46px] flex-1 flex items-end">
                  <div
                    style={{ height: `${pctHeight}%` }}
                    className={`w-full border transition-all duration-200 group-hover:brightness-95 ${it.colorClass}`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-3 pt-2 grid grid-cols-4 gap-4 sm:gap-6 text-center">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() =>
                setHoveredCourtId((prev) => (prev === it.id ? null : it.id))
              }
              className="text-[11px] font-semibold text-slate-700 whitespace-nowrap leading-normal cursor-pointer focus:outline-none"
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminPage({ onBack, lang: propLang = 'en' }) {
  const [currentLang, setCurrentLang] = useState(() => normalizeLang(propLang));

  useEffect(() => {
    setCurrentLang(normalizeLang(propLang));
  }, [propLang]);

  const t = I18N[currentLang] || I18N.en;

  const [activeTab, setActiveTab] = useState(() => {
    const saved = localStorage.getItem('admin_active_tab');
    return ['bookings', 'maintenance', 'analytics'].includes(saved) ? saved : 'bookings';
  });

  useEffect(() => {
    localStorage.setItem('admin_active_tab', activeTab);
  }, [activeTab]);

  const [bookings, setBookings] = useState([]);
  const [hideCancelled, setHideCancelled] = useState(true);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // 🌟 新增：搜索词状态
  const [searchTerm, setSearchTerm] = useState('');
  // 🌟 新增：状态更改确认弹窗状态
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState(null);

  const [monthlyCost, setMonthlyCost] = useState(() => {
    const saved = localStorage.getItem('admin_monthly_cost');
    return saved ? Number(saved) : 480;
  });

  const [blockDate, setBlockDate] = useState(() => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
  });
  const [blockCourtIds, setBlockCourtIds] = useState([]);
  const [blockStartHour, setBlockStartHour] = useState(8);
  const [blockEndHour, setBlockEndHour] = useState(9);
  const [blockReason, setBlockReason] = useState('');
  const [submittingBlock, setSubmittingBlock] = useState(false);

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
    setPendingStatusUpdate(null); // 关闭弹窗
  };

  // 🌟 新增：导出 CSV 逻辑
  const handleExportCSV = () => {
    if (visibleBookings.length === 0) return;

    const headers = ['Booking ID', 'Customer', 'Phone', 'Email', 'Date', 'Slots', 'Amount (RM)', 'Status'];
    const csvData = visibleBookings.map((b) => [
      b.booking_id || '',
      b.user_name || '',
      b.phone || '',
      b.user_email || '',
      b.booking_date || '',
      (b.slots || []).join(' | '),
      b.total_price || 0,
      b.status || '',
    ]);

    // 转义 CSV 内容（防止逗号导致错位）
    const escapeCSV = (val) => `"${String(val).replace(/"/g, '""')}"`;
    const csvContent = [
      headers.map(escapeCSV).join(','),
      ...csvData.map((row) => row.map(escapeCSV).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `PickCO_Bookings_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 🌟 修改：加入搜索逻辑过滤
  const visibleBookings = useMemo(() => {
    let filtered = hideCancelled ? bookings.filter((b) => b.status !== 'cancelled') : bookings;
    
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (b) =>
          (b.booking_id || '').toLowerCase().includes(q) ||
          (b.user_name || '').toLowerCase().includes(q) ||
          (b.user_email || '').toLowerCase().includes(q) ||
          (b.phone || '').includes(q)
      );
    }
    return filtered;
  }, [bookings, hideCancelled, searchTerm]);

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

        <section className="p-5 sm:p-7 bg-slate-50/40 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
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

            {/* 🌟 顶部操作栏 */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {activeTab === 'bookings' && (
                <>
                  {/* 搜索框 */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder={t.searchPlaceholder}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 pr-3 py-2 w-full sm:w-56 bg-white border border-slate-200 rounded-full text-xs font-bold text-slate-700 outline-none focus:border-[#2563EB] transition shadow-sm"
                    />
                  </div>

                  {/* 隐藏取消按钮 */}
                  {cancelledCountTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => setHideCancelled((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer transition shadow-sm whitespace-nowrap"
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

                  {/* 导出 CSV 按钮 */}
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    disabled={visibleBookings.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold cursor-pointer transition shadow-sm disabled:opacity-50 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.exportCsv}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={fetchAdminData}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer transition whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>{t.refresh}</span>
              </button>
            </div>
          </div>

          {activeTab === 'bookings' && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              {loading ? (
                <div className="p-10 text-center text-sm font-bold text-slate-400">Loading...</div>
              ) : visibleBookings.length === 0 ? (
                <div className="p-10 text-center text-sm font-bold text-slate-400">
                  {searchTerm ? 'No results found for your search.' : t.noBookings}
                </div>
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
                                onClick={() => setPendingStatusUpdate({ id: b.id, nextStatus: 'confirmed', displayId: b.booking_id })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {t.confirm}
                              </button>
                            )}
                            {b.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => setPendingStatusUpdate({ id: b.id, nextStatus: 'cancelled', displayId: b.booking_id })}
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

          {activeTab === 'analytics' && (
            <div className="space-y-5">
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

      {/* 🌟 删除维护记录确认弹窗 */}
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

      {/* 🌟 状态更改二次确认弹窗 */}
      {pendingStatusUpdate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-[120] animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 max-w-sm w-full text-center">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${
              pendingStatusUpdate.nextStatus === 'confirmed' 
                ? 'bg-emerald-100 text-emerald-600' 
                : 'bg-rose-100 text-rose-600'
            }`}>
              {pendingStatusUpdate.nextStatus === 'confirmed' ? <CheckCircle2 className="w-6 h-6" /> : <X className="w-6 h-6" />}
            </div>
            <h4 className="text-lg font-black text-slate-900">{t.confirmStatusTitle}</h4>
            <p className="text-sm text-slate-600 font-medium mt-2">
              {t.confirmStatusDesc(pendingStatusUpdate.nextStatus, pendingStatusUpdate.displayId)}
            </p>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setPendingStatusUpdate(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer transition"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => handleStatusChange(pendingStatusUpdate.id, pendingStatusUpdate.nextStatus)}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer transition shadow-md ${
                  pendingStatusUpdate.nextStatus === 'confirmed'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                }`}
              >
                {t.yesConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}