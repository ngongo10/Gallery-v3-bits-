"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion";
import QRCode from "qrcode";
import { cn } from "../../lib/utils";

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface ReceiptItem {
  name: string;
  quantity?: number;
  /** Price of one */
  price: number;
}

export interface ReceiptPrinterProps {
  store?: string;
  address?: string;
  /** Printed as given */
  date?: string;
  orderNumber?: string;
  /** Right of the order number */
  table?: string;
  /** Last line, under the barcode */
  message?: string;
  items?: ReceiptItem[];
  /** 0.08 is 8% */
  taxRate?: number;
  /** Tip choices, 0.15 is 15% */
  tips?: number[];
  defaultTip?: number;
  currency?: string;
  /** Print once as soon as the printer scrolls into view */
  autoPrint?: boolean;
  /** Custom formatter for prices (e.g. VND + 🐟) */
  formatPrice?: (value: number) => string;
  /** Optional text encoded into a scannable QR code on the receipt */
  qrText?: string;
  /** Whether to show the QR code on the receipt */
  showQr?: boolean;
  onPrint?: (total: number) => void;
  onTear?: () => void;
  className?: string;
}

const DEFAULT_ITEMS: ReceiptItem[] = [
  { name: "Flat white", quantity: 2, price: 4.5 },
  { name: "Fig & ricotta toast", price: 11 },
  { name: "Soft eggs, rye", price: 9.5 },
  { name: "Almond croissant", price: 4.75 },
];

type Phase = "idle" | "printing" | "printed" | "torn" | "leaving";

const TEAR = 74; // px of pulling before the paper gives
const HOLD = 0.24; // how much it follows until then
const REST = { y: 30, r: -2.2 };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const TEETH_DOWN = "conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg)";
const TEETH_UP = "conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg)";

/* ---- Subtle Web Audio sounds (no external mp3 needed) ---- */
let sharedAudioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume().catch(() => {});
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playPrintSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const duration = 1.85;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Rhythmic thermal printer stepper ticks
    for (let i = 0; i < bufSize; i++) {
      const t = i / ctx.sampleRate;
      const linePulse = (Math.sin(t * 2 * Math.PI * 10.5) > 0.35 ? 1 : 0.12);
      data[i] = (Math.random() * 2 - 1) * 0.22 * linePulse;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1850;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.05);
    gain.gain.setValueAtTime(0.08, now + duration - 0.15);
    gain.gain.linearRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch {
    // Ignore audio errors
  }
}

function playTearSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const duration = 0.26;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const p = i / bufSize;
      const env = Math.sin(p * Math.PI) * (0.7 + 0.3 * Math.sin(p * 80));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3600, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch {
    // Ignore audio errors
  }
}

function playStatusChime() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // Ignore audio errors
  }
}

/** The motor: one line, a breath, the next line. Longer breaths where the layout changes. */
const LINES = 21;
const feed = (() => {
  const at = [0];
  const times = [0];
  const weight = Array.from({ length: LINES }, (_, i) => 1 + ((i * 7) % 5) * 0.13 + (i === 4 || i === 11 || i === 16 ? 0.9 : 0));
  const sum = weight.reduce((a, b) => a + b, 0);
  let t = 0;
  weight.forEach((w, i) => {
    at.push((i + 1) / LINES, (i + 1) / LINES);
    times.push((t + Math.min(0.62, w * 0.6)) / sum, i === LINES - 1 ? 1 : (t + w) / sum);
    t += w;
  });
  return { at, times };
})();

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function ReceiptPrinter({
  store = "Jubi Sataka",
  address = "Photography & Videography",
  date = "",
  orderNumber = "0001",
  table = "Booking",
  message = "Cảm ơn bạn đã chọn Jubi Sataka",
  items = DEFAULT_ITEMS,
  taxRate = 0,
  tips = [],
  defaultTip = 0,
  currency = "VND",
  autoPrint = true,
  formatPrice,
  qrText,
  showQr = true,
  onPrint,
  onTear,
  className,
}: ReceiptPrinterProps) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { once: true, amount: 0.25 });
  const [phase, setPhase] = useState<Phase>("idle");
  const now = useRef<Phase>("idle");
  const [tip, setTip] = useState(defaultTip);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const go = (p: Phase) => {
    now.current = p;
    setPhase(p);
  };

  const money = (v: number) =>
    formatPrice
      ? formatPrice(Math.round(v))
      : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(v);
  const plain = (v: number) =>
    formatPrice ? formatPrice(Math.round(v)) : v.toFixed(2);
  const seed = [...orderNumber].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  const subtotal = items.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const tipValue = Math.round(subtotal * tip * 100) / 100;
  const total = subtotal + tax + tipValue;

  useEffect(() => {
    const payload =
      qrText ||
      [
        store,
        `Order #${orderNumber}`,
        date,
        ...items.map((i) => `${i.name}: ${money(i.price * (i.quantity ?? 1))}`),
        `Total: ${money(total)}`,
      ]
        .filter(Boolean)
        .join("\n");

    let cancelled = false;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: "M",
      margin: 3,
      width: 280,
      color: { dark: "#000000", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [qrText, store, orderNumber, date, items, total]);

  const amount = useMotionValue(total);
  const amountText = useTransform(amount, (v) => money(v));
  const depositText = useTransform(amount, (v) => money(Math.round(v * 0.5)));
  useEffect(() => {
    if (reduce) return amount.set(total);
    const a = animate(amount, total, { duration: 0.35, ease: [0.23, 1, 0.32, 1] });
    return () => a.stop();
  }, [total, amount, reduce]);

  /* ---- Paper ---- */
  const fed = useMotionValue(0);
  const qrFed = useMotionValue(showQr ? 1 : 0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const r = useMotionValue(0);
  const fade = useMotionValue(1);
  const grip = useMotionValue(0);
  const paper = useTransform([fed, x, y, r], ([f, dx, dy, deg]: number[]) => `translate(${dx.toFixed(2)}px, calc(${((f - 1) * 100).toFixed(2)}% + ${dy.toFixed(2)}px)) rotate(${deg.toFixed(2)}deg)`);
  const qrWrapHeight = useTransform(qrFed, [0, 1], [0, 232]);
  const qrOpacity = useTransform(qrFed, [0, 0.25, 1], [0, 0.85, 1]);

  const print = useCallback(() => {
    if (now.current !== "idle") return;
    onPrint?.(total);
    if (reduce) {
      fed.set(1);
      if (showQr) qrFed.set(1);
      return go("printed");
    }
    playPrintSound();
    go("printing");
    animate(fed, feed.at, {
      duration: 2.0,
      times: feed.times,
      ease: "linear",
      onComplete: () => {
        playStatusChime();
        go("printed");
      },
    });
  }, [fed, qrFed, showQr, onPrint, reduce, total]);

  const qrPrintedRef = useRef(showQr);
  useEffect(() => {
    if (!showQr || qrPrintedRef.current) return;
    qrPrintedRef.current = true;
    if (now.current === "idle" || now.current === "torn" || now.current === "leaving") {
      const startNewPrint = () => {
        [x, y, r, fade, fed, qrFed].forEach((m) => m.stop());
        x.set(0);
        y.set(0);
        r.set(0);
        fade.set(1);
        fed.set(0);
        qrFed.set(1);
        if (reduce) {
          fed.set(1);
          go("printed");
          return;
        }
        playPrintSound();
        go("printing");
        animate(fed, feed.at, {
          duration: 2.0,
          times: feed.times,
          ease: "linear",
          onComplete: () => {
            playStatusChime();
            go("printed");
          },
        });
      };

      if (now.current === "torn" && !reduce) {
        go("leaving");
        const out = { duration: 0.24, ease: [0.4, 0, 0.8, 0.6] as [number, number, number, number] };
        animate(y, REST.y + 90, out);
        animate(fade, 0, {
          ...out,
          onComplete: startNewPrint,
        });
      } else {
        startNewPrint();
      }
      return;
    }
    if (reduce) {
      qrFed.set(1);
      return;
    }
    playPrintSound();
    go("printing");
    const steps = [0, 0.14, 0.14, 0.34, 0.34, 0.56, 0.56, 0.78, 0.78, 1];
    const times = [0, 0.12, 0.2, 0.34, 0.42, 0.56, 0.64, 0.78, 0.86, 1];
    animate(qrFed, steps, {
      duration: 1.25,
      times,
      ease: "linear",
      onComplete: () => {
        playStatusChime();
        go("printed");
      },
    });
  }, [showQr, qrFed, fed, x, y, r, fade, reduce]);

  const started = useRef(false);
  useEffect(() => {
    if (!autoPrint || !seen || started.current || items.length === 0) return;
    const id = window.setTimeout(() => {
      started.current = true;
      print();
    }, 350);
    return () => window.clearTimeout(id);
  }, [autoPrint, seen, print, items.length]);

  const settle = (vx = 0, vy = 0) => {
    const s = reduce ? { duration: 0 } : { type: "spring" as const, duration: 0.55, bounce: 0.24 };
    animate(y, REST.y, { ...s, velocity: vy });
    animate(x, 0, { ...s, velocity: vx });
    animate(r, REST.r, s);
  };
  const tear = () => {
    go("torn");
    playTearSound();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([8, 14, 12]);
    onTear?.();
  };
  const next = () => {
    go("leaving");
    const out = { duration: reduce ? 0.12 : 0.24, ease: [0.4, 0, 0.8, 0.6] as [number, number, number, number] };
    if (!reduce) animate(y, REST.y + 90, out);
    animate(fade, 0, {
      ...out,
      onComplete: () => {
        fed.set(0);
        x.set(0);
        y.set(0);
        r.set(0);
        fade.set(1);
        go("idle");
      },
    });
  };

  /* ---- Pull ---- */
  const drag = useRef<{ id: number; sx: number; sy: number; bx: number; by: number; dx: number; dy: number; free: boolean; held: number } | null>(null);
  const follow = () => {
    const d = drag.current;
    if (!d) return;
    if (!d.free) {
      const pull = d.dy < 0 ? d.dy * 0.06 : d.dy * HOLD;
      y.set(pull);
      x.set(d.dx * 0.03);
      r.set(clamp(-d.dx * 0.014 * clamp(d.dy / TEAR, 0, 1), -2.4, 2.4));
    } else {
      const g = grip.get();
      y.set(d.by + d.dy - g * d.held);
      x.set(d.bx + d.dx * (1 - g * 0.97));
      r.set(clamp(d.dx * 0.035, -9, 9) * (1 - g) + r.get() * g);
    }
  };
  useMotionValueEvent(grip, "change", follow);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((phase !== "printed" && phase !== "torn") || drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    [x, y, r].forEach((m) => m.stop());
    grip.stop();
    grip.set(0);
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: x.get(), by: phase === "torn" ? y.get() : 0, dx: 0, dy: 0, free: phase === "torn", held: 0 };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.sx;
    d.dy = e.clientY - d.sy;
    if (!d.free && d.dy > TEAR) {
      d.held = d.dy * (1 - HOLD);
      d.free = true;
      grip.set(1);
      if (reduce) grip.set(0);
      else animate(grip, 0, { type: "spring", duration: 0.32, bounce: 0.2 });
      tear();
    }
    follow();
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    grip.stop();
    if (d.free) return settle(x.getVelocity(), y.getVelocity());
    const s = { type: "spring" as const, duration: 0.4, bounce: 0.3 };
    animate(y, 0, s);
    animate(x, 0, s);
    animate(r, 0, s);
  };

  const action = { idle: "In báo giá", printing: "Đang in...", printed: "Xé hóa đơn", torn: "In hóa đơn mới", leaving: "In hóa đơn mới" }[phase];
  const press = () => {
    if (phase === "idle") print();
    else if (phase === "printed") {
      tear();
      settle(0, 260);
    } else if (phase === "torn") next();
  };
  const status = { idle: "Sẵn sàng", printing: "Đang in", printed: "Kéo để xé", torn: "Đã xé", leaving: "Sẵn sàng" }[phase];
  const out = phase === "printed" || phase === "torn";
  const cut = phase === "torn" || phase === "leaving";
  const rule = "my-3 border-t border-dashed border-[#2a2926]/35";
  const line = "flex justify-between gap-4";

  return (
    <div ref={root} className={cn("relative w-full max-w-[340px] select-none", className)} style={{ paddingBottom: 40, width: "100%", maxWidth: 340 }}>
      {/* ------------------------------ Printer ------------------------------ */}
      <motion.div
        className="relative rounded-[30px] text-[#eaf5ee]"
        style={{
          position: "relative",
          borderRadius: 30,
          background: "linear-gradient(180deg, #64748b, #475569 46%, #334155)",
          padding: "16px 16px 36px",
          color: "#f1f5f9",
          boxShadow:
            "inset 0 1.5px 0 rgba(255,255,255,0.42), inset 0 -3px 6px rgba(0,0,0,0.4), 0 30px 44px -24px rgba(15,23,42,0.85)",
        }}
        animate={{ y: 0 }}
        transition={{ duration: 0.1 }}
      >
        <div
          style={{
            display: "flex",
            height: 74,
            alignItems: "center",
            justifyContent: "space-between",
            borderRadius: 18,
            background: "#0c1712",
            padding: "0 16px",
            boxShadow: "inset 0 2px 7px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.16)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 1 }}>
            <p style={{ margin: 0, fontSize: 11, lineHeight: "14px", color: "#94a3b8", fontVariantNumeric: "tabular-nums" }}>
              Giá trị gói: <motion.span style={{ fontWeight: 500, color: "#cbd5e1" }}>{amountText}</motion.span>
            </p>
            <p style={{ margin: 0, fontSize: 10.5, lineHeight: "13px", color: "#94a3b8", marginTop: 2 }}>Cọc 50%</p>
            <motion.p style={{ margin: 0, fontSize: 22, fontWeight: 600, lineHeight: "26px", letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", color: "#f8fafc" }}>{depositText}</motion.p>
          </div>
          <p role="status" style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#cbd5e1" }}>
            {status}
            <span
              aria-hidden
              style={{
                width: 8,
                height: 8,
                borderRadius: "9999px",
                backgroundColor: phase === "printing" ? "#ffc14d" : "#53e08d",
                boxShadow: phase === "printing" ? "0 0 8px #ffc14d" : "0 0 8px #53e08d",
              }}
            />
          </p>
        </div>

        {tips.length > 0 && (
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <div role="radiogroup" aria-label="Tip" style={{ display: "flex", flex: 1, gap: 6 }}>
              {tips.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={tip === t}
                  aria-label={t ? `${Math.round(t * 100)}% tip` : "No tip"}
                  disabled={phase !== "idle"}
                  onClick={() => setTip(t)}
                  style={{
                    height: 44,
                    flex: 1,
                    borderRadius: 12,
                    fontSize: 13.5,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                    color: tip === t ? "#d6fbe4" : "#ffffff",
                    background: tip === t ? "#0f2a1f" : "#3b7a60",
                    boxShadow:
                      tip === t
                        ? "inset 0 2px 4px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.14)"
                        : "inset 0 1px 0 rgba(255,255,255,0.3), 0 2.5px 0 #0e271c",
                    opacity: phase !== "idle" && tip !== t ? 0.55 : 1,
                  }}
                >
                  {t ? `${Math.round(t * 100)}%` : "None"}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={press}
          aria-disabled={phase === "printing" || phase === "leaving"}
          style={{
            position: "relative",
            marginTop: 12,
            height: 50,
            width: "100%",
            overflow: "hidden",
            borderRadius: 15,
            border: "none",
            cursor: phase === "printing" ? "default" : "pointer",
            background: "linear-gradient(180deg, #fff8e8, #efe2c4)",
            fontSize: 15.5,
            fontWeight: 600,
            letterSpacing: "-0.015em",
            color: "#1d3a2d",
            boxShadow: "inset 0 1px 0 #fff, 0 3px 0 #0e271c, 0 10px 16px -6px rgba(0,0,0,0.5)",
          }}
        >
          <AnimatePresence initial={false}>
            <motion.span
              key={action}
              style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: phase === "printing" ? 0.65 : 1 }}
              initial={{ opacity: 0, y: reduce ? 0 : 10, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: reduce ? 0 : -10, filter: "blur(3px)" }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            >
              {action}
            </motion.span>
          </AnimatePresence>
        </button>

        {/* Slot, with the stub that stays behind after tearing */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: 24,
            right: 24,
            bottom: 13,
            height: 11,
            borderRadius: 9999,
            background: "#050b08",
            boxShadow: "inset 0 2px 4px #000, 0 1px 0 rgba(255,255,255,0.22)",
          }}
        >
          {cut && <span style={{ position: "absolute", left: 15, right: 15, top: 5, height: 8, background: "#e9e3d4", mask: `${TEETH_DOWN} 50%/9px 100%`, WebkitMask: `${TEETH_DOWN} 50%/9px 100%` }} />}
        </div>
      </motion.div>

      {/* ------------------------------- Paper ------------------------------- */}
      <div style={{ position: "relative", marginTop: -19, paddingLeft: 39, paddingRight: 39, clipPath: "inset(0 -80px -260px -80px)" }}>
        <motion.div
          role="group"
          aria-label={`Báo giá từ ${store}`}
          aria-hidden={!out}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          style={{ transform: paper, opacity: fade, transformOrigin: "50% 0%" }}
          className={cn("will-change-transform", out && "cursor-grab active:cursor-grabbing", phase === "printed" ? "touch-none" : "touch-pan-y")}
        >
          <div style={{ filter: "drop-shadow(0 1px 1px rgba(40,30,10,0.2)) drop-shadow(0 16px 16px rgba(40,30,10,0.2))" }}>
            {!cut && <span aria-hidden style={{ position: "absolute", left: 0, right: 0, top: -48, height: 49, background: "#f3eee2" }} />}
            <div
              style={{
                position: "relative",
                background: "linear-gradient(180deg, #f3eee2, #fffdf8 40%, #f7f3e8)",
                padding: "28px 20px 32px",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                fontSize: 12,
                lineHeight: "19px",
                color: "#2a2926",
                ...(cut
                  ? { mask: `${TEETH_UP} top/9px 51% repeat-x,${TEETH_DOWN} bottom/9px 51% repeat-x`, WebkitMask: `${TEETH_UP} top/9px 51% repeat-x,${TEETH_DOWN} bottom/9px 51% repeat-x` }
                  : { mask: `${TEETH_DOWN} 50%/9px 100%`, WebkitMask: `${TEETH_DOWN} 50%/9px 100%` }),
              }}
            >
              <motion.div
                style={{
                  height: qrWrapHeight,
                  opacity: qrOpacity,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                }}
              >
                <p style={{ margin: 0, textAlign: "center" }}>{message}</p>
                {qrDataUrl && (
                  <div style={{ marginTop: 8, display: "flex", justifyContent: "center" }}>
                    <img
                      src={qrDataUrl}
                      alt="QR Code báo giá"
                      draggable={false}
                      style={{
                        width: 140,
                        height: 140,
                        borderRadius: 6,
                        background: "#ffffff",
                        imageRendering: "pixelated",
                        pointerEvents: "none",
                        userSelect: "none",
                      }}
                    />
                  </div>
                )}
                <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: 11, fontWeight: 700, letterSpacing: "0.06em" }}>
                  ĐÃ NHẬN CỌC 50%
                </p>
                <div style={{ margin: "12px 0 10px", borderTop: "1px dashed rgba(42,41,38,0.35)" }} />
              </motion.div>
              <p style={{ margin: 0, textAlign: "center", fontFamily: "Inter, sans-serif", fontSize: 19, fontWeight: 700, lineHeight: "24px", letterSpacing: "-0.03em" }}>{store}</p>
              <p style={{ margin: "2px 0 0", textAlign: "center" }}>{address}</p>
              <div style={{ margin: "12px 0", borderTop: "1px dashed rgba(42,41,38,0.35)" }} />
              <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 16 }}>
                <span>Order {orderNumber}</span>
                <span>{table}</span>
              </p>
              {date && <p style={{ margin: 0 }}>{date}</p>}
              <div style={{ margin: "12px 0", borderTop: "1px dashed rgba(42,41,38,0.35)" }} />
              {items.length === 0 ? (
                <p style={{ margin: 0, textAlign: "center", opacity: 0.6 }}>Chưa chọn ngày nào</p>
              ) : (
                items.map((i, idx) => (
                  <p key={`${i.name}-${idx}`} style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.name}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{plain(i.price * (i.quantity ?? 1))}</span>
                  </p>
                ))
              )}
              <div style={{ margin: "12px 0", borderTop: "1px dashed rgba(42,41,38,0.35)" }} />
              {taxRate > 0 && (
                <>
                  <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <span>Tạm tính</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>{plain(subtotal)}</span>
                  </p>
                  <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 16 }}>
                    <span>Thuế {+(taxRate * 100).toFixed(2)}%</span>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>{plain(tax)}</span>
                  </p>
                </>
              )}
              {tip > 0 && (
                <p style={{ margin: 0, display: "flex", justifyContent: "space-between", gap: 16 }}>
                  <span>Tip {Math.round(tip * 100)}%</span>
                  <span style={{ fontVariantNumeric: "tabular-nums" }}>{plain(tipValue)}</span>
                </p>
              )}
              <p style={{ margin: "6px 0 0", display: "flex", justifyContent: "space-between", gap: 16, fontSize: 16, fontWeight: 700, lineHeight: "24px" }}>
                <span>Total</span>
                <span style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em" }}>{money(total)}</span>
              </p>
            </div>
          </div>
        </motion.div>
        <span
          aria-hidden
          style={{
            pointerEvents: "none",
            position: "absolute",
            left: 39,
            right: 39,
            top: 0,
            height: 18,
            background: "linear-gradient(180deg, rgba(40,32,16,0.42), rgba(40,32,16,0))",
            opacity: phase === "idle" || cut ? 0 : 1,
            transition: "opacity 0.15s ease",
          }}
        />
      </div>
    </div>
  );
}

export default ReceiptPrinter;
