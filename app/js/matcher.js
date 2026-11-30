var Matcher = (function () {
  var children = [
    { id: "c1", name: "Aarav", alias: ["आरव"] },
    { id: "c2", name: "Kavya", alias: ["काव्या"] },
    { id: "c3", name: "Meena", alias: ["मीना"] },
    { id: "c4", name: "Rohan", alias: ["रोहन"] },
    { id: "c5", name: "Tara", alias: ["तारा"] },
    { id: "c6", name: "Arjun", alias: ["अर्जुन"] },
    { id: "c7", name: "Sana", alias: ["सना"] },
    { id: "c8", name: "Ishaan", alias: ["ईशान"] },
    { id: "c9", name: "Anaya", alias: ["अनाया"] },
    { id: "c10", name: "Vivaan", alias: ["विवान"] },
    { id: "c11", name: "Riya", alias: ["रिया"] },
    { id: "c12", name: "Kabir", alias: ["कबीर"] }
  ];
  var mothers = [
    { id: "m1", name: "Sunita", alias: ["सुनीता"] },
    { id: "m2", name: "Lakshmi", alias: ["लक्ष्मी"] },
    { id: "m3", name: "Rekha", alias: ["रेखा"] }
  ];

  function norm(s) {
    return String(s).toLowerCase().normalize("NFC")
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .replace(/\u093c/g, "")
      .replace(/\u0901/g, "\u0902");
  }
  function toSet(words) {
    var o = {};
    words.forEach(function (w) { o[norm(w)] = true; });
    return o;
  }

  var FILLER = toSet([
    "present", "absent", "hain", "hai", "hu", "ho", "hoon", "he", "ko", "ka", "ki", "ke", "mark", "kar", "karo",
    "karna", "kijiye", "kijie", "do", "dena", "diya", "diye", "di", "mila", "mili", "mile", "aaya", "aaye", "aayi",
    "aae", "nahi", "nahin", "aur", "and", "the", "is", "are", "was", "were", "today", "aaj", "ration", "packet",
    "khana", "khichdi", "meal", "lunch", "received", "given", "children", "child", "kids", "bachche", "bachhe",
    "bacche", "bache", "bachchon", "student", "students", "names", "naam", "mera", "tera", "uska", "unka", "apna",
    "please", "plz", "na", "bhi", "sirf", "only", "wale", "wala", "mein", "me", "se", "ne", "tha", "thi", "they",
    "she", "list", "ab", "phir", "fir", "gaya", "gya", "gayi", "to", "toh", "ye", "yeh", "wo", "woh", "vo", "lekin", "kya", "kaun", "kuch",
    "baad", "pehle", "next", "then", "now", "ok", "okay", "haan", "han", "ji", "aap", "main", "mai", "hum", "humne", "mujhe",
    "उपस्थित", "अनुपस्थित", "हो", "है", "हैं", "हूं", "हूँ", "को", "का", "की", "के", "करो", "करना", "कीजिए", "कीजिये",
    "दो", "दिया", "दी", "दिए", "मिला", "मिली", "मिले", "आया", "आए", "आये", "आई", "नहीं", "और", "तथा", "एवं",
    "आज", "राशन", "पैकेट", "खाना", "खिचड़ी", "भोजन", "बच्चे", "बच्चों", "बच्चा", "नाम", "मेरा", "तेरा", "उसका",
    "भी", "सिर्फ", "वाले", "वाला", "में", "से", "ने", "था", "थी", "थे", "प्लीज", "एब्सेंट", "प्रेजेंट", "मार्क",
    "एबसेंट", "ऐबसेंट", "प्रेज़ेंट",
    "अब", "फिर", "गया", "गई", "गयी", "तो", "ये", "यह", "वो", "वह", "कि", "लेकिन", "क्या", "कौन", "कुछ", "बाद", "पहले", "जी", "हां",
    "हाँ", "आप", "मैं", "हम", "हमने", "मुझे"
  ]);
  var ALL = toSet([
    "sab", "sabko", "sabhi", "sabhee", "saare", "saari", "sare", "sari", "all", "everyone", "everybody",
    "सब", "सबको", "सभी", "सारे", "सारी"
  ]);
  var STOP = toSet([
    "done", "bas", "stop", "top", "khatam", "khatm", "finish", "finished", "hogaya", "hogya", "hogayi", "बस", "बास", "खत्म", "खतम", "समाप्त", "स्टॉप", "स्टाप", "होगया", "होगई", "डन"
  ]);

  function lev(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return d[a.length][b.length];
  }

  function namesOf(e) {
    return [e.name].concat(e.alias || []).map(norm);
  }

  function exactMatch(t, list) {
    for (var i = 0; i < list.length; i++) if (namesOf(list[i]).indexOf(t) !== -1) return list[i];
    return null;
  }

  function matchToken(tok, list) {
    var t = norm(tok), i, j, names;
    for (i = 0; i < list.length; i++) {
      if (namesOf(list[i]).indexOf(t) !== -1) return list[i];
    }
    if (t.length >= 5) {
      for (i = 0; i < list.length; i++) {
        names = namesOf(list[i]);
        for (j = 0; j < names.length; j++) {
          if (names[j].length >= 5 && Math.abs(names[j].length - t.length) <= 1 && lev(t, names[j]) <= 1) return list[i];
        }
      }
    }
    return null;
  }

  // True when the text contains a stop command: done / bas / ho gaya / hogaya ...
  function hasStop(text) {
    var clean = norm(text).replace(/[\s,.;:!?।|\/\\()\-]+/g, " ").trim();
    if (/(^| )(ho ?g(aya|ya)|ho ?gayi|हो ?गया|हो ?गई|हो ?गयी)( |$)/.test(clean)) return true;
    return clean.split(" ").some(function (w) { return STOP[w]; });
  }

  function extractNames(text, list) {
    var raw = String(text || "");
    var out = { matched: [], unmatched: [], all: false, stop: false };
    var seen = {}, seenU = {};
    if (hasStop(raw)) out.stop = true;
    raw.split(/[\s,.;:!?।|\/\\()\-]+/).filter(Boolean).forEach(function (tok) {
      var t = norm(tok);
      if (STOP[t]) out.stop = true;
      if (ALL[t]) out.all = true;
      if (/^\d+$/.test(t) || STOP[t] || ALL[t]) return;
      // A real roster name wins over a filler word ("Diya" vs "diya" = gave). Fillers match exactly only.
      var e = FILLER[t] ? exactMatch(t, list) : matchToken(tok, list);
      if (e) {
        if (!seen[e.id]) { seen[e.id] = true; out.matched.push(e); }
        return;
      }
      if (FILLER[t]) return;
      if (/^[a-z]{3,}$/.test(t) || /^[\u0900-\u097f]{2,}$/.test(t)) {
        if (!seenU[t]) { seenU[t] = true; out.unmatched.push(tok); }
      }
    });
    return out;
  }

  function displayName(e, lang) {
    return lang === "hi" ? (e.alias && e.alias[0]) || e.name : e.name;
  }

  return { children: children, mothers: mothers, extractNames: extractNames, displayName: displayName, hasStop: hasStop };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Matcher;
