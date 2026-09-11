export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function safeURL(v){const s=String(v||'').trim();if(/^\.\/[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s))return s;try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
export function validateContent(d){
 if(!d||d.schemaVersion!==1)throw Error('Unsupported content format.');
 for(const key of ['projects','certificates','skills','videos','uploads','updates']){
  if(!Array.isArray(d[key])||d[key].length>200)throw Error('Invalid '+key+' list.');
  for(const item of d[key]){
   if(!item||typeof item!=='object'||typeof item.title!=='string'||!item.title.trim()||item.title.length>200)throw Error('Each item needs a title of up to 200 characters.');
   for(const [k,v]of Object.entries(item))if(typeof v!=='string'||v.length>10000)throw Error('Invalid field: '+k);
   if(item.url&&!safeURL(item.url))throw Error('Use an HTTPS link or an uploaded file.');
   if(key==='skills'&&typeof item.items!=='string')throw Error('Skills need comma-separated names.');
  }
 }
 if(!d.resume||!safeURL(d.resume.url))throw Error('A valid résumé link is required.');
 return d;
}
export async function loadContent(){const r=await fetch('./content.json',{cache:'no-cache'});if(!r.ok)throw Error('Could not load portfolio content.');return validateContent(await r.json())}
const e=escapeHTML;
export const contentLink=(url,label)=>safeURL(url)?'<a class="text-link" href="'+e(safeURL(url))+'" target="_blank" rel="noopener noreferrer">'+e(label||'View details')+' ↗</a>':'';
export function certificateCards(items){return items.map(c=>'<article class="certificate"><span class="cert-icon" aria-hidden="true">✧</span><h3>'+e(c.title)+'</h3><p>'+e(c.issuer)+(c.date?'<br>'+e(c.date):'')+'</p>'+(c.url?'<div class="certificate-link">'+contentLink(c.url,c.linkLabel||'View certificate')+'</div>':'')+'</article>').join('')}
function cards(items,type){return items.map(p=>'<article class="managed-card">'+(p.status?'<span class="project-status">'+e(p.status)+'</span>':'')+'<h3>'+e(p.title)+'</h3><p>'+e(p.description)+'</p>'+(p.tags?'<div class="tags">'+p.tags.split(',').filter(Boolean).map(t=>'<span class="tag">'+e(t.trim())+'</span>').join('')+'</div>':'')+(type==='videos'&&/\.(mp4|webm)(\?.*)?$/i.test(p.url)&&safeURL(p.url)?'<video controls preload="metadata" src="'+e(safeURL(p.url))+'" aria-label="'+e(p.title)+'"></video>':contentLink(p.url,p.linkLabel||(type==='videos'?'Watch video':'View details')))+'</article>').join('')}
export function managedSections(d){return '<section class="section wrap" id="ongoing"><div class="section-head"><div><p class="section-kicker">THE NEXT CHAPTER</p><h2>Work in progress & new projects.</h2></div></div><div class="managed-grid">'+(cards(d.projects)||'<p>No new projects published yet.</p>')+'</div></section><section class="section wrap" id="videos"><div class="section-head"><div><p class="section-kicker">WATCH THE WORK</p><h2>Videos & demonstrations.</h2></div></div><div class="managed-grid">'+(cards(d.videos,'videos')||'<div class="empty-content"><span aria-hidden="true">▷</span><h3>Project walkthroughs, coming soon.</h3><p>A space for demos, experiments and the thinking behind my projects.</p></div>')+'</div></section><section class="section wrap" id="uploads"><div class="section-head"><div><p class="section-kicker">EXPLORE FURTHER</p><h2>Reports & downloads.</h2></div></div><div class="managed-grid">'+(cards(d.uploads)||'<p>No documents published yet.</p>')+'</div>'+(d.updates.length?'<h3 class="updates-heading">Project updates</h3><div class="managed-grid">'+cards(d.updates)+'</div>':'')+'</section>'}
export function applyContent(d){
 document.querySelector('#certificates .cert-grid').innerHTML=certificateCards(d.certificates);
 const skills=document.querySelector('#skills');skills.querySelectorAll('.skill-row').forEach(n=>n.remove());
 skills.insertAdjacentHTML('beforeend',d.skills.map((s,i)=>'<div class="skill-row"><span class="skill-number">'+String(i+1).padStart(2,'0')+'</span><h3>'+e(s.title)+'</h3><div class="tags">'+s.items.split(',').filter(Boolean).map(x=>'<span class="tag">'+e(x.trim())+'</span>').join('')+'</div></div>').join(''));
 document.querySelectorAll('a[download]').forEach(a=>a.href=safeURL(d.resume.url));
 document.querySelector('#contact').insertAdjacentHTML('beforebegin',managedSections(d));
}