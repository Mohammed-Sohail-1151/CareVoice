var assert = require("assert");
var passed = 0;
function test(label, fn) {
  try { fn(); passed++; console.log("PASS  " + label); }
  catch (e) { console.log("FAIL  " + label + "\n      " + e.message); process.exitCode = 1; }
}

// Minimal browser stand-ins: a localStorage that survives "page reloads".
var mem = {};
global.localStorage = { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
global.navigator = {};
global.Matcher = require("../app/js/matcher.js");
function load() { delete require.cache[require.resolve("../app/js/store.js")]; return require("../app/js/store.js"); }

var Store = load();
var TODAY = Store.todayKey();

test("fresh start has the demo roster and an empty day", function () {
  assert.strictEqual(Store.roster("children").length, 12);
  assert.strictEqual(Store.day().present.length, 0);
});

test("several undos in a row step back one save at a time", function () {
  var d;
  Store.pushUndo("att"); d = Store.day(); d.present.push("c1"); Store.save();
  Store.pushUndo("att"); d = Store.day(); d.present.push("c2"); Store.save();
  Store.pushUndo("att"); d = Store.day(); d.absent.push("c3"); Store.save();
  assert.strictEqual(Store.undoCount("att"), 3);
  Store.undo("att"); assert.deepStrictEqual(Store.day().absent, []);
  Store.undo("att"); assert.deepStrictEqual(Store.day().present, ["c1"]);
  Store.undo("att"); assert.deepStrictEqual(Store.day().present, []);
  assert.strictEqual(Store.undo("att"), false);
});

test("undo of meal does not touch attendance or ration", function () {
  Store.pushUndo("att"); Store.day().present.push("c1");
  Store.pushUndo("meal"); Store.day().meal.received.push("c1"); Store.day().meal.item = "khichdi";
  Store.pushUndo("ration"); Store.day().ration.given.push("m1");
  Store.undo("meal");
  var d = Store.day();
  assert.deepStrictEqual(d.meal, { item: "", received: [] });
  assert.deepStrictEqual(d.present, ["c1"]);
  assert.deepStrictEqual(d.ration.given, ["m1"]);
});

test("everything is still there after a reload", function () {
  Store.save();
  var again = load();
  var d = again.day(TODAY);
  assert.deepStrictEqual(d.present, ["c1"]);
  assert.deepStrictEqual(d.ration.given, ["m1"]);
  assert.strictEqual(again.undoCount("att"), 1);   // undo history is kept too
});

test("records are kept per date, and past dates can be edited", function () {
  var s = load();
  s.setSelected("2026-01-05");
  s.pushUndo("att"); s.day().absent.push("c4"); s.save();
  assert.strictEqual(s.selectedKey(), "2026-01-05");
  assert.deepStrictEqual(s.day().absent, ["c4"]);
  s.setSelected(null);
  assert.strictEqual(s.selectedKey(), s.todayKey());
  assert.deepStrictEqual(s.day().absent, []);
  assert.deepStrictEqual(s.peek("2026-01-05").absent, ["c4"]);
  assert.ok(s.dates().indexOf("2026-01-05") >= 0);
});

test("undo on one date does not affect another date", function () {
  var s = load();
  s.setSelected("2026-01-05");
  s.undo("att");
  assert.deepStrictEqual(s.day().absent, []);
  s.setSelected(null);
  assert.deepStrictEqual(s.day().present, ["c1"]);
});

test("viewing a date with no data does not create a record", function () {
  var s = load();
  assert.strictEqual(s.peek("2025-12-25"), null);
  assert.strictEqual(s.hasData("2025-12-25"), false);
  assert.strictEqual(s.dates().indexOf("2025-12-25"), -1);
});

test("a new student is saved, found by name, and survives reload", function () {
  var s = load();
  var e = s.addPerson("children", "Diya", "दिया");
  assert.ok(s.findPerson("children", "diya"));
  assert.ok(s.findPerson("children", "दिया"));
  assert.strictEqual(s.findPerson("mothers", "Diya"), null);
  var r = load().roster("children");
  assert.strictEqual(r.length, 13);
  assert.strictEqual(r[12].id, e.id);
  // and the matcher can hear the new name
  var m = Matcher.extractNames("diya aarav", r);
  assert.deepStrictEqual(m.matched.map(function (x) { return x.name; }), ["Diya", "Aarav"]);
});

test("data saved by the earlier version (no undo field, partial days) still loads", function () {
  mem["carevoice-v1"] = JSON.stringify({ lang: "en", days: { "2026-02-01": { present: ["c1"], absent: [] } } });
  var s = load();
  var d = s.day("2026-02-01");
  assert.deepStrictEqual(d.present, ["c1"]);
  assert.deepStrictEqual(d.meal, { item: "", received: [] });
  assert.deepStrictEqual(d.ration, { given: [] });
  assert.strictEqual(s.getLang(), "en");
});

test("corrupt saved data falls back to a clean start", function () {
  mem["carevoice-v1"] = "{not json";
  var s = load();
  assert.strictEqual(s.roster("children").length, 12);
});

test("resetDay resets entered data for the selected day", function () {
  var s = load();
  s.day().present.push("c1");
  s.day().meal.item = "khichdi";
  s.save();
  s.resetDay();
  var d = s.peek();
  assert.deepStrictEqual(d.present, []);
  assert.strictEqual(d.meal.item, "");
});

console.log("\n" + passed + " passed" + (process.exitCode ? ", some FAILED" : ", all OK"));
