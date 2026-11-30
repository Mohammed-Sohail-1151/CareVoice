var Store = (function () {
  // Same key as before, so data saved by the earlier version still loads.
  var KEY = "carevoice-v1";
  var MAX_UNDO = 50;
  var state = null;
  var selected = null; // date being viewed/edited (in memory only: a refresh goes back to today)

  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== "object") state = { lang: "hi", days: {} };
  if (!state.days) state.days = {};
  if (!state.undo) state.undo = {};
  if (!state.roster) state.roster = seedRoster();

  function seedRoster() {
    return {
      children: JSON.parse(JSON.stringify(Matcher.children)),
      mothers: JSON.parse(JSON.stringify(Matcher.mothers))
    };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function todayKey() { return keyOf(new Date()); }
  function selectedKey() { return selected || todayKey(); }
  function fromKey(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function blank() { return { present: [], absent: [], meal: { item: "", received: [] }, ration: { given: [] } }; }
  function normalize(d) {
    if (!d.present) d.present = [];
    if (!d.absent) d.absent = [];
    if (!d.meal) d.meal = { item: "", received: [] };
    if (!d.meal.received) d.meal.received = [];
    if (d.meal.item == null) d.meal.item = "";
    if (!d.ration) d.ration = { given: [] };
    if (!d.ration.given) d.ration.given = [];
    return d;
  }
  function hasData(d) {
    return !!(d && (d.present.length || d.absent.length || d.meal.received.length || d.meal.item || d.ration.given.length));
  }

  // Undo: one stack per date and per section ("att", "meal", "ration"), saved with the data.
  function grab(d, section) {
    if (section === "att") return { present: d.present.slice(), absent: d.absent.slice() };
    if (section === "meal") return clone(d.meal);
    return clone(d.ration);
  }
  function stack(key, section, create) {
    var u = state.undo[key];
    if (!u) { if (!create) return []; u = state.undo[key] = {}; }
    if (!u[section]) { if (!create) return []; u[section] = []; }
    return u[section];
  }

  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }

  return {
    getLang: function () { return state.lang; },
    setLang: function (l) { state.lang = l; save(); },
    todayKey: todayKey,
    keyOf: keyOf,
    fromKey: fromKey,
    selectedKey: selectedKey,
    setSelected: function (k) { selected = (!k || k === todayKey()) ? null : k; },
    isToday: function () { return selectedKey() === todayKey(); },

    // The record for a date (default: the selected date). Creates it when missing.
    day: function (key) {
      key = key || selectedKey();
      if (!state.days[key]) { state.days[key] = blank(); save(); }
      return normalize(state.days[key]);
    },
    // Read-only look at a date: never creates a record.
    peek: function (key) { key = key || selectedKey(); return state.days[key] ? normalize(state.days[key]) : null; },
    hasData: function (key) { return hasData(state.days[key] ? normalize(state.days[key]) : null); },
    dates: function () { return Object.keys(state.days).filter(function (k) { return hasData(normalize(state.days[k])); }).sort(); },

    roster: function (kind) { return state.roster[kind]; },
    findPerson: function (kind, name) {
      var n = String(name).trim().toLowerCase();
      return state.roster[kind].filter(function (e) {
        return [e.name].concat(e.alias || []).some(function (x) { return String(x).trim().toLowerCase() === n; });
      })[0] || null;
    },
    addPerson: function (kind, name, alias) {
      var e = {
        id: (kind === "mothers" ? "m" : "c") + Date.now().toString(36) + Math.floor(Math.random() * 1000),
        name: name,
        alias: alias ? [alias] : []
      };
      state.roster[kind].push(e);
      save();
      return e;
    },

    // Call BEFORE changing a section, for the selected date.
    pushUndo: function (section) {
      var key = selectedKey(), st = stack(key, section, true);
      st.push(grab(this.day(key), section));
      if (st.length > MAX_UNDO) st.shift();
      save();
    },
    undoCount: function (section) { return stack(selectedKey(), section, false).length; },
    undo: function (section) {
      var key = selectedKey(), st = stack(key, section, false);
      if (!st.length) return false;
      var snap = st.pop(), d = this.day(key);
      if (section === "att") { d.present = snap.present; d.absent = snap.absent; }
      else if (section === "meal") d.meal = snap;
      else d.ration = snap;
      save();
      return true;
    },

    exportJson: function () { return JSON.stringify(state, null, 2); },
    save: save,
    resetDay: function (key) {
      key = key || selectedKey();
      state.days[key] = blank();
      if (state.undo && state.undo[key]) delete state.undo[key];
      save();
      return state.days[key];
    },
    resetEnteredData: function (key) { return this.resetDay(key); },
    reset: function () { state = { lang: state.lang, days: {}, undo: {}, roster: seedRoster() }; save(); }
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Store;
