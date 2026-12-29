import { useMemo, useRef, useEffect } from "react";
import { FlexCarousel } from "./FlexCarousel";
import { buildSrc } from "../utils/cloudinary";

export default function MobileWorksWheelHome({
  categories = [],
  allItems = [],
  onCategorySelect,
  theme = "light",
}) {
  const carouselEngineRef = useRef(null);

  // Lắng nghe sự kiện back từ Gallery về Home để tự động trượt nhẹ sang phải
  useEffect(() => {
    const handleGalleryBack = () => {
      setTimeout(() => {
        carouselEngineRef.current?.nudgeRight?.();
      }, 350);
    };

    window.addEventListener("gallery-backed-to-home", handleGalleryBack);
    return () => window.removeEventListener("gallery-backed-to-home", handleGalleryBack);
  }, []);
  const carouselItems = useMemo(() => {
    const artCats = categories.filter((c) => c.mode === "art");
    const sourceCats = artCats.length > 0 ? artCats : categories;

    return sourceCats.map((cat) => {
      const coverSrc =
        cat.cover ||
        cat.items?.[0]?.image ||
        allItems.find((i) => i.category === cat.id)?.image ||
        "";

      const optimizedImage = coverSrc
        ? buildSrc(coverSrc, { w: 900, h: 1200, crop: "fill", dprAuto: true })
        : "";

      return {
        src: optimizedImage,
        alt: cat.label || "Portfolio item",
        title: cat.label,
        category: cat,
      };
    });
  }, [categories, allItems]);

  const isDark = theme === "dark";

  return (
    <div
      className="w-full h-dvh overflow-hidden select-none flex flex-col justify-center items-center relative transition-colors duration-400"
      style={{
        backgroundColor: "var(--bg-primary, #ffffff)",
      }}
    >
      {/* Aurora Mesh animated background (adapts to light/dark theme) */}
      <div className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        <style>{`
          @keyframes aurora-drift-a {
            0%, 100% { transform: translate(-8%, -6%) scale(1); }
            50% { transform: translate(10%, 8%) scale(1.15); }
          }
          @keyframes aurora-drift-b {
            0%, 100% { transform: translate(8%, 10%) scale(1.08); }
            50% { transform: translate(-10%, -8%) scale(0.95); }
          }
          @keyframes aurora-drift-c {
            0%, 100% { transform: translate(0%, -10%) scale(1); }
            50% { transform: translate(-6%, 12%) scale(1.12); }
          }
        `}</style>
        <div
          style={{
            position: "absolute",
            inset: "-25%",
            background: isDark
              ? "radial-gradient(circle at 28% 32%, rgba(56, 189, 248, 0.22), transparent 52%)"
              : "radial-gradient(circle at 28% 32%, rgba(147, 197, 253, 0.45), transparent 55%)",
            filter: "blur(60px)",
            animation: "aurora-drift-a 16s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: "-25%",
            background: isDark
              ? "radial-gradient(circle at 74% 66%, rgba(129, 140, 248, 0.2), transparent 54%)"
              : "radial-gradient(circle at 74% 66%, rgba(196, 181, 253, 0.4), transparent 56%)",
            filter: "blur(68px)",
            animation: "aurora-drift-b 20s ease-in-out infinite",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: "-25%",
            background: isDark
              ? "radial-gradient(circle at 52% 80%, rgba(45, 212, 191, 0.14), transparent 50%)"
              : "radial-gradient(circle at 52% 80%, rgba(254, 215, 170, 0.35), transparent 54%)",
            filter: "blur(64px)",
            animation: "aurora-drift-c 18s ease-in-out infinite",
          }}
        />
      </div>

      {/* OGL FlexCarousel - bang anh ha xuong 1 xiu bang translateY */}
      <div
        className="relative z-10 w-full h-full"
        style={{ transform: "translateY(5%)" }}
      >
        <FlexCarousel
          carouselRef={carouselEngineRef}
          items={carouselItems}
          preset="arch"
          dispersion={2.5}
          bend={0.65}
          reach={0.55}
          lensHeight={1.45}
          lensWidth={0.95}
          intro="rise"
          cardHeight={0.48}
          gap={14}
          radius={16}
          fit="portrait"
          onSelect={(index, item, cardRect) => {
            if (item?.category) {
              const heroInfo = {
                src: item.src,
                rawCover: item.category.cover || item.category.items?.[0]?.image || "",
                fromRect: cardRect || null,
              };
              onCategorySelect?.(item.category, heroInfo);
            }
          }}
          className="w-full h-full"
        />
      </div>
    </div>
  );
}
