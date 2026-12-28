import React, { useEffect, useRef } from 'react';

/**
 * Thú cưng ảo (cá Jubi) bơi nhẹ quanh màn hình, tự hướng theo hướng bơi
 * và lảng nhẹ theo con trỏ chuột. Không chặn thao tác click.
 */
const VirtualPet = ({ theme = 'dark' }) => {
  const petRef = useRef(null);

  useEffect(() => {
    const el = petRef.current;
    if (!el) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let x = window.innerWidth * 0.72;
    let y = window.innerHeight * 0.65;
    let vx = 0.65;
    let vy = 0.25;
    let targetX = window.innerWidth * 0.35;
    let targetY = window.innerHeight * 0.45;

    const pickNewTarget = () => {
      targetX = 80 + Math.random() * Math.max(200, window.innerWidth - 160);
      targetY = 100 + Math.random() * Math.max(200, window.innerHeight - 200);
    };

    const wanderTimer = window.setInterval(() => {
      pickNewTarget();
    }, 3200);

    let raf = 0;
    const tick = (now) => {
      const dx = targetX - x;
      const dy = targetY - y;
      const dist = Math.hypot(dx, dy) || 1;
      const desiredSpeed = 0.85;

      vx += ((dx / dist) * desiredSpeed - vx) * 0.035;
      vy += ((dy / dist) * desiredSpeed - vy) * 0.035;

      // Nhịp bơi lượn nhẹ
      x += vx;
      y += vy + Math.sin(now * 0.004) * 0.22;

      const facing = vx >= 0 ? -1 : 1;
      const tilt = Math.max(-22, Math.min(22, vy * (vx >= 0 ? -10 : 10)));

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${facing}) rotate(${tilt.toFixed(1)}deg)`;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(wanderTimer);
    };
  }, []);

  const strokeColor = theme === 'dark' ? '#e5e7eb' : '#18181b';
  const fillColor = theme === 'dark' ? 'rgba(96, 165, 250, 0.22)' : 'rgba(59, 130, 246, 0.16)';

  return (
    <div
      ref={petRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 0,
        pointerEvents: 'none',
        willChange: 'transform',
        opacity: 0.72,
      }}
    >
      <svg
        width="38"
        height="24"
        viewBox="0 0 38 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ filter: theme === 'dark' ? 'drop-shadow(0 0 8px rgba(96,165,250,0.45))' : 'none' }}
      >
        <path
          d="M27 12C27 12 34 6 36 5C35 10 35 14 36 19C34 18 27 12 27 12Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <ellipse
          cx="16"
          cy="12"
          rx="12"
          ry="7.5"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.4"
        />
        <circle cx="9.5" cy="10.5" r="1.4" fill={strokeColor} />
        <path
          d="M17 12C15.5 14.5 13 15.5 12 15.5"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    </div>
  );
};

export default VirtualPet;
