"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig, domAnimation, type Variants } from "framer-motion";

export { m } from "framer-motion";

/** Loads only the small DOM-animation feature set, and respects the visitor's "reduce motion" setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

export const ease = [0.21, 0.47, 0.32, 0.98] as const;

/** Spread onto <m.section>/<m.div>: fades and slides up once, when scrolled into view. */
export const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "0px 0px -80px 0px" },
  transition: { duration: 0.65, ease },
} as const;

/** A parent that reveals its children one after another. */
export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease } },
};
export const staggerProps = {
  variants: stagger,
  initial: "hidden",
  whileInView: "show",
  viewport: { once: true, margin: "0px 0px -60px 0px" },
} as const;
