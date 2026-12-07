import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Globe, Lock, Check, Calendar, Clock, ShieldCheck, User, UserPlus, X,
  ShoppingBag, Upload, CreditCard, ChevronRight, Eye, ArrowLeft, Wind,
  Trophy, MapPin, Zap, AlertCircle, Sun, Sunrise, Moon, Wrench,
  Download, List, Share2, FileText
} from 'lucide-react';

import en from './locales/en.json';
import ms from './locales/ms.json';
import zh from './locales/zh.json';

import AdminPage from './AdminPage';
import { supabase } from './supabase';

const translations = { en, ms, zh };

const BRAND = {
  name: 'PickCO',
  fullName: 'PickCO Pickleball',
  sharePrefix: 'PickCO — Booking Confirmed!',
};

const ADMIN_EMAILS = [
  'simontan0525@gmail.com',
  'admin@jkktunku.com',
];

const PAYMENT_INFO = {
  bankName: 'Bank Muamalat',
  accountName: 'JKKK KPG TUNKU',
  accountNumber: '11010002047716',
};

const PRICING = {
  peakHour: { from: 17, price: 30 },
  weekend: 25,
  weekday: 20,
};

const TIME_GROUPS = [
  {
    key: 'morning',
    icon: <Sunrise className="w-5 h-5 text-amber-500" />,
    iconBg: 'bg-amber-100 border-amber-200',
    label: { en: 'Morning Slots', ms: 'Slot Pagi', zh: '上午场次' },
    hours: [8, 9, 10, 11],
  },
  {
    key: 'afternoon',
    icon: <Sun className="w-5 h-5 text-orange-500" />,
    iconBg: 'bg-orange-100 border-orange-200',
    label: { en: 'Afternoon Slots', ms: 'Slot Tengah Hari', zh: '下午场次' },
    hours: [12, 13, 14, 15, 16],
  },
  {
    key: 'evening',
    icon: <Moon className="w-5 h-5 text-indigo-500" />,
    iconBg: 'bg-indigo-100 border-indigo-200',
    label: { en: 'Evening Slots (Peak)', ms: 'Slot Petang (Puncak)', zh: '晚间场次（黄金时段）' },
    hours: [17, 18, 19, 20, 21, 22],
  },
];

const getLocalDateStr = (d = new Date()) => {
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
};

const parseLocalDate = (str) => {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatHourPoint = (h) => {
  const ampm = h >= 12 ? 'PM' : 'AM';
  let hour = h % 12;
  hour = hour === 0 ? 12 : hour;
  return `${hour}:00 ${ampm}`;
};

const formatFullTimeRange = (hour) =>
  `${formatHourPoint(hour)} - ${formatHourPoint(hour + 1)}`;

const generateBookingId = async () => {
  const todayStr = getLocalDateStr();
  const compactDate = todayStr.replace(/-/g, '');

  const { data, error } = await supabase
    .from('bookings')
    .select('booking_id')
    .like('booking_id', `${compactDate}-%`)
    .order('booking_id', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error getting max booking id:', error);
  }

  let nextNum = 1;

  if (data && data.length > 0) {
    const lastId = data[0].booking_id;
    const lastNumStr = lastId.split('-')[1];
    const lastNum = parseInt(lastNumStr, 10);
    if (!Number.isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }

  const runningStr = String(nextNum).padStart(4, '0');
  return `${compactDate}-${runningStr}`;
};

function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[130] animate-in slide-in-from-top-4 duration-300 print:hidden">
      <div
        className={`flex items-center space-x-3 px-5 py-3 rounded-2xl border shadow-xl ${
          styles[toast.type] || styles.info
        }`}
      >
        {toast.type === 'success' ? (
          <Check className="w-5 h-5" />
        ) : (
          <AlertCircle className="w-5 h-5" />
        )}
        <span className="text-sm font-bold">{toast.message}</span>
        <button onClick={onClose} className="ml-2 hover:opacity-70 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('app_lang') || 'ms');
  const t = translations[lang];

  const [currentPage, setCurrentPage] = useState('home');
  const [previousPage, setPreviousPage] = useState('home');
  const [bookingStep, setBookingStep] = useState(1);

  const slotsSectionRef = useRef(null);

  const [user, setUser] = useState(null);
  const [, setAuthLoading] = useState(true);
  const [, setHasBookings] = useState(false);

  const [completedBooking, setCompletedBooking] = useState(null);
  const [validationError, setValidationError] = useState(null);

  const [userBookings, setUserBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [selectedCancelBooking, setSelectedCancelBooking] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.name || session.user.email,
          phone: session.user.user_metadata?.phone || '',
        });
      }
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email,
          name: session.user.user_metadata?.name || session.user.email,
          phone: session.user.user_metadata?.phone || '',
        });
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      supabase
        .from('bookings')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .then(({ count, error }) => {
          if (!error) {
            setHasBookings(count > 0);
          }
        });
    } else {
      setHasBookings(false);
    }
  }, [user]);

  const [toast, setToast] = useState(null);
  const showToast = useCallback(
    (message, type = 'info') => setToast({ message, type, id: Date.now() }),
    []
  );

  const [selectedDate, setSelectedDate] = useState(getLocalDateStr());
  const [baseDateStr, setBaseDateStr] = useState(getLocalDateStr());

  const [bookedSlots, setBookedSlots] = useState([]);
  const [blockedSlots, setBlockedSlots] = useState([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [availabilityVersion, setAvailabilityVersion] = useState(0);
  const [selectedSlots, setSelectedSlots] = useState([]);

  useEffect(() => {
    setSelectedSlots([]);
  }, [selectedDate]);

  useEffect(() => {
    let cancelled = false;
    setLoadingAvailability(true);

    (async () => {
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('bookings')
        .select('slots, status')
        .eq('booking_date', selectedDate)
        .in('status', ['pending', 'confirmed', 'completed']);

      const { data: blocksData, error: blocksError } = await supabase
        .from('court_blocks')
        .select('court_id, start_hour, end_hour, reason')
        .eq('block_date', selectedDate);

      if (cancelled) return;

      if (bookingsError) {
        console.error('Error fetching bookings:', bookingsError);
        setBookedSlots([]);
      } else {
        const flat = [];
        (bookingsData || []).forEach((row) => {
          (row.slots || []).forEach((s) => {
            const [courtId, hour] = s.split('-');
            flat.push({
              court_id: parseInt(courtId, 10),
              start_hour: parseInt(hour, 10),
            });
          });
        });
        setBookedSlots(flat);
      }

      if (blocksError) {
        console.error('Error fetching blocks:', blocksError);
        setBlockedSlots([]);
      } else {
        setBlockedSlots(blocksData || []);
      }

      setLoadingAvailability(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDate, availabilityVersion]);

  const refreshAvailability = useCallback(
    () => setAvailabilityVersion((v) => v + 1),
    []
  );

  const [userBookingBlocks, setUserBookingBlocks] = useState([]);

  useEffect(() => {
    if (currentPage === 'my-bookings' && user) {
      setLoadingBookings(true);
      supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .then(async ({ data, error }) => {
          if (error) {
            showToast('Failed to load bookings', 'error');
            setLoadingBookings(false);
            return;
          }
          const bookingsList = data || [];
          setUserBookings(bookingsList);

          const dates = [...new Set(bookingsList.map((b) => b.booking_date))];
          if (dates.length > 0) {
            const { data: blocksData } = await supabase
              .from('court_blocks')
              .select('*')
              .in('block_date', dates);
            setUserBookingBlocks(blocksData || []);
          } else {
            setUserBookingBlocks([]);
          }
          setLoadingBookings(false);
        });
    }
  }, [currentPage, user, showToast]);

  const handleCancelBooking = async () => {
    if (!selectedCancelBooking) return;

    const today = parseLocalDate(getLocalDateStr());
    const bookingDate = parseLocalDate(selectedCancelBooking.booking_date);
    const diffTime = bookingDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 2) {
      showToast(
        lang === 'zh' ? '距离预订日期不足2天，无法退款取消。' :
        lang === 'ms' ? 'Tidak boleh membatalkan kurang daripada 2 hari sebelum tarikh tempahan.' :
        'Cannot cancel less than 2 days before the booking date.',
        'error'
      );
      setSelectedCancelBooking(null);
      return;
    }

    setCancelling(true);
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', selectedCancelBooking.id);

      if (error) throw error;

      showToast(
        lang === 'zh' ? '预订已成功取消！' : lang === 'ms' ? 'Tempahan berjaya dibatalkan!' : 'Booking cancelled successfully!',
        'success'
      );

      const updatedBookings = userBookings.map((b) =>
        b.id === selectedCancelBooking.id ? { ...b, status: 'cancelled' } : b
      );
      setUserBookings(updatedBookings);

      const activeBookings = updatedBookings.filter((b) => b.status !== 'cancelled');
      if (activeBookings.length === 0) {
        setHasBookings(false);
      }
      setSelectedCancelBooking(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [detailModalCourt, setDetailModalCourt] = useState(null);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isLayoutModalOpen, setIsLayoutModalOpen] = useState(false);
  const [floorPlanError, setFloorPlanError] = useState(false);

  const [planZoom, setPlanZoom] = useState(1);
  const PLAN_ZOOM_STEPS = [1, 1.5, 2, 2.5, 3];
  const zoomPlan = (dir) =>
    setPlanZoom((z) => {
      const i = PLAN_ZOOM_STEPS.indexOf(z);
      if (dir > 0) return PLAN_ZOOM_STEPS[Math.min((i < 0 ? 0 : i) + 1, PLAN_ZOOM_STEPS.length - 1)];
      return PLAN_ZOOM_STEPS[Math.max((i < 0 ? 0 : i) - 1, 0)];
    });

  const [isWideScreen, setIsWideScreen] = useState(
    () => typeof window === 'undefined' || window.matchMedia('(min-width: 640px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e) => {
      setIsWideScreen(e.matches);
      if (!e.matches) setPlanZoom(1);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isLayoutModalOpen) setPlanZoom(1);
  }, [isLayoutModalOpen]);

  const [extendTargetBooking, setExtendTargetBooking] = useState(null);
  const [extendAvailableOptions, setExtendAvailableOptions] = useState([]);
  const [selectedExtendSlots, setSelectedExtendSlots] = useState([]);
  const [extendReceiptFile, setExtendReceiptFile] = useState(null);
  const [submittingExtend, setSubmittingExtend] = useState(false);
  const [extendError, setExtendError] = useState('');

  const getSlotPrice = useCallback((dateStr, hour) => {
    if (hour >= PRICING.peakHour.from) return PRICING.peakHour.price;
    const dayOfWeek = parseLocalDate(dateStr).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    return isWeekend ? PRICING.weekend : PRICING.weekday;
  }, []);

  const handleOpenExtendModal = async (booking) => {
    try {
      const byCourt = {};
      (booking.slots || []).forEach((s) => {
        const [cId, h] = s.split('-');
        if (!byCourt[cId]) byCourt[cId] = [];
        byCourt[cId].push(parseInt(h, 10));
      });

      const candidateSlots = [];
      Object.keys(byCourt).forEach((cId) => {
        const hours = byCourt[cId].sort((a, b) => a - b);
        hours.forEach((h) => {
          const nextHour = h + 1;
          if (!hours.includes(nextHour) && nextHour <= 22) {
            candidateSlots.push({ courtId: parseInt(cId, 10), hour: nextHour });
          }
        });
      });

      if (candidateSlots.length === 0) {
        showToast(
          lang === 'zh'
            ? '当前场次已到营业结束时间（11:00 PM），无法继续延长。'
            : lang === 'ms'
            ? 'Sesi telah mencapai waktu tamat operasi (11:00 PM).'
            : 'Session is already at closing time (11:00 PM) and cannot be extended.',
          'info'
        );
        return;
      }

      const [{ data: dayBookings }, { data: dayBlocks }] = await Promise.all([
        supabase
          .from('bookings')
          .select('slots')
          .eq('booking_date', booking.booking_date)
          .in('status', ['pending', 'confirmed', 'completed']),
        supabase
          .from('court_blocks')
          .select('court_id, start_hour, end_hour')
          .eq('block_date', booking.booking_date),
      ]);

      const occupiedSet = new Set();
      (dayBookings || []).forEach((b) => {
        (b.slots || []).forEach((s) => occupiedSet.add(s));
      });

      const freeOptions = candidateSlots
        .filter(({ courtId, hour }) => {
          const key = `${courtId}-${hour}`;
          if (occupiedSet.has(key)) return false;
          const isBlocked = (dayBlocks || []).some(
            (blk) => blk.court_id === courtId && hour >= blk.start_hour && hour < blk.end_hour
          );
          return !isBlocked;
        })
        .map(({ courtId, hour }) => ({
          slotKey: `${courtId}-${hour}`,
          courtId,
          hour,
          price: getSlotPrice(booking.booking_date, hour),
        }));

      if (freeOptions.length === 0) {
        showToast(
          lang === 'zh'
            ? '紧接的下一小时已被其他球友预订或正在维修，无法延长。'
            : lang === 'ms'
            ? 'Slot jam seterusnya telah ditempah atau sedang diselenggara.'
            : 'The immediate next hour is already booked or under maintenance.',
          'error'
        );
        return;
      }

      setExtendTargetBooking(booking);
      setExtendAvailableOptions(freeOptions);
      setSelectedExtendSlots([freeOptions[0].slotKey]);
      setExtendReceiptFile(null);
      setExtendError('');
    } catch (err) {
      showToast(err.message || 'Failed to check availability', 'error');
    }
  };

  const handleConfirmExtend = async (e) => {
    e.preventDefault();
    setExtendError('');
    if (!extendTargetBooking || selectedExtendSlots.length === 0) return;

    if (!extendReceiptFile) {
      setExtendError(
        lang === 'zh'
          ? '请先上传加时费用的付款收据！'
          : lang === 'ms'
          ? 'Sila muat naik resit pembayaran tambahan terlebih dahulu!'
          : 'Please upload your payment receipt for the extended session first!'
      );
      return;
    }

    if (extendReceiptFile.size > 5 * 1024 * 1024) {
      setExtendError(
        lang === 'zh'
          ? '文件太大，请上传小于 5MB 的收据！'
          : lang === 'ms'
          ? 'Fail terlalu besar, sila muat naik fail kurang daripada 5MB!'
          : 'File too large, please upload a file smaller than 5MB!'
      );
      return;
    }

    setSubmittingExtend(true);
    try {
      const fileExt = extendReceiptFile.name.split('.').pop();
      const fileName = `${user.id}/extend_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(fileName, extendReceiptFile, {
          contentType: extendReceiptFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const addedPrice = extendAvailableOptions
        .filter((opt) => selectedExtendSlots.includes(opt.slotKey))
        .reduce((sum, opt) => sum + opt.price, 0);

      const newSlots = [...extendTargetBooking.slots, ...selectedExtendSlots];
      const newTotal = Number(extendTargetBooking.total_price) + addedPrice;

      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          slots: newSlots,
          total_price: newTotal,
          status: 'pending',
        })
        .eq('id', extendTargetBooking.id);

      if (updateError) throw updateError;

      setUserBookings((prev) =>
        prev.map((b) =>
          b.id === extendTargetBooking.id
            ? { ...b, slots: newSlots, total_price: newTotal, status: 'pending' }
            : b
        )
      );

      refreshAvailability();
      showToast(
        lang === 'zh'
          ? '延长预订成功！已更新您的场次与总金额。'
          : lang === 'ms'
          ? 'Sesi berjaya dilanjutkan!'
          : 'Session extended successfully!',
        'success'
      );
      setExtendTargetBooking(null);
    } catch (err) {
      setExtendError(err.message || 'Failed to extend session');
    } finally {
      setSubmittingExtend(false);
    }
  };

  const [activeCourtId, setActiveCourtId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
  });

  const VENUE_INFO = {
    name: 'Dewan Masyarakat KPG Tunku',
    address: 'Kampung Tunku, Kuching, Sarawak, Malaysia',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Dewan+Masyarakat+Kampung+Tunku+Kuching',
  };

  const uiText = {
    en: {
      tagline: 'Premier Pickleball Venue in Town',
      hero_title_1: 'World-Class Courts,',
      hero_title_2: 'Unmatched Experience.',
      hero_desc:
        'Featuring 4 indoor pickleball courts with standard indoor specifications, practical amenities, and easy online booking.',
      btn_book_now_hero: 'Book Court Now',
      stat_courts: '4 Courts',
      stat_courts_sub: 'Standard Indoor',
      stat_hours: '8 AM - 11 PM',
      stat_hours_sub: 'Daily Operating Slots',
      stat_climate: '8 AM - 11 PM',
      stat_climate_sub: 'Daily Sessions',
      stat_parking: 'Free Parking',
      stat_parking_sub: 'Ample Spaces',
      section_explore: 'Explore Our Pickleball Courts',
      section_explore_sub:
        'Select a court to view specification highlights or directly book available slots.',
      btn_view_photo: 'View Details',
      btn_book_this: 'Book Court',
      btn_back_showcase: 'Back to Court Overview',
      booking_title: 'Select Date',
      booking_title_step2: 'Select Time Slots',
      booking_sub: 'Pick your preferred date to continue.',
      booking_sub_step2: 'Choose your court and the time slots you want to book.',
      court: 'Court',
      status_available: 'Available',
      status_selected: 'Selected',
      status_booked: 'Booked',
      status_maintenance: 'Maintenance',
      modal_features_title: 'Court Features & Amenities',
      btn_proceed_book: 'Proceed to Book',
      summary_title: 'Booking Summary',
      summary_empty: 'No slots selected yet',
      summary_total: 'Total',
      step_select_time_sub: 'Click on any available time card below to add to your booking',
      pickleball_court: 'Pickleball Court',
      maint_label: 'MAINT',
      toast_maintenance: 'Some selected slots are under maintenance, please pick again',
      btn_next_time: 'Select Time Slots',
      btn_back_date: 'Change Date',
    },
    ms: {
      tagline: 'Gelanggang Pickleball Utama di Bandar',
      hero_title_1: 'Gelanggang Kelas Dunia,',
      hero_title_2: 'Pengalaman Luar Biasa.',
      hero_desc:
        'Menawarkan 4 gelanggang pickleball tertutup biasa dengan kemudahan praktikal dan tempahan atas talian yang mudah.',
      btn_book_now_hero: 'Tempah Gelanggang Sekarang',
      stat_courts: '4 Gelanggang',
      stat_courts_sub: 'Tertutup Biasa',
      stat_hours: '8 AM - 11 PM',
      stat_hours_sub: 'Slot Waktu Harian',
      stat_climate: '8 AM - 11 PM',
      stat_climate_sub: 'Waktu Operasi',
      stat_parking: 'Tempat Letak Kereta',
      stat_parking_sub: 'Percuma & Luas',
      section_explore: 'Terokai Gelanggang Pickleball Kami',
      section_explore_sub:
        'Pilih gelanggang untuk melihat spesifikasi atau terus menempah slot waktu.',
      btn_view_photo: 'Lihat Detail',
      btn_book_this: 'Tempah Gelanggang',
      btn_back_showcase: 'Kembali ke Ringkasan Gelanggang',
      booking_title: 'Pilih Tarikh',
      booking_title_step2: 'Pilih Masa Slot',
      booking_sub: 'Pilih tarikh pilihan anda untuk meneruskan.',
      booking_sub_step2: 'Pilih gelanggang dan slot masa yang ingin anda tempah.',
      court: 'Gelanggang',
      status_available: 'Tersedia',
      status_selected: 'Dipilih',
      status_booked: 'Ditempah',
      status_maintenance: 'Selenggara',
      modal_features_title: 'Ciri & Kemudahan Gelanggang',
      btn_proceed_book: 'Teruskan Menempah',
      summary_title: 'Ringkasan Tempahan',
      summary_empty: 'Belum ada slot dipilih',
      summary_total: 'Jumlah',
      step_select_time_sub: 'Klik kad masa di bawah untuk menambah tempahan',
      pickleball_court: 'Gelanggang Pickleball',
      maint_label: 'SELENGGARA',
      toast_maintenance: 'Sebahagian slot sedang diselenggara, sila pilih semula',
      btn_next_time: 'Pilih Masa Slot',
      btn_back_date: 'Tukar Tarikh',
    },
    zh: {
      tagline: '城中首选匹克球场馆',
      hero_title_1: '世界级专业球场，',
      hero_title_2: '打造非凡打球体验。',
      hero_desc:
        '拥有 4 块标准室内匹克球场，配备实用球场设施、清晰场馆分区与便捷线上预订。',
      btn_book_now_hero: '立即预约球场',
      stat_courts: '4 块标准室内场',
      stat_courts_sub: 'A–D 场地统一规格',
      stat_hours: '08:00 - 23:00',
      stat_hours_sub: '全天开放预订',
      stat_climate: '08:00 - 23:00',
      stat_climate_sub: '每日营业时段',
      stat_parking: '免费停车',
      stat_parking_sub: '车位充足方便',
      section_explore: '探索我们的专业匹克球场',
      section_explore_sub:
        '您可以先预览球场详细配置，或直接选择球场预约可用的时段。',
      btn_view_photo: '查看配置详情',
      btn_book_this: '预约此场地',
      btn_back_showcase: '返回场地概览',
      booking_title: '选择日期',
      booking_title_step2: '选择时间段',
      booking_sub: '请先选择您想打球的日期。',
      booking_sub_step2: '选择球场及您想预订的时间段。',
      court: '球场',
      status_available: '可预约',
      status_selected: '已选择',
      status_booked: '已被占用',
      status_maintenance: '维修中',
      modal_features_title: '球场亮点与设施配置',
      btn_proceed_book: '去预约',
      summary_title: '预订摘要',
      summary_empty: '尚未选择时段',
      summary_total: '总计',
      step_select_time_sub: '下方高亮卡片皆可点击，支持多选不同时间段',
      pickleball_court: '匹克球场',
      maint_label: '维修',
      toast_maintenance: '部分时段正在维修，请重新选择',
      btn_next_time: '下一步：选择时段',
      btn_back_date: '返回修改日期',
    },
  };

  const ui = uiText[lang] || uiText.en;

  const courts = [
    {
      id: 1,
      shortName: 'A',
      name: { en: 'Court A', ms: 'Gelanggang A', zh: '球场 A' },
      tag: 'Standard Indoor',
      badgeBg: 'bg-blue-100 text-blue-800 border-blue-200',
      image: '/courts/court-a.jpeg',
      description: {
        en: 'Standard indoor court with practical court surface and clear overhead lighting.',
        ms: 'Gelanggang tertutup biasa dengan permukaan gelanggang yang sesuai dan pencahayaan jelas.',
        zh: '标准室内球场，配备实用球场地面与清晰顶灯照明。',
      },
      features: {
        en: ['Standard Indoor Court', 'Clear Overhead Lighting', 'Ventilation', 'Free Parking'],
        ms: ['Gelanggang Tertutup Biasa', 'Pencahayaan Jelas', 'Pengudaraan', 'Tempat Letak Kereta Percuma'],
        zh: ['标准室内球场', '清晰顶灯照明', '室内通风', '免费停车位'],
      },
    },
    {
      id: 2,
      shortName: 'B',
      name: { en: 'Court B', ms: 'Gelanggang B', zh: '球场 B' },
      tag: 'Standard Indoor',
      badgeBg: 'bg-slate-100 text-slate-800 border-slate-200',
      image: '/courts/court-b.jpeg',
      description: {
        en: 'Standard indoor court with steady airflow and standard court markings.',
        ms: 'Gelanggang tertutup biasa dengan aliran udara stabil dan garisan gelanggang jelas.',
        zh: '标准室内球场，空气流通顺畅，球场标线清晰。',
      },
      features: {
        en: ['Standard Indoor Court', 'Steady Airflow', 'Standard Nets', 'Free Parking'],
        ms: ['Gelanggang Tertutup Biasa', 'Aliran Udara Stabil', 'Jaring Standard', 'Tempat Letak Kereta Percuma'],
        zh: ['标准室内球场', '稳定空气流通', '标准球网', '免费停车位'],
      },
    },
    {
      id: 3,
      shortName: 'C',
      name: { en: 'Court C', ms: 'Gelanggang C', zh: '球场 C' },
      tag: 'Standard Indoor',
      badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      image: '/courts/court-c.jpeg',
      description: {
        en: 'Standard indoor court with even lighting and comfortable play clearance.',
        ms: 'Gelanggang tertutup biasa dengan pencahayaan sekata dan ruang bermain yang selesa.',
        zh: '标准室内球场，照明均匀，场地活动空间顺畅。',
      },
      features: {
        en: ['Standard Indoor Court', 'Even Lighting', 'Play Clearance', 'Free Parking'],
        ms: ['Gelanggang Tertutup Biasa', 'Pencahayaan Sekata', 'Ruang Selesa', 'Tempat Letak Kereta Percuma'],
        zh: ['标准室内球场', '均匀照明', '顺畅活动空间', '免费停车位'],
      },
    },
    {
      id: 4,
      shortName: 'D',
      name: { en: 'Court D', ms: 'Gelanggang D', zh: '球场 D' },
      tag: 'Standard Indoor',
      badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
      image: '/courts/court-d.jpeg',
      description: {
        en: 'Standard indoor court with convenient hall access and standard court setup.',
        ms: 'Gelanggang tertutup biasa dengan akses dewan yang mudah dan susun atur standard.',
        zh: '标准室内球场，进出场馆方便，配备标准球场配置。',
      },
      features: {
        en: ['Standard Indoor Court', 'Easy Hall Access', 'Standard Setup', 'Free Parking'],
        ms: ['Gelanggang Tertutup Biasa', 'Akses Dewan Mudah', 'Susun Atur Standard', 'Tempat Letak Kereta Percuma'],
        zh: ['标准室内球场', '进出场馆便捷', '标准场地配置', '免费停车位'],
      },
    },
  ];

  const COURT_POSITION = {
    1: {
      en: 'Nearest the sliding door / Pusat Penjaja side',
      ms: 'Paling dekat pintu gelangsar / Pusat Penjaja',
      zh: '最靠滑动门与 Pusat Penjaja 一侧',
    },
    2: {
      en: 'Upper middle — between Court A and the stage',
      ms: 'Tengah atas — antara Gelanggang A dan pentas',
      zh: '居中偏上，正对 Pentas 上半段',
    },
    3: {
      en: 'Lower middle — facing the middle of the stage',
      ms: 'Tengah bawah — bertentangan tengah pentas',
      zh: '居中偏下，正对 Pentas 中段',
    },
    4: {
      en: 'Nearest the Stor / Pantry entrance',
      ms: 'Paling dekat pintu masuk Stor / Pantry',
      zh: '最靠 Stor / Pantry 出入口一侧',
    },
  };

  const FLOOR_PLAN_IMG = '/court-layout.png';

  const handleShareBooking = (bookingObj) => {
    const slotsSummary = (bookingObj.slots || [])
      .map((s) => {
        const [cId, h] = s.split('-');
        const cObj = courts.find((c) => c.id === parseInt(cId, 10));
        return `Court ${cObj?.shortName || cId} (${formatFullTimeRange(parseInt(h, 10))})`;
      })
      .join(', ');

    const shareText = `🏸 *${BRAND.sharePrefix}*\n📍 Venue: ${VENUE_INFO.name}\n🆔 Booking ID: ${bookingObj.booking_id}\n📅 Date: ${bookingObj.booking_date}\n⏰ Slots: ${slotsSummary}\n🗺️ Maps: ${VENUE_INFO.mapsUrl}`;

    navigator.clipboard?.writeText(shareText);
    showToast(
      lang === 'zh'
        ? '预订详情已复制，可直接粘贴发送给球友！'
        : lang === 'ms'
        ? 'Butiran tempahan disalin! Sedia untuk dikongsi.'
        : 'Booking details copied! Ready to share with friends.',
      'success'
    );
  };

  const dynamicSevenDays = useMemo(() => {
    const days = [];
    const base = parseLocalDate(baseDateStr);
    const todayStr = getLocalDateStr();

    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const isoDate = getLocalDateStr(d);
      const dayName =
        isoDate === todayStr
          ? lang === 'zh'
            ? '今天'
            : lang === 'ms'
            ? 'Hari Ini'
            : 'Today'
          : d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthDay = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      const dayOfWeek = d.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const startingPrice = isWeekend ? PRICING.weekend : PRICING.weekday;

      days.push({ isoDate, dayName, monthDay, isWeekend, startingPrice });
    }
    return days;
  }, [baseDateStr, lang]);

  const totalPrice = useMemo(
    () =>
      selectedSlots.reduce((sum, slotKey) => {
        const [, hourStr] = slotKey.split('-');
        const hour = parseInt(hourStr, 10);
        return sum + getSlotPrice(selectedDate, hour);
      }, 0),
    [selectedSlots, selectedDate, getSlotPrice]
  );

  const extendAdditionalPrice = useMemo(
    () =>
      extendAvailableOptions
        .filter((opt) => selectedExtendSlots.includes(opt.slotKey))
        .reduce((sum, opt) => sum + opt.price, 0),
    [extendAvailableOptions, selectedExtendSlots]
  );

  const isSlotPast = (hour) => {
    const todayStr = getLocalDateStr();
    if (selectedDate !== todayStr) return false;

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const slotStartMinutes = hour * 60;

    return currentMinutes >= slotStartMinutes;
  };

  const isSlotBooked = (courtId, hour) =>
    bookedSlots.some((s) => s.court_id === courtId && s.start_hour === hour);

  const isSlotBlocked = (courtId, hour) =>
    blockedSlots.some(
      (b) =>
        b.court_id === courtId &&
        hour >= b.start_hour &&
        hour < b.end_hour
    );

  const getBlockReason = (courtId, hour) => {
    const block = blockedSlots.find(
      (b) =>
        b.court_id === courtId &&
        hour >= b.start_hour &&
        hour < b.end_hour
    );
    return block?.reason || '';
  };

  const handleSlotClick = (courtId, hour) => {
    if (isSlotBooked(courtId, hour)) return;
    if (isSlotBlocked(courtId, hour)) return;
    if (isSlotPast(hour)) return;
    const key = `${courtId}-${hour}`;
    setSelectedSlots((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              name: formData.name,
              phone: formData.phone,
            },
          },
        });
        if (error) throw error;
        showToast(
          lang === 'zh'
            ? '注册成功！请登录'
            : lang === 'ms'
            ? 'Pendaftaran berjaya! Sila log masuk.'
            : 'Registration successful! Please log in.',
          'success'
        );
        setAuthMode('login');
        setFormData({ ...formData, password: '' });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
        if (error) throw error;
        setUser({
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.name || data.user.email,
          phone: data.user.user_metadata?.phone || '',
        });
        setIsAuthModalOpen(false);
        showToast(
          lang === 'zh'
            ? '登录成功'
            : lang === 'ms'
            ? 'Log masuk berjaya'
            : 'Logged in successfully',
          'success'
        );
        if (selectedSlots.length > 0) {
          setTimeout(() => handleCheckoutClick(), 100);
        }
      }
    } catch (err) {
      showToast(
        err.message ||
          (lang === 'zh' ? '认证失败，请重试' : 'Authentication failed'),
        'error'
      );
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPreviousPage('home');
    setCurrentPage('home');
  };

  const handleCheckoutClick = async () => {
    if (!user) {
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }

    try {
      const hasBlocked = selectedSlots.some((slotKey) => {
        const [courtIdStr, hourStr] = slotKey.split('-');
        return isSlotBlocked(parseInt(courtIdStr, 10), parseInt(hourStr, 10));
      });
      if (hasBlocked) {
        showToast(ui.toast_maintenance, 'error');
        refreshAvailability();
        setSelectedSlots([]);
        return;
      }

      const { data, error } = await supabase
        .from('bookings')
        .select('slots, user_id')
        .eq('booking_date', selectedDate)
        .in('status', ['pending', 'confirmed', 'completed']);

      if (error) throw error;

      const slotArray = selectedSlots;
      const hourArray = slotArray.map((s) => parseInt(s.split('-')[1], 10));
      const myCourtIds = [...new Set(slotArray.map((s) => s.split('-')[0]))];

      const conflict = [];
      (data || []).forEach((b) => {
        if (b.user_id === user.id) return;
        (b.slots || []).forEach((s) => {
          const [courtId, hour] = s.split('-');
          if (myCourtIds.includes(courtId) && hourArray.includes(parseInt(hour, 10))) {
            conflict.push({ courtId, hour: parseInt(hour, 10) });
          }
        });
      });

      if (conflict.length > 0) {
        showToast(
          lang === 'zh'
            ? '部分时段已被他人预订，请重新选择'
            : lang === 'ms'
            ? 'Sebahagian slot telah ditempah, sila pilih semula'
            : 'Some slots were just taken, please pick again',
          'error'
        );
        refreshAvailability();
        setSelectedSlots([]);
        return;
      }

      setIsPaymentModalOpen(true);
    } catch (err) {
      console.error('check conflict failed:', err);
      setIsPaymentModalOpen(true);
    }
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (!receiptFile) {
      setValidationError(
        lang === 'zh' ? '请先上传您的付款收据！' :
        lang === 'ms' ? 'Sila muat naik resit pembayaran anda!' :
        'Please upload your payment receipt first!'
      );
      return;
    }

    const MAX_FILE_SIZE = 5 * 1024 * 1024;
    if (receiptFile.size > MAX_FILE_SIZE) {
      setValidationError(
        lang === 'zh' ? '文件太大，请上传小于 5MB 的文件！' :
        lang === 'ms' ? 'Fail terlalu besar, sila muat naik fail kurang daripada 5MB!' :
        'File too large, please upload a file smaller than 5MB!'
      );
      return;
    }

    if (!agreedTerms) {
      setValidationError(
        lang === 'zh' ? '请先勾选并同意预订条款！' :
        lang === 'ms' ? 'Sila bersetuju dengan terma dan syarat tempahan!' :
        'Please agree to the terms and conditions first!'
      );
      return;
    }

    setSubmittingPayment(true);
    try {
      const { data: freshBlocks } = await supabase
        .from('court_blocks')
        .select('court_id, start_hour, end_hour, reason')
        .eq('block_date', selectedDate);

      const hasBlockedFinal = selectedSlots.some((slotKey) => {
        const [courtIdStr, hourStr] = slotKey.split('-');
        const courtId = parseInt(courtIdStr, 10);
        const hour = parseInt(hourStr, 10);
        return (freshBlocks || []).some(
          (b) => b.court_id === courtId && hour >= b.start_hour && hour < b.end_hour
        );
      });

      if (hasBlockedFinal) {
        showToast(ui.toast_maintenance, 'error');
        refreshAvailability();
        setSelectedSlots([]);
        setIsPaymentModalOpen(false);
        return;
      }

      const fileExt = receiptFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(fileName, receiptFile, {
          contentType: receiptFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('receipts')
        .getPublicUrl(fileName);

      const newBookingId = await generateBookingId();

      const { error: insertError } = await supabase
        .from('bookings')
        .insert({
          booking_id: newBookingId,
          user_id: user.id,
          user_email: user.email,
          user_name: user.name || user.email,
          phone: user.phone || '',
          booking_date: selectedDate,
          slots: selectedSlots,
          total_price: totalPrice,
          receipt_url: urlData.publicUrl,
          status: 'pending',
        });

      if (insertError) throw insertError;

      setHasBookings(true);

      setCompletedBooking({
        booking_id: newBookingId,
        booking_date: selectedDate,
        slots: selectedSlots,
        total_price: totalPrice,
      });

      showToast(
        lang === 'zh'
          ? '预订成功！'
          : lang === 'ms'
          ? 'Tempahan berjaya dihantar!'
          : 'Booking submitted successfully!',
        'success'
      );
      refreshAvailability();
      setSelectedSlots([]);
      setReceiptFile(null);
      setAgreedTerms(false);
      setIsPaymentModalOpen(false);
    } catch (err) {
      showToast(
        err.message ||
          (lang === 'zh' ? '提交失败，请重试' : 'Submission failed, please retry'),
        'error'
      );
    } finally {
      setSubmittingPayment(false);
    }
  };

  // 点选球场或进入预订页：先进入 Step 1（选择日期），并记住选中的球场，选完日期进入 Step 2 时直接显示该球场时段
  const goToBookingPage = (courtId = null, options = {}) => {
    setActiveCourtId(courtId);
    setPreviousPage(currentPage);
    setCurrentPage('booking');
    setBookingStep(options.step || 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (options.scrollToSlots) {
      setTimeout(() => {
        slotsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
    }
  };

  const goToHomePage = () => {
    setPreviousPage('home');
    setCurrentPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCourt = courts.find((c) => c.id === activeCourtId) || null;

  const courtSelectedCount = (courtId) =>
    selectedSlots.filter((s) => s.startsWith(`${courtId}-`)).length;

  const isAdmin = user && ADMIN_EMAILS.includes(user.email);

  const handleBackFromMyBookings = () => {
    if (previousPage === 'admin' && isAdmin) {
      setCurrentPage('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      goToHomePage();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-slate-800 font-sans pb-36 lg:pb-24 flex flex-col">

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; }
          .print-hidden { display: none !important; }
        }
      `}</style>

      <Toast toast={toast} onClose={() => setToast(null)} />

      <nav className="sticky top-0 z-30 bg-[#2563EB] text-white shadow-md border-b border-blue-400/30 px-3 sm:px-6 py-3 sm:py-4 transition-all print-hidden">
        <div className="max-w-[1400px] mx-auto flex justify-between items-center gap-2">

          <div
            onClick={goToHomePage}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer group flex-shrink min-w-0"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl overflow-hidden shadow-sm flex-shrink-0 group-hover:scale-105 transition-transform bg-[#003399]">
              <img
                src="/logo.jpeg"
                alt={`${BRAND.name} Logo`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className={`${isAdmin ? 'hidden sm:block' : 'block'} min-w-0`}>
              <h1 className="text-sm sm:text-lg md:text-xl font-extrabold tracking-tight text-white leading-tight truncate">
                Pick<span className="text-[#A3E635]">CO</span>
              </h1>
              <p className="hidden sm:block text-[9px] sm:text-[11px] text-blue-200 font-semibold tracking-wide truncate">
                Pickleball Court Booking
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-2 flex-shrink-0">

            {user && (
              <button
                onClick={() => {
                  if (currentPage !== 'my-bookings') {
                    setPreviousPage(currentPage);
                  }
                  setCurrentPage('my-bookings');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-1 bg-[#A3E635] hover:bg-[#8ee01d] text-slate-900 px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-sm font-extrabold shadow-md transition cursor-pointer whitespace-nowrap active:scale-95"
              >
                <List className="w-3 h-3 sm:w-4 sm:h-4 text-slate-900 flex-shrink-0" />
                <span className="sm:hidden">{lang === 'zh' ? '预订' : lang === 'ms' ? 'Tempahan' : 'Bookings'}</span>
                <span className="hidden sm:inline">{lang === 'zh' ? '我的预订' : lang === 'ms' ? 'Tempahan Saya' : 'My Bookings'}</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={() => {
                  setPreviousPage('admin');
                  setCurrentPage('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-sm font-extrabold border border-white/20 transition cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3 h-3 sm:w-4 sm:h-4 text-[#A3E635]" />
                <span>Admin</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center gap-1 bg-white/10 px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-white/20 text-[10px] sm:text-sm font-bold text-white shadow-sm whitespace-nowrap max-w-[64px] sm:max-w-none">
                <User className="w-3 h-3 sm:w-4 sm:h-4 text-[#A3E635] flex-shrink-0" />
                <span className="truncate">{user?.name || user?.email}</span>
                <button
                  onClick={handleLogout}
                  className="ml-0.5 text-blue-200 hover:text-white text-[10px] cursor-pointer flex-shrink-0"
                  title="Logout"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('login');
                  setIsAuthModalOpen(true);
                }}
                className="flex items-center gap-1 bg-[#A3E635] hover:bg-[#8ee01d] text-slate-900 px-2.5 sm:px-5 py-1.5 sm:py-2 rounded-full transition text-[10px] sm:text-sm font-extrabold shadow-md cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <User className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>{t.btn_login_nav || t.btn_login}</span>
              </button>
            )}

            <div className="flex items-center gap-1 bg-white/10 px-2 sm:px-4 py-1.5 sm:py-2 rounded-full border border-white/20 transition shadow-sm">
              <Globe className="w-3 h-3 sm:w-4 sm:h-4 text-blue-200 flex-shrink-0" />
              <select
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value);
                  localStorage.setItem('app_lang', e.target.value);
                }}
                className="bg-transparent text-[10px] sm:text-sm text-white font-bold focus:outline-none cursor-pointer"
              >
                <option value="en" className="bg-[#2563EB] text-white">EN</option>
                <option value="ms" className="bg-[#2563EB] text-white">BM</option>
                <option value="zh" className="bg-[#2563EB] text-white">中文</option>
              </select>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex-1">
        {currentPage === 'home' && (
          <div className="animate-in fade-in duration-300">
            <header className="relative text-white py-10 px-6 overflow-hidden bg-slate-900">
              <div
                className="absolute inset-0 bg-cover bg-center filter brightness-110 saturate-125 transition-all duration-700"
                style={{
                  backgroundImage: `url('https://syntheticsportsgroup.com.au/wp-content/uploads/2023/11/panania-pickleball-courts-2023-11-03-at-3.41.53-PM-1.png')`,
                }}
              ></div>

              <div className="absolute inset-0 bg-gradient-to-r from-blue-950/60 via-blue-900/45 to-blue-950/60"></div>

              <div className="max-w-7xl mx-auto relative z-10">
                <div className="max-w-3xl mx-auto text-center space-y-4">
                  <div className="inline-flex items-center space-x-2 bg-white/15 backdrop-blur-md border border-white/25 px-3.5 py-1 rounded-full text-xs sm:text-sm font-bold text-[#A3E635] shadow-md">
                    <Zap className="w-3.5 h-3.5 text-[#A3E635] fill-[#A3E635]" />
                    <span>{ui.tagline}</span>
                  </div>

                  <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight text-white drop-shadow-2xl">
                    <span>{ui.hero_title_1}</span>
                    <span className="text-[#A3E635] block sm:inline sm:ml-2.5">
                      {ui.hero_title_2}
                    </span>
                  </h2>

                  <p className="text-xs sm:text-sm md:text-base text-blue-50 font-medium leading-relaxed max-w-2xl mx-auto drop-shadow-lg">
                    {ui.hero_desc}
                  </p>

                  <div className="pt-1 flex justify-center">
                    <button
                      onClick={() => goToBookingPage(null, { step: 1 })}
                      className="px-7 py-2.5 bg-[#A3E635] hover:bg-[#8ee01d] text-slate-900 font-extrabold text-xs sm:text-sm rounded-full shadow-xl transition transform active:scale-95 flex items-center space-x-2 cursor-pointer"
                    >
                      <span>{ui.btn_book_now_hero}</span>
                      <ChevronRight className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                </div>

                <div className="mt-8 max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3.5">
                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex items-center space-x-3.5 hover:bg-white/20 transition">
                    <div className="w-10 h-10 rounded-xl bg-[#A3E635]/20 border border-[#A3E635]/40 flex items-center justify-center text-[#A3E635] flex-shrink-0">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{ui.stat_courts}</p>
                      <p className="text-[11px] text-blue-200 font-semibold">
                        {ui.stat_courts_sub}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex items-center space-x-3.5 hover:bg-white/20 transition">
                    <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white flex-shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{ui.stat_hours}</p>
                      <p className="text-[11px] text-blue-200 font-semibold">
                        {ui.stat_hours_sub}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex items-center space-x-3.5 hover:bg-white/20 transition">
                    <div className="w-10 h-10 rounded-xl bg-[#A3E635]/20 border border-[#A3E635]/40 flex items-center justify-center text-[#A3E635] flex-shrink-0">
                      <Wind className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{ui.stat_climate}</p>
                      <p className="text-[11px] text-blue-200 font-semibold">
                        {ui.stat_climate_sub}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex items-center space-x-3.5 hover:bg-white/20 transition">
                    <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white flex-shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{ui.stat_parking}</p>
                      <p className="text-[11px] text-blue-200 font-semibold">
                        {ui.stat_parking_sub}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </header>

            <section className="max-w-7xl mx-auto px-6 py-12">
              <div className="mb-8 text-center max-w-xl mx-auto space-y-1.5">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {ui.section_explore}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  {ui.section_explore_sub}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {courts.map((court) => (
                  <div
                    key={court.id}
                    className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden hover:shadow-xl transition duration-300 flex flex-col group"
                  >
                    <div className="relative h-48 bg-slate-200 overflow-hidden">
                      <img
                        src={court.image}
                        alt={court.name[lang]}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"></div>

                      <div className="absolute top-3 left-3 right-3 flex justify-between items-center z-10">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${court.badgeBg} backdrop-blur-md shadow-sm`}
                        >
                          {court.tag}
                        </span>
                      </div>

                      <div className="absolute bottom-3 left-4 right-4 z-10 text-white">
                        <p className="text-[11px] font-semibold text-slate-300 drop-shadow">
                          {ui.pickleball_court}
                        </p>
                        <p className="text-lg font-extrabold tracking-tight drop-shadow-md">
                          {court.shortName}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                          {court.name[lang]}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed font-medium min-h-[2.5rem]">
                          {court.description[lang]}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => setDetailModalCourt(court)}
                          className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-[#2563EB] transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{ui.btn_view_photo}</span>
                        </button>

                        <button
                          onClick={() => goToBookingPage(court.id, { step: 1 })}
                          className="px-3.5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-full text-xs font-bold transition shadow-sm cursor-pointer inline-flex items-center space-x-1.5 whitespace-nowrap"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{ui.btn_book_this}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="max-w-7xl mx-auto px-6 pb-14">
              <div className="mb-6 text-center max-w-xl mx-auto space-y-1.5">
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {lang === 'zh' ? '场馆平面图' : lang === 'ms' ? 'Pelan Lantai Dewan' : 'Hall Floor Plan'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  {lang === 'zh'
                    ? '四块球场的实际位置 —— 约球友时说「B 场」就不会跑错边'
                    : lang === 'ms'
                    ? 'Kedudukan sebenar 4 gelanggang — tak salah gelanggang bila ajak kawan'
                    : 'Where each court actually sits — no more showing up at the wrong one'}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 sm:gap-6 items-start">
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-3 sm:p-5">
                  {floorPlanError ? (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center">
                      <MapPin className="w-9 h-9 text-slate-300 mx-auto mb-3" />
                      <p className="text-xs sm:text-sm font-bold text-slate-500">
                        {lang === 'zh'
                          ? '平面图暂时没能加载'
                          : lang === 'ms'
                          ? 'Pelan lantai tidak dapat dimuatkan'
                          : 'Floor plan image is unavailable'}
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium mt-1">
                        {lang === 'zh'
                          ? 'A 场最靠 Pusat Penjaja，B / C 居中，D 靠 Stor / Pantry 出入口'
                          : lang === 'ms'
                          ? 'A dekat Pusat Penjaja, B/C di tengah, D dekat Stor / Pantry'
                          : 'A by Pusat Penjaja, B & C in the middle, D by the Stor / Pantry doors'}
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsLayoutModalOpen(true)}
                      className="relative block w-full cursor-pointer group rounded-2xl overflow-hidden border border-slate-200 bg-slate-50"
                      title={lang === 'zh' ? '点击放大' : 'Click to enlarge'}
                    >
                      <img
                        src={FLOOR_PLAN_IMG}
                        alt={lang === 'zh' ? '场馆平面图' : 'Hall floor plan'}
                        loading="lazy"
                        decoding="async"
                        onError={() => setFloorPlanError(true)}
                        className="w-full h-auto max-h-[520px] object-contain transition duration-300 group-hover:scale-[1.01]"
                      />
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/75 text-white text-[11px] font-bold backdrop-blur-sm">
                        <Eye className="w-3.5 h-3.5" />
                        {lang === 'zh' ? '放大查看' : lang === 'ms' ? 'Lihat besar' : 'Enlarge'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {courts.map((court) => (
                    <button
                      key={court.id}
                      onClick={() => goToBookingPage(court.id, { step: 1 })}
                      className="w-full text-left bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition p-3 flex items-center gap-3 cursor-pointer"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#2563EB] text-white font-black text-sm flex items-center justify-center flex-shrink-0">
                        {court.shortName}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs sm:text-sm font-extrabold text-slate-800 truncate">
                          {court.name[lang]}
                        </span>
                        <span className="block text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5">
                          {COURT_POSITION[court.id][lang] || COURT_POSITION[court.id].en}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
                    </button>
                  ))}

                  <p className="text-[11px] text-slate-400 font-medium px-1 pt-1 leading-relaxed">
                    {lang === 'zh'
                      ? '小提示：报到时说「我在 B 场」比说「中间那场」清楚得多。'
                      : lang === 'ms'
                      ? 'Tip: sebut "Gelanggang B" lebih jelas daripada "yang tengah".'
                      : 'Tip: saying "Court B" beats "the middle one" every time.'}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {currentPage === 'my-bookings' && (
          <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 animate-in fade-in duration-300">
            <div className="flex items-center mb-8 pb-6 border-b border-slate-200">
              <button
                onClick={handleBackFromMyBookings}
                className="inline-flex items-center space-x-1 sm:space-x-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 px-3 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {previousPage === 'admin' && isAdmin
                    ? (lang === 'zh' ? '返回后台' : lang === 'ms' ? 'Kembali ke Admin' : 'Back to Admin')
                    : (lang === 'zh' ? '返回主页' : lang === 'ms' ? 'Kembali' : 'Back')}
                </span>
              </button>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 ml-4">
                {lang === 'zh' ? '我的预订记录' : lang === 'ms' ? 'Sejarah Tempahan Saya' : 'My Bookings'}
              </h2>
            </div>

            {loadingBookings ? (
              <div className="text-center py-20 text-slate-500 font-bold">Loading...</div>
            ) : userBookings.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
                <List className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-lg font-bold text-slate-500">
                  {lang === 'zh' ? '您还没有任何预订记录' : lang === 'ms' ? 'Anda belum mempunyai sebarang tempahan' : 'You have no bookings yet.'}
                </p>
                <button onClick={() => goToBookingPage(null, { step: 1 })} className="mt-6 px-6 py-3 bg-[#2563EB] text-white rounded-full font-bold cursor-pointer hover:bg-blue-700 transition">
                  {lang === 'zh' ? '立即预订' : lang === 'ms' ? 'Tempah Sekarang' : 'Book Now'}
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {userBookings.map((booking) => {
                  const groupedSlots = {};
                  (booking.slots || []).forEach((slot) => {
                    const [cId, h] = slot.split('-');
                    if (!groupedSlots[cId]) groupedSlots[cId] = [];
                    groupedSlots[cId].push(parseInt(h, 10));
                  });

                  const formattedSlots = Object.keys(groupedSlots).map((cId) => {
                    const hours = groupedSlots[cId].sort((a, b) => a - b);
                    const ranges = [];
                    let start = hours[0];
                    let prev = hours[0];
                    for (let i = 1; i < hours.length; i++) {
                      if (hours[i] === prev + 1) {
                        prev = hours[i];
                      } else {
                        ranges.push({ start, end: prev });
                        start = hours[i];
                        prev = hours[i];
                      }
                    }
                    ranges.push({ start, end: prev });
                    const rangeStr = ranges.map((r) => `${formatHourPoint(r.start)} - ${formatHourPoint(r.end + 1)}`).join(', ');
                    const cObj = courts.find((c) => c.id === parseInt(cId, 10));
                    return `Court ${cObj?.shortName || cId}: ${rangeStr}`;
                  }).join(' | ');

                  const affectedSlots = (booking.slots || []).filter((slot) => {
                    const [cIdStr, hStr] = slot.split('-');
                    const cId = parseInt(cIdStr, 10);
                    const h = parseInt(hStr, 10);
                    return userBookingBlocks.some(
                      (blk) =>
                        blk.block_date === booking.booking_date &&
                        blk.court_id === cId &&
                        h >= blk.start_hour &&
                        h < blk.end_hour
                    );
                  });
                  const hasMaintConflict =
                    booking.status !== 'cancelled' && affectedSlots.length > 0;

                  return (
                    <div
                      key={booking.id}
                      className="relative bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row md:items-stretch hover:shadow-md transition"
                    >
                      <div className={`w-full md:w-2 h-2 md:h-auto ${
                        booking.status === 'confirmed' ? 'bg-emerald-500' :
                        booking.status === 'pending' ? 'bg-amber-400' :
                        'bg-slate-300'
                      }`}></div>

                      <div className="flex-1 p-5 sm:p-6 flex flex-col md:flex-row justify-between gap-6">

                        <div className="space-y-3 flex-1">
                          <div className="flex items-center gap-3 mb-1 flex-wrap">
                            <span className="font-mono font-black text-xl text-slate-800 tracking-tight whitespace-nowrap">{booking.booking_id}</span>
                            <span className={`px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider ${
                              booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                              booking.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-100 text-slate-500'
                            }`}>
                              {booking.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-slate-700 font-semibold bg-slate-50 w-fit px-3 py-1.5 rounded-lg border border-slate-100">
                            <Calendar className="w-4 h-4 text-[#2563EB]" />
                            <span>{booking.booking_date}</span>
                          </div>

                          <div className="flex items-start gap-2 text-slate-600 font-medium">
                            <Clock className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                            <span className="leading-relaxed text-sm">{formattedSlots}</span>
                          </div>

                          {hasMaintConflict && (
                            <div className="mt-2 p-3 rounded-xl bg-orange-50 border border-orange-300 text-orange-800 text-xs font-bold flex items-start gap-2 max-w-xl">
                              <Wrench className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                              <div>
                                <p>
                                  {lang === 'zh'
                                    ? '⚠️ 场地维护通知：您预订的部分时段正处于场馆清理/维修中。'
                                    : lang === 'ms'
                                    ? '⚠️ Notis Penyelenggaraan: Sebahagian slot anda terlibat dengan penyelenggaraan.'
                                    : '⚠️ Maintenance Alert: One or more of your booked slots overlap with court maintenance.'}
                                </p>
                                <p className="text-[11px] font-medium text-orange-700 mt-0.5">
                                  {lang === 'zh'
                                    ? '管理员将尽快联系您安排免费换场或全额退款。'
                                    : lang === 'ms'
                                    ? 'Admin akan menghubungi anda untuk tukar gelanggang atau bayaran balik penuh.'
                                    : 'Admin will contact you shortly to arrange a free court transfer or full refund.'}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col justify-center items-start md:items-end gap-3 md:pl-6 md:border-l border-slate-100">
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Total Amount</p>
                            <p className="text-3xl font-black text-[#2563EB]">RM {booking.total_price}</p>
                          </div>

                          <div className="flex flex-wrap md:flex-nowrap items-center gap-1.5 w-full md:w-auto mt-1">
                            <button
                              onClick={() => handleShareBooking(booking)}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#2563EB] rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-blue-200 whitespace-nowrap"
                              title="Share Booking"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>{lang === 'zh' ? '分享' : lang === 'ms' ? 'Kongsi' : 'Share'}</span>
                            </button>

                            <button
                              onClick={() => setCompletedBooking(booking)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-slate-200 whitespace-nowrap"
                              title="View Receipt & Invoice"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{lang === 'zh' ? '发票' : lang === 'ms' ? 'Invois' : 'Invoice'}</span>
                            </button>

                            <a
                              href={VENUE_INFO.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-slate-200 whitespace-nowrap"
                              title="Open in Google Maps"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                              <span>{lang === 'zh' ? '导航' : lang === 'ms' ? 'Lokasi' : 'Map'}</span>
                            </a>

                            {['pending', 'confirmed'].includes(booking.status) && (
                              <>
                                {!hasMaintConflict && (
                                  <button
                                    onClick={() => handleOpenExtendModal(booking)}
                                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-slate-200 whitespace-nowrap"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{lang === 'zh' ? '延长' : lang === 'ms' ? 'Lanjut' : 'Extend'}</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => setSelectedCancelBooking(booking)}
                                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border border-rose-200 whitespace-nowrap"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>{lang === 'zh' ? '取消' : lang === 'ms' ? 'Batal' : 'Cancel'}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        )}

        {currentPage === 'booking' && (
          <main className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-10 animate-in fade-in duration-300 print-hidden">

            {bookingStep === 1 && (
              <div className="max-w-3xl mx-auto animate-in slide-in-from-right-4 duration-300">
                <div className="relative mb-8 pb-6 border-b border-slate-200 flex flex-col items-center justify-center min-h-[88px]">
                  <button
                    onClick={goToHomePage}
                    className="absolute left-0 top-1/2 -translate-y-1/2 inline-flex items-center space-x-1 sm:space-x-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 px-3 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">{ui.btn_back_showcase}</span>
                  </button>

                  <div className="text-center px-4">
                    <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                      {ui.booking_title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                      {ui.booking_sub}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 sm:p-7 shadow-sm border border-slate-200 mb-8">
                  <div className="flex justify-between items-center mb-4 sm:mb-6 flex-wrap gap-3">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center space-x-2.5">
                      <Calendar className="w-5 h-5 text-[#2563EB]" />
                      <span className="text-base sm:text-lg">
                        {t.label_select_date || 'Select Date'}
                      </span>
                    </h2>
                    <input
                      type="date"
                      value={selectedDate}
                      min={getLocalDateStr()}
                      onChange={(e) => {
                        const newDateStr = e.target.value;
                        setSelectedDate(newDateStr);

                        const today = parseLocalDate(getLocalDateStr());
                        const selected = parseLocalDate(newDateStr);
                        const daysFromToday = Math.round((selected - today) / 86400000);

                        if (daysFromToday >= 0 && daysFromToday < 7) {
                          setBaseDateStr(getLocalDateStr());
                        } else {
                          const d = new Date(selected);
                          d.setDate(d.getDate() - 3);
                          setBaseDateStr(getLocalDateStr(d));
                        }
                      }}
                      className="text-sm bg-slate-50 border border-slate-300 rounded-lg px-3 sm:px-4 py-2 font-bold text-slate-700 focus:outline-none cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 sm:gap-3">
                    {dynamicSevenDays.map((d) => {
                      const isSelected = selectedDate === d.isoDate;
                      return (
                        <button
                          key={d.isoDate}
                          onClick={() => setSelectedDate(d.isoDate)}
                          className={`py-2.5 sm:py-3.5 px-1 sm:px-2 rounded-2xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md scale-[1.02]'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50 hover:border-blue-200'
                          }`}
                        >
                          <span
                            className={`text-[10px] sm:text-[11px] font-bold ${
                              isSelected ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {d.dayName}
                          </span>
                          <span className="text-sm sm:text-base font-bold mt-1">{d.monthDay}</span>
                          <span
                            className={`text-[9px] sm:text-[10px] font-black mt-1 ${
                              isSelected
                                ? 'text-blue-100'
                                : d.isWeekend
                                ? 'text-amber-600'
                                : 'text-slate-400'
                            }`}
                          >
                            RM {d.startingPrice}+
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setBookingStep(2);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="w-full py-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white rounded-full text-base font-black shadow-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{ui.btn_next_time}</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {bookingStep === 2 && (
              <div ref={slotsSectionRef} className="animate-in slide-in-from-left-4 duration-300">
                <div className="relative mb-6 sm:mb-8 pb-6 border-b border-slate-200 flex flex-col items-center justify-center min-h-[88px]">
                  <button
                    onClick={() => {
                      setBookingStep(1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="absolute left-0 top-1/2 -translate-y-1/2 inline-flex items-center space-x-1 sm:space-x-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 px-3 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">{ui.btn_back_date}</span>
                  </button>

                  <div className="pl-14 pr-2 sm:px-16 text-center">
                    <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                      {ui.booking_title_step2}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                      {ui.booking_sub_step2}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px] gap-6 sm:gap-8">
                  <div className="space-y-4 sm:space-y-5 min-w-0">

                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-2 flex-wrap">
                        <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.12em] text-slate-500 flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-[#2563EB] text-white text-[9px] font-black flex items-center justify-center">1</span>
                          {lang === 'zh' ? '选择球场' : lang === 'ms' ? 'Pilih Gelanggang' : 'Select Court'}
                        </p>
                        <span className="flex items-center gap-2 sm:gap-3">
                          <span className="text-[10px] sm:text-[11px] font-bold text-slate-400">
                            {lang === 'zh'
                              ? '已选时段会归到对应球场'
                              : lang === 'ms'
                              ? 'Slot dikira ikut gelanggang'
                              : 'Slots count per court'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsLayoutModalOpen(true)}
                            className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            <MapPin className="w-3 h-3" />
                            {lang === 'zh' ? '平面图' : lang === 'ms' ? 'Pelan lantai' : 'Floor plan'}
                          </button>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                        {courts.map((court) => {
                          const count = courtSelectedCount(court.id);
                          const isActive = activeCourtId === court.id;
                          return (
                            <button
                              key={court.id}
                              onClick={() => setActiveCourtId(court.id)}
                              className={`relative text-left rounded-2xl overflow-hidden border-2 transition-all cursor-pointer p-0 ${
                                isActive
                                  ? 'border-[#2563EB] shadow-xl shadow-blue-500/40 -translate-y-0.5 ring-4 ring-blue-500/15'
                                  : 'bg-white border-slate-200 hover:border-blue-300 hover:-translate-y-0.5 hover:shadow-md'
                              }`}
                            >
                              <div className="relative h-[74px] sm:h-[92px] overflow-hidden bg-slate-900">
                                <img
                                  src={court.image}
                                  alt={court.name[lang]}
                                  loading="lazy"
                                  decoding="async"
                                  className={`w-full h-full object-cover transition duration-300 ${
                                    isActive ? 'scale-105' : ''
                                  }`}
                                />
                                <div
                                  className={`absolute inset-0 ${
                                    isActive
                                      ? 'bg-gradient-to-t from-blue-700/90 via-blue-700/25 to-transparent'
                                      : 'bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent'
                                  }`}
                                />

                                {isActive && (
                                  <span className="absolute top-1.5 right-1.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#A3E635] text-slate-950 border-2 border-white shadow-md flex items-center justify-center">
                                    <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[4]" />
                                  </span>
                                )}

                                <span
                                  className={`absolute left-1.5 bottom-1.5 min-w-[22px] h-[22px] px-1.5 rounded-lg flex items-center justify-center text-[11px] sm:text-xs font-black shadow-md ${
                                    isActive ? 'bg-[#A3E635] text-slate-950' : 'bg-white/95 text-slate-900'
                                  }`}
                                >
                                  {court.shortName}
                                </span>

                                {count > 0 && (
                                  <span
                                    className={`absolute right-1.5 bottom-1.5 text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-md ${
                                      isActive ? 'bg-[#A3E635] text-slate-950' : 'bg-[#2563EB] text-white'
                                    }`}
                                  >
                                    {count} {lang === 'zh' ? '段' : 'slot'}
                                  </span>
                                )}
                              </div>

                              <div
                                className={`px-2 py-1.5 ${
                                  isActive ? 'bg-gradient-to-br from-[#2563EB] to-[#1D4ED8]' : 'bg-white'
                                }`}
                              >
                                <p
                                  className={`text-[11px] sm:text-xs font-extrabold truncate ${
                                    isActive ? 'text-white' : 'text-slate-800'
                                  }`}
                                >
                                  {ui.court} {court.shortName}
                                </p>
                                <p
                                  className={`text-[9px] sm:text-[10px] font-bold truncate ${
                                    isActive ? 'text-blue-100' : 'text-slate-400'
                                  }`}
                                >
                                  {court.tag}
                                </p>
                                <p
                                  className={`text-[9px] sm:text-[10px] font-extrabold mt-0.5 truncate ${
                                    isActive ? 'text-[#A3E635]' : 'text-slate-300'
                                  }`}
                                >
                                  {isActive
                                    ? `● ${lang === 'zh' ? '正在预约此场' : lang === 'ms' ? 'Sedang ditempah' : 'Now booking'}`
                                    : lang === 'zh'
                                    ? '点击切换'
                                    : lang === 'ms'
                                    ? 'Klik tukar'
                                    : 'Tap to switch'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4 text-[11px] sm:text-sm font-bold text-slate-600 flex-wrap">
                      <div className="flex items-center space-x-2">
                        <span className="w-4 h-4 rounded-md bg-emerald-50/40 border-2 border-emerald-400/80 shadow-sm"></span>
                        <span>{ui.status_available}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-4 h-4 rounded-md bg-[#2563EB] shadow-md"></span>
                        <span>{ui.status_selected}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-4 h-4 rounded-md bg-slate-200 border border-slate-300"></span>
                        <span>{ui.status_booked}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="w-4 h-4 rounded-md bg-orange-100 border-2 border-orange-400"></span>
                        <span>{ui.status_maintenance}</span>
                      </div>
                    </div>

                    {!activeCourt ? (
                      <div className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-8 sm:p-12 text-center shadow-sm">
                        <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                          <Trophy className="w-7 h-7 text-slate-300" />
                        </div>
                        <p className="font-black text-slate-700 text-base sm:text-lg">
                          {lang === 'zh'
                            ? '请先选择要预约的球场'
                            : lang === 'ms'
                            ? 'Sila pilih gelanggang dahulu'
                            : 'Please choose a court first'}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 max-w-sm mx-auto">
                          {lang === 'zh'
                            ? '点上方带照片的卡片，选好球场后可用时段就会出现在这里'
                            : lang === 'ms'
                            ? 'Klik kad bergambar di atas, slot tersedia akan dipaparkan di sini'
                            : 'Tap a court card above — available slots will appear here'}
                        </p>
                      </div>
                    ) : (
                      <div className="bg-white rounded-3xl shadow-lg ring-4 ring-blue-500/10 transition-all rounded-t-3xl">
                        <div className="sticky top-[60px] sm:top-[76px] z-20 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-4 sm:px-6 py-3 sm:py-5 flex justify-between items-center flex-wrap gap-2 sm:gap-3 shadow-md">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white text-[#2563EB] font-black text-lg sm:text-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                              {activeCourt.shortName}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] text-blue-200">
                                {lang === 'zh'
                                  ? '你正在预约'
                                  : lang === 'ms'
                                  ? 'Anda sedang menempah'
                                  : 'You are booking'}
                              </p>
                              <h3 className="font-black text-base sm:text-xl text-white tracking-tight leading-tight flex items-center gap-2 flex-wrap">
                                <span className="truncate">{activeCourt.name[lang]}</span>
                                <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[9px] sm:text-[10px] font-bold text-blue-50">
                                  {activeCourt.tag}
                                </span>
                              </h3>
                              <p className="text-[10px] sm:text-xs text-blue-100 font-medium mt-0.5 truncate hidden sm:block">
                                {ui.step_select_time_sub}
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold border bg-white/10 text-white border-white/20 backdrop-blur-md whitespace-nowrap">
                            {courtSelectedCount(activeCourt.id) > 0
                              ? `${courtSelectedCount(activeCourt.id)} ${lang === 'zh' ? '个时段' : lang === 'ms' ? 'slot' : 'slot(s)'}`
                              : `${ui.court} ${activeCourt.shortName}`}
                          </span>
                        </div>

                        {loadingAvailability ? (
                          <div className="p-4 sm:p-7 space-y-5 sm:space-y-7 rounded-b-3xl pt-6 sm:pt-7">
                            {[0, 1, 2].map((g) => (
                              <div key={g}>
                                <div className="h-5 w-40 bg-slate-200 rounded animate-pulse mb-4"></div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                  {[0, 1, 2, 3, 4, 5].map((i) => (
                                    <div
                                      key={i}
                                      className="h-20 bg-slate-100 rounded-xl animate-pulse"
                                    ></div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 sm:p-7 space-y-6 sm:space-y-8 bg-slate-50/50 rounded-b-3xl pt-6 sm:pt-7">
                            {TIME_GROUPS.map((group) => (
                              <div
                                key={group.key}
                                className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm"
                              >
                                <div className="flex items-center justify-between mb-3 sm:mb-4 pb-2 sm:pb-3 border-b border-slate-100">
                                  <div className="flex items-center space-x-2 sm:space-x-3">
                                    <div className={`p-1.5 sm:p-2 rounded-xl border ${group.iconBg} shadow-sm`}>
                                      {group.icon}
                                    </div>
                                    <div>
                                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                                        {group.label[lang]}
                                      </h4>
                                      <p className="text-[10px] sm:text-xs text-slate-400 font-semibold">
                                        {formatHourPoint(group.hours[0])} –{' '}
                                        {formatHourPoint(group.hours[group.hours.length - 1] + 1)}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3.5">
                                  {group.hours.map((hour) => {
                                    const booked = isSlotBooked(activeCourt.id, hour);
                                    const blocked = isSlotBlocked(activeCourt.id, hour);
                                    const past = isSlotPast(hour);
                                    const isSelected = selectedSlots.includes(
                                      `${activeCourt.id}-${hour}`
                                    );
                                    const price = getSlotPrice(selectedDate, hour);
                                    const isPeak = hour >= PRICING.peakHour.from;
                                    const disabled = booked || past || blocked;
                                    const blockReason = blocked
                                      ? getBlockReason(activeCourt.id, hour)
                                      : '';

                                    return (
                                      <button
                                        key={hour}
                                        disabled={disabled}
                                        onClick={() => handleSlotClick(activeCourt.id, hour)}
                                        title={blocked ? blockReason : ''}
                                        className={`relative py-2.5 sm:py-3.5 px-2 sm:px-3 rounded-2xl text-xs sm:text-sm font-extrabold transition-all duration-200 flex flex-col items-center justify-center border-2 cursor-pointer group ${
                                          blocked
                                            ? 'bg-orange-50 border-orange-300 text-orange-800 cursor-not-allowed'
                                            : booked
                                            ? 'bg-slate-100/80 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                                            : past
                                            ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed opacity-50'
                                            : isSelected
                                            ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-xl shadow-blue-500/30 scale-[1.02] ring-4 ring-blue-500/20'
                                            : 'bg-emerald-50/40 border-emerald-400/80 hover:border-emerald-500 text-slate-800 hover:bg-emerald-100/60 shadow-sm hover:shadow-md hover:-translate-y-0.5'
                                        }`}
                                      >
                                        {isPeak && !disabled && (
                                          <span
                                            className={`absolute top-1 sm:top-1.5 right-1 sm:right-1.5 text-[8px] sm:text-[9px] font-black px-1 sm:px-1.5 py-0.5 rounded-full shadow-sm ${
                                              isSelected
                                                ? 'bg-[#A3E635] text-slate-950'
                                                : 'bg-rose-500 text-white'
                                            }`}
                                          >
                                            PEAK
                                          </span>
                                        )}

                                        {blocked ? (
                                          <span className="absolute top-1 sm:top-1.5 right-1 sm:right-1.5 text-[8px] sm:text-[9px] font-black px-1 sm:px-1.5 py-0.5 rounded-full shadow-sm bg-orange-500 text-white">
                                            {ui.maint_label}
                                          </span>
                                        ) : past && !booked ? (
                                          <span className="absolute top-1 sm:top-1.5 right-1 sm:right-1.5 text-[8px] sm:text-[9px] font-black px-1 sm:px-1.5 py-0.5 rounded-full shadow-sm bg-slate-200 text-slate-500">
                                            {lang === 'zh' ? '已过' : lang === 'ms' ? 'TAMAT' : 'PAST'}
                                          </span>
                                        ) : null}

                                        <div className="flex items-center space-x-1 sm:space-x-1.5 my-0.5">
                                          {blocked ? (
                                            <Wrench className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600 flex-shrink-0" />
                                          ) : booked ? (
                                            <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 flex-shrink-0" />
                                          ) : past ? (
                                            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 flex-shrink-0" />
                                          ) : isSelected ? (
                                            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white stroke-[3] flex-shrink-0" />
                                          ) : (
                                            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 group-hover:scale-110 transition flex-shrink-0" />
                                          )}
                                          <span
                                            className={`tracking-tight text-[10px] sm:text-sm font-extrabold ${
                                              booked && !blocked ? 'line-through' : ''
                                            }`}
                                          >
                                            {formatFullTimeRange(hour)}
                                          </span>
                                        </div>

                                        {blocked && blockReason && (
                                          <span className="text-[9px] sm:text-[10px] text-orange-700 font-bold mt-0.5 line-clamp-1 max-w-full px-1">
                                            {blockReason}
                                          </span>
                                        )}

                                        <span
                                          className={`text-[10px] sm:text-xs font-black mt-1 px-2 sm:px-2.5 py-0.5 rounded-full ${
                                            isSelected
                                              ? 'bg-white/20 text-white'
                                              : blocked
                                              ? 'bg-orange-100 text-orange-800'
                                              : booked || past
                                              ? 'text-slate-400'
                                              : 'bg-emerald-100 text-emerald-800 font-extrabold'
                                          }`}
                                        >
                                          RM {price}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <aside className="lg:col-span-1">
                    <div className="lg:sticky lg:top-28 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
                      <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-100">
                        <ShoppingBag className="w-5 h-5 text-[#2563EB]" />
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                          {ui.summary_title}
                        </h3>
                      </div>

                      {selectedSlots.length === 0 ? (
                        <div className="text-center py-10">
                          <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 flex items-center justify-center mb-4">
                            <ShoppingBag className="w-7 h-7 text-slate-300" />
                          </div>
                          <p className="text-sm text-slate-400 font-semibold">
                            {ui.summary_empty}
                          </p>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                            {selectedSlots.map((slotKey) => {
                              const [courtId, hourStr] = slotKey.split('-');
                              const hour = parseInt(hourStr, 10);
                              const courtObj = courts.find(
                                (c) => c.id === parseInt(courtId, 10)
                              );
                              const slotPrice = getSlotPrice(selectedDate, hour);
                              return (
                                <div
                                  key={slotKey}
                                  className="flex justify-between items-center text-sm bg-slate-50 p-3 rounded-xl border border-slate-200"
                                >
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                                      <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#2563EB] text-white text-[9px] font-black flex-shrink-0">
                                        {courtObj?.shortName}
                                      </span>
                                      <span className="truncate">
                                        {ui.court} {courtObj?.shortName}
                                      </span>
                                    </p>
                                    <p className="text-slate-500 text-xs mt-0.5">
                                      {formatFullTimeRange(hour)}
                                    </p>
                                  </div>
                                  <div className="flex items-center space-x-2.5 flex-shrink-0">
                                    <span className="font-black text-[#2563EB] text-sm">
                                      RM {slotPrice}
                                    </span>
                                    <button
                                      onClick={() =>
                                        handleSlotClick(parseInt(courtId, 10), hour)
                                      }
                                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                      title="Remove"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                            <span className="text-sm font-bold text-slate-600 uppercase tracking-wider">
                              {ui.summary_total}
                            </span>
                            <span className="text-3xl font-black text-[#2563EB]">
                              RM {totalPrice}
                            </span>
                          </div>

                          <button
                            onClick={handleCheckoutClick}
                            className="w-full py-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white rounded-full text-base font-black shadow-md transition cursor-pointer"
                          >
                            {t.btn_book_now}
                          </button>
                        </>
                      )}
                    </div>
                  </aside>
                </div>
              </div>
            )}
          </main>
        )}

        {currentPage === 'admin' && (
          <AdminPage onBack={goToHomePage} lang={lang} />
        )}
      </div>

      <footer className="max-w-7xl w-full mx-auto px-6 pt-8 pb-8 mt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 print-hidden">
        <div className="text-center sm:text-left">
          <p className="text-sm font-extrabold text-slate-800">{VENUE_INFO.name}</p>
          <p className="text-xs text-slate-500 mt-0.5">{VENUE_INFO.address}</p>
          <p className="text-[11px] text-slate-400 mt-1.5 font-semibold">
            Powered by <span className="font-extrabold text-[#2563EB]">{BRAND.name}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setIsPolicyModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-sm text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#2563EB]" />
            <span>
              {lang === 'zh'
                ? '场馆规则与退改政策'
                : lang === 'ms'
                ? 'Polisi & Peraturan'
                : 'Centre Policy'}
            </span>
          </button>

          <a
            href={VENUE_INFO.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#2563EB] border border-blue-200 shadow-sm text-xs sm:text-sm font-bold transition"
          >
            <MapPin className="w-4 h-4" />
            <span>Google Maps</span>
          </a>
        </div>
      </footer>

      {selectedSlots.length > 0 && bookingStep === 2 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-xl w-[92%] sm:w-[90%] bg-slate-900 text-white p-3 sm:p-4 rounded-3xl shadow-2xl border border-slate-800 transition-all animate-in slide-in-from-bottom-5 duration-300 lg:hidden print-hidden">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center space-x-2 sm:space-x-3.5 min-w-0">
              <div className="p-2 sm:p-2.5 bg-[#2563EB]/20 text-[#A3E635] rounded-xl border border-[#2563EB]/30 flex-shrink-0">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-slate-300 font-medium flex items-center gap-1 flex-wrap">
                  {[...new Set(selectedSlots.map((s) => s.split('-')[0]))].map((cId) => {
                    const cObj = courts.find((c) => c.id === parseInt(cId, 10));
                    return (
                      <span
                        key={cId}
                        className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#A3E635] text-slate-950 text-[9px] font-black"
                      >
                        {cObj?.shortName}
                      </span>
                    );
                  })}
                  <span>
                    {selectedSlots.length} {selectedSlots.length === 1 ? 'slot' : 'slots'}
                  </span>
                </p>
                <p className="text-base sm:text-lg font-extrabold text-[#A3E635]">
                  RM {totalPrice}
                </p>
              </div>
            </div>

            <button
              onClick={handleCheckoutClick}
              className="px-4 sm:px-6 py-2 sm:py-2.5 bg-[#A3E635] hover:bg-[#8ee01d] active:scale-95 text-slate-900 text-xs font-extrabold rounded-full shadow-md transition cursor-pointer whitespace-nowrap"
            >
              {t.btn_book_now}
            </button>
          </div>
        </div>
      )}

      {detailModalCourt && (
        <div
          onClick={() => setDetailModalCourt(null)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-w-lg w-full transform transition-all"
          >
            <button
              onClick={() => setDetailModalCourt(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/60 text-white hover:bg-slate-900 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative h-60 bg-slate-200 overflow-hidden">
              <img
                src={detailModalCourt.image}
                alt={detailModalCourt.name[lang]}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"></div>

              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${detailModalCourt.badgeBg} mb-2 shadow-sm`}
                >
                  {detailModalCourt.tag}
                </span>
                <h3 className="text-2xl font-black drop-shadow-md">
                  {detailModalCourt.name[lang]}
                </h3>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {detailModalCourt.description[lang]}
              </p>

              <div className="pt-2">
                <h4 className="text-sm font-bold text-slate-900 mb-2.5">
                  {ui.modal_features_title}
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {detailModalCourt.features[lang].map((feat) => (
                    <div
                      key={feat}
                      className="flex items-center space-x-2 text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 p-2.5 rounded-xl border border-slate-200"
                    >
                      <Check className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => {
                    const targetId = detailModalCourt.id;
                    setDetailModalCourt(null);
                    goToBookingPage(targetId, { step: 1 });
                  }}
                  className="flex-1 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-full text-sm font-bold transition shadow-md cursor-pointer"
                >
                  {ui.btn_proceed_book} {detailModalCourt.shortName}
                </button>

                <button
                  onClick={() => setIsLayoutModalOpen(true)}
                  className="flex-1 py-3.5 bg-white hover:bg-blue-50 text-[#2563EB] border border-blue-200 rounded-full text-sm font-bold transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4" />
                  {lang === 'zh' ? '看它在哪一场' : lang === 'ms' ? 'Lihat kedudukan' : 'Show on plan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAuthModalOpen && (
        <div
          onClick={() => setIsAuthModalOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 p-7 max-w-sm w-full transform transition-all"
          >
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-5 pr-6">
              <div className="p-2.5 bg-blue-50 text-[#2563EB] rounded-xl border border-blue-100">
                {authMode === 'login' ? (
                  <ShieldCheck className="w-6 h-6" />
                ) : (
                  <UserPlus className="w-6 h-6" />
                )}
              </div>
              <h2 className="text-lg font-bold text-slate-800">
                {authMode === 'login' ? t.login_title : t.signup_title}
              </h2>
            </div>

            <form onSubmit={handleAuthSubmit}>
              {authMode === 'signup' && (
                <>
                  <div className="mb-3.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
                      {t.full_name}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 text-sm focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none transition font-medium"
                    />
                  </div>
                  <div className="mb-3.5">
                    <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
                      {t.phone}
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+60 12-345 6789"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 text-sm focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none transition font-medium"
                    />
                  </div>
                </>
              )}

              <div className="mb-3.5">
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
                  {t.email}
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 text-sm focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none transition font-medium"
                />
              </div>

              <div className="mb-5">
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">
                  {t.password}
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-3 text-sm focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none transition font-medium"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 text-sm bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white rounded-full font-bold shadow-md transition mb-4 cursor-pointer"
              >
                {authMode === 'login' ? t.btn_login : t.btn_signup}
              </button>

              <div className="text-center text-xs sm:text-sm text-slate-500 font-medium">
                {authMode === 'login' ? (
                  <p>
                    {t.no_account}{' '}
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className="text-[#2563EB] font-bold hover:underline cursor-pointer ml-1"
                    >
                      {t.btn_signup}
                    </button>
                  </p>
                ) : (
                  <p>
                    {t.has_account}{' '}
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="text-[#2563EB] font-bold hover:underline cursor-pointer ml-1"
                    >
                      {t.btn_login}
                    </button>
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {isPaymentModalOpen && (
        <div
          onClick={() => setIsPaymentModalOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 max-w-md w-full transform transition-all max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={() => setIsPaymentModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 bg-blue-50 text-[#2563EB] rounded-xl border border-blue-100">
                <CreditCard className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">
                {lang === 'zh' ? '完成付款' : lang === 'ms' ? 'Selesaikan Pembayaran' : 'Complete Payment'}
              </h2>
            </div>

            <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 mb-4 text-xs sm:text-sm">
              <p className="font-bold text-slate-900 mb-1">
                {lang === 'zh' ? '银行转账信息：' : lang === 'ms' ? 'Maklumat Pindahan Bank:' : 'Bank Transfer Info:'} {PAYMENT_INFO.bankName}
              </p>
              <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 mb-2">
                <div>
                  <p className="text-[10px] text-slate-400 font-semibold">
                    {lang === 'zh' ? '账户名称' : lang === 'ms' ? 'NAMA AKAUN' : 'ACCOUNT NAME'}
                  </p>
                  <p className="font-bold text-slate-800 text-sm">
                    {PAYMENT_INFO.accountName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-semibold">
                    {lang === 'zh' ? '账户号码' : lang === 'ms' ? 'NOMBOR AKAUN' : 'ACCOUNT NUMBER'}
                  </p>
                  <p className="font-mono font-bold text-[#2563EB] text-base">
                    {PAYMENT_INFO.accountNumber}
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-700">
                {lang === 'zh' ? '应付总额：' : lang === 'ms' ? 'Jumlah Perlu Dibayar:' : 'Total Amount Due:'}{' '}
                <strong className="text-[#2563EB] font-bold text-base ml-1">
                  RM {totalPrice}
                </strong>
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-3 mb-4">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                {lang === 'zh' ? '你正在支付这笔预订' : lang === 'ms' ? 'Tempahan yang dibayar' : 'You are paying for'}
              </p>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-[#2563EB] flex-shrink-0" />
                <span className="text-xs font-bold text-slate-700">{selectedDate}</span>
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {selectedSlots.map((slotKey) => {
                  const [cId, hStr] = slotKey.split('-');
                  const cObj = courts.find((c) => c.id === parseInt(cId, 10));
                  return (
                    <div
                      key={slotKey}
                      className="flex items-center justify-between text-[11px] bg-slate-50 rounded-lg px-2 py-1"
                    >
                      <span className="font-black text-slate-700">
                        <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#2563EB] text-white text-[9px] font-black mr-1 align-middle">
                          {cObj?.shortName}
                        </span>
                        {formatFullTimeRange(parseInt(hStr, 10))}
                      </span>
                      <span className="font-bold text-[#2563EB]">
                        RM {getSlotPrice(selectedDate, parseInt(hStr, 10))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit}>
              <div className="mb-4">
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                  {lang === 'zh' ? '上传银行回执 / 收据 (PDF 或图片)' : lang === 'ms' ? 'Muat Naik Slip Bank / Resit (PDF atau Imej)' : 'Upload Bank Slip / Receipt (PDF or Image)'}
                </label>
                <div className="border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-[#2563EB] rounded-2xl p-4 text-center cursor-pointer transition">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setReceiptFile(e.target.files[0])}
                    className="hidden"
                    id="receipt-upload"
                  />
                  <label
                    htmlFor="receipt-upload"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <Upload className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs sm:text-sm font-bold text-[#2563EB]">
                      {receiptFile
                        ? receiptFile.name
                        : (lang === 'zh' ? '点击选择或拖拽收据到此处' : lang === 'ms' ? 'Klik untuk pilih atau seret resit di sini' : 'Click to select or drag receipt here')}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      {lang === 'zh' ? '最大文件大小：5MB' : lang === 'ms' ? 'Saiz fail maksimum: 5MB' : 'Max file size: 5MB'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="mb-5 bg-slate-100 p-3.5 rounded-2xl border border-slate-200">
                <label className="flex items-start space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 rounded text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                  />
                  <span className="text-xs text-slate-600 leading-tight">
                    {lang === 'zh' ? '我同意条款：必须至少在预订日期前 2 天取消才能获得退款。' :
                     lang === 'ms' ? 'Saya bersetuju dengan terma: Pembatalan mesti dibuat sekurang-kurangnya 2 hari sebelum tarikh tempahan untuk menerima bayaran balik.' :
                     'I agree to the terms: Cancellations must be made at least 2 days before the date of booking to receive a refund.'}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submittingPayment}
                className="w-full py-3.5 text-sm bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white rounded-full font-bold shadow-md transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submittingPayment
                  ? (lang === 'zh' ? '提交中...' : lang === 'ms' ? 'Menghantar...' : 'Submitting...')
                  : (lang === 'zh' ? '提交预订及凭证' : lang === 'ms' ? 'Hantar Tempahan & Slip' : 'Submit Booking & Slip')}
              </button>
            </form>
          </div>
        </div>
      )}

      {completedBooking && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-in zoom-in-95 duration-200 print:bg-white print:p-0">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-lg w-full relative max-h-[92vh] overflow-y-auto print:shadow-none print:max-w-none print:w-full print:max-h-none print-area">
            <button
              onClick={() => setCompletedBooking(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 print-hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-5">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-2.5">
                <Check className="w-7 h-7 text-emerald-600 stroke-[3]" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {lang === 'zh'
                  ? '预订已确认！🎉'
                  : lang === 'ms'
                  ? 'Tempahan anda telah disahkan! 🎉'
                  : 'Your booking is confirmed! 🎉'}
              </h2>
              <p className="text-sm font-extrabold text-slate-800 mt-2">
                {VENUE_INFO.name}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {VENUE_INFO.address}
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === 'zh' ? '付款信息' : lang === 'ms' ? 'Maklumat Pembayaran' : 'Payment Info'}
                </span>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  {lang === 'zh' ? '等待审批' : lang === 'ms' ? 'Menunggu Kelulusan' : 'Pending Approval'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    INV-{completedBooking.booking_id}
                  </p>
                  <p className="text-xl font-black text-[#2563EB]">
                    RM {completedBooking.total_price}.00
                  </p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 bg-white hover:bg-blue-50 text-[#2563EB] border border-blue-200 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm print-hidden"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'zh' ? '下载发票' : lang === 'ms' ? 'Muat Turun Invois' : 'Download Invoice'}</span>
                </button>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-5 space-y-2.5 text-sm">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  {lang === 'zh' ? '预订详情' : lang === 'ms' ? 'Butiran Tempahan' : 'Booking Details'}
                </span>
                <button
                  onClick={() => handleShareBooking(completedBooking)}
                  className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer print-hidden"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{lang === 'zh' ? '分享预订' : lang === 'ms' ? 'Kongsi' : 'Share this booking'}</span>
                </button>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Booking ID</span>
                <span className="font-mono font-bold text-slate-800">{completedBooking.booking_id}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">
                  {lang === 'zh' ? '日期' : lang === 'ms' ? 'Tarikh' : 'Date'}
                </span>
                <span className="font-bold text-slate-800">{completedBooking.booking_date}</span>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                <p className="text-xs font-bold text-slate-500">
                  {lang === 'zh' ? '预约场地与时段：' : lang === 'ms' ? 'Gelanggang & Slot Masa:' : 'Reserved Courts & Slots:'}
                </p>
                {(completedBooking.slots || []).map((slotKey) => {
                  const [cId, hStr] = slotKey.split('-');
                  const cObj = courts.find((c) => c.id === parseInt(cId, 10));
                  return (
                    <div
                      key={slotKey}
                      className="flex justify-between items-center bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    >
                      <span className="font-extrabold text-slate-800">
                        {ui.court} {cObj?.shortName || cId} • Pickleball Court Rental
                      </span>
                      <span className="font-bold text-[#2563EB]">
                        {formatFullTimeRange(parseInt(hStr, 10))}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 print-hidden">
              <p className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
                {lang === 'zh' ? '预订管理与须知' : lang === 'ms' ? 'Pengurusan Tempahan' : 'Booking Management'}
              </p>

              <button
                onClick={() => {
                  setCompletedBooking(null);
                  if (currentPage !== 'my-bookings') {
                    setPreviousPage(currentPage);
                  }
                  setCurrentPage('my-bookings');
                }}
                className="w-full p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition flex items-center justify-between cursor-pointer"
              >
                <span>{lang === 'zh' ? '管理我的预订' : lang === 'ms' ? 'Urus Tempahan Saya' : 'Manage My Bookings'}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {isLayoutModalOpen && (
        <div
          onClick={() => setIsLayoutModalOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex justify-center items-center p-3 sm:p-4 z-[100] animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 p-2.5 sm:p-3 w-full max-w-3xl h-[92vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-2 px-1 pb-2 flex-shrink-0">
              <p className="text-xs sm:text-sm font-black text-slate-800 truncate">
                {lang === 'zh' ? '场馆平面图' : lang === 'ms' ? 'Pelan Lantai' : 'Floor Plan'}
              </p>

              {!floorPlanError && isWideScreen && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => zoomPlan(-1)}
                    disabled={planZoom <= 1}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-700 font-black text-base leading-none hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
                    title="缩小"
                  >
                    −
                  </button>
                  <span className="w-11 text-center text-[11px] font-black text-slate-600 tabular-nums">
                    {Math.round(planZoom * 100)}%
                  </span>
                  <button
                    onClick={() => zoomPlan(1)}
                    disabled={planZoom >= PLAN_ZOOM_STEPS[PLAN_ZOOM_STEPS.length - 1]}
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-700 font-black text-base leading-none hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
                    title="放大"
                  >
                    +
                  </button>
                  <button
                    onClick={() => setPlanZoom(1)}
                    className="ml-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[10px] font-black text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'zh' ? '整图' : lang === 'ms' ? 'Muat' : 'Fit'}
                  </button>
                </div>
              )}

              <button
                onClick={() => setIsLayoutModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-900/80 text-white hover:bg-slate-900 transition cursor-pointer flex items-center justify-center flex-shrink-0"
                title={lang === 'zh' ? '关闭' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {floorPlanError ? (
              <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center flex flex-col items-center justify-center">
                <MapPin className="w-9 h-9 text-slate-300 mb-3" />
                <p className="text-xs sm:text-sm font-bold text-slate-500">
                  {lang === 'zh'
                    ? '平面图暂时没能加载'
                    : lang === 'ms'
                    ? 'Pelan lantai tidak dapat dimuatkan'
                    : 'Floor plan image is unavailable'}
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-auto rounded-2xl border border-slate-200 bg-slate-50">
                <img
                  src={FLOOR_PLAN_IMG}
                  alt={lang === 'zh' ? '场馆平面图' : 'Hall floor plan'}
                  onError={() => setFloorPlanError(true)}
                  onClick={
                    isWideScreen ? () => setPlanZoom((z) => (z >= 2 ? 1 : 2)) : undefined
                  }
                  style={
                    planZoom === 1
                      ? undefined
                      : { width: `${planZoom * 100}%`, maxWidth: 'none', maxHeight: 'none' }
                  }
                  className={`block mx-auto select-none ${
                    planZoom === 1
                      ? 'max-h-full max-w-full object-contain cursor-default sm:cursor-zoom-in'
                      : 'h-auto sm:cursor-zoom-out'
                  }`}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 mt-2 flex-shrink-0">
              {courts.map((court) => (
                <div
                  key={court.id}
                  className="flex items-center gap-2 bg-slate-50 rounded-xl px-2 py-1.5 border border-slate-200"
                >
                  <span className="w-5 h-5 rounded-md bg-[#2563EB] text-white text-[10px] font-black flex items-center justify-center flex-shrink-0">
                    {court.shortName}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 leading-tight">
                    {COURT_POSITION[court.id][lang] || COURT_POSITION[court.id].en}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[10px] text-slate-400 font-medium text-center mt-2 leading-relaxed flex-shrink-0">
              {isWideScreen
                ? lang === 'zh'
                  ? '点图片可切换 2×；放大后拖动查看 · 仅示意场地位置，实际设施以现场为准。'
                  : lang === 'ms'
                  ? 'Klik gambar untuk 2×; lepas zum boleh leret. Rujukan kedudukan sahaja.'
                  : 'Tap the image for 2×; drag to pan. Plan for court-location reference only.'
                : lang === 'zh'
                ? '仅示意场地位置，实际设施以现场为准。'
                : lang === 'ms'
                ? 'Rujukan kedudukan gelanggang sahaja.'
                : 'Plan is for court-location reference only.'}
            </p>
          </div>
        </div>
      )}

      {isPolicyModalOpen && (
        <div
          onClick={() => setIsPolicyModalOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center p-4 z-[100] animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 max-w-lg w-full max-h-[85vh] overflow-y-auto transform transition-all"
          >
            <button
              onClick={() => setIsPolicyModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-5 pr-6">
              <div className="p-2.5 bg-blue-50 text-[#2563EB] rounded-xl border border-blue-100">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-800">
                {lang === 'zh' ? '场馆规则与退改政策' : lang === 'ms' ? 'Polisi & Peraturan Gelanggang' : 'Centre Policy & Rules'}
              </h2>
            </div>

            <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{lang === 'zh' ? '1. 预订与付款' : lang === 'ms' ? '1. Tempahan & Pembayaran' : '1. Booking & Payment'}</h3>
                <p>{lang === 'zh' ? '所有预订需在提交后上传付款凭证（银行回执）。订单状态将在管理员审批后变为“已确认”。' : lang === 'ms' ? 'Semua tempahan memerlukan muat naik resit pembayaran selepas dihantar. Status akan bertukar kepada "Disahkan" selepas kelulusan admin.' : 'All bookings require a payment receipt upload upon submission. Status will change to "Confirmed" after admin approval.'}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{lang === 'zh' ? '2. 取消与退款政策' : lang === 'ms' ? '2. Polisi Pembatalan & Bayaran Balik' : '2. Cancellation & Refund'}</h3>
                <p>{lang === 'zh' ? '如需取消预订并获得全额退款，必须在预订日期的至少 2 天前进行操作。距离预订日期不足 2 天的取消请求将不予退款。' : lang === 'ms' ? 'Untuk membatalkan tempahan dan menerima bayaran balik penuh, anda mesti berbuat demikian sekurang-kurangnya 2 hari sebelum tarikh tempahan. Pembatalan kurang daripada 2 hari tidak akan dikembalikan.' : 'To cancel a booking and receive a full refund, you must do so at least 2 days before the booking date. Cancellations made less than 2 days in advance are non-refundable.'}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{lang === 'zh' ? '3. 延长场地' : lang === 'ms' ? '3. Sambungan Sesi' : '3. Session Extension'}</h3>
                <p>{lang === 'zh' ? '如需延长使用时间，请确保下一时段未被预订或维修。延长需补交差额并提供付款凭证。' : lang === 'ms' ? 'Untuk melanjutkan sesi anda, pastikan jam berikutnya tidak ditempah atau dalam penyelenggaraan. Sambungan memerlukan pembayaran perbezaan dan muat naik resit.' : 'To extend your session, ensure the following hour is not booked or under maintenance. Extension requires payment for the difference and a receipt upload.'}</p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{lang === 'zh' ? '4. 场地维护与冲突' : lang === 'ms' ? '4. Penyelenggaraan & Konflik' : '4. Maintenance & Conflicts'}</h3>
                <p>{lang === 'zh' ? '如遇突发的场地维修或不可抗力，管理员将联系您进行免费换场或全额退款。' : lang === 'ms' ? 'Sekiranya berlaku penyelenggaraan atau force majeure yang tidak dijangka, admin akan menghubungi anda untuk pemindahan gelanggang percuma atau bayaran balik penuh.' : 'In the event of unexpected maintenance or force majeure, admins will contact you for a free court transfer or full refund.'}</p>
              </div>
            </div>

            <button
              onClick={() => setIsPolicyModalOpen(false)}
              className="w-full mt-6 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl font-bold transition shadow-md cursor-pointer"
            >
              {lang === 'zh' ? '我已了解' : lang === 'ms' ? 'Saya Faham' : 'I Understand'}
            </button>
          </div>
        </div>
      )}

      {selectedCancelBooking && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex justify-center items-center p-4 z-[100] animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full relative text-center border-2 border-rose-100">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-rose-600" />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">
              {lang === 'zh' ? '确认取消预订？' : lang === 'ms' ? 'Sahkan Pembatalan?' : 'Confirm Cancellation?'}
            </h3>
            <p className="text-slate-600 font-medium mb-6 text-sm">
              {lang === 'zh' ? '如果您取消预订，需遵守 2 天前取消退款的条款。确认要取消吗？' :
               lang === 'ms' ? 'Adakah anda pasti mahu membatalkan tempahan ini? Pembatalan mesti dibuat 2 hari lebih awal untuk bayaran balik.' :
               'Are you sure you want to cancel this booking? Cancellations must be made at least 2 days in advance for a refund.'}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedCancelBooking(null)}
                className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition cursor-pointer"
              >
                {lang === 'zh' ? '暂不取消' : lang === 'ms' ? 'Tidak' : 'No, Keep it'}
              </button>
              <button
                onClick={handleCancelBooking}
                disabled={cancelling}
                className="flex-1 py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition shadow-md cursor-pointer disabled:opacity-50"
              >
                {cancelling ? '...' : (lang === 'zh' ? '确认取消' : lang === 'ms' ? 'Ya, Batal' : 'Yes, Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {validationError && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex justify-center items-center p-4 z-[100] animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full relative text-center border-2 border-red-100">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-2">
              {lang === 'zh' ? '请稍等！' : lang === 'ms' ? 'Tunggu sekejap!' : 'Wait a minute!'}
            </h3>
            <p className="text-slate-600 font-bold mb-6">{validationError}</p>

            <button
              onClick={() => setValidationError(null)}
              className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition shadow-md cursor-pointer"
            >
              {lang === 'zh' ? '好的，知道了' : lang === 'ms' ? 'OK, Faham' : 'OK, Got it'}
            </button>
          </div>
        </div>
      )}

      {extendTargetBooking && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex justify-center items-center p-4 z-[100] animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full relative border-2 border-blue-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setExtendTargetBooking(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-5 pr-6">
              <div className="p-2.5 bg-blue-50 text-[#2563EB] rounded-xl border border-blue-100">
                <Clock className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-800">
                {lang === 'zh' ? '延长预订时间' : lang === 'ms' ? 'Lanjutkan Masa Tempahan' : 'Extend Booking Session'}
              </h2>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 font-bold mb-1">Booking ID</p>
                <p className="font-mono text-sm font-black text-slate-800">{extendTargetBooking.booking_id}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {lang === 'zh' ? '当前已选时段：' : lang === 'ms' ? 'Slot semasa:' : 'Current slots:'}
                </p>
                <p className="text-sm font-bold text-[#2563EB]">{(extendTargetBooking.slots || []).join(', ')}</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {lang === 'zh' ? '选择要延长的时段：' : lang === 'ms' ? 'Pilih slot untuk dilanjutkan:' : 'Select slots to extend:'}
                </label>
                <div className="space-y-2">
                  {extendAvailableOptions.map((opt) => {
                    const cObj = courts.find((c) => c.id === opt.courtId);
                    const isChecked = selectedExtendSlots.includes(opt.slotKey);
                    return (
                      <label key={opt.slotKey} className={`flex items-center justify-between p-3 rounded-xl border-2 transition cursor-pointer ${isChecked ? 'border-[#2563EB] bg-blue-50' : 'border-slate-200 hover:border-blue-300'}`}>
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedExtendSlots((prev) => [...prev, opt.slotKey]);
                              else setSelectedExtendSlots((prev) => prev.filter((s) => s !== opt.slotKey));
                            }}
                            className="w-4 h-4 text-[#2563EB] rounded cursor-pointer"
                          />
                          <div>
                            <p className="font-bold text-sm text-slate-800">{ui.court} {cObj?.shortName}</p>
                            <p className="text-xs text-slate-500">{formatFullTimeRange(opt.hour)}</p>
                          </div>
                        </div>
                        <span className="font-black text-[#2563EB]">RM {opt.price}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-100 rounded-xl p-3 border border-slate-200 text-xs">
                <p className="font-bold text-slate-800">
                  {PAYMENT_INFO.bankName} • {PAYMENT_INFO.accountName} ({PAYMENT_INFO.accountNumber})
                </p>
                <p className="text-slate-600 mt-0.5">
                  {lang === 'zh' ? '加时应付金额：' : lang === 'ms' ? 'Jumlah Tambahan:' : 'Additional Due:'}{' '}
                  <strong className="text-[#2563EB] text-sm font-black">RM {extendAdditionalPrice}</strong>
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  {lang === 'zh' ? '上传加时费用的付款收据' : lang === 'ms' ? 'Muat Naik Resit Pembayaran Tambahan' : 'Upload Payment Receipt'}
                </label>
                <div className="border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 rounded-xl p-3 text-center transition">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => setExtendReceiptFile(e.target.files[0])}
                    className="hidden"
                    id="extend-receipt-upload"
                  />
                  <label htmlFor="extend-receipt-upload" className="cursor-pointer flex flex-col items-center">
                    <Upload className="w-5 h-5 text-slate-400 mb-1" />
                    <span className="text-xs font-bold text-[#2563EB]">
                      {extendReceiptFile ? extendReceiptFile.name : (lang === 'zh' ? '点击上传收据' : lang === 'ms' ? 'Klik untuk muat naik resit' : 'Click to upload receipt')}
                    </span>
                  </label>
                </div>
              </div>

              {extendError && <p className="text-xs text-rose-600 font-bold text-center">{extendError}</p>}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setExtendTargetBooking(null)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition cursor-pointer"
              >
                {lang === 'zh' ? '取消' : lang === 'ms' ? 'Batal' : 'Cancel'}
              </button>
              <button
                onClick={handleConfirmExtend}
                disabled={submittingExtend || selectedExtendSlots.length === 0}
                className="flex-1 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl font-bold transition shadow-md cursor-pointer disabled:opacity-50"
              >
                {submittingExtend ? '...' : (lang === 'zh' ? '确认延长' : lang === 'ms' ? 'Sahkan Lanjut' : 'Extend Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;