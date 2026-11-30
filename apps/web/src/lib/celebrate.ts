export function celebrate(big = false) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.documentElement.classList.contains('reduce-motion')) return;
  if (document.documentElement.classList.contains('data-saver')) return;
  void import('canvas-confetti').then(({ default: confetti }) => {
    const defaults = { origin: { y: 0.7 }, zIndex: 9999, disableForReducedMotion: true };
    confetti({ ...defaults, particleCount: big ? 140 : 60, spread: big ? 80 : 60, colors: ['#14b8a6', '#3b82f6', '#f59e0b', '#8b5cf6'] });
    if (big) {
      setTimeout(() => confetti({ ...defaults, particleCount: 80, angle: 60, spread: 55, origin: { x: 0, y: 0.7 } }), 200);
      setTimeout(() => confetti({ ...defaults, particleCount: 80, angle: 120, spread: 55, origin: { x: 1, y: 0.7 } }), 350);
    }
  });
}