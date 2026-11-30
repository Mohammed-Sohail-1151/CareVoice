var LANGS = {
  hi: { speech: "hi-IN", html: "hi", date: "hi-IN" },
  en: { speech: "en-IN", html: "en-IN", date: "en-IN" },
  hn: { speech: "en-IN", html: "hi-Latn", date: "en-IN" }
};

var TEXT = {
  hi: {
    title: "केयरवॉइस",
    tagline: "बोलिए, हम लिख लेंगे",
    today: "आज",
    langLabel: "भाषा",
    att: ["हाज़िरी", "आज कौन आया"],
    meal: ["खाना", "किसे खाना मिला"],
    rat: ["राशन", "किसे पैकेट मिला"],
    back: "‹ वापस",
    data: ["आज का डेटा", "हाज़िरी, खाना, राशन"],
    cal: ["कैलेंडर", "तारीख चुनें, पुराना डेटा देखें"],
    add: ["नया नाम जोड़ें", "बच्चा या माँ"],
    x: {
      dataFor: "{d} का डेटा", children: "बच्चे", mothers: "माताएँ", attendance: "हाज़िरी", lunch: "खाना", ration: "राशन",
      noRecords: "इस तारीख का कोई रिकॉर्ड नहीं है।",
      working: "आप {d} का रिकॉर्ड भर रहे हैं", backToday: "आज पर लौटें",
      enter: "रिकॉर्ड भरें", viewAll: "पूरा डेटा देखें", hasRecords: "रिकॉर्ड वाली तारीख",
      export: "बैकअप डाउनलोड करें",
      reset: "डेटा रीसेट करें",
      addName: "नाम", addAlt: "दूसरी वर्तनी (वैकल्पिक)", kindChild: "बच्चा", kindMother: "माँ",
      addBtn: "जोड़ें", speakName: "बोलकर लिखें",
      added: "{n} जुड़ गया।", exists: "{n} पहले से सूची में है।", emptyName: "कृपया नाम लिखें।"
    },
    a: {
      present: "उपस्थित", absent: "अनुपस्थित", notMarked: "चिह्नित नहीं",
      name: "नाम", status: "स्थिति",
      hint: "उपस्थित या अनुपस्थित दबाइए, फिर नाम बोलिए।",
      prompt: "नाम बोलिए",
      listening: "सुन रहा हूँ... नाम बोलते जाइए",
      wait: "रुकिए...",
      done: "हो गया", cancel: "रद्द करें",
      reviewP: "उपस्थित: {n}", reviewA: "अनुपस्थित: {n}",
      confirmQ: "ठीक है?",
      yes: "हाँ", no: "नहीं",
      unknown: "सूची में नहीं है: पीले नाम को दबाकर ठीक करें, वरना वह छूट जाएगा।",
      addNew: "“{n}” को नया बच्चा जोड़ें", pick: "सूची से नाम चुनें", discard: "हटाएँ",
      remove: "हटाएँ",
      noNames: "कोई नाम नहीं सुना।",
      saved: "सेव हो गया।",
      conflict: "{names} पहले से {other} चिह्नित हैं। क्या आप इसे बदलना चाहते हैं?",
      move: "बदलें", skip: "छोड़ें",
      rest: "बाकी {n} बच्चों को {status} चिह्नित करें?",
      undo: "वापस करें", undone: "वापस कर दिया।",
      errMic: "कृपया माइक की अनुमति दें।",
      errNetwork: "इंटरनेट नहीं है। आवाज़ के लिए इंटरनेट चाहिए।",
      errUnsupported: "आवाज़ सिर्फ़ इंटरनेट वाले Chrome में चलती है।",
      errGeneric: "कुछ गड़बड़ हुई। फिर कोशिश कीजिए।",
      typePh: "नाम लिखें (बिना आवाज़ वाले ब्राउज़र के लिए)", typeAdd: "जोड़ें",
      errNoMic: "माइक चालू नहीं हुआ। पता-पट्टी के ताले से माइक की अनुमति दें और माइक इस्तेमाल करने वाले दूसरे टैब बंद करें।"
    },
    p: {
      meal: {
        hint: "सबको दबाइए, या जिन बच्चों ने खाया उनके नाम बोलिए।",
        everyone: "सबको", names: "नाम बोलें",
        got: "मिला", pending: "बाकी",
        review: "खाना मिला: {n}",
        rowYes: "✓ मिला", rowNo: "– बाकी",
        item: "आज का खाना",
        items: { khichdi: "खिचड़ी", dalia: "दलिया", other: "अन्य" },
        skipped: "गिने नहीं गए (आज अनुपस्थित): {names}",
        noAtt: "आज की हाज़िरी नहीं लगी है: सभी बच्चे दिखाए जा रहे हैं।"
      },
      ration: {
        hint: "नाम बोलें दबाइए, फिर जिन्हें पैकेट मिला उनके नाम बोलिए।",
        names: "नाम बोलें",
        got: "दिया", pending: "बाकी",
        review: "पैकेट दिया: {n}",
        rowYes: "✓ दिया", rowNo: "– बाकी"
      }
    }
  },
  en: {
    title: "CareVoice",
    tagline: "Speak. We will write it down.",
    today: "Today",
    langLabel: "Language",
    att: ["Attendance", "Who came today"],
    meal: ["Meal", "Who got the meal"],
    rat: ["Ration", "Who got the packet"],
    back: "‹ Back",
    data: ["Today's Data", "Attendance, meal, ration"],
    cal: ["Calendar", "Pick a date, view past records"],
    add: ["Add a name", "Child or mother"],
    x: {
      dataFor: "Data for {d}", children: "Children", mothers: "Mothers", attendance: "Attendance", lunch: "Lunch", ration: "Ration",
      noRecords: "No records for this date.",
      working: "You are working on {d}", backToday: "Back to today",
      enter: "Enter records", viewAll: "View full data", hasRecords: "Dates with records",
      export: "Download backup",
      reset: "Reset data",
      addName: "Name", addAlt: "Other spelling (optional)", kindChild: "Child", kindMother: "Mother",
      addBtn: "Add", speakName: "Speak the name",
      added: "{n} added.", exists: "{n} is already on the list.", emptyName: "Please enter a name."
    },
    a: {
      present: "Present", absent: "Absent", notMarked: "Not marked",
      name: "Name", status: "Status",
      hint: "Press Present or Absent, then say the names.",
      prompt: "Say the names",
      listening: "Listening... keep saying names",
      wait: "Please wait...",
      done: "Done", cancel: "Cancel",
      reviewP: "Present: {n}", reviewA: "Absent: {n}",
      confirmQ: "Is that right?",
      yes: "Yes", no: "No",
      unknown: "Not on the list: tap the amber name to fix it, or it will be skipped.",
      addNew: "Add “{n}” as a new child", pick: "Pick a name from the list", discard: "Discard",
      remove: "Remove",
      noNames: "No names heard.",
      saved: "Saved.",
      conflict: "{names} already marked {other}. Do you want to change it?",
      move: "Move", skip: "Skip",
      rest: "Mark the remaining {n} as {status}?",
      undo: "Undo", undone: "Undone.",
      errMic: "Please allow the microphone.",
      errNetwork: "No internet. Speech needs internet.",
      errUnsupported: "Speech works only in Chrome with internet.",
      errGeneric: "Something went wrong. Please try again.",
      typePh: "Type names (for browsers without voice)", typeAdd: "Add",
      errNoMic: "The microphone did not start. Allow the microphone from the lock icon next to the address, and close other tabs that use it."
    },
    p: {
      meal: {
        hint: "Press Everyone, or say the names of the children who ate.",
        everyone: "Everyone", names: "Say names",
        got: "Received", pending: "Not yet",
        review: "Meal received: {n}",
        rowYes: "✓ Received", rowNo: "– Not yet",
        item: "Today's meal",
        items: { khichdi: "Khichdi", dalia: "Dalia", other: "Other" },
        skipped: "Not counted (absent today): {names}",
        noAtt: "Attendance is not marked today: showing all children."
      },
      ration: {
        hint: "Press Say names, then say who got the packet.",
        names: "Say names",
        got: "Given", pending: "Pending",
        review: "Packet given: {n}",
        rowYes: "✓ Given", rowNo: "– Pending"
      }
    }
  },
  hn: {
    title: "CareVoice",
    tagline: "Boliye, hum likh lenge",
    today: "Aaj",
    langLabel: "Bhasha",
    att: ["Hazri", "Aaj kaun aaya"],
    meal: ["Khana", "Kisko khana mila"],
    rat: ["Ration", "Kisko packet mila"],
    back: "‹ Wapas",
    data: ["Aaj ka data", "Hazri, khana, ration"],
    cal: ["Calendar", "Tareekh chunein, purana data dekhein"],
    add: ["Naya naam jodein", "Bachcha ya maa"],
    x: {
      dataFor: "{d} ka data", children: "Bachche", mothers: "Maataayein", attendance: "Hazri", lunch: "Khana", ration: "Ration",
      noRecords: "Is tareekh ka koi record nahi hai.",
      working: "Aap {d} ka record bhar rahe hain", backToday: "Aaj par wapas",
      enter: "Record bharein", viewAll: "Poora data dekhein", hasRecords: "Record wali tareekhein",
      export: "Backup download karein",
      reset: "Data reset karein",
      addName: "Naam", addAlt: "Doosri spelling (optional)", kindChild: "Bachcha", kindMother: "Maa",
      addBtn: "Jodein", speakName: "Bolkar likhein",
      added: "{n} jud gaya.", exists: "{n} pehle se list mein hai.", emptyName: "Kripya naam likhein."
    },
    a: {
      present: "Present", absent: "Absent", notMarked: "Mark nahi hua",
      name: "Naam", status: "Sthiti",
      hint: "Present ya Absent dabayein, phir naam boliye.",
      prompt: "Naam boliye",
      listening: "Sun raha hoon... naam bolte jaiye",
      wait: "Ruko...",
      done: "Ho gaya", cancel: "Cancel karein",
      reviewP: "Present: {n}", reviewA: "Absent: {n}",
      confirmQ: "Theek hai?",
      yes: "Haan", no: "Nahi",
      unknown: "List mein nahi hai: peele naam ko dabakar theek karein, warna woh chhoot jayega.",
      addNew: "“{n}” ko naya bachcha jodein", pick: "List se naam chunein", discard: "Hatayein",
      remove: "Hatayein",
      noNames: "Koi naam nahi suna.",
      saved: "Save ho gaya.",
      conflict: "{names} pehle se {other} mark hain. Kya aap ise badalna chahte hain?",
      move: "Badlein", skip: "Chhodein",
      rest: "Baaki {n} bachchon ko {status} mark karein?",
      undo: "Undo karein", undone: "Undo ho gaya.",
      errMic: "Please mic ki permission dein.",
      errNetwork: "Internet nahi hai. Awaaz ke liye internet chahiye.",
      errUnsupported: "Awaaz sirf internet wale Chrome mein chalti hai.",
      errGeneric: "Kuch gadbad hui. Phir koshish karein.",
      typePh: "Naam likhein (bina awaaz wale browser ke liye)", typeAdd: "Jodein",
      errNoMic: "Mic chalu nahi hua. Address ke taale se mic ki permission dein aur mic use karne wale doosre tab band karein."
    },
    p: {
      meal: {
        hint: "Sabko dabayein, ya jinhone khana khaya unke naam boliye.",
        everyone: "Sabko", names: "Naam boliye",
        got: "Mila", pending: "Baaki",
        review: "Khana mila: {n}",
        rowYes: "✓ Mila", rowNo: "– Baaki",
        item: "Aaj ka khana",
        items: { khichdi: "Khichdi", dalia: "Dalia", other: "Anya" },
        skipped: "Ginti mein nahi (aaj absent): {names}",
        noAtt: "Aaj ki hazri nahi lagi: sabhi bachche dikh rahe hain."
      },
      ration: {
        hint: "Naam boliye dabayein, phir jinko packet mila unke naam boliye.",
        names: "Naam boliye",
        got: "Diya", pending: "Baaki",
        review: "Packet diya: {n}",
        rowYes: "✓ Diya", rowNo: "– Baaki"
      }
    }
  }
};

var ROUTES = { attendance: "att", meal: "meal", ration: "rat", data: "data", calendar: "cal", add: "add" };

function currentLang() {
  var l = Store.getLang();
  return TEXT[l] ? l : "hi";
}

function route() {
  var name = location.hash.replace("#/", "").replace("#", "");
  render(ROUTES[name] ? name : "home");
}

function render(name) {
  Attendance.leave();
  Picker.leave();
  var lang = currentLang();
  var t = TEXT[lang];
  var view = document.getElementById("view");
  view.replaceChildren();
  document.documentElement.lang = LANGS[lang].html;
  document.title = t.title;
  document.getElementById("title").textContent = t.title;
  document.getElementById("tagline").textContent = t.tagline;
  var sel = Store.selectedKey();
  var todayEl = document.getElementById("today");
  todayEl.replaceChildren((Store.isToday() ? t.today + ", " : "") + Screens.longDate(sel, lang));
  if (!Store.isToday()) {
    todayEl.append(UI.h("br"), UI.h("b", { class: "working" }, "📅 " + t.x.working.replace("{d}", Screens.shortDate(sel, lang)) + " "),
      UI.h("button", { class: "linkbtn", onclick: function () { Store.setSelected(null); route(); } }, t.x.backToday));
  }
  document.querySelector(".lang").setAttribute("aria-label", t.langLabel);
  document.querySelectorAll(".lang button").forEach(function (b) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  });
  if (name === "attendance") return Attendance.render(view, t, lang);
  if (name === "meal" || name === "ration") return Picker.render(view, t, lang, name);
  if (name === "data") return Screens.data(view, t, lang);
  if (name === "calendar") return Screens.calendar(view, t, lang);
  if (name === "add") return Screens.add(view, t, lang);
  return home(view, t);
}

function home(view, t) {
  var tiles = [["att", "📋", "attendance"], ["meal", "🍲", "meal"], ["rat", "🎒", "ration"], ["data", "📊", "data"], ["cal", "📅", "calendar"], ["add", "➕", "add"]];
  view.append(UI.h("div", { class: "tiles" }, tiles.map(function (x) {
    return UI.h("button", { class: "tile " + x[0], onclick: function () { location.hash = "#/" + x[2]; } },
      UI.h("span", { class: "icon", "aria-hidden": "true" }, x[1]),
      UI.h("span", {},
        UI.h("span", { class: "big" }, t[x[0]][0]),
        UI.h("span", { class: "small" }, t[x[0]][1])));
  })));
}

document.querySelectorAll(".lang button").forEach(function (b) {
  b.addEventListener("click", function () { Store.setLang(b.dataset.lang); route(); });
});
window.addEventListener("hashchange", route);
route();
