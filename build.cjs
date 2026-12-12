// Build one standalone page, including all runtime assets and licenses.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const encode = name => fs.readFileSync(path.join(__dirname, name)).toString('base64');
const modules = ['scenery', 'camera', 'nailong', 'particles', 'bloom', 'fireworks', 'effects', 'animation', 'app'];
const code = modules.map(name => read('src/' + name + '.js')).join('\n');
new Function("'use strict';\n" + code);
const assets = {
  code, script: encode('fonts/script.woff'), wish: encode('fonts/wish.woff'),
  texture: encode('assets/nailong.png'),
  licenses: ['LICENSE', 'fonts/MaShanZheng-OFL.txt', 'fonts/PinyonScript-OFL.txt'].map(read).join('\n')
};
let html = read('src/page.html').replace(/{{(\w+)}}/g, (_, key) => {
  if (!Object.hasOwn(assets, key)) throw Error('Unknown asset ' + key);
  return assets[key];
});
if (process.argv[2]) {
  const cover = new URL('cover.jpg', process.argv[2]);
  if (cover.protocol !== 'https:') throw Error('Use an HTTPS site URL');
  html = html.replace('content="cover.jpg"', () => 'content="' + cover.href + '"');
}
fs.writeFileSync(path.join(__dirname, 'docs', 'index.html'), html);
console.log('docs/index.html', Buffer.byteLength(html), 'bytes');
