// Joins src/*.js into <NAME>.jsx and installs it as an EffectCraft panel:  node build.js
//   --thumbs      renders the preset pictures again (after a change in 1_presets.js or 2_engine.js)
//   --no-install  only builds
// The panel's name is set here and nowhere else.
const NAME = 'FlareCraft';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const CLI = 'C:\\Program Files\\ArtCraft\\EffectCraft\\effectcraft-cli.exe';
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8').replace(/^\uFEFF/, '');
const core = `var APP = "${NAME}";\n` + read('1_presets.js') + '\n' + read('2_engine.js');
const thumbFile = path.join(__dirname, 'src', 'thumbs.json');

if (process.argv.includes('--thumbs')) {       // one comp, one preset per frame, rendered as JPEG files
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flare-')), jsx = path.join(tmp, 't.jsx'), prj = path.join(tmp, 't.ecproj');
  fs.writeFileSync(jsx, core + `
    var c = app.project.items.addComp("T", 1920, 1080, 1, PRE.length / 10, 10); c.openInViewer();
    PRE.forEach(function (p, i) { var l = createFlare(c, flareOf(p)); l.property("ADBE Transform Group").property("ADBE Position").setValue([1920 * 0.33, 1080 * 0.37]); l.inPoint = i / 10; l.outPoint = (i + 1) / 10; });
    writeLn("IDS" + JSON.stringify(PRE.map(function (p) { return p.id; })));`);
  let r = spawnSync(CLI, ['script', jsx, '--empty', '--save-as', prj], { encoding: 'utf8' });
  const m = /IDS(\[.*\])/.exec(r.stdout); if (!m) { console.error(r.stdout, r.stderr); process.exit(1); }
  const ids = JSON.parse(m[1]);
  r = spawnSync(CLI, ['render', '--project', prj, '--comp', 'T', '--out', path.join(tmp, 'f_[####].jpg'), '--format', 'jpeg', '--resolution', '0.125', '--jpeg-quality', '82'], { encoding: 'utf8' });
  const files = fs.readdirSync(tmp).filter(f => /\.jpe?g$/i.test(f)).sort();
  if (files.length !== ids.length) { console.error('Expected ' + ids.length + ' pictures, got ' + files.length, r.stdout, r.stderr); process.exit(1); }
  const T = {}; ids.forEach((id, i) => { T[id] = fs.readFileSync(path.join(tmp, files[i])).toString('latin1'); });
  fs.writeFileSync(thumbFile, JSON.stringify(T)); fs.rmSync(tmp, { recursive: true });
  console.log('Pictures: ' + ids.length);
}
// every character above 126 as \\u00xx, so the file is plain ASCII there
const thumbs = fs.existsSync(thumbFile) ? JSON.stringify(JSON.parse(fs.readFileSync(thumbFile, 'utf8'))).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) : '{}';
const out = path.join(__dirname, NAME + '.jsx');
fs.writeFileSync(out, `// ${NAME} - lens flare designer for EffectCraft (workflow inspired by Optical Flares, original code and presets)\n` +
  `// Generated from src/ by build.js - edit src, not this file.\n(function ${NAME}(thisObj) {\n${core}\n    var THUMBS = ${thumbs};\n${fs.existsSync(path.join(__dirname, 'src', '3_panel.js')) ? read('3_panel.js') : ''}\n})(this);\n`);
console.log('Built ' + out + ' (' + Math.round(fs.statSync(out).size / 1024) + ' KB)');
if (!process.argv.includes('--no-install')) {
  const dir = path.join(process.env.APPDATA, 'EffectCraft', 'Scripts', 'ScriptUI Panels');
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(out, path.join(dir, NAME + '.jsx'));
  console.log('Installed to ' + dir);
}
