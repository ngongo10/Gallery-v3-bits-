import React, { useEffect, useMemo, useRef } from 'react';
import ParticleAgent from '../components/ui/particle-agent';
import './AboutPage.css';

const LEFT_TEXT =
  'JUBISATAKA là nhiếp ảnh gia hoạt động tại Việt Nam, tập trung vào nhiếp ảnh chân dung và kể chuyện bằng hình ảnh.';
const RIGHT_TEXT_1 =
  'Phong cách hướng đến việc khai thác cảm xúc, tính cách và câu chuyện của nhân vật, với sự chú trọng vào góc nhìn cá nhân, bố cục và tính tự nhiên trong từng khung hình.';
const RIGHT_TEXT_2 =
  'Song song với nhiếp ảnh, hướng phát triển video ngắn tập trung vào những góc nhìn về con người và đời sống, khai thác các trạng thái tâm lý, sự thay đổi trong tính cách và những câu chuyện mang tính phản ánh.';

const TIER_FAINT = ".,:;~-=+'";
const TIER_LOW = '()/|1?ijltfrxvnuczj';
const TIER_MID = 'JUYXCLQ0Zmwqpdbkhao';
const TIER_HIGH = '*#%&8$BMW@';

function pickChar(v) {
  const tier = v < 0.12 ? TIER_FAINT : v < 0.38 ? TIER_LOW : v < 0.62 ? TIER_MID : TIER_HIGH;
  return tier[(Math.random() * tier.length) | 0];
}

const hn = (a, b, c) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

function getBookingStatus() {
  if (typeof window === 'undefined') {
    return { state: 'asleep', label: 'Chưa đặt lịch', note: 'Ghé Lịch · Chi phí khi bạn sẵn sàng nhé.' };
  }
  try {
    const confirmed = localStorage.getItem('schedule_booking_confirmed') === '1';
    const hasError = localStorage.getItem('schedule_booking_error') === '1';
    const wasCleared = localStorage.getItem('schedule_booking_cleared') === '1';
    const raw = localStorage.getItem('schedule_day_configs');
    const parsed = raw ? JSON.parse(raw) : {};
    const keys = parsed && typeof parsed === 'object' ? Object.keys(parsed).sort() : [];
    const count = keys.length;

    if (confirmed) {
      return {
        state: 'voice',
        label: 'Đã chốt lịch',
        note: 'Đã nhận lịch đặt của bạn — hẹn gặp sớm nhé!',
      };
    }

    if (hasError) {
      return {
        state: 'error',
        label: 'Thông tin chưa hoàn tất',
        note: 'Kiểm tra lại họ tên, SĐT hoặc điều khoản dịch vụ trước khi gửi nhé.',
      };
    }

    if (count === 0 && wasCleared) {
      return {
        state: 'error',
        label: 'Đã bỏ chọn lịch',
        note: 'Bạn vừa bỏ chọn hết lịch rồi — chọn lại ngày mới khi sẵn sàng nhé.',
      };
    }

    if (count > 0) {
      const first = parsed[keys[0]] || {};
      const slot = first.slot || 'Buổi sáng';
      const pkgId = first.pkgId || 'pkg-chup';

      let state = 'listening';
      if (pkgId === 'pkg-cinematic') state = 'streaming';
      else if (pkgId === 'pkg-video') state = 'voice';
      else if (pkgId === 'pkg-theo-yeu-cau') state = 'research';
      else if (slot === 'Cả ngày') state = 'thinking';
      else if (slot === 'Theo giờ') state = 'review';
      else state = 'analyse';

      return {
        state,
        label: `${count} ngày · ${slot}`,
        note: 'Hoàn tất gửi yêu cầu khi bạn đã ưng ý nhé.',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    state: 'asleep',
    label: 'Chưa đặt lịch',
    note: 'Ghé Lịch · Chi phí khi bạn sẵn sàng nhé.',
  };
}

const AboutPage = ({ theme = 'dark' }) => {
  const booking = useMemo(() => getBookingStatus(), []);
  const canvasRef = useRef(null);
  const wordRefs = useRef([]);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const leftWords = useMemo(() => LEFT_TEXT.split(' '), []);
  const rightWords1 = useMemo(() => RIGHT_TEXT_1.split(' '), []);
  const rightWords2 = useMemo(() => RIGHT_TEXT_2.split(' '), []);

  const allWords = useMemo(
    () => [
      ...leftWords.map((w) => ({ text: w, side: 'left' })),
      ...rightWords1.map((w) => ({ text: w, side: 'right' })),
      ...rightWords2.map((w) => ({ text: w, side: 'right' })),
    ],
    [leftWords, rightWords1, rightWords2]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      wordRefs.current.forEach((el) => {
        if (el) {
          el.style.opacity = '1';
          el.style.filter = 'none';
        }
      });
      return;
    }

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const start = performance.now();
    const particles = [];
    const spawned = new Set();
    const chars = [];
    const firstWord = 0.25;
    const perWord = 0.055;
    const flight = 0.62;
    const resolve = 0.5;
    const totalLeft = leftWords.length || 1;
    const totalRight = rightWords1.length + rightWords2.length || 1;

    let raf = 0;
    const tick = (now) => {
      const t = (now - start) / 1000;
      const isDark =
        document.documentElement.getAttribute('data-theme') === 'dark' || themeRef.current === 'dark';
      const col = isDark ? '244,244,244' : '18,18,22';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let spawnedLeft = 0;
      let spawnedRight = 0;
      for (let i = 0; i < allWords.length; i++) {
        if (spawned.has(i)) {
          if (allWords[i].side === 'left') spawnedLeft++;
          else spawnedRight++;
        }
      }
      // Timeline matching original GlyphMoundVoiceInput:
      // rise -> active sand-pile -> sink to low shimmering floor (24%) -> fade out
      const lastSpawnAt = firstWord + (allWords.length - 1) * perWord;
      const fallAt = Math.max(0.8, lastSpawnAt - 0.5);
      const thinkEnd = lastSpawnAt + 0.9;
      const fadeEnd = thinkEnd + 0.65;
      const getEnv = (prog) => {
        if (t < 0.05) return 0;
        const rise = smooth((t - 0.05) / 0.8);
        const remain = clamp01(1 - prog);
        const deplete = 0.22 + 0.78 * remain;
        const endFade = t < thinkEnd ? 1 : 1 - smooth((t - thinkEnd) / 0.65);
        return clamp01(rise * deplete * endFade);
      };
      const leftEnv = getEnv(spawnedLeft / totalLeft);
      const rightEnv = getEnv(spawnedRight / totalRight);

      // Exact sand-pile shape from GlyphMoundVoiceInput (rotated to sit along left/right edge)
      const pileShape = (y, topY, spanY) => {
        const cy = topY + spanY * (0.5 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3 + 1));
        const dy = Math.abs(y - cy) / (spanY * 0.48);
        const tri = dy < 1 ? (1 - dy) ** 1.15 : 0;
        const gau = Math.exp(-(((y - cy) / (spanY * 0.22)) ** 2));
        const so = spanY * 0.14 * Math.sin(t * 1.3 + 1);
        const sec = 0.3 * Math.exp(-(((y - cy - so) / (spanY * 0.09)) ** 2));
        const so2 = -spanY * 0.2 * Math.sin(t * 0.7 + 2);
        const third = 0.22 * Math.max(0, Math.sin(t * 1.9)) * Math.exp(-(((y - cy - so2) / (spanY * 0.08)) ** 2));
        const loud =
          0.72 +
          0.2 * (0.5 + 0.5 * Math.sin(t * 8.3)) * (0.5 + 0.5 * Math.sin(t * 2.9 + 1)) +
          0.08 * Math.sin(t * 11.3 + y * 0.035);
        return ((0.6 * tri + 0.4 * gau + sec + third) / 1.05) * loud;
      };

      // Two shimmering glyph sand-pile mounds on the left & right edges
      if (leftEnv > 0.005 || rightEnv > 0.005) {
        const cw = 6.2;
        const rh = 7.8;
        const topY = h * 0.16;
        const bottomY = h * 0.78;
        const spanY = Math.max(120, bottomY - topY);
        const rows = Math.floor(spanY / rh);
        const cols = 13;
        ctx.font = '500 7.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const drawEdgeMound = (isLeft, sideEnv) => {
          if (sideEnv <= 0.005) return;
          const cy = topY + spanY * (0.5 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3 + 1));
          for (let ri = 0; ri < rows; ri++) {
            const y = topY + (ri + 0.5) * rh;
            const hp = sideEnv * 74 * pileShape(y, topY, spanY);
            const floor = sideEnv * Math.exp(-(((y - cy) / (spanY * 0.48)) ** 8));
            for (let ci = 0; ci < cols; ci++) {
              const xc = ci * cw + cw / 2;
              const d = hp - xc;
              let lv = d > 0 ? clamp01(d / (30 * Math.max(0.45, sideEnv)) + 0.3) : -1;
              if (ci === 0 && floor > 0.2) lv = Math.max(lv, 0.18 + 0.3 * floor);
              let alpha;
              if (lv < 0) {
                if (d < -14 || Math.abs(y - cy) > spanY * 0.48) continue;
                const idx = (isLeft ? 0 : 3000) + ri * cols + ci;
                const seed = Math.sin(idx * 12.9898 + Math.floor(t * 9) * 78.233) * 43758.5453;
                if (seed - Math.floor(seed) > 0.1 * sideEnv) continue;
                lv = 0.05;
                alpha = 0.32 * sideEnv;
              } else {
                const n = hn(ri, ci, Math.floor(t * 12));
                if (ci > 0 && n < 0.1 * (1 - lv)) continue;
                lv = clamp01(lv * (0.75 + 0.4 * n));
                alpha = (0.22 + 0.78 * lv) * Math.min(1, sideEnv * 3);
              }
              const idx = (isLeft ? 0 : 3000) + ri * cols + ci;
              if (!chars[idx] || Math.random() < 0.32) chars[idx] = pickChar(lv);
              const x = isLeft ? xc + 2 : w - xc - 2;
              ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
              ctx.fillText(chars[idx], x, y);
            }
          }
        };

        drawEdgeMound(true, leftEnv);
        drawEdgeMound(false, rightEnv);
      }

      // Words resolve from blur to crisp + particles stream from the edge mounds
      for (let i = 0; i < allWords.length; i++) {
        const el = wordRefs.current[i];
        if (!el) continue;
        const spawnAt = firstWord + i * perWord;
        if (!spawned.has(i) && t >= spawnAt) {
          spawned.add(i);
          const r = el.getBoundingClientRect();
          const tx = r.left;
          const ty = r.top + r.height / 2;
          const isLeft = allWords[i].side === 'left';
          const count = Math.min(30, 14 + Math.round(allWords[i].text.length * 2));
          for (let k = 0; k < count; k++) {
            const sx = isLeft ? 4 + Math.random() * 44 : w - 4 - Math.random() * 44;
            const sy = h * (0.28 + Math.random() * 0.36);
            const x1 = tx + Math.random() * r.width;
            const y1 = ty + (Math.random() - 0.5) * r.height * 0.7;
            particles.push({
              born: spawnAt + Math.random() * 0.3,
              dur: 0.42 + Math.random() * 0.22,
              x0: sx,
              y0: sy,
              cx: (sx + x1) / 2 + (Math.random() - 0.3) * 50,
              cy: Math.min(sy, y1) - 6 - Math.random() * 26,
              x1,
              y1,
              size: 1.5 + Math.random() * 1.1,
              char: pickChar(0.25 + Math.random() * 0.65),
            });
          }
        }

        const land = spawnAt + flight;
        const p = clamp01((t - land + 0.1) / resolve);
        const op = p <= 0 ? 0 : 0.3 + 0.7 * smooth(p);
        const blur = 7 * (1 - smooth(p));
        el.style.opacity = op.toFixed(3);
        el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      }

      const at = (p, u) => {
        const q = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
        const a = 1 - q;
        return [
          a * a * p.x0 + 2 * a * q * p.cx + q * q * p.x1,
          a * a * p.y0 + 2 * a * q * p.cy + q * q * p.y1,
        ];
      };
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const age = t - p.born;
        if (age < 0) continue;
        const u = age / p.dur;
        if (u > 1.45) {
          particles.splice(i, 1);
          continue;
        }
        // After landing, linger as a fading speck cloud over the word ("dư âm")
        const fade = u <= 1 ? 1 : 1 - (u - 1) / 0.45;
        const [x, y] = at(p, Math.min(1, u));
        const jx = u > 1 ? (Math.random() - 0.5) * 1.6 : 0;
        const jy = u > 1 ? (Math.random() - 0.5) * 1.6 : 0;
        if (u > 0.04 && u < 1) {
          const [bx, by] = at(p, Math.max(0, u - 0.07));
          const g = ctx.createLinearGradient(bx, by, x, y);
          g.addColorStop(0, `rgba(${col},0)`);
          g.addColorStop(1, `rgba(${col},${(0.4 * fade).toFixed(3)})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = p.size * 0.7;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(${col},${(0.95 * fade).toFixed(3)})`;
        ctx.font = '500 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.char, x + jx, y + jy);
      }

      // Glow: one blurred copy of the frame on top (exact original shader pass)
      if ('filter' in ctx && (leftEnv > 0.01 || rightEnv > 0.01 || particles.length > 0)) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
        ctx.globalAlpha = isDark ? 0.7 : 0.22;
        ctx.filter = `blur(${(3 * dpr).toFixed(1)}px)`;
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
      }

      if (leftEnv > 0.01 || rightEnv > 0.01 || particles.length > 0 || t < firstWord + allWords.length * perWord + flight + resolve) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        wordRefs.current.forEach((el) => {
          if (el) {
            el.style.opacity = '1';
            el.style.filter = 'none';
          }
        });
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [allWords, leftWords.length, rightWords1.length, rightWords2.length]);

  let idx = 0;
  const renderWords = (list) =>
    list.map((wd, i) => {
      const refIdx = idx++;
      return (
        <React.Fragment key={`${refIdx}-${wd}`}>
          <span
            ref={(el) => {
              wordRefs.current[refIdx] = el;
            }}
            style={{ display: 'inline-block', opacity: 0 }}
          >
            {wd}
          </span>
          {i < list.length - 1 ? ' ' : null}
        </React.Fragment>
      );
    });

  return (
    <div
      className="about-page"
      style={{
        height: '100dvh',
        overflowY: 'auto',
        overflowX: 'hidden',
        scrollbarWidth: 'none',
        paddingBottom: 64,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div className="about-content" style={{ position: 'relative', zIndex: 1 }}>
        <h1 className="about-title">ABOUT &amp; CONTACT</h1>

        <div className="about-bio-grid">
          <div className="about-bio-col">
            <p className="about-bio-text">{renderWords(leftWords)}</p>
          </div>
          <div className="about-bio-col">
            <p className="about-bio-text">{renderWords(rightWords1)}</p>
            <p className="about-bio-text" style={{ marginTop: '1em' }}>
              {renderWords(rightWords2)}
            </p>
          </div>
        </div>

        <div className="about-section">
          <h2 className="about-section-title">CONTACT</h2>
          <div className="about-list">
            <div className="about-list-row">
              <span className="about-item-label">EMAIL</span>
              <a href="mailto:ngothanhsinh138@gmail.com" className="about-item-value">
                ngothanhsinh138@gmail.com <span className="about-arrow">↗</span>
              </a>
            </div>

            <div className="about-list-row">
              <span className="about-item-label">INSTAGRAM</span>
              <a
                href="https://www.instagram.com/ngothanhsinh136/"
                target="_blank"
                rel="noopener noreferrer"
                className="about-item-value"
              >
                @ngothanhsinh136 <span className="about-arrow">↗</span>
              </a>
            </div>

            <div className="about-list-row">
              <span className="about-item-label">THREADS</span>
              <a
                href="https://www.threads.com/@jubi_sataka138"
                target="_blank"
                rel="noopener noreferrer"
                className="about-item-value"
              >
                @jubi_sataka138 <span className="about-arrow">↗</span>
              </a>
            </div>
          </div>
        </div>

        {/* Closing / Thank-you footer with centered Particle Agent */}
        <footer
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 14,
            marginTop: 56,
            paddingTop: 36,
          }}
        >
          <div style={{ width: 340, height: 340, pointerEvents: 'none' }}>
            <ParticleAgent theme={theme} state={booking.state} />
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              padding: '5px 12px',
              borderRadius: 999,
              border: '1px solid rgba(128,128,128,0.28)',
              opacity: 0.85,
            }}
          >
            {booking.label}
          </span>
          <p
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 500,
              letterSpacing: '-0.02em',
            }}
          >
            Cảm ơn bạn đã ghé thăm.
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              opacity: 0.65,
              lineHeight: 1.6,
              maxWidth: 420,
            }}
          >
            {booking.note}
          </p>
        </footer>
      </div>
    </div>
  );
};

export default AboutPage;
