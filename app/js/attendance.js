var Attendance = (function () {
  var S = null, view = null, T = null, LANG = "hi";

  var YES = ["haan", "han", "ha", "yes", "yeah", "yep", "ok", "okay", "हाँ", "हां", "हा", "ओके", "जी"];
  var NO = ["nahi", "nahin", "no", "nope", "cancel", "galat", "wrong", "नहीं", "नही", "गलत"];

  function parseYesNo(text) {
    var toks = String(text || "").toLowerCase().split(/[\s,.;:!?।]+/).filter(Boolean);
    var y = toks.some(function (t) { return YES.indexOf(t) >= 0; });
    var n = toks.some(function (t) { return NO.indexOf(t) >= 0; });
    if (n) return "no";
    if (y) return "yes";
    return null;
  }

  function fresh() {
    return {
      phase: "idle", mode: null, session: null, conf: null, base: "", full: "", interim: "", live: false,
      removed: {}, res: {}, resolving: null, picking: false, msg: "", conflict: null, restIds: [], restMode: null
    };
  }

  function quiet() { try { speechSynthesis.cancel(); } catch (e) {} }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function children() { return Store.roster("children"); }
  function day() { return Store.day(); }
  function byId(id) { return children().filter(function (c) { return c.id === id; })[0]; }
  function label(e) { return Matcher.displayName(e, LANG); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function speakText() { return LANG === "hn" ? (typeof TEXT !== "undefined" ? TEXT.hi : T) : T; }
  function speakLang() { return LANG === "hn" ? "hi" : LANG; }
  function speechLang() { return typeof LANGS !== "undefined" ? LANGS[speakLang()].speech : "hi-IN"; }
  function endConf(s) { if (s && s.conf) { s.conf.stop(); s.conf = null; } }

  function cancelAll() {
    if (S) {
      if (S.session) { S.session.stop(); S.session = null; }
      endConf(S);
    }
    quiet();
  }

  function errText(code) {
    var a = T.a;
    if (code === "not-allowed" || code === "service-not-allowed") return a.errMic;
    if (code === "network") return a.errNetwork;
    if (code === "unsupported") return a.errUnsupported;
    if (code === "unstable" || code === "start-failed" || code === "audio-capture") return a.errNoMic;
    return a.errGeneric;
  }

  // Which children are selected right now, and which spoken words are still unknown.
  function selection() {
    var list = children();
    var r = Matcher.extractNames(S.full, list);
    var ids = [], unresolved = [];
    function add(id) { if (ids.indexOf(id) < 0 && !S.removed[id]) ids.push(id); }
    if (r.all) list.forEach(function (c) { add(c.id); });
    else r.matched.forEach(function (e) { add(e.id); });
    r.unmatched.forEach(function (tok) {
      var res = S.res[tok.toLowerCase()];
      if (res === undefined) unresolved.push(tok);
      else if (res) add(res);
    });
    return { ids: ids, unresolved: unresolved, stop: r.stop };
  }

  // Ask a spoken question and also listen for a spoken yes or no.
  function ask(text, onYes, onNo) {
    var mine = S, ph = S.phase, begun = false;
    function go() {
      if (begun || S !== mine || mine.phase !== ph) return;
      begun = true;
      if (!Speech.supported()) return;
      mine.conf = Speech.listen({
        lang: Speech.recognitionLang(LANG),
        onFinal: function (t) {
          if (S !== mine || mine.phase !== ph) return;
          var yn = parseYesNo(t);
          if (!yn) return;
          endConf(mine);
          if (yn === "yes") onYes(); else onNo();
        },
        onError: function () {}
      });
    }
    Speech.speak(text, speechLang(), go);
    setTimeout(go, 4000);
  }

  function startListening(mode) {
    cancelAll();
    S = fresh();
    S.mode = mode;
    if (!Speech.supported()) { S.phase = "listening"; S.typed = true; S.msg = T.a.errUnsupported; draw(); return; }
    S.phase = "listening";
    draw();
    beginSession();
  }

  function beginSession() {
    var mine = S;
    mine.base = mine.full;
    function join(full) { return (mine.base ? mine.base + " " : "") + full; }
    mine.session = Speech.listen({
      lang: Speech.recognitionLang(LANG),
      onStart: function () { if (S !== mine) return; mine.live = true; draw(); },
      onInterim: function (t) {
        if (S !== mine) return;
        mine.interim = t;
        if (t && Matcher.hasStop(t)) { mine.heardStop = t; stopListening(); return; }
        var el = view && view.querySelector(".chip.ghost");
        if (el && t) el.textContent = t; else draw();
      },
      onFinal: function (t, full) {
        if (S !== mine) return;
        mine.interim = "";
        mine.full = join(full);
        if (selection().stop) stopListening(); else draw();
      },
      onEnd: function (full) {
        if (S !== mine) return;
        mine.session = null;
        mine.full = join(full);
        // Stop was heard in partial text: keep those words if the recogniser never finalised them (names are de-duplicated).
        if (mine.heardStop && !Matcher.hasStop(full)) mine.full += " " + mine.heardStop;
        mine.heardStop = "";
        if (mine.phase === "listening" || mine.phase === "stopping") toReview();
      },
      onError: function (code) { if (S !== mine) return; mine.msg = errText(code); draw(); }
    });
    if (!mine.session) { mine.phase = "idle"; draw(); return; }
    setTimeout(function () {
      if (S === mine && !mine.live && mine.phase === "listening") { mine.msg = T.a.errNoMic; draw(); }
    }, 4000);
  }

  function stopListening() {
    if (!S || S.phase !== "listening") return;
    S.phase = "stopping";
    draw();
    if (S.session) S.session.stop(); else toReview();
  }

  function toReview() {
    var sel = selection();
    if (!sel.ids.length && !sel.unresolved.length) {
      S = fresh();
      S.msg = T.a.noNames;
      draw();
      return;
    }
    S.phase = "review";
    draw();
    ask(reviewText(true), yesReview, noReview);
  }

  function reviewText(forSpeech) {
    var txt = forSpeech ? speakText() : T;
    var l = forSpeech ? speakLang() : LANG;
    var a = txt.a, sel = selection();
    var names = sel.ids.map(function (id) { return Matcher.displayName(byId(id), l); }).join(", ");
    return fmt(S.mode === "present" ? a.reviewP : a.reviewA, { n: sel.ids.length }) + ". " + names + ". " + a.confirmQ;
  }

  function noReview() {
    endConf(S);
    quiet();
    S.phase = "listening";
    draw();
    beginSession();
  }

  function yesReview() {
    var sel = selection();
    if (!sel.ids.length) return;
    endConf(S);
    quiet();
    var d = day(), other = S.mode === "present" ? "absent" : "present";
    var conflicts = sel.ids.filter(function (id) { return d[other].indexOf(id) >= 0; });
    if (conflicts.length) {
      S.phase = "conflict";
      S.conflict = conflicts;
      draw();
      ask(conflictText(true), function () { resolveConflict(true); }, function () { resolveConflict(false); });
      return;
    }
    commit(sel.ids, S.mode);
  }

  function conflictText(forSpeech) {
    var txt = forSpeech ? speakText() : T;
    var l = forSpeech ? speakLang() : LANG;
    var a = txt.a;
    var names = S.conflict.map(function (id) { return Matcher.displayName(byId(id), l); }).join(", ");
    return fmt(a.conflict, { names: names, other: S.mode === "present" ? a.absent : a.present });
  }

  function resolveConflict(move) {
    endConf(S);
    quiet();
    var sel = selection();
    var bad = S.conflict;
    var ids = move ? sel.ids : sel.ids.filter(function (id) { return bad.indexOf(id) < 0; });
    commit(ids, S.mode);
  }

  function commit(ids, mode) {
    var a = T.a, d = day(), other = mode === "present" ? "absent" : "present";
    if (ids.length) Store.pushUndo("att");
    ids.forEach(function (id) {
      var k = d[other].indexOf(id);
      if (k >= 0) d[other].splice(k, 1);
      if (d[mode].indexOf(id) < 0) d[mode].push(id);
    });
    Store.save();
    endConf(S);
    var rest = children().filter(function (c) { return d.present.indexOf(c.id) < 0 && d.absent.indexOf(c.id) < 0; });
    S = fresh();
    S.msg = a.saved;
    if (rest.length && mode === "absent") {
      S.phase = "rest";
      S.restIds = rest.map(function (c) { return c.id; });
      S.restMode = mode === "present" ? "absent" : "present";
      draw();
      ask(speakText().a.saved + " " + restText(true), yesRest, noRest);
    } else {
      draw();
      quiet();
      Speech.speak(speakText().a.saved, speechLang());
    }
  }

  function restText(forSpeech) {
    var txt = forSpeech ? speakText() : T;
    var a = txt.a;
    return fmt(a.rest, { n: S.restIds.length, status: S.restMode === "present" ? a.present : a.absent });
  }

  function yesRest() {
    var a = T.a, s = S, d = day(), mode = s.restMode;
    endConf(s);
    quiet();
    Store.pushUndo("att");
    s.restIds.forEach(function (id) {
      if (d.present.indexOf(id) < 0 && d.absent.indexOf(id) < 0) d[mode].push(id);
    });
    Store.save();
    S = fresh();
    S.msg = a.saved;
    draw();
    Speech.speak(speakText().a.saved, speechLang());
  }

  function noRest() {
    endConf(S);
    quiet();
    S = fresh();
    draw();
  }

  function undo() {
    if (!Store.undo("att")) return;
    cancelAll();
    S = fresh();
    S.msg = T.a.undone;
    draw();
  }

  function reset() {
    var d = day();
    if (d.present.length || d.absent.length) Store.pushUndo("att");
    d.present = [];
    d.absent = [];
    Store.save();
    cancelAll();
    S = fresh();
    S.msg = T.x.reset;
    draw();
  }

  function cancel() {
    cancelAll();
    S = fresh();
    draw();
  }

  // ---------- drawing ----------
  function draw() {
    if (!view || !S) return;
    view.replaceChildren(build());
  }

  function build() {
    var a = T.a, root = UI.h("div", { class: "att" });
    root.append(
      UI.h("button", { class: "back", onclick: function () { location.hash = "#/"; } }, T.back),
      UI.h("h2", {}, T.att[0]),
      counters()
    );
    if (S.msg) root.append(UI.h("p", { class: "msg", role: "status" }, S.msg));
    var ph = S.phase;
    if (ph === "idle") {
      root.append(UI.h("p", { class: "hint" }, a.hint), mainButtons());
    } else if (ph === "listening" || ph === "stopping") {
      root.append(listenPanel());
    } else if (ph === "review") {
      root.append(reviewPanel());
    } else if (ph === "conflict") {
      root.append(conflictPanel());
    } else if (ph === "rest") {
      root.append(restPanel());
    }
    var actRow = UI.h("div", { class: "actions" });
    if ((ph === "idle" || ph === "rest") && Store.undoCount("att") > 0) {
      actRow.append(UI.h("button", { class: "btn ghost", onclick: undo }, a.undo + " (" + Store.undoCount("att") + ")"));
    }
    if (ph === "idle") {
      actRow.append(UI.h("button", { class: "btn no", onclick: reset }, "🔄 " + (T.x.reset || "Reset data")));
    }
    if (actRow.children.length) root.append(actRow);
    root.append(table());
    return root;
  }

  function counters() {
    var a = T.a, d = day(), ch = children();
    var p = ch.filter(function (c) { return d.present.indexOf(c.id) >= 0; }).length;
    var ab = ch.filter(function (c) { return d.absent.indexOf(c.id) >= 0; }).length;
    function box(cls, text, num) {
      return UI.h("div", { class: "cnt " + cls },
        UI.h("span", { class: "num" }, String(num)),
        UI.h("span", { class: "lbl" }, text));
    }
    return UI.h("div", { class: "counters" },
      box("p", a.present, p), box("a", a.absent, ab), box("n", a.notMarked, ch.length - p - ab));
  }

  function mainButtons() {
    var a = T.a;
    return UI.h("div", { class: "bigbtns" },
      UI.h("button", { class: "bigbtn p", onclick: function () { startListening("present"); } },
        UI.h("span", { "aria-hidden": "true" }, "✅ "), a.present),
      UI.h("button", { class: "bigbtn a", onclick: function () { startListening("absent"); } },
        UI.h("span", { "aria-hidden": "true" }, "❌ "), a.absent));
  }

  function chipRow(sel, withInterim) {
    var a = T.a, row = UI.h("div", { class: "chips" });
    sel.ids.forEach(function (id) {
      var nm = label(byId(id));
      row.append(UI.h("button", {
        class: "chip ok", "aria-label": a.remove + " " + nm,
        onclick: function () { S.removed[id] = true; draw(); }
      }, nm + " ✕"));
    });
    sel.unresolved.forEach(function (tok) {
      row.append(UI.h("button", {
        class: "chip bad",
        onclick: function () { S.resolving = tok; S.picking = false; draw(); }
      }, tok + " ?"));
    });
    if (withInterim && S.interim) row.append(UI.h("span", { class: "chip ghost" }, S.interim));
    return row;
  }

  function resolver() {
    var a = T.a, tok = S.resolving, key = tok.toLowerCase();
    var box = UI.h("div", { class: "resolver" }, UI.h("b", {}, "“" + tok + "”"));
    box.append(UI.h("div", { class: "actions" },
      UI.h("button", {
        class: "btn",
        onclick: function () {
          var e = Store.addPerson("children", cap(tok));
          S.res[key] = e.id; S.resolving = null; draw();
        }
      }, fmt(a.addNew, { n: tok })),
      UI.h("button", { class: "btn", onclick: function () { S.picking = !S.picking; draw(); } }, a.pick),
      UI.h("button", { class: "btn ghost", onclick: function () { S.res[key] = null; S.resolving = null; draw(); } }, a.discard)));
    if (S.picking) {
      var sel = selection(), list = UI.h("div", { class: "chips" });
      children().forEach(function (c) {
        if (sel.ids.indexOf(c.id) >= 0) return;
        list.append(UI.h("button", {
          class: "chip pick",
          onclick: function () { S.res[key] = c.id; S.resolving = null; S.picking = false; draw(); }
        }, label(c)));
      });
      box.append(list);
    }
    return box;
  }

  // Fallback for browsers without speech recognition: type the names instead.
  function typedBox() {
    var inp = UI.h("input", { type: "text", class: "typed", placeholder: T.a.typePh, "aria-label": T.a.typePh });
    function add() {
      var v = inp.value.trim();
      if (!v) return;
      S.full = (S.full ? S.full + " " : "") + v;
      draw();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") add(); });
    return UI.h("div", { class: "actions" }, inp, UI.h("button", { class: "btn", onclick: add }, T.a.typeAdd));
  }

  function listenPanel() {
    var a = T.a, sel = selection(), stopping = S.phase === "stopping";
    var p = UI.h("div", { class: "panel " + S.mode });
    p.append(
      UI.h("h3", {}, S.mode === "present" ? a.present : a.absent),
      UI.h("p", { class: "listening" }, UI.h("span", { class: "dot" }), (stopping || !S.live) ? a.wait : a.listening),
      chipRow(sel, true));
    if (S.resolving) p.append(resolver());
    if (S.typed) p.append(typedBox());
    if (/debug/.test(location.search)) p.append(UI.h("pre", { class: "dbg" }, Speech.logText()));
    p.append(UI.h("div", { class: "actions" },
      UI.h("button", { class: "btn go", disabled: stopping, onclick: stopListening }, a.done),
      UI.h("button", { class: "btn ghost", onclick: cancel }, a.cancel)));
    return p;
  }

  function reviewPanel() {
    var a = T.a, sel = selection();
    var p = UI.h("div", { class: "panel review" });
    p.append(
      UI.h("h3", {}, fmt(S.mode === "present" ? a.reviewP : a.reviewA, { n: sel.ids.length })),
      chipRow(sel, false));
    if (sel.unresolved.length) p.append(UI.h("p", { class: "warn" }, a.unknown));
    if (S.resolving) p.append(resolver());
    p.append(UI.h("div", { class: "actions" },
      UI.h("button", { class: "btn go", disabled: !sel.ids.length, onclick: yesReview }, a.yes),
      UI.h("button", { class: "btn no", onclick: noReview }, a.no),
      UI.h("button", { class: "btn ghost", onclick: cancel }, a.cancel)));
    return p;
  }

  function conflictPanel() {
    var a = T.a;
    return UI.h("div", { class: "panel review" },
      UI.h("p", {}, conflictText()),
      UI.h("div", { class: "actions" },
        UI.h("button", { class: "btn go", onclick: function () { resolveConflict(true); } }, a.move),
        UI.h("button", { class: "btn ghost", onclick: function () { resolveConflict(false); } }, a.skip)));
  }

  function restPanel() {
    var a = T.a;
    var names = S.restIds.map(function (id) { return label(byId(id)); }).join(", ");
    return UI.h("div", { class: "panel review" },
      UI.h("p", {}, restText()),
      UI.h("p", { class: "hint" }, names),
      UI.h("div", { class: "actions" },
        UI.h("button", { class: "btn go", onclick: yesRest }, a.yes),
        UI.h("button", { class: "btn ghost", onclick: noRest }, a.no)));
  }

  function table() {
    var a = T.a, d = day();
    var tb = UI.h("table", { class: "t" },
      UI.h("thead", {}, UI.h("tr", {}, UI.h("th", {}, a.name), UI.h("th", {}, a.status))));
    var body = UI.h("tbody", {});
    children().forEach(function (c) {
      var st = d.present.indexOf(c.id) >= 0 ? "p" : d.absent.indexOf(c.id) >= 0 ? "a" : "n";
      var txt = st === "p" ? "✓ " + a.present : st === "a" ? "✗ " + a.absent : "– " + a.notMarked;
      body.append(UI.h("tr", { class: "st-" + st }, UI.h("td", {}, label(c)), UI.h("td", {}, txt)));
    });
    tb.append(body);
    return tb;
  }

  function render(v, t, lang) {
    view = v; T = t; LANG = lang;
    if (!S) S = fresh();
    draw();
  }

  function leave() {
    cancelAll();
    S = null;
    view = null;
  }

  return { render: render, leave: leave, parseYesNo: parseYesNo };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Attendance;
