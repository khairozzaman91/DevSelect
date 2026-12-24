export const categories={software:'Software & Developer Tools',books:'Coding & Programming Books',gadgets:'Developer Gadgets',accessories:'Developer Setup Accessories'};
export function escapeHTML(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function lines(value){return (value||'').split('\n').map(x=>x.trim()).filter(Boolean)}
export function slugify(value=''){return value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
export function setYears(){document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear())}
export function safeExternal(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:'#'}catch{return '#'}}
