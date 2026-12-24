// importmap을 모르는 브라우저(사파리 16.3 이하: 아이패드 에어 2 등)에서만 index.html이 불러온다.
// 새 브라우저는 이 파일을 받지도 않는다. 모듈이 아닌 보통 스크립트라 게임 코드보다 먼저 끝난다.
(function () {
  var doc = document;
  doc.documentElement.classList.add('old');

  // 1. 없는 기능 채우기 (at·findLast·hasOwn은 사파리 15.4, roundRect는 16부터 있다)
  function add(proto, name, fn) {
    if (!proto[name]) Object.defineProperty(proto, name, { value: fn, writable: true, configurable: true });
  }
  function at(i) {
    i = Math.trunc(i) || 0;
    return this[i < 0 ? this.length + i : i];
  }
  add(Array.prototype, 'at', at);
  add(String.prototype, 'at', function (i) {
    return at.call(String(this), i);
  });
  add(Object.getPrototypeOf(Int8Array.prototype), 'at', at);
  add(Array.prototype, 'findLast', function (test, self) {
    for (var i = this.length - 1; i >= 0; i--) if (test.call(self, this[i], i, this)) return this[i];
  });
  add(Object, 'hasOwn', function (o, key) {
    return Object.prototype.hasOwnProperty.call(o, key);
  });
  add(CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, w, h, r) {
    r = Math.min(+(r && r.length ? r[0] : r) || 0, w / 2, h / 2); // 게임은 네 모서리를 똑같이 둥글린다
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  });

  // 2. three.js는 옛 문법으로 바꾼 것을 쓴다
  var NEW = 'three.module.min.js';
  var OLD = 'three.old.min.js';
  var map = doc.querySelector('script[type=importmap]');
  var imports = JSON.parse(map.textContent.replace(NEW, OLD)).imports;
  doc.querySelectorAll('link[rel=modulepreload]').forEach(function (link) {
    link.href = link.href.replace(NEW, OLD);
    link.rel = 'modulepreload-shim';
  });

  // 3. importmap을 대신해 주는 도구(es-module-shims)로 게임을 부른다. 나중에 import()로 부르는 월드까지 맡도록 shimMode를 켠다.
  // 브라우저가 index.html의 main.js를 따로 부르지 않게, 그 줄이 읽히는 순간 종류를 바꿔 둔다(두 번 켜지는 것을 막는다)
  var main = 'script[type=module][src="./src/main.js"]';
  new MutationObserver(function (_, watch) {
    var script = doc.querySelector(main);
    if (!script) return;
    script.type = 'old-module';
    watch.disconnect();
  }).observe(doc.documentElement, { childList: true, subtree: true });
  window.esmsInitOptions = { shimMode: true };
  window.startOld = function () {
    window.importShim.addImportMap({ imports: imports });
    return window.importShim('./src/main.js');
  };
  doc.write('<script src="./vendor/es-module-shims.min.js"></' + 'script><script>startOld()</' + 'script>');
})();
