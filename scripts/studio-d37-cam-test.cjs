// «Студия 3D», камера под пальцем (js/games/studio3d-d37.js pushCam / camEv): движок понарошку, как настоящий, выполняет слова раз в
// кадр и отвечает позой. Палец ведёт ровно — картинка каждый кадр идёт вперёд ровно на его шаг и не откатывается.
// Запуск из корня сайта: node scripts/studio-d37-cam-test.cjs
const fs = require('fs'), path = require('path'), vm = require('vm');
let fail = 0; const ok = (c, n, x) => { if (!c) { fail++; console.log('FAIL', n, JSON.stringify(x)); } };
globalThis.window = globalThis;
globalThis.document = { createElement: () => ({ style: {}, classList: { add(){} } }), getElementById: () => ({}), head: { appendChild(){} }, visibilityState: 'visible' };
globalThis.matchMedia = () => ({ matches: true });
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
globalThis.STUDIO_D37 = true; globalThis.localStorage = { getItem: () => null, setItem(){}, removeItem(){} };
for (const f of ['js/engine/core.js', 'js/games/studio3d-d37.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { filename: f });
const E = globalThis.D37E;
const cam = { x: 0, y: 5, z: 10, yaw: 0, pitch: .2 };
const R = { camera: { fov: 50, position: { x: 0, y: 5, z: 10 }, getWorldDirection(v){ v.x = -Math.sin(cam.yaw); v.y = -Math.sin(cam.pitch); v.z = -Math.cos(cam.yaw); } }, T: { Vector3: function(){ this.x = this.y = this.z = 0; } } };
const inbox = []; let pose = { ...cam }, shown = null, camWords = 0;
const H = { state: { app: { admin: c => { inbox.push(c.split(' ').slice(2)); return 'ок'; } } }, studio: {} };
const C = E.studioD37._test.camera({ ed: { cam, R, q: () => null } }, H);
const tick = () => {
  const said = [];
  for (const w of inbox.splice(0)) {
    if (w[0] === 'cam') { camWords++; shown = Math.atan2(w[1] - w[4], w[3] - w[6]); }
    else if (w[1] === 'set') pose = { x: +w[2], y: +w[3], z: +w[4], yaw: +w[5], pitch: +w[6] };
    else if (w[1] === 'orbit') { pose = { ...pose, yaw: pose.yaw + +w[2] }; shown = pose.yaw; said.push({ ev: 'cam', why: 'orbit', ...pose }); }
  }
  said.forEach(C.got);
};
const page = () => { Object.assign(R.camera.position, { x: cam.x, y: cam.y, z: cam.z }); C.push(); };
page(); tick(); ok(camWords === 1, 'первую позу страница шлёт сама', camWords);
C.touch.begin(); const seen = [];
for (let i = 0; i < 20; i++) { C.touch.orbit([0, 0, 0], .01, 0); page(); tick(); seen.push(shown); }
ok(seen.every((v, i) => Math.abs(v - .01 * (i + 1)) < 1e-6), 'картинка идёт за пальцем без отставания', seen.map(v => +v.toFixed(4)));
ok(camWords === 1, 'поза движка назад не ушла', camWords);
cam.x += 2; page(); tick(); ok(camWords === 2, 'клавиши двигают камеру страницы — она уходит движку', camWords);
R.camera.fov = 40; page(); tick(); ok(camWords === 3, 'другой угол обзора уходит', camWords);
console.log(fail ? 'КРАСНЫЙ ' + fail : 'OK'); process.exit(fail ? 1 : 0);
