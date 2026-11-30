var Speech = (function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var LANG = { hi: "hi-IN", en: "en-IN", hn: "en-IN" };
  var FATAL = { "not-allowed": 1, "service-not-allowed": 1, "audio-capture": 1, "language-not-supported": 1, "network": 1 };

  var LOG = [];
  function log(msg) {
    LOG.push(new Date().toLocaleTimeString("en-GB") + " " + msg);
    if (LOG.length > 6) LOG.shift();
    try { var el = document.querySelector(".dbg"); if (el) el.textContent = LOG.join("\n"); } catch (e) {}
  }
  function supported() { return !!SR; }
  function recognitionLang(code) { return LANG[code] || "en-IN"; }

  // Continuous listening. Chrome ends recognition on pauses, so we restart it until stop() is called.
  // opts: { lang, onInterim(text), onFinal(text, fullTranscript), onEnd(fullTranscript), onError(code) }
  function listen(opts) {
    if (!SR) { if (opts.onError) opts.onError("unsupported"); return null; }
    var wanted = true, fatal = false, finished = false, transcript = "", rec = null, restarts = 0, startedAt = 0, quick = 0;

    function finish() {
      if (finished) return;
      finished = true;
      if (opts.onEnd) opts.onEnd(transcript);
    }

    function start() {
      rec = new SR();
      rec.lang = opts.lang || "en-IN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = function () { startedAt = Date.now(); log("mic started (" + rec.lang + ")"); if (opts.onStart) opts.onStart(); };
      rec.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i], txt = r[0].transcript;
          if (r.isFinal) {
            txt = txt.trim();
            if (txt) {
              log("heard: " + txt);
              transcript += (transcript ? " " : "") + txt;
              if (opts.onFinal) opts.onFinal(txt, transcript);
            }
          } else {
            interim += txt;
          }
        }
        if (opts.onInterim) opts.onInterim(interim);
      };
      rec.onerror = function (ev) {
        log("error: " + ev.error);
        if (ev.error === "no-speech" || ev.error === "aborted") return;
        if (FATAL[ev.error]) fatal = true;
        if (opts.onError) opts.onError(ev.error);
      };
      rec.onend = function () {
        log("mic ended");
        if (Date.now() - startedAt < 800) quick++; else quick = 0;
        if (wanted && !fatal && quick >= 4) {
          fatal = true;
          if (opts.onError) opts.onError("unstable");
        }
        if (wanted && !fatal && restarts < 300) {
          restarts++;
          setTimeout(function () { if (wanted) { try { start(); } catch (e) { fatal = true; finish(); } } }, 150);
        } else {
          finish();
        }
      };
      try { rec.start(); } catch (e) { fatal = true; if (opts.onError) opts.onError("start-failed"); finish(); }
    }

    start();
    return {
      stop: function () {
        wanted = false;
        try { if (rec) rec.stop(); } catch (e) {}
        setTimeout(finish, 1500);
      },
      isActive: function () { return wanted && !finished; }
    };
  }

  // ---------- speech output ----------
  // Voices load late in Chrome, so we refresh the list when the browser says it changed.
  var VOICES = [];
  function loadVoices() { try { VOICES = speechSynthesis.getVoices() || []; } catch (e) { VOICES = []; } }
  if ("speechSynthesis" in window) {
    loadVoices();
    try { speechSynthesis.addEventListener("voiceschanged", loadVoices); } catch (e) {}
  }

  function vlang(v) { return String(v.lang || "").replace("_", "-").toLowerCase(); }

  // Best installed voice for a language. "Natural"/"Neural"/"Online" voices (Edge, Windows 11)
  // and Google's voices sound far less robotic than the default local voice.
  function pickVoice(lang) {
    lang = String(lang || "en-IN").toLowerCase();
    var base = lang.slice(0, 2);
    var pool = VOICES.filter(function (v) { return vlang(v) === lang; });
    if (!pool.length) pool = VOICES.filter(function (v) { return vlang(v).slice(0, 2) === base; });
    var best = null, bestScore = -1;
    pool.forEach(function (v) {
      var n = v.name || "", sc = 0;
      if (/natural|neural/i.test(n)) sc += 10;
      if (/online/i.test(n)) sc += 4;
      if (/google/i.test(n)) sc += 6;
      if (/microsoft/i.test(n)) sc += 3;
      if (/swara|madhur|neerja|prabhat|kalpana/i.test(n)) sc += 2;
      if (v.localService === false) sc += 1;
      if (sc > bestScore) { best = v; bestScore = sc; }
    });
    return best;
  }

  // Small edits so the voice pauses where a person would: "Present: 3." -> "Present, 3."
  function prepare(text) {
    return String(text || "")
      .replace(/[✓✗✕–]/g, " ")
      .replace(/\s*:\s*/g, ", ")
      .replace(/\s+/g, " ")
      .trim();
  }
  // Short sentences are spoken one by one: more natural, and avoids Chrome cutting off long text.
  function chunks(text) {
    var parts = prepare(text).split(/(?<=[.?!।])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    return parts.length ? parts : [];
  }

  function speak(text, lang, onDone) {
    var done = false;
    function end() { if (!done) { done = true; if (onDone) onDone(); } }
    try {
      if (!("speechSynthesis" in window)) { end(); return; }
      speechSynthesis.cancel();
      if (!VOICES.length) loadVoices();
      var parts = chunks(text);
      if (!parts.length) { end(); return; }
      lang = lang || "en-IN";
      var voice = pickVoice(lang), hindi = lang.slice(0, 2) === "hi";
      parts.forEach(function (part, i) {
        var u = new SpeechSynthesisUtterance(part);
        u.lang = voice ? voice.lang : lang;
        if (voice) u.voice = voice;
        u.rate = hindi ? 0.88 : 0.95;
        u.pitch = 1;
        u.volume = 1;
        u.onerror = end;
        u.onend = i === parts.length - 1 ? end : null;
        speechSynthesis.speak(u);
      });
    } catch (e) { end(); }
  }

  function voiceName(lang) { var v = pickVoice(lang); return v ? v.name : "(default)"; }

  return { supported: supported, recognitionLang: recognitionLang, listen: listen, speak: speak, voiceName: voiceName, logText: function () { return LOG.join("\n"); } };
})();
