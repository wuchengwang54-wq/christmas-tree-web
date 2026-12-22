// Build a standalone GitHub Pages entry point with no npm dependencies.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const app = read('src/app.js');
const split = app.indexOf('const params=');
if (split < 0) throw new Error('Missing app initialization point');
const code = [
  app.slice(0, split),
  read('src/scenery.js'),
  read('src/orbit.js'),
  read('src/particles.js'),
  app.slice(split),
].join('\n');
new Function(code); // Check syntax before writing the page.
let html = read('src/page.html').replace('{{code}}', () => code);
for (const name of ['script', 'wish']) {
  const font = fs.readFileSync(path.join(__dirname, 'fonts', name + '.woff'));
  html = html.replace('{{' + name + '}}', font.toString('base64'));
}
if (process.argv[2]) {
  const cover = new URL('cover.jpg', process.argv[2]);
  if (cover.protocol !== 'https:') throw new Error('Use an HTTPS site URL');
  html = html.replace('content="cover.jpg"', () => 'content="' + cover.href + '"');
}
const licenses = ['LICENSE', 'fonts/MaShanZheng-OFL.txt', 'fonts/PinyonScript-OFL.txt']
  .map(read).join('\n');
html = html.replace('</head>', () =>
  '<script type="text/plain" id="licenses">\n' + licenses + '\n</script></head>');
fs.writeFileSync(path.join(__dirname, 'docs', 'index.html'), html);

