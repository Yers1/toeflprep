// Calls fn once when el is on the screen, above the bottom menu, and no dialog (the streak) covers it.
export function onSeen(el, fn) {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((list) => {
    if (!list[list.length - 1].isIntersecting) return;
    io.disconnect();
    const cover = document.querySelector('dialog[open]');
    if (cover) cover.addEventListener('close', () => io.observe(el), { once: true });
    else fn();
  }, { threshold: 1, rootMargin: '0px 0px -90px' });
  setTimeout(() => io.observe(el), 1500); // the streak opens a moment after the result
}
