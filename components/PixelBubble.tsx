"use client";
import { useEffect, useState } from "react";

/** A pixel speech bubble that types its text out. The tail points down at whoever is talking. */
export default function PixelBubble({ text, speed = 38, tail = true }: { text: string; speed?: number; tail?: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setN(text.length); return; }
    setN(0);
    const t = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(t), v) : v + 1)), speed);
    return () => clearInterval(t);
  }, [text, speed]);
  return (
    <div className="bubble-wrap" role="status" aria-label={text}>
      <div className="bubble" aria-hidden="true">
        {text.slice(0, n)}{n < text.length && <span className="cursor" />}
        <span style={{ visibility: "hidden", position: "absolute" }}>{text}</span>
      </div>
      {tail && <div className="bubble-tail" aria-hidden="true" />}
    </div>
  );
}
