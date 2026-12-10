export function initializeMotion() {
  const main = document.querySelector('main');
  const sections = document.querySelector('#sections');
  // All pages share a containing block so each can stick until its successor arrives.
  sections.replaceWith(...sections.children);
  const pages = Array.from(main.children, content => {
    const page = document.createElement('div');
    page.className = 'depth-page';
    content.before(page);
    page.append(content);
    return page;
  });
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let heights = [];
  let queued = false;
  function draw() {
    queued = false;
    if (preference.matches) return;
    const tops = pages.map(page => page.getBoundingClientRect().top);
    pages.forEach((page, index) => {
      const overlap = tops[index] + heights[index] - tops[index + 1];
      const depth = Math.max(0, Math.min(1, (overlap || 0) / Math.min(innerHeight, heights[index])));
      page.style.setProperty('--depth', depth.toFixed(3));
    });
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }
  function measure() {
    heights = pages.map(page => page.offsetHeight);
    pages.forEach((page, index) => page.style.setProperty('--pin', Math.min(0, innerHeight - heights[index]) + 'px'));
    schedule();
  }
  measure();
  const observer = new ResizeObserver(measure);
  pages.forEach(page => observer.observe(page));
  addEventListener('resize', measure);
  addEventListener('scroll', schedule, {passive: true});
  preference.addEventListener('change', measure);
  // Sticky positioning hides underlying layout anchors. Jump to their actual flow position.
  function align(hash) {
    const target = document.getElementById(hash.slice(1));
    const page = target?.closest('.depth-page');
    if (!page) return;
    const marker = document.createElement('div');
    page.before(marker);
    const top = marker.getBoundingClientRect().top + scrollY;
    marker.remove();
    window.scrollTo({top, behavior: 'instant'});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = link.hash;
    if (!document.getElementById(hash.slice(1))?.closest('.depth-page')) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    link.closest('details')?.removeAttribute('open');
    align(hash);
    const target = document.getElementById(hash.slice(1));
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  });
  addEventListener('hashchange', () => align(location.hash));
  if (location.hash) requestAnimationFrame(() => align(location.hash));
}
