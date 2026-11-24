// Demo "cache" layer using localStorage
const Store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem('nd_' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('nd_' + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem('nd_' + k); }
};
const $ = id => document.getElementById(id);

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

// Mobile menu
$('burger').onclick = () => $('menu').classList.toggle('open');
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => $('menu').classList.remove('open')));

// Active link on scroll
const links = [...document.querySelectorAll('#menu a[href^="#"]')].filter(a => a.getAttribute('href').length > 1);
addEventListener('scroll', () => {
  let cur = links[0];
  links.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < 120) cur = a; });
  links.forEach(a => a.classList.toggle('active', a === cur));
});

// Login (demo)
function renderAuth() {
  const user = Store.get('user');
  $('loginLink').textContent = user ? 'Logout (' + user.email.split('@')[0] + ')' : 'Login';
}
$('loginLink').onclick = e => {
  e.preventDefault();
  if (Store.get('user')) { Store.del('user'); renderAuth(); toast('Logged out'); }
  else $('modal').hidden = false;
};
$('closeModal').onclick = () => $('modal').hidden = true;
$('modal').onclick = e => { if (e.target === $('modal')) $('modal').hidden = true; };
$('loginForm').onsubmit = e => {
  e.preventDefault();
  Store.set('user', { email: $('email').value.trim(), at: Date.now() });
  $('modal').hidden = true; e.target.reset(); renderAuth(); renderSaved();
  toast('Logged in successfully');
};

// Enquiry form saved in cache
function renderSaved() {
  const list = Store.get('enquiries', []);
  $('saved').hidden = !list.length;
  $('savedList').innerHTML = list.map(q => `<li>${esc(q.name)} – ${esc(q.school)} (${esc(q.phone)})</li>`).join('');
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$('enquiryForm').onsubmit = e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const list = Store.get('enquiries', []); list.push({ ...data, at: Date.now() });
  Store.set('enquiries', list);
  e.target.reset(); renderSaved();
  $('formMsg').textContent = 'Thanks! Your enquiry has been saved.';
  toast('Enquiry sent');
};
$('clearData').onclick = () => { Store.del('enquiries'); renderSaved(); toast('Saved data cleared'); };

renderAuth(); renderSaved();
