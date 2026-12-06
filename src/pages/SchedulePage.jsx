import { useEffect, useMemo, useState } from 'react';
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
  const [selectedDay, setSelectedDay] = useState(() => today.getDate());
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [selectedPkg, setSelectedPkg] = useState(PACKAGES[0]);
  const [bookedDates, setBookedDates] = useState(() => new Set());
  const [showGuide, setShowGuide] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem('schedule_guide_seen');
  });

  const handleCloseGuide = () => {
    setShowGuide(false);
    try {
      localStorage.setItem('schedule_guide_seen', '1');
    } catch {
      // Ignore storage errors
    }
  };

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

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month]);

  // Convert JS Sunday=0..Saturday=6 to Monday=0..Sunday=6
  const startOffset = useMemo(() => {
    const jsDay = new Date(year, month, 1).getDay();
    return (jsDay + 6) % 7;
  }, [year, month]);

  const monthLabel = useMemo(
    () => `Tháng ${month + 1}, ${year}`,
    [month, year]
  );

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const selectedDateLabel = useMemo(() => {
    const dd = String(selectedDay).padStart(2, '0');
    const mm = String(month + 1).padStart(2, '0');
    return `${dd}/${mm}/${year}`;
  }, [selectedDay, month, year]);

  const handleBookZalo = () => {
    window.open('https://zalo.me/0348007036', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="schedule-page">
      <div className="schedule-container">
        <header className="schedule-header">
          <div className="schedule-header-top">
            <div className="schedule-kicker">Booking &amp; Availability</div>
            <button
              type="button"
              className="schedule-guide-trigger"
              onClick={() => setShowGuide(true)}
            >
              ? Hướng dẫn đặt lịch
            </button>
          </div>
          <h1 className="schedule-title">Lịch · Chi phí</h1>
          <p className="schedule-subtitle">
            Xem lịch trống theo ngày, chọn khung giờ và gói dịch vụ phù hợp để đặt lịch chụp / quay nhanh qua Zalo.
          </p>
        </header>

        <div className="schedule-grid">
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

            <div className="schedule-weekdays">
              {WEEKDAYS.map((wd) => (
                <div key={wd}>{wd}</div>
              ))}
            </div>

            <div className="schedule-days">
              {Array.from({ length: startOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} className="schedule-day is-empty" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const cellDate = new Date(year, month, day);
                const isPast = cellDate < today;
                const dateKey = formatDateKey(year, month, day);
                const isBooked = bookedDates.has(dateKey);
                const isSelected = selectedDay === day && !isBooked;

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isPast || isBooked}
                    onClick={() => setSelectedDay(day)}
                    className={`schedule-day${isPast ? ' is-past' : ''}${isBooked ? ' is-booked' : ''}${isSelected ? ' is-selected' : ''}`}
                  >
                    <span>{day}</span>
                    {!isPast && <span className="schedule-dot" />}
                  </button>
                );
              })}
            </div>

            <div className="schedule-legend">
              <span className="schedule-legend-item">
                <span className="schedule-dot" /> Còn lịch trống
              </span>
              <span className="schedule-legend-item">
                <span className="schedule-dot" style={{ background: '#ef4444' }} /> Đã kín lịch
              </span>
            </div>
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
            <div className="schedule-packages">
              {PACKAGES.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkg(pkg)}
                  className={`schedule-pkg-btn${selectedPkg.id === pkg.id ? ' is-active' : ''}`}
                >
                  <span className="schedule-pkg-name">{pkg.name}</span>
                  <span className="schedule-pkg-price">{pkg.price}</span>
                </button>
              ))}
            </div>

            <div className="schedule-summary">
              <div><strong>Ngày chọn:</strong> {selectedDateLabel} ({selectedSlot})</div>
              <div><strong>Gói:</strong> {selectedPkg.name}</div>
              <div><strong>Chi phí:</strong> {selectedPkg.price}</div>
            </div>

            <button type="button" className="schedule-cta" onClick={handleBookZalo}>
              Đặt lịch &amp; Chốt giờ qua Zalo
            </button>
          </section>
        </div>
      </div>

      {showGuide && (
        <div className="schedule-guide-backdrop" onClick={handleCloseGuide}>
          <div className="schedule-guide-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="schedule-guide-title">Hướng dẫn xem lịch &amp; đặt lịch</h2>
            <p className="schedule-guide-desc">
              Lịch trống được cập nhật tự động theo thời gian thực. Bạn chỉ cần 3 bước đơn giản:
            </p>

            <div className="schedule-guide-steps">
              <div className="schedule-guide-step">
                <span className="schedule-guide-num">1</span>
                <div>
                  <strong>Chọn ngày còn trống:</strong> Các ngày có chấm xanh là còn lịch; ngày gạch ngang hoặc chấm đỏ là đã kín lịch.
                </div>
              </div>
              <div className="schedule-guide-step">
                <span className="schedule-guide-num">2</span>
                <div>
                  <strong>Chọn khung giờ &amp; gói dịch vụ:</strong> Chọn buổi phù hợp và xem trước mức chi phí tham khảo.
                </div>
              </div>
              <div className="schedule-guide-step">
                <span className="schedule-guide-num">3</span>
                <div>
                  <strong>Chốt lịch qua Zalo:</strong> Nhấn nút đặt lịch để trao đổi concept, địa điểm và giữ lịch chính xác.
                </div>
              </div>
            </div>

            <button type="button" className="schedule-cta" onClick={handleCloseGuide}>
              Đã hiểu, bắt đầu xem lịch
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulePage;
