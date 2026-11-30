var assert = require("assert");
var Attendance = require("../app/js/attendance.js");
var passed = 0;
function test(label, fn) {
  try { fn(); passed++; console.log("PASS  " + label); }
  catch (e) { console.log("FAIL  " + label + "\n      " + e.message); process.exitCode = 1; }
}
test("haan is yes", function () { assert.strictEqual(Attendance.parseYesNo("haan"), "yes"); });
test("हाँ is yes", function () { assert.strictEqual(Attendance.parseYesNo("हाँ"), "yes"); });
test("yes please is yes", function () { assert.strictEqual(Attendance.parseYesNo("yes please"), "yes"); });
test("nahi is no", function () { assert.strictEqual(Attendance.parseYesNo("nahi"), "no"); });
test("नहीं is no", function () { assert.strictEqual(Attendance.parseYesNo("नहीं"), "no"); });
test("mixed words choose no", function () { assert.strictEqual(Attendance.parseYesNo("haan nahi"), "no"); });
test("names alone are neither", function () { assert.strictEqual(Attendance.parseYesNo("aarav kavya"), null); });
test("the spoken question does not confirm itself", function () {
  assert.strictEqual(Attendance.parseYesNo("Is that right?"), null);
  assert.strictEqual(Attendance.parseYesNo("Theek hai?"), null);
});
console.log("\n" + passed + " passed" + (process.exitCode ? ", some FAILED" : ", all OK"));
