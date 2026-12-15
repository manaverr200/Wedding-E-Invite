const cover = document.getElementById('cover');
const teams = document.getElementById('teams');
const invitation = document.getElementById('guest-invitation');
const pages = { cover, teams, invitation };
const startAt = Date.parse(document.getElementById('wedding-date').dateTime);
const counter = document.getElementById('countdown');
const track = document.getElementById('invitation-track');
const teamLabel = document.querySelector('[data-team-label]');
const familyWelcome = document.querySelector('[data-family-welcome]');
const teamButtons = document.querySelectorAll('[data-team]');
const openingButton = document.getElementById('open-invitation');
const coverVeil = cover.querySelector('.cover-veil');
const eventList = document.getElementById('event-list');
const weddingCard = eventList.firstElementChild;
const groomWeddingEvents = document.getElementById('groom-wedding-events');
let timer;
let lastCountdown;
let schedule;

const tokenPattern = /^[A-Za-z0-9_-]{22}$/;
const pathToken = location.pathname.replace(/^\/|\/$/g, '');
const hashToken = location.hash.slice(1);
const token = tokenPattern.test(pathToken) ? pathToken : tokenPattern.test(hashToken) ? hashToken : '';
const navigationType = performance.getEntriesByType('navigation')[0]?.type;
const saved = !token && (navigationType === 'reload' || navigationType === 'back_forward')
  ? history.state : null;
schedule = saved?.schedule;

async function unlockSchedule(keyText) {
  try {
    const locked = document.querySelector('meta[name="schedule"]').content;
    const bytes = Uint8Array.from(atob(locked), char => char.charCodeAt(0));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(keyText));
    const key = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['decrypt']);
    const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    schedule = JSON.parse(new TextDecoder().decode(clear));
    history.replaceState({ ...history.state, schedule }, '');
  } catch {
    // An invalid key falls back to the wedding-only schedule.
  }
}

if (token) {
  const clean = token === pathToken ? '/' : location.href.split('#')[0];
  history.replaceState(null, '', clean);
} else if (!saved) {
  history.replaceState(null, '');
}
const scheduleReady = token ? unlockSchedule(token) : Promise.resolve();

async function revealCover() {
  if (!coverVeil.isConnected || !matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    coverVeil.remove();
    return;
  }
  if (!coverVeil.animate) return;

  const portrait = cover.querySelector('.cover-portrait');
  let deadline;
  // A missing or slow asset must never leave the cover hidden.
  await Promise.race([
    Promise.allSettled([portrait.decode?.(), document.fonts?.ready]),
    new Promise(resolve => { deadline = setTimeout(resolve, 1200); })
  ]);
  clearTimeout(deadline);

  await new Promise(requestAnimationFrame);
  if (!coverVeil.isConnected) return;

  const opacity = getComputedStyle(coverVeil).opacity;
  if (opacity === '0') {
    coverVeil.remove();
    return;
  }
  coverVeil.style.animation = 'none';
  const fade = coverVeil.animate([{ opacity }, { opacity: 0 }], {
    duration: 800,
    easing: 'ease-out',
    fill: 'forwards'
  });
  await fade.finished.catch(() => {});
  coverVeil.remove();
}

function updateCountdown() {
  const remaining = startAt - Date.now();
  if (remaining <= 0) {
    counter.textContent = remaining > -5 * 60 * 60 * 1000
      ? 'Today is our wedding day!'
      : 'Thank you for celebrating with us.';
    clearInterval(timer);
    return;
  }
  const seconds = Math.ceil(remaining / 1000);
  if (seconds === lastCountdown) return;
  lastCountdown = seconds;
  const values = [
    [Math.floor(seconds / 86400), 'Days'],
    [Math.floor(seconds / 3600) % 24, 'Hours'],
    [Math.floor(seconds / 60) % 60, 'Minutes'],
    [seconds % 60, 'Seconds']
  ];
  if (!counter.firstElementChild) {
    counter.innerHTML = values.map(([, label]) => '<div><span></span><small>' + label + '</small></div>').join('');
  }
  for (const [index, [value]] of values.entries()) {
    const number = counter.children[index].firstElementChild;
    const text = String(value).padStart(2, '0');
    if (number.textContent !== text) number.textContent = text;
  }
}

let milestoneObserver;

function revealMilestones() {
  milestoneObserver?.disconnect();
  if (!('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  milestoneObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('waiting-for-scroll');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0.12 });

  for (const milestone of eventList.children) {
    milestone.classList.add('waiting-for-scroll');
    milestoneObserver.observe(milestone);
  }
}

function showPage(page, side, focus = true) {
  clearInterval(timer);
  for (const [name, element] of Object.entries(pages)) element.hidden = name !== page;
  if (page === 'cover') track?.pause();
  else coverVeil.remove();
  if (page !== 'invitation') invitation.classList.remove('entering-details');
  if (page === 'invitation') {
    const choice = document.querySelector('[data-team="' + side + '"]');
    invitation.dataset.side = side;
    teamLabel.textContent = choice.querySelector('.eyebrow').textContent;
    familyWelcome.textContent = choice.dataset.welcome;
    eventList.replaceChildren();
    if (schedule) eventList.insertAdjacentHTML('beforeend', schedule[side]);
    if (side === 'groom') eventList.append(groomWeddingEvents.content.cloneNode(true));
    eventList.append(weddingCard);
    revealMilestones();
    for (const item of invitation.querySelectorAll('[data-for-side]')) {
      item.hidden = item.dataset.forSide !== side;
    }
    timer = setInterval(updateCountdown, 1000);
    updateCountdown();
  }
  if (focus) {
    window.scrollTo(0, 0);
    const focusTargets = { cover: openingButton, teams: document.getElementById('team-title'), invitation: document.getElementById('welcome-title') };
    focusTargets[page].focus({ preventScroll: true });
  }
}

function navigate(page, side) {
  history.pushState({ page, side, schedule }, '', location.pathname + location.search);
  showPage(page, side);
}

openingButton.addEventListener('click', () => {
  // This user gesture also allows browsers to start the optional audio.
  track?.play().catch(() => {});
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    teams.classList.add('revealing');
  }
  navigate('teams');
});
teams.addEventListener('animationend', event => {
  if (event.animationName === 'open-floral-panel') teams.classList.remove('revealing');
});

for (const choice of teamButtons) {
  choice.addEventListener('click', async () => {
    await scheduleReady;
    if (teams.hidden) return;
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      invitation.classList.add('entering-details');
    }
    navigate('invitation', choice.dataset.team);
  });
}
invitation.addEventListener('animationend', event => {
  if (event.animationName === 'details-in') invitation.classList.remove('entering-details');
});
for (const button of document.querySelectorAll('[data-go]')) {
  button.addEventListener('click', () => navigate(button.dataset.go));
}
for (const anchor of invitation.querySelectorAll('a[href^="#"]')) {
  anchor.addEventListener('click', event => {
    event.preventDefault();
    const target = document.getElementById(anchor.hash.slice(1));
    const heading = target.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
}

function restorePage(state, focus) {
  const side = state?.side;
  if (state?.page === 'invitation' && (side === 'bride' || side === 'groom')) {
    showPage('invitation', side, focus);
  } else {
    showPage(state?.page === 'teams' ? 'teams' : 'cover', undefined, focus);
  }
}

window.addEventListener('popstate', event => restorePage(event.state, true));
restorePage(saved, false);
revealCover();
