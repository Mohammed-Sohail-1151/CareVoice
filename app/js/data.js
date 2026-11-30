// Extra screens: Today's Data, Calendar, Add a name. Uses Store, UI, Speech, TEXT from the other files.
var Screens = (function () {
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function longDate(key, lang) {
    return Store.fromKey(key).toLocaleDateString(LANGS[lang].date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function shortDate(key, lang) {
    return Store.fromKey(key).toLocaleDateString(LANGS[lang].date, { day: "numeric", month: "short", year: "numeric" });
  }
  function nm(e, lang) { return Matcher.displayName(e, lang); }
  function back(t) { return UI.h("button", { class: "back", onclick: function () { location.hash = "#/"; } }, t.back); }
  function box(cls, text, num) {
    return UI.h("div", { class: "cnt " + cls }, UI.h("span", { class: "num" }, String(num)), UI.h("span", { class: "lbl" }, text));
  }

  // The recorded entries of one date as tables: children (attendance + lunch) and mothers (ration).
  function dayTables(key, t, lang) {
    var x = t.x, a = t.a, d = Store.peek(key), wrap = UI.h("div", {});
    if (!d) { wrap.append(UI.h("p", { class: "hint" }, x.noRecords)); return wrap; }
    var kids = Store.roster("children"), moms = Store.roster("mothers");
    var p = kids.filter(function (c) { return d.present.indexOf(c.id) >= 0; }).length;
    var ab = kids.filter(function (c) { return d.absent.indexOf(c.id) >= 0; }).length;
    var meal = kids.filter(function (c) { return d.meal.received.indexOf(c.id) >= 0; }).length;
    var rat = moms.filter(function (c) { return d.ration.given.indexOf(c.id) >= 0; }).length;
    wrap.append(UI.h("div", { class: "counters four" },
      box("p", a.present, p), box("a", a.absent, ab), box("m", x.lunch, meal), box("r", x.ration, rat)));
    if (d.meal.item) wrap.append(UI.h("p", { class: "hint" }, t.p.meal.item + ": " + t.p.meal.items[d.meal.item]));

    var tb = UI.h("table", { class: "t" }, UI.h("thead", {}, UI.h("tr", {},
      UI.h("th", {}, x.children), UI.h("th", {}, x.attendance), UI.h("th", {}, x.lunch))));
    var body = UI.h("tbody", {});
    kids.forEach(function (c) {
      var st = d.present.indexOf(c.id) >= 0 ? "p" : d.absent.indexOf(c.id) >= 0 ? "a" : "n";
      var at = st === "p" ? "✓ " + a.present : st === "a" ? "✗ " + a.absent : "– " + a.notMarked;
      var ml = d.meal.received.indexOf(c.id) >= 0 ? t.p.meal.rowYes : t.p.meal.rowNo;
      body.append(UI.h("tr", { class: "st-" + st }, UI.h("td", {}, nm(c, lang)), UI.h("td", {}, at), UI.h("td", {}, ml)));
    });
    tb.append(body);
    wrap.append(UI.h("div", { class: "scroll" }, tb));

    var tm = UI.h("table", { class: "t" }, UI.h("thead", {}, UI.h("tr", {},
      UI.h("th", {}, x.mothers), UI.h("th", {}, x.ration))));
    var mb = UI.h("tbody", {});
    moms.forEach(function (c) {
      var yes = d.ration.given.indexOf(c.id) >= 0;
      mb.append(UI.h("tr", { class: yes ? "st-p" : "st-n" }, UI.h("td", {}, nm(c, lang)), UI.h("td", {}, yes ? t.p.ration.rowYes : t.p.ration.rowNo)));
    });
    tm.append(mb);
    wrap.append(UI.h("div", { class: "scroll" }, tm));
    return wrap;
  }

  function exportBtn(t) {
    return UI.h("button", {
      class: "btn ghost",
      onclick: function () {
        var blob = new Blob([Store.exportJson()], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "carevoice-backup-" + Store.todayKey() + ".json";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      }
    }, t.x.export);
  }

  function resetBtn(t) {
    return UI.h("button", {
      class: "btn no",
      onclick: function () {
        Store.resetDay();
        route();
      }
    }, "🔄 " + (t.x.reset || "Reset data"));
  }

  // ---------- Today's Data ----------
  function data(view, t, lang) {
    var key = Store.selectedKey(), x = t.x;
    view.append(back(t),
      UI.h("h2", {}, Store.isToday() ? t.data[0] : fmt(x.dataFor, { d: shortDate(key, lang) })),
      UI.h("p", { class: "date" }, longDate(key, lang)),
      dayTables(key, t, lang),
      UI.h("div", { class: "actions" },
        UI.h("button", { class: "btn", onclick: function () { location.hash = "#/calendar"; } }, "📅 " + t.cal[0]),
        exportBtn(t),
        resetBtn(t)));
  }

  // ---------- Calendar ----------
  var shown = null; // "YYYY-MM" of the month on screen

  function calendar(view, t, lang) {
    var x = t.x, sel = Store.selectedKey(), today = Store.todayKey();
    if (!shown) shown = sel.slice(0, 7);
    var y = +shown.slice(0, 4), m = +shown.slice(5, 7) - 1;
    function go(delta) { var d = new Date(y, m + delta, 1); shown = Store.keyOf(d).slice(0, 7); route(); }

    view.append(back(t), UI.h("h2", {}, t.cal[0]));
    view.append(UI.h("div", { class: "calhead" },
      UI.h("button", { class: "btn ghost", "aria-label": "‹", onclick: function () { go(-1); } }, "‹"),
      UI.h("b", {}, new Date(y, m, 1).toLocaleDateString(LANGS[lang].date, { month: "long", year: "numeric" })),
      UI.h("button", { class: "btn ghost", "aria-label": "›", onclick: function () { go(1); } }, "›")));

    var grid = UI.h("div", { class: "cal" });
    for (var w = 0; w < 7; w++) {
      grid.append(UI.h("span", { class: "wd" }, new Date(2024, 0, 7 + w).toLocaleDateString(LANGS[lang].date, { weekday: "narrow" })));
    }
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    for (var i = 0; i < first; i++) grid.append(UI.h("span", {}));
    for (var n = 1; n <= days; n++) {
      (function (n) {
        var key = y + "-" + (m + 1 < 10 ? "0" : "") + (m + 1) + "-" + (n < 10 ? "0" : "") + n;
        var cls = "day" + (key === sel ? " sel" : "") + (key === today ? " today" : "") + (Store.hasData(key) ? " has" : "");
        grid.append(UI.h("button", {
          class: cls, disabled: key > today, "aria-pressed": String(key === sel),
          "aria-label": longDate(key, lang),
          onclick: function () { Store.setSelected(key); route(); }
        }, String(n)));
      })(n);
    }
    view.append(grid, UI.h("p", { class: "hint" }, UI.h("span", { class: "legend" }, "● "), x.hasRecords));

    view.append(UI.h("h3", {}, longDate(sel, lang)), dayTables(sel, t, lang),
      UI.h("div", { class: "actions" },
        UI.h("button", { class: "btn go", onclick: function () { location.hash = "#/"; } }, "✏️ " + x.enter),
        UI.h("button", { class: "btn", onclick: function () { location.hash = "#/data"; } }, "📊 " + x.viewAll)));
  }

  // ---------- Add a name ----------
  var kindSel = "children";

  function add(view, t, lang) {
    var x = t.x, msg = UI.h("p", { class: "msg", role: "status" });
    var name = UI.h("input", { type: "text", class: "typed", placeholder: x.addName, "aria-label": x.addName });
    var alt = UI.h("input", { type: "text", class: "typed", placeholder: x.addAlt, "aria-label": x.addAlt });
    var kind = UI.h("div", { class: "chips" });
    function drawKind() {
      kind.replaceChildren();
      [["children", x.kindChild], ["mothers", x.kindMother]].forEach(function (k) {
        kind.append(UI.h("button", {
          class: "chip " + (kindSel === k[0] ? "ok" : "pick"), "aria-pressed": String(kindSel === k[0]),
          onclick: function () { kindSel = k[0]; drawKind(); list(); }
        }, k[1]));
      });
    }
    function doAdd() {
      var n = name.value.trim(), o = alt.value.trim();
      if (!n) { msg.textContent = x.emptyName; return; }
      if (Store.findPerson(kindSel, n) || (o && Store.findPerson(kindSel, o))) { msg.textContent = fmt(x.exists, { n: n }); return; }
      Store.addPerson(kindSel, n, o);
      msg.textContent = fmt(x.added, { n: n });
      name.value = ""; alt.value = "";
      list();
      Speech.speak(msg.textContent, LANGS[lang].speech);
    }
    var listBox = UI.h("div", { class: "chips" });
    function list() {
      listBox.replaceChildren();
      Store.roster(kindSel).forEach(function (e) { listBox.append(UI.h("span", { class: "chip pick" }, nm(e, lang))); });
    }
    name.addEventListener("keydown", function (e) { if (e.key === "Enter") doAdd(); });

    var actions = UI.h("div", { class: "actions" }, UI.h("button", { class: "btn go", onclick: doAdd }, x.addBtn));
    if (Speech.supported()) {
      var heard = null;
      actions.append(UI.h("button", {
        class: "btn",
        onclick: function (ev) {
          var b = ev.currentTarget;
          if (heard) { heard.stop(); return; }
          b.textContent = "⏹ …";
          heard = Speech.listen({
            lang: Speech.recognitionLang(lang),
            onFinal: function (txt) { name.value = txt.replace(/[.।]+$/, "").trim(); if (heard) heard.stop(); },
            onEnd: function () { heard = null; b.textContent = "🎤 " + x.speakName; },
            onError: function (c) { msg.textContent = t.a.errGeneric; }
          });
        }
      }, "🎤 " + x.speakName));
    }
    drawKind(); list();
    view.append(back(t), UI.h("h2", {}, t.add[0]), kind, name, alt, actions, msg, listBox);
  }

  return { data: data, calendar: calendar, add: add, shortDate: shortDate, longDate: longDate };
})();
