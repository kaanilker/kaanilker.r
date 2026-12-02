const root = document.documentElement;
document.getElementById('theme')?.addEventListener('click', () => {
  const n = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = n; localStorage.setItem('theme', n);
});
const m = document.getElementById('menu'), nav = document.getElementById('nav');
m?.addEventListener('click', () => { const o = nav.classList.toggle('open'); m.setAttribute('aria-expanded', String(o)); });

// Yazılar: etiket filtresi
const chips = document.querySelectorAll('.chip');
chips.forEach((c) => c.addEventListener('click', () => {
  chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
  const tag = c.dataset.tag;
  document.querySelectorAll('#posts > li').forEach((li) => {
    li.hidden = !!tag && !(li.dataset.tags || '').split('|').includes(tag);
  });
}));
