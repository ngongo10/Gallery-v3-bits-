import { useEffect, useMemo, useRef, useState } from 'react';
import ReceiptPrinter from '../components/ui/receipt-printer';
import './SchedulePage.css';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const TIME_SLOTS = ['Theo giờ', 'Buổi sáng', 'Buổi chiều', 'Cả ngày'];
const DEFAULT_SLOT = 'Buổi sáng';
const DEFAULT_PKG_ID = 'pkg-theo-yeu-cau';

const PACKAGES = [
  {
    id: 'pkg-chup',
    name: 'Gói chụp cơ bản',
    sessionPrice: '672.025 🐟 / buổi',
    fullDayPrice: '1.144.726 🐟 / cả ngày',
    hourlyPrice: '187.500 🐟 / giờ',
    sessionAmount: 672025,
    fullDayAmount: 1144726,
    hourlyAmount: 187500,
  },
  {
    id: 'pkg-theo-yeu-cau',
    name: 'Gói chụp theo yêu cầu',
    sessionPrice: '854.414 🐟 / buổi',
    fullDayPrice: '1.523.518 🐟 / cả ngày',
    hourlyPrice: '237.387 🐟 / giờ',
    sessionAmount: 854414,
    fullDayAmount: 1523518,
    hourlyAmount: 237387,
  },
  {
    id: 'pkg-video',
    name: 'Gói quay video',
    sessionPrice: '857.468 🐟 / buổi',
    fullDayPrice: '1.650.000 🐟 / cả ngày',
    hourlyPrice: '245.548 🐟 / giờ',
    sessionAmount: 857468,
    fullDayAmount: 1650000,
    hourlyAmount: 245548,
  },
  {
    id: 'pkg-cinematic',
    name: 'Gói Cinematic',
    sessionPrice: '~2.300.000 🐟 / buổi',
    fullDayPrice: '~5.200.000 🐟 / cả ngày',
    hourlyPrice: null,
    sessionAmount: 2300000,
    fullDayAmount: 5200000,
    hourlyAmount: 0,
  },
];

function getPackageAmount(pkgId, slot, hours = 2) {
  const pkg = PACKAGES.find((p) => p.id === pkgId) || PACKAGES[0];
  if (slot === 'Cả ngày') return pkg.fullDayAmount;
  if (slot === 'Theo giờ') return pkg.hourlyAmount * Math.max(1, hours);
  return pkg.sessionAmount;
}

function formatVndFish(amount) {
  return `${amount.toLocaleString('vi-VN')} 🐟`;
}

function getPackagePrice(pkgId, slot, hours = 2) {
  const pkg = PACKAGES.find((p) => p.id === pkgId) || PACKAGES[0];
  if (slot === 'Cả ngày') return pkg.fullDayPrice;
  if (slot === 'Theo giờ') return `${formatVndFish(pkg.hourlyAmount * Math.max(1, hours))} (${hours}h)`;
  return pkg.sessionPrice;
}

const ICS_URL =
  import.meta.env.VITE_GOOGLE_CALENDAR_ICS_URL ||
  'https://calendar.google.com/calendar/ical/jubisataka138%40gmail.com/public/basic.ics';
const TELEGRAM_BOT_TOKEN =
  import.meta.env.VITE_TELEGRAM_BOT_TOKEN ||
  '9114210515:AAF-IPgKzflAX0GMQblz-WCjqk7M7wNzr6I';
const TELEGRAM_CHAT_ID = import.meta.env.VITE_TELEGRAM_CHAT_ID || '8921344502';

function isValidFullName(raw) {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) return false;
  // Chỉ cho phép chữ cái (bao gồm tiếng Việt có dấu) và khoảng trắng
  if (!/^[\p{L}\s]+$/u.test(cleaned)) return false;
  // Chặn spam lặp 1 ký tự như "aaaa"
  const noSpace = cleaned.replace(/\s/g, '').toLowerCase();
  if (new Set(noSpace).size < 2) return false;
  // Chặn chuỗi gõ bừa không có nguyên âm hoặc quá nhiều phụ âm liên tiếp
  const words = cleaned.toLowerCase().split(' ');
  const hasVowel = /[aàáảãạăằắẳẵặâầấẩẫậeèéẻẽẹêềếểễệiìíỉĩịoòóỏõọôồốổỗộơờớởỡợuùúủũụưừứửữựyỳýỷỹỵ]/;
  for (const w of words) {
    if (w.length >= 2 && !hasVowel.test(w)) return false;
    if (/[^aàáảãạăằắẳẵặâầấẩẫậeèéẻẽẹêềếểễệiìíỉĩịoòóỏõọôồốổỗộơờớởỡợuùúủũụưừứửữựyỳýỷỹỵ]{4,}/.test(w)) {
      return false;
    }
  }
  return true;
}

const VALID_VN_PREFIXES = new Set([
  // Viettel
  '086', '096', '097', '098', '032', '033', '034', '035', '036', '037', '038', '039',
  // Mobifone
  '089', '090', '093', '070', '079', '077', '076', '078',
  // Vinaphone
  '088', '091', '094', '083', '084', '085', '081', '082',
  // Vietnamobile / Gmobile / Itelecom / Wintel
  '092', '052', '056', '058', '099', '059', '087', '055',
]);

function isValidVietnamPhone(raw) {
  const cleaned = raw.replace(/[\s.-]/g, '');
  if (!/^(?:0|\+?84)\d{9}$/.test(cleaned)) return false;
  const normalized = cleaned.replace(/^\+?84/, '0');
  const prefix = normalized.slice(0, 3);
  if (!VALID_VN_PREFIXES.has(prefix)) return false;
  const tail = normalized.slice(2);
  // Chặn số lặp (vd: 0900000000, 0911111111)
  if (new Set(tail).size < 3) return false;
  // Chặn cặp số lặp (vd: 0912121212)
  if (/^(\d{2})\1{3}$/.test(tail)) return false;
  // Chặn số tiến/lùi liên tiếp (vd: 0912345678, 0987654321)
  if ('0123456789'.includes(tail) || '9876543210'.includes(tail)) return false;
  return true;
}

function formatDateKey(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseIcsDateTime(raw) {
  const value = raw.trim();
  // Format: YYYYMMDDTHHMMSSZ (UTC)
  const utcMatch = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (utcMatch) {
    const [, y, m, d, hh, mm, ss] = utcMatch;
    return {
      date: new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss))),
      isAllDay: false,
    };
  }
  // Format: YYYYMMDDTHHMMSS (local/floating) or YYYYMMDD (all-day)
  const localMatch = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/);
  if (!localMatch) return null;
  const [, y, m, d, hh, mm, ss] = localMatch;
  const isAllDay = hh === undefined;
  return {
    date: new Date(Number(y), Number(m) - 1, Number(d), Number(hh || 0), Number(mm || 0), Number(ss || 0)),
    isAllDay,
  };
}

function parseIcsBookedDates(icsText) {
  const booked = new Set();
  const events = icsText.split('BEGIN:VEVENT').slice(1);
  for (const event of events) {
    const startMatch = event.match(/DTSTART[^:]*:([^\r\n]+)/);
    if (!startMatch) continue;
    const startParsed = parseIcsDateTime(startMatch[1]);
    if (!startParsed) continue;

    const endMatch = event.match(/DTEND[^:]*:([^\r\n]+)/);
    const endParsed = endMatch ? parseIcsDateTime(endMatch[1]) : null;

    const startDay = new Date(startParsed.date);
    startDay.setHours(0, 0, 0, 0);

    let lastDay = new Date(startDay);
    if (endParsed) {
      const endDate = new Date(endParsed.date);
      if (endParsed.isAllDay || (endDate.getHours() === 0 && endDate.getMinutes() === 0 && endDate.getSeconds() === 0)) {
        // DTEND is exclusive for all-day / midnight-ending events
        endDate.setDate(endDate.getDate() - 1);
      }
      endDate.setHours(0, 0, 0, 0);
      if (endDate > lastDay) lastDay = endDate;
    }

    const cursor = new Date(startDay);
    while (cursor <= lastDay) {
      booked.add(formatDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return booked;
}

const SchedulePage = ({ onOpenTerms }) => {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [dayConfigs, setDayConfigs] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_day_configs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return {
      [formatDateKey(today.getFullYear(), today.getMonth(), today.getDate())]: {
        slot: DEFAULT_SLOT,
        pkgId: DEFAULT_PKG_ID,
      },
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('schedule_day_configs', JSON.stringify(dayConfigs));
    } catch {
      // Ignore storage errors
    }
  }, [dayConfigs]);
  const dragRef = useRef(null);
  const [bookedDates, setBookedDates] = useState(() => new Set());
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [depositPaid, setDepositPaid] = useState(false);
  const [depositSecondsLeft, setDepositSecondsLeft] = useState(600);
  const [orderCode, setOrderCode] = useState('');
  const [isClosingModal, setIsClosingModal] = useState(false);
  const [catReaction, setCatReaction] = useState(null);
  const catTimerRef = useRef(null);

  const closeModalSmooth = () => {
    if (isClosingModal) return;
    setIsClosingModal(true);
    window.setTimeout(() => {
      setShowBookingForm(false);
      setIsClosingModal(false);
    }, 420);
  };

  const triggerCat = (key, mood) => {
    setCatReaction({ key, mood, id: Date.now() + Math.random() });
    if (catTimerRef.current) window.clearTimeout(catTimerRef.current);
    catTimerRef.current = window.setTimeout(() => {
      setCatReaction(null);
    }, 1500);
  };

  useEffect(() => {
    if (!showBookingForm || !formSubmitted || depositPaid) return;
    setDepositSecondsLeft(600);
    const timer = window.setInterval(() => {
      setDepositSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showBookingForm, formSubmitted, depositPaid]);

  const paymentGridRef = useRef(null);
  const [lockedPaymentHeight, setLockedPaymentHeight] = useState(null);

  useEffect(() => {
    if (!showBookingForm || !formSubmitted) {
      setLockedPaymentHeight(null);
      return;
    }
    if (depositPaid) return;
    const el = paymentGridRef.current;
    if (!el) return;
    const update = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setLockedPaymentHeight(Math.ceil(h));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showBookingForm, formSubmitted, depositPaid]);

  useEffect(() => {
    if (!showBookingForm || !formSubmitted || depositPaid || !orderCode || depositSecondsLeft <= 0) {
      return;
    }
    let cancelled = false;
    const checkPayment = async () => {
      try {
        const res = await fetch(`/api/check-payment?code=${encodeURIComponent(orderCode)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.paid) {
          setDepositPaid(true);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    checkPayment();
    const poll = window.setInterval(checkPayment, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [showBookingForm, formSubmitted, depositPaid, orderCode, depositSecondsLeft]);
  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem('schedule_form_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            fullName: parsed.fullName || '',
            phone: parsed.phone || '',
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return {
      fullName: '',
      phone: '',
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('schedule_form_data', JSON.stringify(formData));
    } catch {
      // Ignore storage errors
    }
  }, [formData]);
  const [showCursorDemo, setShowCursorDemo] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('schedule_cursor_demo_seen_v2');
  });
  const [tourStep, setTourStep] = useState('date');
  const [tourPos, setTourPos] = useState(null);

  const dismissCursorDemo = () => {
    setShowCursorDemo(false);
    setTourStep('done');
    try {
      localStorage.setItem('schedule_cursor_demo_seen_v2', '1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!ICS_URL) return;
    let cancelled = false;

    const loadCalendar = async () => {
      const urls = [
        '/api/calendar',
        `https://corsproxy.io/?${encodeURIComponent(ICS_URL)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(ICS_URL)}`,
        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(ICS_URL)}`,
        ICS_URL,
      ];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const text = await res.text();
          if (text.includes('BEGIN:VCALENDAR')) {
            if (!cancelled) setBookedDates(parseIcsBookedDates(text));
            return;
          }
        } catch {
          // Try next fallback URL
        }
      }
    };

    loadCalendar();
    return () => {
      cancelled = true;
    };
  }, []);

  const secondMonthDate = useMemo(
    () => new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1),
    [viewDate]
  );

  const monthLabel = useMemo(
    () =>
      `Tháng ${viewDate.getMonth() + 1}/${viewDate.getFullYear()} – Tháng ${secondMonthDate.getMonth() + 1}/${secondMonthDate.getFullYear()}`,
    [viewDate, secondMonthDate]
  );

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  useEffect(() => {
    const handlePointerUp = () => {
      const drag = dragRef.current;
      if (!drag?.active) return;
      if (!drag.dragged && drag.startKey) {
        setDayConfigs((prev) => {
          const next = { ...prev };
          const isRemoving = Boolean(next[drag.startKey]);
          if (isRemoving) {
            delete next[drag.startKey];
            triggerCat(drag.startKey, 'sad');
          } else {
            next[drag.startKey] = { slot: DEFAULT_SLOT, pkgId: DEFAULT_PKG_ID };
            triggerCat(drag.startKey, 'happy');
          }
          return next;
        });
      }
      dragRef.current = null;
    };

    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, []);

  const sortedSelectedKeys = useMemo(
    () => Object.keys(dayConfigs).sort(),
    [dayConfigs]
  );

  useEffect(() => {
    if (!showCursorDemo) return;
    if (tourStep === 'date' && sortedSelectedKeys.length > 0) {
      setTourStep('slot');
    }
  }, [showCursorDemo, tourStep, sortedSelectedKeys.length]);

  useEffect(() => {
    if (!showCursorDemo || tourStep !== 'pkg') return;
    const timer = window.setTimeout(() => {
      setTourStep('submit');
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [showCursorDemo, tourStep]);

  useEffect(() => {
    if (!showCursorDemo) return;
    const selectorMap = {
      date: '.schedule-days .schedule-day:not(.is-past):not(.is-empty)',
      slot: '[data-tour="slot"]',
      hours: '[data-tour="hours"]',
      pkg: '[data-tour="pkg"]',
      submit: '[data-tour="submit"]',
    };
    const updatePos = () => {
      const sel = selectorMap[tourStep];
      if (!sel) {
        setTourPos(null);
        return;
      }
      const el = document.querySelector(sel);
      if (!el) {
        setTourPos(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      setTourPos({
        x: Math.min(window.innerWidth - 40, Math.max(16, rect.left + rect.width / 2)),
        y: Math.min(window.innerHeight - 40, Math.max(16, rect.top + rect.height / 2)),
      });
    };
    const raf = requestAnimationFrame(updatePos);
    const timer = setTimeout(updatePos, 80);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [showCursorDemo, tourStep, sortedSelectedKeys, dayConfigs]);

  const updateDayConfig = (dateKey, patch) => {
    setDayConfigs((prev) => {
      if (!prev[dateKey]) return prev;
      return {
        ...prev,
        [dateKey]: { ...prev[dateKey], ...patch },
      };
    });
  };

  const removeDayConfig = (dateKey) => {
    triggerCat(dateKey, 'sad');
    setDayConfigs((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
  };

  const totalAmount = useMemo(
    () =>
      sortedSelectedKeys.reduce((sum, key) => {
        const cfg = dayConfigs[key];
        const base = getPackageAmount(cfg.pkgId, cfg.slot, cfg.hours || 2);
        const amount = bookedDates.has(key) ? Math.round(base * 1.1) : base;
        return sum + amount;
      }, 0),
    [sortedSelectedKeys, dayConfigs, bookedDates]
  );

  const [copiedQuote, setCopiedQuote] = useState(false);

  const hasBookedSelected = useMemo(
    () => sortedSelectedKeys.some((key) => bookedDates.has(key)),
    [sortedSelectedKeys, bookedDates]
  );

  const receiptItems = useMemo(
    () =>
      sortedSelectedKeys.map((k) => {
        const [, m, d] = k.split('-');
        const c = dayConfigs[k];
        const pkg = PACKAGES.find((x) => x.id === c.pkgId)?.name || 'Gói';
        const slotShort = c.slot === 'Theo giờ' ? `${c.hours || 2}h` : c.slot;
        const base = getPackageAmount(c.pkgId, c.slot, c.hours || 2);
        const amount = bookedDates.has(k) ? Math.round(base * 1.1) : base;
        return {
          name: `${d}/${m} · ${slotShort} · ${pkg}`,
          price: amount,
        };
      }),
    [sortedSelectedKeys, dayConfigs, bookedDates]
  );

  const handleCopyQuote = async () => {
    const lines = sortedSelectedKeys.map((k) => {
      const [y, m, d] = k.split('-');
      const c = dayConfigs[k];
      const pkg = PACKAGES.find((x) => x.id === c.pkgId)?.name || '';
      const slotLabel = c.slot === 'Theo giờ' ? `Theo giờ (${c.hours || 2}h)` : c.slot;
      const base = getPackageAmount(c.pkgId, c.slot, c.hours || 2);
      const amount = bookedDates.has(k) ? Math.round(base * 1.1) : base;
      const note = bookedDates.has(k) ? ' (+10% lịch bận)' : '';
      return `- ${d}/${m}/${y}: ${slotLabel} · ${pkg} — ${formatVndFish(amount)}${note}`;
    });
    const text = [
      'BÁO GIÁ ĐẶT LỊCH — JUBI SATAKA',
      ...lines,
      `Tổng dự kiến: ${formatVndFish(totalAmount)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuote(true);
      setTimeout(() => setCopiedQuote(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const selectedDateLabel = useMemo(() => {
    if (sortedSelectedKeys.length === 0) return 'Chưa chọn ngày';
    if (sortedSelectedKeys.length === 1) {
      const [y, m, d] = sortedSelectedKeys[0].split('-');
      return `${d}/${m}/${y}`;
    }
    return `${sortedSelectedKeys.length} ngày đã chọn`;
  }, [sortedSelectedKeys]);

  const renderMonthGrid = (targetDate) => {
    const y = targetDate.getFullYear();
    const m = targetDate.getMonth();
    const totalDays = new Date(y, m + 1, 0).getDate();
    const jsDay = new Date(y, m, 1).getDay();
    const offset = (jsDay + 6) % 7;

    return (
      <div key={`${y}-${m}`}>
        <div className="schedule-month-col-title">
          Tháng {m + 1} · {y}
        </div>
        <div className="schedule-weekdays">
          {WEEKDAYS.map((wd) => (
            <div key={wd}>{wd}</div>
          ))}
        </div>
        <div className="schedule-days">
          {Array.from({ length: offset }).map((_, idx) => (
            <div key={`empty-${idx}`} className="schedule-day is-empty" />
          ))}
          {Array.from({ length: totalDays }).map((_, idx) => {
            const day = idx + 1;
            const cellDate = new Date(y, m, day);
            const isPast = cellDate < today;
            const dateKey = formatDateKey(y, m, day);
            const isBooked = bookedDates.has(dateKey);
            const isSelected = Boolean(dayConfigs[dateKey]);

            return (
              <button
                key={day}
                type="button"
                disabled={isPast}
                onPointerDown={(e) => {
                  if (isPast) return;
                  e.preventDefault();
                  dragRef.current = {
                    active: true,
                    dragged: false,
                    startKey: dateKey,
                    action: dayConfigs[dateKey] ? 'remove' : 'add',
                  };
                  if (showCursorDemo && tourStep === 'date') {
                    setTourStep('slot');
                  }
                }}
                onPointerEnter={() => {
                  const drag = dragRef.current;
                  if (!drag?.active || isPast) return;
                  drag.dragged = true;
                  triggerCat(dateKey, drag.action === 'add' ? 'happy' : 'sad');
                  setDayConfigs((prev) => {
                    const next = { ...prev };
                    if (drag.action === 'add') {
                      if (!next[drag.startKey]) {
                        next[drag.startKey] = { slot: DEFAULT_SLOT, pkgId: DEFAULT_PKG_ID };
                      }
                      if (!next[dateKey]) {
                        next[dateKey] = { slot: DEFAULT_SLOT, pkgId: DEFAULT_PKG_ID };
                      }
                    } else {
                      delete next[drag.startKey];
                      delete next[dateKey];
                    }
                    return next;
                  });
                }}
                className={`schedule-day${isPast ? ' is-past' : ''}${isBooked ? ' is-booked' : ''}${isSelected ? ' is-selected' : ''}`}
                style={{ position: 'relative', overflow: 'visible' }}
              >
                {catReaction?.key === dateKey && (
                  <span
                    key={catReaction.id}
                    aria-hidden="true"
                    className={`schedule-cat-pop schedule-cat-pop--${catReaction.mood}`}
                  >
                    {catReaction.mood === 'happy' ? '😸' : '😿'}
                  </span>
                )}
                <span>{day}</span>
                {!isPast && <span className="schedule-dot" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const handleOpenBookingForm = () => {
    setFormSubmitted(false);
    setSubmitError('');
    setAcceptedTerms(false);
    setDepositPaid(false);
    setOrderCode(Math.random().toString(36).slice(2, 8).toUpperCase());
    setShowBookingForm(true);
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!isValidFullName(formData.fullName)) {
      setSubmitError('Họ và tên không hợp lệ (chỉ nhập chữ cái, tối thiểu 2 ký tự).');
      try { localStorage.setItem('schedule_booking_error', '1'); } catch {}
      return;
    }

    if (!isValidVietnamPhone(formData.phone)) {
      setSubmitError('Số điện thoại Việt Nam không hợp lệ (gồm 10 số, bắt đầu bằng 0 hoặc +84).');
      try { localStorage.setItem('schedule_booking_error', '1'); } catch {}
      return;
    }

    if (!acceptedTerms) {
      setSubmitError('Vui lòng đồng ý với điều khoản dịch vụ trước khi gửi.');
      try { localStorage.setItem('schedule_booking_error', '1'); } catch {}
      return;
    }

    const normalizedPhone = formData.phone.replace(/[\s.-]/g, '').replace(/^\+?84/, '0');

    const dayDetails =
      sortedSelectedKeys.length > 0
        ? sortedSelectedKeys
            .map((k) => {
              const [y, m, d] = k.split('-');
              const c = dayConfigs[k];
              const pName = PACKAGES.find((x) => x.id === c.pkgId)?.name || '';
              const slotText = c.slot === 'Theo giờ' ? `Theo giờ (${c.hours || 2}h)` : c.slot;
              const price = getPackagePrice(c.pkgId, c.slot, c.hours || 2);
              return `• ${d}/${m}/${y}: ${slotText} — ${pName} (${price})`;
            })
            .join('\n')
        : `• ${selectedDateLabel}`;

    const message = [
      '📸 ĐƠN ĐẶT LỊCH MỚI',
      `👤 Họ tên: ${formData.fullName}`,
      `📞 SĐT: ${normalizedPhone}`,
      `💬 Zalo: https://zalo.me/${normalizedPhone}`,
      `💰 Tổng dự kiến: ${formatVndFish(totalAmount)}`,
      '📅 Lịch đã chọn:',
      dayDetails,
    ].join('\n');

    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
      setSubmitError('Chưa cấu hình Telegram Bot Token hoặc Chat ID trong .env.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: message,
          }),
        }
      );
      if (!res.ok) {
        throw new Error('Gửi Telegram thất bại');
      }
      setFormSubmitted(true);
      try {
        localStorage.setItem('schedule_booking_confirmed', '1');
        localStorage.removeItem('schedule_booking_error');
        localStorage.removeItem('schedule_booking_cleared');
      } catch {
        // Ignore storage errors
      }
    } catch {
      setSubmitError('Không gửi được thông báo Telegram. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <div className="schedule-page">
      <div className="schedule-container">
        <header className="schedule-header">
          <h1 className="schedule-title">Khi bạn đã sẵn sàng.</h1>
        </header>

        <div className="schedule-stack">
          <div className="schedule-main-grid">
          <section className="schedule-card">
            <div className="schedule-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 className="schedule-card-title">Lịch trống</h2>
                <button
                  type="button"
                  className="schedule-guide-trigger"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => {
                    setTourStep(sortedSelectedKeys.length > 0 ? 'slot' : 'date');
                    setShowCursorDemo(true);
                  }}
                >
                  ? Hướng dẫn
                </button>
              </div>
              <div className="schedule-month-nav">
                <button
                  type="button"
                  className="schedule-nav-btn"
                  onClick={handlePrevMonth}
                  aria-label="Tháng trước"
                >
                  ‹
                </button>
                <span className="schedule-month-label">{monthLabel}</span>
                <button
                  type="button"
                  className="schedule-nav-btn"
                  onClick={handleNextMonth}
                  aria-label="Tháng sau"
                >
                  ›
                </button>
              </div>
            </div>

            <div className="schedule-dual-months">
              {renderMonthGrid(viewDate)}
              {renderMonthGrid(secondMonthDate)}
            </div>

            <div className="schedule-legend" style={{ alignItems: 'center', flexWrap: 'nowrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, flexShrink: 0 }}>
                <span className="schedule-legend-item" style={{ whiteSpace: 'nowrap' }}>
                  <span className="schedule-dot" /> Còn lịch trống
                </span>
                <span className="schedule-legend-item" style={{ whiteSpace: 'nowrap' }}>
                  <span className="schedule-dot" style={{ background: '#ef4444' }} /> Đã kín lịch (+10%)
                </span>
              </div>
              <span
                style={{
                  fontSize: 11,
                  lineHeight: 1.35,
                  opacity: 0.62,
                  textAlign: 'center',
                  marginLeft: 'auto',
                }}
              >
                Nhấn giữ để chọn nhiều ngày liên tiếp
              </span>
            </div>

            {sortedSelectedKeys.length > 0 && (
              <div className="schedule-selected-list">
                <div className="schedule-section-label" style={{ marginBottom: 4 }}>
                  Chi tiết từng ngày đã chọn (chọn buổi &amp; gói riêng)
                </div>
                {sortedSelectedKeys.map((dateKey) => {
                  const cfg = dayConfigs[dateKey];
                  const [y, m, d] = dateKey.split('-');
                  const hours = cfg.hours || 2;
                  const isBooked = bookedDates.has(dateKey);
                  const baseAmount = getPackageAmount(cfg.pkgId, cfg.slot, hours);
                  const finalAmount = isBooked ? Math.round(baseAmount * 1.1) : baseAmount;
                  const priceText = isBooked
                    ? `${formatVndFish(finalAmount)} (+10%)`
                    : getPackagePrice(cfg.pkgId, cfg.slot, hours);
                  return (
                    <div key={dateKey} className="schedule-selected-row">
                      <span className="schedule-selected-date">{d}/{m}/{y}</span>
                      <div className="schedule-selected-controls">
                        {TIME_SLOTS.map((slot) => (
                          <span key={slot} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              data-tour={slot === 'Buổi sáng' ? 'slot' : undefined}
                              onClick={() => {
                                updateDayConfig(dateKey, { slot });
                                if (showCursorDemo) {
                                  if (slot === 'Theo giờ') {
                                    setTourStep('hours');
                                  } else if (tourStep === 'slot' || tourStep === 'hours') {
                                    setTourStep('pkg');
                                  }
                                }
                              }}
                              className={`schedule-slot-mini${cfg.slot === slot ? ' is-active' : ''}`}
                            >
                              {slot}
                            </button>
                            {slot === 'Theo giờ' && cfg.slot === 'Theo giờ' && (
                              <select
                                data-tour="hours"
                                className="schedule-pkg-select"
                                value={hours}
                                onChange={(e) => {
                                  updateDayConfig(dateKey, { hours: Number(e.target.value) });
                                  if (showCursorDemo && tourStep === 'hours') {
                                    setTourStep('pkg');
                                  }
                                }}
                                aria-label={`Chọn số giờ cho ngày ${d}/${m}/${y}`}
                              >
                                {[1, 2, 3, 4, 5, 6].map((h) => (
                                  <option key={h} value={h}>
                                    {h} giờ
                                  </option>
                                ))}
                              </select>
                            )}
                          </span>
                        ))}
                        <select
                          data-tour="pkg"
                          className="schedule-pkg-select"
                          value={cfg.pkgId}
                          onChange={(e) => {
                            updateDayConfig(dateKey, { pkgId: e.target.value });
                            if (showCursorDemo && tourStep === 'pkg') {
                              setTourStep('submit');
                            }
                          }}
                          aria-label={`Chọn gói cho ngày ${d}/${m}/${y}`}
                        >
                          {PACKAGES.map((pkg) => (
                            <option key={pkg.id} value={pkg.id}>
                              {pkg.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className="schedule-row-price">{priceText}</span>
                      <button
                        type="button"
                        className="schedule-remove-btn"
                        onClick={() => removeDayConfig(dateKey)}
                        aria-label={`Hủy ngày ${d}/${m}/${y}`}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="schedule-bottom-bar" style={{ marginTop: 16 }}>
              <div className="schedule-summary" style={{ marginBottom: 0, flex: '1 1 280px' }}>
                <div>
                  <strong>Lịch đã chọn:</strong> {selectedDateLabel}
                  {sortedSelectedKeys.length > 0 && (
                    <> · <strong>Tổng dự kiến:</strong> <span style={{ color: '#3b82f6' }}>{formatVndFish(totalAmount)}</span></>
                  )}
                </div>
                {sortedSelectedKeys.length > 0 && (
                  <div style={{ opacity: 0.8, marginTop: 2 }}>
                    {sortedSelectedKeys.map((k) => {
                      const [y, m, d] = k.split('-');
                      const c = dayConfigs[k];
                      const p = PACKAGES.find((x) => x.id === c.pkgId)?.name;
                      const slotLabel = c.slot === 'Theo giờ' ? `Theo giờ (${c.hours || 2}h)` : c.slot;
                      return `${d}/${m}: ${slotLabel} (${p})`;
                    }).join(' · ')}
                  </div>
                )}
              </div>
              <div className="schedule-bottom-actions">
                {sortedSelectedKeys.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="schedule-guide-trigger"
                      onClick={handleCopyQuote}
                    >
                      {copiedQuote ? 'Đã copy báo giá' : 'Copy báo giá'}
                    </button>
                    <button
                      type="button"
                      className="schedule-guide-trigger"
                      onClick={() => {
                        setDayConfigs({});
                        try { localStorage.setItem('schedule_booking_cleared', '1'); } catch {}
                      }}
                    >
                      Bỏ chọn
                    </button>
                  </>
                )}
                <button
                  type="button"
                  data-tour="submit"
                  className="schedule-cta"
                  onClick={() => {
                    if (showCursorDemo) dismissCursorDemo();
                    handleOpenBookingForm();
                  }}
                >
                  Gửi yêu cầu đặt lịch
                </button>
              </div>
            </div>

            {showCursorDemo && tourPos && tourStep !== 'done' && null}
          </section>

          <section className="schedule-card schedule-pricing-side">
            <div className="schedule-card-head">
              <h2 className="schedule-card-title">Bảng giá tham khảo (Theo buổi vs Cả ngày)</h2>
            </div>

            <div className="schedule-packages-grid">
              {PACKAGES.map((pkg) => (
                <div key={pkg.id} className="schedule-pkg-card">
                  <span className="schedule-pkg-name">{pkg.name}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
                    <span><strong>Theo buổi:</strong> <span className="schedule-pkg-price">{pkg.sessionPrice}</span></span>
                    <span><strong>Cả ngày:</strong> <span className="schedule-pkg-price">{pkg.fullDayPrice}</span></span>
                    {pkg.hourlyPrice && (
                      <span><strong>Theo giờ:</strong> <span className="schedule-pkg-price">{pkg.hourlyPrice}</span></span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {hasBookedSelected && (
              <div className="schedule-rush-note">
                <span>Ngày bạn chọn có lịch bận · giá trên đã gồm +10% (chọn ngày xanh để giữ giá thường)</span>
              </div>
            )}
          </section>
          </div>

          <section className="schedule-thanks">
            <h2 className="schedule-thanks-title">Cảm ơn bạn vì đã ghé thăm</h2>
            <p className="schedule-thanks-sub">Hi vọng được đồng hành cùng bạn.</p>
            <div className="schedule-thanks-cta">
              <button type="button" className="schedule-cta" onClick={handleOpenBookingForm}>
                Để lại thông tin
              </button>
              <a
                className="schedule-guide-trigger"
                href="mailto:contact@ngothanhsinh.com?subject=Li%C3%AAn%20h%E1%BB%87%20%C4%91%E1%BA%B7t%20l%E1%BB%8Bch%20ch%E1%BB%A5p%20%2F%20quay"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                Liên hệ Jubi Sataka
              </a>
            </div>
            <div className="schedule-thanks-promise">
              Chúng tôi sẽ liên hệ lại trong 24 giờ làm việc
            </div>
          </section>
        </div>
      </div>
      {showBookingForm && (
        <div
          className="schedule-guide-backdrop"
          style={{
            opacity: isClosingModal ? 0 : 1,
            backdropFilter: isClosingModal ? 'blur(0px)' : undefined,
            transition: 'opacity 0.42s ease, backdrop-filter 0.42s ease',
            pointerEvents: isClosingModal ? 'none' : 'auto',
          }}
          onClick={() => {
            if (!formSubmitted || depositPaid || depositSecondsLeft === 0) closeModalSmooth();
          }}
        >
          <div
            className="schedule-form-modal"
            style={{
              maxWidth: formSubmitted ? 'min(92vw, 880px)' : 'min(92vw, 520px)',
              width: '100%',
              overflow: 'visible',
              maxHeight: 'none',
              opacity: isClosingModal ? 0 : 1,
              transform: isClosingModal ? 'translateY(12px) scale(0.98)' : 'translateY(0) scale(1)',
              filter: isClosingModal ? 'blur(4px)' : 'blur(0px)',
              transition: 'opacity 0.38s ease, transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), filter 0.38s ease',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {formSubmitted ? (
              <div
                ref={paymentGridRef}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: 28,
                  alignItems: 'flex-start',
                  minHeight: lockedPaymentHeight ? `${lockedPaymentHeight}px` : 'min(560px, 78vh)',
                }}
              >
                <div className="schedule-success-box" style={{ textAlign: 'left', alignItems: 'flex-start' }}>
                  {depositPaid ? (
                    <div className="schedule-thankyou-fade">
                      <div className="schedule-success-circle">
                        <svg
                          className="schedule-success-svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            className="schedule-success-path"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                      <h2 className="schedule-success-title">Cảm ơn bạn</h2>
                      <p className="schedule-success-desc" style={{ marginBottom: 14 }}>
                        Jubi Sataka đã nhận thông tin và sẽ liên hệ lại trong 24 giờ.
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13,
                          opacity: 0.7,
                          lineHeight: 1.5,
                        }}
                      >
                        Xé hóa đơn để trở lại
                      </p>
                    </div>
                  ) : (
                    totalAmount > 0 && (() => {
                      const depositAmount = Math.round(totalAmount * 0.5);
                      const note = `THANHTOANCOC50 SATAKA ${orderCode}`.trim();
                      const vietQrUrl = `https://img.vietqr.io/image/TPB-35898318888-compact2.png?amount=${depositAmount}&addInfo=${encodeURIComponent(note)}&accountName=NGO%20THANH%20SINH`;
                      return (
                        <div
                          style={{
                            width: '100%',
                            padding: 4,
                            textAlign: 'center',
                          }}
                        >
                          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                            Quét VietQR đặt cọc 50% ({depositAmount.toLocaleString('vi-VN')} VNĐ)
                          </div>
                          <img
                            src={vietQrUrl}
                            alt="VietQR TPBank đặt cọc 50%"
                            style={{
                              width: '100%',
                              maxWidth: 340,
                              height: 'auto',
                              margin: '0 auto 10px',
                              borderRadius: 12,
                              background: '#ffffff',
                              display: 'block',
                            }}
                          />
                          <div style={{ fontSize: 12.5, opacity: 0.85 }}>
                            TPBank · <strong>35898318888</strong> · NGO THANH SINH
                          </div>
                          <div style={{ marginTop: 6, fontSize: 11.5, opacity: 0.72, lineHeight: 1.45 }}>
                            Vui lòng không thay đổi nội dung chuyển khoản và chuyển đúng số tiền để hệ thống tự động xác nhận.
                          </div>
                          <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 600, color: depositSecondsLeft <= 60 ? '#ef4444' : '#60a5fa' }}>
                            {depositSecondsLeft > 0
                              ? `Thời gian giữ lịch: ${String(Math.floor(depositSecondsLeft / 60)).padStart(2, '0')}:${String(depositSecondsLeft % 60).padStart(2, '0')}`
                              : 'Đã hết thời gian giữ lịch'}
                          </div>
                          {depositSecondsLeft === 0 && (
                            <button
                              type="button"
                              className="schedule-btn-secondary"
                              style={{ marginTop: 10 }}
                              onClick={() => closeModalSmooth()}
                            >
                              Đóng
                            </button>
                          )}
                          {import.meta.env.DEV && (
                            <button
                              type="button"
                              className="schedule-btn-primary"
                              style={{ marginTop: 12, width: '100%' }}
                              onClick={() => setDepositPaid(true)}
                            >
                              [TEST LOCAL] Giả lập đã chuyển khoản
                            </button>
                          )}
                        </div>
                      );
                    })()
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', position: 'relative', height: 220, overflow: 'visible' }}>
                  <ReceiptPrinter
                    store="Jubi Sataka"
                    address="Photography & Videography"
                    date={selectedDateLabel}
                    orderNumber={String(sortedSelectedKeys.length).padStart(4, '0')}
                    table={sortedSelectedKeys.length > 0 ? `${sortedSelectedKeys.length} ngày` : 'Chưa chọn'}
                    items={receiptItems}
                    taxRate={0}
                    tips={[]}
                    formatPrice={(v) => `${v.toLocaleString('vi-VN')} VNĐ`}
                    qrText={[
                      'DA COC 50% - JUBI SATAKA',
                      `Ma: ${orderCode || String(sortedSelectedKeys.length).padStart(4, '0')}`,
                      formData.fullName ? `Khach: ${formData.fullName}` : '',
                      `Ngay: ${selectedDateLabel}`,
                      `Goi: ${totalAmount.toLocaleString('vi-VN')}d`,
                      `Da coc 50%: ${Math.round(totalAmount * 0.5).toLocaleString('vi-VN')}d`,
                      `Con lai: ${(totalAmount - Math.round(totalAmount * 0.5)).toLocaleString('vi-VN')}d`,
                    ]
                      .filter(Boolean)
                      .join('\n')}
                    showQr={depositPaid}
                    onTear={() => {
                      if (depositPaid) {
                        window.setTimeout(() => closeModalSmooth(), 500);
                      }
                    }}
                    autoPrint={true}
                  />
                </div>
              </div>
            ) : (
              <>
                <h2 className="schedule-guide-title">Để lại thông tin</h2>
                <p className="schedule-guide-desc">Chúng tôi sẽ liên hệ lại</p>
                <form onSubmit={handleSubmitBooking}>
                <div className="schedule-form-fields">
                  <label className="schedule-field">
                    <span className="schedule-field-label">Họ và tên</span>
                    <input
                      type="text"
                      required
                      className="schedule-input"
                      value={formData.fullName}
                      onChange={(e) => setFormData((p) => ({ ...p, fullName: e.target.value }))}
                    />
                  </label>

                  <label className="schedule-field">
                    <span className="schedule-field-label">Số điện thoại</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      className="schedule-input"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData((p) => ({ ...p, phone: e.target.value }));
                        if (submitError) setSubmitError('');
                      }}
                    />
                  </label>

                  <div className="schedule-field">
                    <span className="schedule-field-label">Danh sách lịch &amp; gói đã chọn</span>
                    <div className="schedule-summary" style={{ marginBottom: 0 }}>
                      {sortedSelectedKeys.length === 0 ? (
                        <div>Chưa chọn ngày nào</div>
                      ) : (
                        <>
                          {sortedSelectedKeys.map((k) => {
                            const [y, m, d] = k.split('-');
                            const c = dayConfigs[k];
                            const pName = PACKAGES.find((x) => x.id === c.pkgId)?.name || '';
                            const slotLabel = c.slot === 'Theo giờ' ? `Theo giờ (${c.hours || 2}h)` : c.slot;
                            const price = getPackagePrice(c.pkgId, c.slot, c.hours || 2);
                            return (
                              <div key={k} style={{ marginBottom: 4 }}>
                                • <strong>{d}/{m}/{y}</strong>: {slotLabel} — {pName} ({price})
                              </div>
                            );
                          })}
                          <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                            <strong>Tổng dự kiến:</strong>{' '}
                            <span style={{ color: '#60a5fa' }}>{formatVndFish(totalAmount)}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      fontSize: 13,
                      lineHeight: 1.5,
                      cursor: 'pointer',
                      padding: '10px 12px',
                      borderRadius: 12,
                      border: '1px solid rgba(128,128,128,0.22)',
                      background: 'rgba(128,128,128,0.06)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        if (submitError) setSubmitError('');
                      }}
                      style={{
                        marginTop: 3,
                        width: 16,
                        height: 16,
                        accentColor: '#3b82f6',
                        flexShrink: 0,
                      }}
                    />
                    <span>
                      Tôi đã đọc và đồng ý với{' '}
                      <a
                        href="#contact-terms-title"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowBookingForm(false);
                          onOpenTerms?.();
                        }}
                        style={{
                          color: '#3b82f6',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        điều khoản dịch vụ
                      </a>{' '}
                      đặt lịch của Jubi Sataka.
                    </span>
                  </label>
                </div>

                {submitError && (
                  <div style={{ color: '#ef4444', fontSize: 13, marginBottom: 12 }}>
                    {submitError}
                  </div>
                )}

                <div className="schedule-form-actions">
                  <button
                    type="button"
                    className="schedule-btn-secondary"
                    onClick={() => setShowBookingForm(false)}
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    className="schedule-btn-primary"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Đang gửi...' : 'Gửi'}
                  </button>
                </div>
              </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
      {showCursorDemo && tourPos && tourStep !== 'done' && (
        <div
          aria-hidden="false"
          style={{
            position: 'fixed',
            left: tourPos.x,
            top: tourPos.y,
            zIndex: 9999,
            pointerEvents: 'none',
            transition: 'left 0.35s cubic-bezier(0.22, 1, 0.36, 1), top 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span className="schedule-demo-ripple" />
          <svg
            className="schedule-demo-pointer"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ display: 'block', width: 26, height: 26 }}
          >
            <path
              d="M5 3L19 12L12 13.5L9 20L5 3Z"
              fill="#ffffff"
              stroke="#0a0a0c"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <div
            style={{
              pointerEvents: 'auto',
              marginTop: 6,
              marginLeft: 10,
              padding: '6px 10px',
              borderRadius: 999,
              background: 'rgba(10,10,12,0.92)',
              color: '#ffffff',
              fontSize: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>
                {tourStep === 'date' && '🐱'}
                {tourStep === 'slot' && '😸'}
                {tourStep === 'hours' && '⏰'}
                {tourStep === 'pkg' && '😺'}
                {tourStep === 'submit' && '😻'}
              </span>
              <span>
                {tourStep === 'date' && 'Bấm chọn ngày (hoặc giữ kéo)'}
                {tourStep === 'slot' && 'Chọn Theo giờ, Buổi hoặc Cả ngày'}
                {tourStep === 'hours' && 'Chọn số giờ bạn muốn'}
                {tourStep === 'pkg' && 'Chọn gói chụp / quay'}
                {tourStep === 'submit' && 'Bấm gửi yêu cầu đặt lịch'}
              </span>
            </span>
            <button
              type="button"
              onClick={dismissCursorDemo}
              style={{
                color: 'rgba(255,255,255,0.65)',
                fontSize: 13,
                lineHeight: 1,
                padding: 0,
                cursor: 'pointer',
              }}
              aria-label="Đóng hướng dẫn"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default SchedulePage;
