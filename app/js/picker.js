var Picker = (function () {
  var S = null, view = null, T = null, LANG = "hi", KIND = "meal";

  function fresh() {
    return {
      phase: "idle", session: null, conf: null, base: "", full: "", interim: "", live: false,
      removed: {}, res: {}, resolving: null, picking: false, msg: "", forceAll: false
    };
  }

  function quiet() { try { speechSynthesis.cancel(); } catch (e) {} }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function day() { return Store.day(); }
  function rosterKind() { return KIND === "meal" ? "children" : "mothers"; }
  function roster() { return Store.roster(rosterKind()); }
  function byId(id) { return roster().filter(function (c) { return c.id === id; })[0]; }
  function label(e) { return Matcher.displayName(e, LANG); }
  function speakText() { return LANG === "hn" ? (typeof TEXT !== "undefined" ? TEXT.hi : T) : T; }
  function speakLang() { return LANG === "hn" ? "hi" : LANG; }
  function speechLang() { return typeof LANGS !== "undefined" ? LANGS[speakLang()].speech : "hi-IN"; }
  function getList() { var d = day(); return KIND === "meal" ? d.meal.received : d.ration.given; }
  function eligible() {
    var d = day();
    return KIND === "meal" ? roster().filter(function (c) { return d.absent.indexOf(c.id) < 0; }) : roster();
  }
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

  function selection() {
    var list = roster(), el = eligible();
    var elIds = el.map(function (c) { return c.id; });
    var r = Matcher.extractNames(S.full, list);
    var ids = [], skipped = [], unresolved = [];
    function add(id) {
      if (ids.indexOf(id) >= 0 || S.removed[id]) return;
      if (elIds.indexOf(id) < 0) { if (skipped.indexOf(id) < 0) skipped.push(id); return; }
      ids.push(id);
    }
    if (S.forceAll || r.all) el.forEach(function (c) { add(c.id); });
    else r.matched.forEach(function (e) { add(e.id); });
    r.unmatched.forEach(function (tok) {
      var res = S.res[tok.toLowerCase()];
      if (res === undefined) unresolved.push(tok);
      else if (res) add(res);
    });
    return { ids: ids, skipped: skipped, unresolved: unresolved, stop: r.stop };
  }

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
          var yn = Attendance.parseYesNo(t);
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

  function startListening() {
    cancelAll();
    S = fresh();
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

  function everyone() {
    cancelAll();
    S = fresh();
    S.forceAll = true;
    S.phase = "review";
    draw();
    ask(reviewText(true), yesReview, noReview);
  }

  function toReview() {
    var sel = selection();
    if (!sel.ids.length && !sel.unresolved.length && !sel.skipped.length) {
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
    return fmt(txt.p[KIND].review, { n: sel.ids.length }) + ". " + names + ". " + a.confirmQ;
  }

  function noReview() {
    endConf(S);
    quiet();
    if (S.forceAll) { cancel(); return; }
    S.phase = "listening";
    draw();
    beginSession();
  }

  function yesReview() {
    var sel = selection();
    if (!sel.ids.length) return;
    endConf(S);
    quiet();
    var list = getList();
    Store.pushUndo(KIND === "meal" ? "meal" : "ration");
    sel.ids.forEach(function (id) { if (list.indexOf(id) < 0) list.push(id); });
    Store.save();
    S = fresh();
    S.msg = T.a.saved;
    draw();
    Speech.speak(speakText().a.saved, speechLang());
  }

  function section() { return KIND === "meal" ? "meal" : "ration"; }

  function undo() {
    if (!Store.undo(section())) return;
    cancelAll();
    S = fresh();
    S.msg = T.a.undone;
    draw();
  }

  function reset() {
    var d = day();
    var list = getList();
    if (KIND === "meal") {
      if (list.length || d.meal.item) Store.pushUndo("meal");
      d.meal.received = [];
      d.meal.item = "";
    } else {
      if (list.length) Store.pushUndo("ration");
      d.ration.given = [];
    }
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
    var a = T.a, p = T.p[KIND], root = UI.h("div", { class: "att" });
    root.append(
      UI.h("button", { class: "back", onclick: function () { location.hash = "#/"; } }, T.back),
      UI.h("h2", {}, KIND === "meal" ? T.meal[0] : T.rat[0]),
      counters()
    );
    if (S.msg) root.append(UI.h("p", { class: "msg", role: "status" }, S.msg));
    var ph = S.phase;
    if (ph === "idle") {
      if (KIND === "meal") {
        var d = day();
        if (!d.present.length && !d.absent.length) root.append(UI.h("p", { class: "hint" }, p.noAtt));
        root.append(itemRow());
      }
      root.append(UI.h("p", { class: "hint" }, p.hint), mainButtons());
    } else if (ph === "listening" || ph === "stopping") {
      root.append(listenPanel());
    } else if (ph === "review") {
      root.append(reviewPanel());
    }
    var actRow = UI.h("div", { class: "actions" });
    if (ph === "idle" && Store.undoCount(section()) > 0) {
      actRow.append(UI.h("button", { class: "btn ghost", onclick: undo }, a.undo + " (" + Store.undoCount(section()) + ")"));
    }
    if (ph === "idle") {
      actRow.append(UI.h("button", { class: "btn no", onclick: reset }, "🔄 " + (T.x.reset || "Reset data")));
    }
    if (actRow.children.length) root.append(actRow);
    root.append(table());
    return root;
  }

  function counters() {
    var p = T.p[KIND], el = eligible(), list = getList();
    var got = el.filter(function (c) { return list.indexOf(c.id) >= 0; }).length;
    function box(cls, text, num) {
      return UI.h("div", { class: "cnt " + cls },
        UI.h("span", { class: "num" }, String(num)),
        UI.h("span", { class: "lbl" }, text));
    }
    return UI.h("div", { class: "counters two" }, box("p", p.got, got), box("n", p.pending, el.length - got));
  }

  function itemRow() {
    var p = T.p.meal, d = day();
    var row = UI.h("div", { class: "chips" }, UI.h("b", { class: "itemlabel" }, p.item));
    ["khichdi", "dalia", "other"].forEach(function (k) {
      row.append(UI.h("button", {
        class: "chip " + (d.meal.item === k ? "ok" : "pick"),
        "aria-pressed": String(d.meal.item === k),
        onclick: function () { Store.pushUndo("meal"); d.meal.item = d.meal.item === k ? "" : k; Store.save(); draw(); }
      }, p.items[k]));
    });
    return row;
  }

  function mainButtons() {
    var p = T.p[KIND], box = UI.h("div", { class: "bigbtns" });
    if (KIND === "meal") {
      box.append(UI.h("button", { class: "bigbtn p", onclick: everyone },
        UI.h("span", { "aria-hidden": "true" }, "👥 "), p.everyone));
    }
    box.append(UI.h("button", { class: "bigbtn " + (KIND === "meal" ? "a2" : "p"), onclick: startListening },
      UI.h("span", { "aria-hidden": "true" }, "🎤 "), p.names));
    return box;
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
          var e = Store.addPerson(rosterKind(), cap(tok));
          S.res[key] = e.id; S.resolving = null; draw();
        }
      }, fmt(a.addNew, { n: tok })),
      UI.h("button", { class: "btn", onclick: function () { S.picking = !S.picking; draw(); } }, a.pick),
      UI.h("button", { class: "btn ghost", onclick: function () { S.res[key] = null; S.resolving = null; draw(); } }, a.discard)));
    if (S.picking) {
      var sel = selection(), list = UI.h("div", { class: "chips" });
      eligible().forEach(function (c) {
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
    var p = UI.h("div", { class: "panel" });
    p.append(
      UI.h("h3", {}, KIND === "meal" ? T.meal[0] : T.rat[0]),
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
    p.append(UI.h("h3", {}, fmt(T.p[KIND].review, { n: sel.ids.length })), chipRow(sel, false));
    if (sel.skipped.length) {
      var names = sel.skipped.map(function (id) { return label(byId(id)); }).join(", ");
      p.append(UI.h("p", { class: "warn" }, fmt(T.p.meal.skipped, { names: names })));
    }
    if (sel.unresolved.length) p.append(UI.h("p", { class: "warn" }, a.unknown));
    if (S.resolving) p.append(resolver());
    p.append(UI.h("div", { class: "actions" },
      UI.h("button", { class: "btn go", disabled: !sel.ids.length, onclick: yesReview }, a.yes),
      UI.h("button", { class: "btn no", onclick: noReview }, a.no),
      UI.h("button", { class: "btn ghost", onclick: cancel }, a.cancel)));
    return p;
  }

  function table() {
    var a = T.a, p = T.p[KIND], list = getList();
    var tb = UI.h("table", { class: "t" },
      UI.h("thead", {}, UI.h("tr", {}, UI.h("th", {}, a.name), UI.h("th", {}, a.status))));
    var body = UI.h("tbody", {});
    eligible().forEach(function (c) {
      var yes = list.indexOf(c.id) >= 0;
      body.append(UI.h("tr", { class: yes ? "st-p" : "st-n" },
        UI.h("td", {}, label(c)), UI.h("td", {}, yes ? p.rowYes : p.rowNo)));
    });
    tb.append(body);
    return tb;
  }

  function render(v, t, lang, kind) {
    view = v; T = t; LANG = lang; KIND = kind;
    S = fresh();
    draw();
  }

  function leave() {
    cancelAll();
    S = null;
    view = null;
  }

  return { render: render, leave: leave };
})();
