export function initializeMotion() {
  const main = document.querySelector('main');
  const sections = document.querySelector('#sections');
  // Each stage limits how long its page can stay pinned.
  sections.replaceWith(...sections.children);
  // Keep supporting rows with the chapter they describe.
  const extras = main.querySelector('.extra-projects');
  const projects = main.querySelector('#projects');
  if (projects && extras) projects.append(extras);
  const band = main.querySelector('.band');
  const about = main.querySelector('#about');
  if (band && about) about.prepend(band);
  const pages = Array.from(main.children, content => {
    const page = document.createElement('div');
    page.className = 'depth-page';
    const stage = document.createElement('div');
    stage.className = 'scroll-stage';
    content.before(stage);
    stage.append(page);
    page.append(content);
    return page;
  });
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let layout = [];
  let queued = false;
  function draw() {
    queued = false;
    if (preference.matches) return;
    const y = window.scrollY;
    for (const item of layout) {
      const fraction = Math.min(1, Math.max(0, (y - item.start) / item.travel));
      const value = fraction.toFixed(3);
      if (value === item.previous) continue;
      item.previous = value;
      const layer = item.page;
      layer.style.opacity = fraction ? String(1 - fraction) : '';
      layer.style.transform = fraction
        ? 'perspective(1300px) translateZ(' + (-205 * fraction) + 'px) rotateX(' + (5 * fraction) + 'deg)'
        : '';
    }
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }
  function measure() {
    const origin = main.getBoundingClientRect().top + scrollY;
    const heights = pages.map(page => page.offsetHeight);
    let top = origin;
    layout = pages.map((page,index) => {
      const pin = Math.min(0, innerHeight - heights[index]);
      // The incoming top edge traverses the outgoing page's visible height.
      const distance = index === pages.length - 1 || preference.matches ? 0 : Math.min(heights[index], innerHeight);
      page.style.setProperty('--pin', pin + 'px');
      page.parentElement.style.setProperty('--travel', distance + 'px');
      page.style.transform = '';
      page.style.opacity = '';
      const item = {page, top, start: top - pin, travel: distance || Infinity};
      top += heights[index];
      return item;
    });
    schedule();
  }
  measure();
  const observer = new ResizeObserver(measure);
  pages.forEach(page => observer.observe(page));
  addEventListener('resize', measure);
  addEventListener('scroll', schedule, {passive: true});
  preference.addEventListener('change', measure);
  // Sticky positioning hides underlying layout anchors. Jump to their actual flow position.
  function align(hash, animate = false) {
    const target = document.getElementById(hash.slice(1));
    const page = target?.closest('.depth-page');
    if (!page) return;
    const item = layout[pages.indexOf(page)];
    window.scrollTo({top: item.top, behavior: animate && !preference.matches ? 'smooth' : 'instant'});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = link.hash;
    if (!document.getElementById(hash.slice(1))?.closest('.depth-page')) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(null, '', hash);
    link.closest('details')?.removeAttribute('open');
    align(hash,true);
    const target = document.getElementById(hash.slice(1));
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  });
  addEventListener('hashchange', () => align(location.hash));
  if (location.hash) requestAnimationFrame(() => align(location.hash));
}
