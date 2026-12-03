"use client";

import { useEffect, useRef, useState } from "react";

interface ScrollStatementProps {
  text: string;
}

export function ScrollStatement({ text }: ScrollStatementProps) {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const [progress, setProgress] = useState(1);

  const words = text.split(" ");

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      return;
    }

    function updateProgress() {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.88;
      const end = vh * 0.28;
      const raw = (start - rect.top) / (start - end);
      setProgress(Math.max(0.08, Math.min(1, raw)));
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return (
    <p
      ref={containerRef}
      className="max-w-4xl text-3xl font-bold leading-[1.18] tracking-[-0.03em] sm:text-4xl lg:text-[46px]"
    >
      {words.map((word, index) => {
        const threshold = index / words.length;
        const lit = progress >= threshold;
        const isAccentWord =
          word.toLowerCase().includes("one") ||
          word.toLowerCase().includes("code") ||
          word.toLowerCase().includes("clearance.");
        return (
          <span
            key={`${word}-${index}`}
            className={`transition-colors duration-300 ${
              lit
                ? isAccentWord
                  ? "text-brand-orchid"
                  : "text-white"
                : "text-white/25"
            }`}
          >
            {word}{" "}
          </span>
        );
      })}
    </p>
  );
}
