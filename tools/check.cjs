const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('dist/index.html');
const css = read('dist/styles.css');
const script = read('dist/invite.js');

assert(!/\{\{[\w.]+\}\}/.test(html), 'An invitation field was left blank by the build.');
assert(!/data:(?:audio|image|font)|<script(?:\s[^>]*)?>\s*[^<]+<\/script>/.test(html), 'Media and JavaScript should be separate files.');
assert(html.includes('data-team="bride"') && html.includes('data-team="groom"'));
assert(html.indexOf('id="cover"') < html.indexOf('id="teams"'));
assert(html.indexOf('id="teams"') < html.indexOf('id="guest-invitation"'));
assert(!html.includes('Add to calendar'));
assert(!css.includes('feTurbulence'));
new vm.Script(script);

const references = [
  ...html.matchAll(/(?:src|href)="((?:assets\/|styles\.css|invite\.js)[^"]*)"/g),
  ...css.matchAll(/url\("(assets\/[^"]+)"\)/g)
].map(match => match[1]);
for (const srcset of html.matchAll(/srcset="([^"]+)"/g)) {
  references.push(...srcset[1].split(',').map(item => item.trim().split(/\s/)[0]));
}
for (const reference of references) {
  assert(fs.statSync(path.join(root, 'dist', reference)).size > 0, 'Missing output asset: ' + reference);
}

for (const photo of ['proposal.jpg', 'closing-portrait.jpg']) {
  const source = fs.readFileSync(path.join(root, 'assets/images', photo));
  const published = fs.readFileSync(path.join(root, 'dist/assets/images', photo));
  assert(source.equals(published), 'Original photo bytes changed: ' + photo);
}

const music = 'assets/music/invitation.mp3';
assert.equal(html.includes('src="' + music + '"'), fs.existsSync(path.join(root, music)));
const size = file => fs.statSync(path.join(root, 'dist', file)).size;
const coverAssets = ['index.html', 'styles.css', 'invite.js', 'assets/images/cover-1086.webp',
  'assets/fonts/GreatVibes-Regular.woff2', 'assets/fonts/CormorantGaramond-Medium.woff2',
  'assets/fonts/CormorantGaramond-MediumItalic.woff2', 'assets/fonts/Jost-Regular.woff2'];
const coverBytes = coverAssets.reduce((total, file) => total + size(file), 0);
assert(coverBytes < 1000000, 'Cover assets exceeded the 1 MB budget.');
console.log('Passed file, layout structure, original photo and media checks.');
console.log('Cover assets with the largest portrait: ' + Math.round(coverBytes / 1024) + ' KiB before transfer compression.');
