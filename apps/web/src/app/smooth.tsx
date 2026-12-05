'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

/**
 * Smooth, eased scrolling driven by GSAP's clock so scroll-linked animation never lags the page.
 * Off when the visitor prefers reduced motion: the browser's own scrolling is used instead.
 */
export function SmoothScroll() {
  const path = usePathname();
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    function start() {
      if (reduce.matches || lenis) return;
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    function stop() {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    }
    function tick(time: number) {
      lenis?.raf(time * 1000);
    }
    function change() {
      if (reduce.matches) stop();
      else start();
    }
    start();
    reduce.addEventListener('change', change);
    return () => {
      reduce.removeEventListener('change', change);
      stop();
    };
  }, []);
  // A new page starts at the top, and scroll-linked animation measures the new layout.
  useEffect(() => {
    lenis?.scrollTo(0, { immediate: true, force: true });
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [path]);
  return null;
}
