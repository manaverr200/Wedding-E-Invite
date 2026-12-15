// Build the static invitation for Cloudflare Pages. No dependencies required.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));
const data = JSON.parse(read('content/wedding.json'));
const { bride, groom, ceremony, story, brideEvents, engagement, groomWeddingEvents } = data;
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const timestamp = ceremony.date + 'T' + ceremony.time + ':00+05:30';
const ceremonyDate = new Date(timestamp);
const localTime = new Date(ceremonyDate.getTime() + 330 * 60000);
if (!Number.isFinite(ceremonyDate.getTime()) || localTime.toISOString().slice(0, 16) !== timestamp.slice(0, 16)) {
  throw Error('Enter the ceremony date as YYYY-MM-DD and the time as HH:MM in content/wedding.json.');
}
const format = (value, options) => value.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', ...options });
const dateOptions = { day: 'numeric', month: 'long', year: 'numeric' };
const date = format(ceremonyDate, dateOptions);
const weekday = format(ceremonyDate, { weekday: 'long' });
const time = formatTime(ceremony.time);
const address = [ceremony.venue, ceremony.lawn, ceremony.landmark, ceremony.area, ceremony.city + ' ' + ceremony.postalCode].join(', ');
const maps = ceremony.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
if (new URL(maps).protocol !== 'https:') throw Error('Use an HTTPS link for ceremony.mapsUrl.');
const couple = bride.firstName + ' & ' + groom.firstName;

const fonts = [
  ['Great Vibes', 'GreatVibes-Regular.woff2', '400', 'normal'],
  ['Cormorant Garamond', 'CormorantGaramond-Medium.woff2', '500 600', 'normal'],
  ['Cormorant Garamond', 'CormorantGaramond-MediumItalic.woff2', '500', 'italic'],
  ['Jost', 'Jost-Regular.woff2', '400 500', 'normal']
];
const fontCSS = fonts.map(([name, file, weight, style]) => [
  '@font-face {',
  '  font-family: "' + name + '";',
  '  font-style: ' + style + ';',
  '  font-weight: ' + weight + ';',
  '  font-display: optional;',
  '  src: url("assets/fonts/' + file + '") format("woff2");',
  '}'
].join('\n')).join('\n');

function formatTime(value) {
  const hour = Number(value.slice(0, 2));
  return (hour % 12 || 12) + ':' + value.slice(3) + (hour < 12 ? ' AM' : ' PM');
}

function eventWhen(event) {
  if (!event.date) return event.when || 'Date and time to follow';

  const eventDate = new Date(event.date + 'T00:00:00+05:30');
  const day = format(eventDate, { weekday: 'long' }) + ', ' + format(eventDate, dateOptions);
  const timeOfDay = event.time ? ' · ' + formatTime(event.time) + (event.onwards ? ' onwards' : '') : '';
  return day + timeOfDay;
}

function eventStart(event) {
  if (event.date) return Date.parse(event.date + 'T' + (event.time || '00:00') + ':00+05:30');

  const [day, timeOfDay = '12:00 AM'] = (event.when || '').split(' · ');
  const timestamp = Date.parse(day + ' ' + timeOfDay.replace(/ onwards$/, '') + ' GMT+0530');
  return Number.isFinite(timestamp) ? timestamp : Infinity;
}

function eventCard(event) {
  const optionalText = (cls, s) => s ? '<p class="' + cls + '">' + escape(s).replaceAll('\n', '<br>') + '</p>' : '';
  const [day, timeOfDay] = eventWhen(event).split(' · ');
  const marker = day.match(/\b(\d{1,2})\s+([A-Za-z]+)/);
  const kind = event.title.toLowerCase().replace(/[^a-z]+/g, '-');
  const directions = event.maps || (event.address
    ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(event.venue + ', ' + event.address)
    : '');
  return [
    '<li class="event-milestone" data-event="' + kind + '">',
    marker
      ? '<div class="milestone-date" aria-hidden="true"><strong>' + marker[1] + '</strong><span>' + marker[2].slice(0, 3) + '</span></div>'
      : '<div class="milestone-date" aria-hidden="true"></div>',
    '<article class="event-card">',
    optionalText('event-date', day),
    '<h3>' + escape(event.title) + '</h3>',
    optionalText('event-time', timeOfDay),
    '<div class="event-rule" aria-hidden="true"></div>',
    optionalText('event-venue', event.venue),
    optionalText('event-address', event.address),
    optionalText('event-description', event.details),
    directions ? '<a class="button" target="_blank" rel="noopener noreferrer" href="' + escape(directions) + '">Get directions</a>' : '',
    '</article>',
    '</li>'
  ].join('\n');
}

function familyContact(side, person) {
  if (!person.contacts.length) return '';
  const phoneIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2.1Z"/></svg>';
  const whatsappIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' +
    '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.669.15-.198.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.049-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.075-.792.372-.272.298-1.04 1.016-1.04 2.479s1.065 2.876 1.213 3.074c.149.199 2.095 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347M12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.377l-.361-.214-3.741.981.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.002-5.45 4.438-9.883 9.888-9.883a9.82 9.82 0 0 1 6.988 2.899 9.82 9.82 0 0 1 2.893 6.993c-.003 5.45-4.437 9.883-9.885 9.883m8.413-18.3A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.9 11.9 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.417Z"/></svg>';
  const rows = person.contacts.map(({ name, phone }) => {
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw Error('Use an international phone number for ' + name);
    const contactName = escape(name);
    return '<li class="contact-row"><span class="contact-name">' + contactName + '</span>' +
      '<div class="contact-actions">' +
      '<a class="contact-circle contact-call" href="tel:' + phone + '" data-tooltip="Call" aria-label="Call ' + contactName + '">' +
      phoneIcon + '</a>' +
      '<a class="contact-circle contact-whatsapp" href="https://wa.me/' + phone.slice(1) +
      '" data-tooltip="WhatsApp" aria-label="WhatsApp ' + contactName + '">' +
      whatsappIcon + '</a></div></li>';
  });
  return '<section class="family-contact" data-for-side="' + side + '" hidden>' +
    '<h2>Contact the ' + escape(person.surname) + ' family</h2>' +
    '<ul class="contact-list">' + rows.join('\n') + '</ul></section>';
}

function lockSchedule() {
  const tokenFile = 'private/invite-token.txt';
  const token = process.env.INVITATION_TOKEN?.trim() || (exists(tokenFile) ? read(tokenFile).trim() : '');
  if (!/^[A-Za-z0-9_-]{22}$/.test(token)) {
    throw Error('Set INVITATION_TOKEN to the existing key from private/invite-token.txt.');
  }
  const iv = crypto.randomBytes(12);
  const key = crypto.createHash('sha256').update(token).digest();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const schedules = {
    bride: [...brideEvents, engagement].sort((a, b) => eventStart(a) - eventStart(b)).map(eventCard).join('\n'),
    groom: eventCard(engagement)
  };
  return Buffer.concat([iv, cipher.update(JSON.stringify(schedules)), cipher.final(), cipher.getAuthTag()]).toString('base64');
}

const track = 'assets/music/invitation.mp3';
const content = {
  ...data,
  bride: { ...bride, initial: [...bride.firstName][0] },
  groom: { ...groom, initial: [...groom.firstName][0] },
  couple, date, weekday, time, timestamp, maps,
  lockedSchedule: lockSchedule(),
  scriptFont: 'assets/fonts/' + fonts[0][1],
  scriptFontType: 'font/woff2'
};
const fragments = {
  audio: exists(track) ? '<audio id="invitation-track" src="' + track + '" preload="none" loop></audio>' : '',
  brideGrandparents: bride.grandparents.map(name => '<li>' + escape(name) + '</li>').join('\n'),
  groomGrandparents: groom.grandparents.map(name => '<li>' + escape(name) + '</li>').join('\n'),
  storyMoments: story.map(({ title, text }) =>
    '<li><h3>' + escape(title) + '</h3><p>' + escape(text) + '</p></li>'
  ).join('\n'),
  groomWeddingCards: groomWeddingEvents.map(event => eventCard(event)).join('\n'),
  weddingCard: eventCard({
    title: 'Wedding Ceremony',
    when: weekday + ', ' + date + ' · ' + time + ' IST',
    venue: ceremony.lawn,
    address: [ceremony.venue, ceremony.landmark + ', ' + ceremony.area, ceremony.city + ' ' + ceremony.postalCode].join('\n'),
    maps
  }),
  familyContacts: familyContact('bride', bride) + familyContact('groom', groom)
};

const html = read('source/page.html').replace(/\{\{([\w.]+)\}\}/g, (_, field) => {
  if (Object.hasOwn(fragments, field)) return fragments[field];
  const value = field.split('.').reduce((obj, key) => obj?.[key], content);
  if (typeof value !== 'string') throw Error('Missing invitation field: ' + field);
  return escape(value);
});

const publicFiles = [
  ...fonts.map(([, file]) => 'assets/fonts/' + file),
  ...['cormorantgaramond', 'greatvibes', 'jost'].map(name => 'assets/fonts/licenses/' + name + '.txt'),
  ...['cover-480.webp', 'cover-768.webp', 'cover-1086.webp', 'bloom.webp', 'woodland.webp',
      'proposal.jpg', 'closing-portrait.jpg'].map(name => 'assets/images/' + name)
];
if (exists(track)) publicFiles.push(track);

for (const file of publicFiles) {
  const destination = path.join(dist, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}
if (!exists(track)) fs.rmSync(path.join(dist, track), { force: true });

fs.writeFileSync(path.join(dist, 'styles.css'), fontCSS + '\n\n' + read('source/styles.css') + '\n' + read('source/mobile.css'));
fs.copyFileSync(path.join(root, 'source/invite.js'), path.join(dist, 'invite.js'));
fs.writeFileSync(path.join(dist, 'index.html'), html);
console.log('Built the invitation in dist/ with separate images, fonts' + (exists(track) ? ', and music.' : '.'));
