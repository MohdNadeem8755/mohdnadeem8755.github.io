export function initializeMotion(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('reveal');observer.unobserve(entry.target)}}),{threshold:.12});
 document.querySelectorAll('.project-card,.about-grid,.skill-row,.certificate,.hobby-card').forEach(el=>observer.observe(el));
}
