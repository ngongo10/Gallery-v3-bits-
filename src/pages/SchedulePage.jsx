import { useEffect, useMemo, useRef, useState } from 'react';
import './SchedulePage.css';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const TIME_SLOTS = ['Buổi sáng', 'Buổi chiều', 'Cả ngày'];

const PACKAGES = [
  { id: 'pkg-chup', name: 'Gói chụp cơ bản', price: '399.000🐟/buổi · Ưu đãi 149.000🐟/h' },
  { id: 'pkg-theo-yeu-cau', name: 'Gói chụp theo yêu cầu', price: 'Từ 499.000🐟/buổi · Ưu đãi 209.000🐟/h' },
  { id: 'pkg-video', name: 'Gói quay video', price: '299.000 🐟 / buổi' },
  { id: 'pkg-cinematic', name: 'Gói Cinematic', price: 'Từ 1.899.000 🐟' },
];

const ICS_URL =
  import.meta.env.VITE_GOOGLE_CALENDAR_ICS_URL ||
  'https://calendar.google.com/calendar/ical/jubisataka138%40gmail.com/public/basic.ics';

function formatDateKey(year, monthIndex, day) {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseIcsDate(raw) {
  const match = raw.match(/(\d{4})(\d{2})(\d{2})/);
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function parseIcsBookedDates(icsText) {
  const booked = new Set();
  const events = icsText.split('BEGIN:VEVENT').slice(1);
  for (const event of events) {
    const startMatch = event.match(/DTSTART[^:]*:([^\r\n]+)/);
    if (!startMatch) continue;
    const startKey = parseIcsDate(startMatch[1].trim());
    if (startKey) booked.add(startKey);
  }
  return booked;
}

const SchedulePage = () => {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDates, setSelectedDates] = useState(() => new Set([
    formatDateKey(today.getFullYear(), today.getMonth(), today.getDate()),
  ]));
  const dragRef = useRef(null);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [selectedPkg, setSelectedPkg] = useState(PACKAGES[0]);
  const [bookedDates, setBookedDates] = useState(() => new Set());
  const [showCursorDemo, setShowCursorDemo] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('schedule_cursor_demo_seen');
  });

  const dismissCursorDemo = () => {
    setShowCursorDemo(false);
    try {
      localStorage.setItem('schedule_cursor_demo_seen', '1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!showCursorDemo) return;
    const timer = setTimeout(() => {
      dismissCursorDemo();
    }, 3800);
    return () => clearTimeout(timer);
  }, [showCursorDemo]);

  useEffect(() => {
    if (!ICS_URL) return;
    let cancelled = false;

    const loadCalendar = async () => {
      const urls = [
        ICS_URL,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(ICS_URL)}`,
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
        setSelectedDates((prev) => {
          const next = new Set(prev);
          if (next.has(drag.startKey)) {
            next.delete(drag.startKey);
          } else {
            next.add(drag.startKey);
          }
          return next;
        });
      }
      dragRef.current = null;
    };

    window.addEventListener('pointerup', handlePointerUp);
    return () => window.removeEventListener('pointerup', handlePointerUp);
  }, []);

  const selectedDateLabel = useMemo(() => {
    if (selectedDates.size === 0) return 'Chưa chọn ngày';
    const sorted = Array.from(selectedDates).sort();
    const formatted = sorted.map((key) => {
      const [y, m, d] = key.split('-');
      return sorted.length === 1 ? `${d}/${m}/${y}` : `${d}/${m}`;
    });
    if (sorted.length === 1) return formatted[0];
    return `${sorted.length} ngày (${formatted.join(', ')})`;
  }, [selectedDates]);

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
            const isSelected = !isBooked && selectedDates.has(dateKey);

            return (
              <button
                key={day}
                type="button"
                disabled={isPast || isBooked}
                onPointerDown={(e) => {
                  if (isPast || isBooked) return;
                  e.preventDefault();
                  dragRef.current = {
                    active: true,
                    dragged: false,
                    startKey: dateKey,
                    action: selectedDates.has(dateKey) ? 'remove' : 'add',
                  };
                  if (showCursorDemo) dismissCursorDemo();
                }}
                onPointerEnter={() => {
                  const drag = dragRef.current;
                  if (!drag?.active || isPast || isBooked) return;
                  drag.dragged = true;
                  setSelectedDates((prev) => {
                    const next = new Set(prev);
                    if (drag.action === 'add') {
                      next.add(drag.startKey);
                      next.add(dateKey);
                    } else {
                      next.delete(drag.startKey);
                      next.delete(dateKey);
                    }
                    return next;
                  });
                }}
                className={`schedule-day${isPast ? ' is-past' : ''}${isBooked ? ' is-booked' : ''}${isSelected ? ' is-selected' : ''}`}
              >
                <span>{day}</span>
                {!isPast && <span className="schedule-dot" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const handleBookZalo = () => {
    window.open('https://zalo.me/0348007036', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="schedule-page">
      <div className="schedule-container">
        <header className="schedule-header">
          <div className="schedule-kicker">Booking &amp; Availability</div>
          <h1 className="schedule-title">Lịch · Chi phí</h1>
          <p className="schedule-subtitle">
            Xem lịch trống theo ngày, chọn khung giờ và gói dịch vụ phù hợp để đặt lịch chụp / quay nhanh qua Zalo.
          </p>
        </header>

        <div className="schedule-stack">
          <section className="schedule-card">
            <div className="schedule-card-head">
              <h2 className="schedule-card-title">Lịch trống</h2>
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

            <div className="schedule-legend">
              <span className="schedule-legend-item">
                <span className="schedule-dot" /> Còn lịch trống
              </span>
              <span className="schedule-legend-item">
                <span className="schedule-dot" style={{ background: '#ef4444' }} /> Đã kín lịch
              </span>
            </div>

            {showCursorDemo && (
              <div className="schedule-demo-cursor" aria-hidden="true">
                <span className="schedule-demo-ripple" />
                <svg
                  className="schedule-demo-pointer"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5 3L19 12L12 13.5L9 20L5 3Z"
                    fill="#ffffff"
                    stroke="#0a0a0c"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="schedule-demo-hint">Bấm 1 ngày, hoặc giữ kéo để chọn nhiều</span>
              </div>
            )}
          </section>

          <section className="schedule-card">
            <div className="schedule-card-head">
              <h2 className="schedule-card-title">Chi phí &amp; Đặt lịch</h2>
            </div>

            <div className="schedule-section-label">Khung giờ dự kiến</div>
            <div className="schedule-slots">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`schedule-slot-btn${selectedSlot === slot ? ' is-active' : ''}`}
                >
                  {slot}
                </button>
              ))}
            </div>

            <div className="schedule-section-label">Chọn gói dịch vụ</div>
            <div className="schedule-packages-grid">
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkg(pkg)}
                  className={`schedule-pkg-card${selectedPkg.id === pkg.id ? ' is-active' : ''}`}
                >
                  <span className="schedule-pkg-name">{pkg.name}</span>
                  <span className="schedule-pkg-price">{pkg.price}</span>
                </button>
              ))}
            </div>

            <div className="schedule-bottom-bar">
              <div className="schedule-summary" style={{ marginBottom: 0, flex: '1 1 280px' }}>
                <div><strong>Ngày chọn:</strong> {selectedDateLabel} ({selectedSlot})</div>
                <div><strong>Gói:</strong> {selectedPkg.name} · {selectedPkg.price}</div>
              </div>
              <div className="schedule-bottom-actions">
                {selectedDates.size > 0 && (
                  <button
                    type="button"
                    className="schedule-guide-trigger"
                    onClick={() => setSelectedDates(new Set())}
                  >
                    Bỏ chọn
                  </button>
                )}
                <button type="button" className="schedule-cta" onClick={handleBookZalo}>
                  Đặt lịch &amp; Chốt giờ qua Zalo
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default SchedulePage;
