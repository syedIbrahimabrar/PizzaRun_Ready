import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export function PizzaCursor() {
  const [enabled, setEnabled] = useState(false);
  const [bitten, setBitten] = useState(false);
  const [hovering, setHovering] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 700, damping: 42, mass: 0.35 });
  const sy = useSpring(y, { stiffness: 700, damping: 42, mass: 0.35 });

  useEffect(() => {
    const mql = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 768px)");
    const update = () => setEnabled(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    document.body.style.cursor = "none";
    const style = document.createElement("style");
    style.setAttribute("data-pizza-cursor", "");
    style.textContent = `*, *::before, *::after { cursor: none !important; }`;
    document.head.appendChild(style);

    const isInteractive = (el: Element | null) =>
      !!(el as HTMLElement | null)?.closest?.('a, button, [role="button"], input, textarea, select, [data-cursor="interactive"]');

    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setHovering(isInteractive(e.target as Element));
    };
    const onDown = () => setBitten(true);
    const onUp = () => window.setTimeout(() => setBitten(false), 180);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      style.remove();
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const scale = bitten ? 0.88 : hovering ? 1.25 : 1;
  const emoji = bitten ? "🍕" : hovering ? "🔥" : "🍕";

  return (
    <motion.div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        x: sx,
        y: sy,
        pointerEvents: "none",
        zIndex: 2147483647,
        translateX: "-50%",
        translateY: "-50%",
        willChange: "transform",
        lineHeight: 1,
      }}
    >
      <motion.span
        animate={{ scale }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
        style={{
          fontSize: 32,
          display: "block",
          filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.35))",
          userSelect: "none",
        }}
      >
        {emoji}
      </motion.span>
    </motion.div>
  );
}
