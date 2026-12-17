"use client";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

/** Scroll-triggered reveal; respects prefers-reduced-motion. */
export function Reveal({ delay = 0, y = 28, children, ...rest }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, delay, ease: [0.22, 0.61, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
