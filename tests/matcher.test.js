var assert = require("assert");
var Matcher = require("../app/js/matcher.js");
var C = Matcher.children, M = Matcher.mothers;
var passed = 0;

function names(r) { return r.matched.map(function (e) { return e.name; }); }
function test(label, fn) {
  try { fn(); passed++; console.log("PASS  " + label); }
  catch (e) { console.log("FAIL  " + label + "\n      " + e.message); process.exitCode = 1; }
}

test("Roman names with commas and 'aur'", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("Aarav, Kavya aur Meena", C)), ["Aarav", "Kavya", "Meena"]);
});
test("Devanagari names with 'और'", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("आरव काव्या और मीना", C)), ["Aarav", "Kavya", "Meena"]);
});
test("Five names and filler words", function () {
  var r = Matcher.extractNames("aarav kavya meena rohan tara present hain", C);
  assert.strictEqual(r.matched.length, 5);
  assert.strictEqual(r.unmatched.length, 0);
});
test("Fuzzy spelling aaraw -> Aarav", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("aaraw", C)), ["Aarav"]);
});
test("Unknown name goes to unmatched", function () {
  var r = Matcher.extractNames("Zoya", C);
  assert.strictEqual(r.matched.length, 0);
  assert.deepStrictEqual(r.unmatched, ["Zoya"]);
});
test("'sabko' sets all", function () {
  assert.strictEqual(Matcher.extractNames("sabko", C).all, true);
});
test("'diya' must not match Riya", function () {
  var r = Matcher.extractNames("diya", C);
  assert.strictEqual(r.matched.length, 0);
  assert.strictEqual(r.unmatched.length, 0);
});
test("Duplicates are removed", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("aarav aarav aarav", C)), ["Aarav"]);
});
test("Order spoken is kept", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("meena aarav", C)), ["Meena", "Aarav"]);
});
test("Stop word 'done' stops and is not a name", function () {
  var r = Matcher.extractNames("aarav kavya done", C);
  assert.strictEqual(r.stop, true);
  assert.strictEqual(r.matched.length, 2);
  assert.strictEqual(r.unmatched.length, 0);
});
test("Hindi stop word 'बस'", function () {
  var r = Matcher.extractNames("आरव बस", C);
  assert.strictEqual(r.stop, true);
  assert.strictEqual(r.matched.length, 1);
});
test("'ho gaya' stops", function () {
  assert.strictEqual(Matcher.extractNames("aarav ho gaya", C).stop, true);
});
test("Mothers list", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("Sunita aur Lakshmi", M)), ["Sunita", "Lakshmi"]);
});
test("Ration sentence finds only the mother", function () {
  var r = Matcher.extractNames("sunita ko ration packet diya", M);
  assert.deepStrictEqual(names(r), ["Sunita"]);
  assert.strictEqual(r.unmatched.length, 0);
});
test("'kavita' is not Kavya", function () {
  var r = Matcher.extractNames("kavita", C);
  assert.strictEqual(r.matched.length, 0);
});
test("Hindi spelling variant सुनिता -> Sunita", function () {
  assert.deepStrictEqual(names(Matcher.extractNames("सुनिता", M)), ["Sunita"]);
});
test("displayName follows language", function () {
  assert.strictEqual(Matcher.displayName(C[0], "hi"), "आरव");
  assert.strictEqual(Matcher.displayName(C[0], "en"), "Aarav");
  assert.strictEqual(Matcher.displayName(C[0], "hn"), "Aarav");
});

test("Hindi filler 'अब' is ignored, other list's name stays unmatched", function () {
  var r = Matcher.extractNames("अब आरव सुनीता बस", C);
  assert.deepStrictEqual(names(r), ["Aarav"]);
  assert.deepStrictEqual(r.unmatched, ["सुनीता"]);
  assert.strictEqual(r.stop, true);
});
test("Misheard 'top' counts as stop", function () {
  var r = Matcher.extractNames("sunita ko ration packet diya top top", M);
  assert.deepStrictEqual(names(r), ["Sunita"]);
  assert.strictEqual(r.unmatched.length, 0);
  assert.strictEqual(r.stop, true);
});

test("'hogaya' as one word stops", function () {
  var r = Matcher.extractNames("aarav kavya hogaya", C);
  assert.strictEqual(r.stop, true);
  assert.strictEqual(r.matched.length, 2);
  assert.deepStrictEqual(r.unmatched, []);
});
test("'ho gaya.' with punctuation stops and leaves no junk name", function () {
  var r = Matcher.extractNames("aarav, Ho Gaya.", C);
  assert.strictEqual(r.stop, true);
  assert.deepStrictEqual(r.unmatched, []);
});
test("Hindi 'हो गया' and 'होगया' stop with no junk name", function () {
  ["आरव हो गया", "आरव होगया"].forEach(function (t) {
    var r = Matcher.extractNames(t, C);
    assert.strictEqual(r.stop, true, t);
    assert.deepStrictEqual(r.unmatched, [], t);
  });
});
test("hasStop works on partial (interim) text and ignores normal names", function () {
  assert.strictEqual(Matcher.hasStop("aarav kavya bas"), true);
  assert.strictEqual(Matcher.hasStop("aarav done"), true);
  assert.strictEqual(Matcher.hasStop("आरव बस"), true);
  assert.strictEqual(Matcher.hasStop("aarav kavya rohan"), false);
});
console.log("\n" + passed + " passed" + (process.exitCode ? ", some FAILED" : ", all OK"));
