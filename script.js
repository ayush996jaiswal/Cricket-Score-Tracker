/* =========================================================
   CRICKET SCORE TRACKER — COMPLETE SCRIPT (v2)
   ========================================================= */

const P = {
  India: ["Shubman Gill","Rohit Sharma","Virat Kohli","Yashasvi Jaiswal","KL Rahul","Rishabh Pant","Hardik Pandya","Ravindra Jadeja","Kuldeep Yadav","Jasprit Bumrah","Mohammed Siraj"],
  Australia: ["Travis Head","Mitchell Marsh","Steve Smith","Marnus Labuschagne","Josh Inglis","Glenn Maxwell","Marcus Stoinis","Pat Cummins","Mitchell Starc","Josh Hazlewood","Adam Zampa"],
  England: ["Ben Duckett","Phil Salt","Joe Root","Harry Brook","Jos Buttler","Liam Livingstone","Jacob Bethell","Jofra Archer","Adil Rashid","Mark Wood","Gus Atkinson"],
  "New Zealand": ["Devon Conway","Rachin Ravindra","Kane Williamson","Daryl Mitchell","Tom Latham","Glenn Phillips","Michael Bracewell","Mitchell Santner","Matt Henry","Lockie Ferguson","Will O'Rourke"],
  "South Africa": ["Temba Bavuma","Quinton de Kock","Aiden Markram","Reeza Hendricks","Rassie van der Dussen","David Miller","Heinrich Klaasen","Marco Jansen","Keshav Maharaj","Kagiso Rabada","Anrich Nortje"],
  Pakistan: ["Babar Azam","Mohammad Rizwan","Fakhar Zaman","Imam-ul-Haq","Saud Shakeel","Salman Ali Agha","Iftikhar Ahmed","Shadab Khan","Shaheen Afridi","Haris Rauf","Naseem Shah"],
  "Sri Lanka": ["Pathum Nissanka","Kusal Mendis","Charith Asalanka","Sadeera Samarawickrama","Kamindu Mendis","Dunith Wellalage","Wanindu Hasaranga","Maheesh Theekshana","Asitha Fernando","Dilshan Madushanka","Matheesha Pathirana"],
  Bangladesh: ["Tanzid Hasan","Soumya Sarkar","Najmul Hossain Shanto","Litton Das","Towhid Hridoy","Mushfiqur Rahim","Mehidy Hasan Miraz","Rishad Hossain","Taskin Ahmed","Mustafizur Rahman","Shoriful Islam"],
  "West Indies": ["Brandon King","Evin Lewis","Keacy Carty","Shai Hope","Nicholas Pooran","Shimron Hetmyer","Roston Chase","Jason Holder","Romario Shepherd","Alzarri Joseph","Gudakesh Motie"]
};
const FLAG = {India:"🇮🇳",Australia:"🇦🇺",England:"🏴","New Zealand":"🇳🇿","South Africa":"🇿🇦",Pakistan:"🇵🇰","Sri Lanka":"🇱🇰",Bangladesh:"🇧🇩","West Indies":"🌴"};

const KEY = "cricketTrackerV2";
let G = null;      // whole match state (saved to localStorage)
let U = [];        // undo stack
let ctx = null;    // audio context
let R = [];        // redo stack
let soundOn = true, voiceOn = true, hindiOn = false, cstyle = 0;

const $ = id => document.getElementById(id);
const fmt = b => Math.floor(b / 6) + "." + (b % 6);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- screens ---------- */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.add("hidden"));
  $(id).classList.remove("hidden");
  window.scrollTo(0, 0);
}
function goHome() { stopSpeech(); refreshHome(); showScreen("homeScreen"); }
const showCreateMatch = () => showScreen("createScreen");
const showAbout = () => showScreen("aboutScreen");

/* ---------- storage ---------- */
function loadSaved() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.G && !s.G.done && s.G.bat ? s : null;
  } catch (e) { return null; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ G, U: U.slice(-30) })); } catch (e) {}
}
function refreshHome() { $("resumeBtn").classList.toggle("hidden", !loadSaved()); }
function resumeMatch() {
  const s = loadSaved();
  if (!s) return;
  G = s.G; U = s.U || []; R = [];
  Object.assign(P, G.custom || {}); G.ov = G.ov || []; G.shots = G.shots || [];
  showScreen("scoreScreen");
  render();
  if (G.brk) showBreak();
}

/* ---------- speech & sound ---------- */
function stopSpeech() { if ("speechSynthesis" in window) speechSynthesis.cancel(); }
function speak(text, lang, ex) {
  if (!text || !voiceOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const m = new SpeechSynthesisUtterance(text);
  m.lang = lang || "en-IN"; m.rate = ex ? 1.05 : 0.92; m.pitch = ex ? 1.2 : 1;
  const v = speechSynthesis.getVoices();
  m.voice = v.find(x => x.lang === m.lang) || v.find(x => /india/i.test(x.name)) || v.find(x => x.lang && x.lang.startsWith("en")) || null;
  setTimeout(() => { try { speechSynthesis.resume(); speechSynthesis.speak(m); } catch (e) {} }, 80);
}
function unlockAudio() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!ctx) ctx = new C();
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) {}
}
const SOUNDS = { click:[520,700,.08,"square"], four:[500,950,.45,"triangle"], six:[420,1250,.7,"sawtooth"],
  wicket:[250,70,.5,"square"], toss:[450,1000,.4,"sine"], over:[440,880,.55,"triangle"] };
function playSound(type) {
  try {
    unlockAudio();
    const s = SOUNDS[type];
    if (!soundOn || !ctx || !s) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = s[3];
    o.frequency.setValueAtTime(s[0], t);
    o.frequency.exponentialRampToValueAtTime(s[1], t + s[2]);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + s[2]);
    o.start(t); o.stop(t + s[2] + 0.02);
  } catch (e) {}
}
document.addEventListener("click", unlockAudio, { once: true });

function say(text, sound, hi) {
  if (sound) playSound(sound);
  const out = hindiOn && hi ? hi : text;
  const ev = $("event"); ev.innerText = out; ev.classList.remove("evIn"); void ev.offsetWidth; ev.classList.add("evIn");
  if (G) { G.log = G.log || []; G.log.unshift(out); if (G.log.length > 60) G.log.length = 60; }
  speak(out, hindiOn ? "hi-IN" : "en-IN", sound === "four" || sound === "six" || sound === "wicket");
}
function popup(text) {
  const p = $("scorePopup");
  p.className = ""; void p.offsetWidth;
  p.innerText = text; p.className = "score-popup";
  p.style.color = /FOUR/.test(text) ? "#60a5fa" : /SIX/.test(text) ? "#ffd54a" : "#ff5c5c";
}

/* ---------- modal (generic chooser) ---------- */
function choose(title, opts, cb, noCancel) {
  $("mTitle").innerText = title;
  const box = $("mBtns"); box.innerHTML = "";
  const close = () => $("modal").classList.add("hidden");
  opts.forEach(o => {
    const b = document.createElement("button");
    b.textContent = o.t;
    b.onclick = () => { close(); cb(o.v); };
    box.appendChild(b);
  });
  if (!noCancel) {
    const c = document.createElement("button");
    c.textContent = "Cancel"; c.className = "back-btn"; c.onclick = close;
    box.appendChild(c);
  }
  $("modal").classList.remove("hidden");
}

/* ---------- create match / toss ---------- */
function initCreate() {
  ["teamA", "teamB"].forEach((id, i) => {
    const s = $(id);
    s.innerHTML = `<option value="">Select Team ${i ? "B" : "A"}</option>` +
      Object.keys(P).map(t => `<option value="${t}">${FLAG[t]} ${t}</option>`).join("");
  });
}

function startToss() {
  let a = $("teamA").value, b = $("teamB").value;
  const cu = {};
  ["A", "B"].forEach(side => {
    const nm = $("customName" + side).value.trim();
    if (!nm) return;
    const l = $("customPlayers" + side).value.split("\n").map(x => x.trim()).filter(Boolean);
    while (l.length < 11) l.push(`${nm} Player ${l.length + 1}`);
    cu[nm] = l.slice(0, 11);
    if (side === "A") a = nm; else b = nm;
  });
  let o = Number($("totalOvers").value);
  if (!a || !b) return alert("Please select both teams.");
  if (a === b) return alert("Please select two different teams.");
  o = Math.max(1, Math.min(50, o || 5));
  Object.assign(P, cu);
  G = { teamA: a, teamB: b, overs: o, maxBalls: o * 6, quota: Math.ceil(o / 5), target: 0, done: false, brk: false, i1: null, custom: cu, fullOvers: o, r1: 100 };
  U = [];
  $("tossTeams").innerText = `${a} vs ${b}`;
  $("teamAButton").innerText = `🏆 ${a}`;
  $("teamBButton").innerText = `🏆 ${b}`;
  showScreen("tossScreen");
  playSound("toss");
}

function tossWon(side) {
  G.tossWinner = side === "A" ? G.teamA : G.teamB;
  $("tossWinnerText").innerText = `${G.tossWinner} won the toss!`;
  showScreen("decisionScreen");
  say(`${G.tossWinner} have won the toss. What will they choose?`, "toss");
}
const other = t => (t === G.teamA ? G.teamB : G.teamA);
const chooseBatting = () => begin(G.tossWinner, other(G.tossWinner));
const chooseBowling = () => begin(other(G.tossWinner), G.tossWinner);

function begin(bat, bowl) {
  newInnings(bat, bowl, 1);
  showScreen("scoreScreen");
  render();
  say(`${bat} start the first innings. ${G.striker} and ${G.non} are at the crease.`);
  save();
}

/* ---------- innings ---------- */
function newInnings(bat, bowl, n) {
  const bt = {}, bw = {};
  P[bat].forEach(p => bt[p] = { r: 0, b: 0, f: 0, s: 0, out: "", in: false });
  P[bowl].forEach(p => bw[p] = { b: 0, r: 0, w: 0, m: 0 });
  Object.assign(G, {
    inning: n, bat, bowl, score: 0, wkts: 0, balls: 0,
    striker: P[bat][0], non: P[bat][1], bowler: P[bowl].slice(-5)[0],
    next: 2, bi: 0, bt, bw, ex: { wd: 0, nb: 0, b: 0, lb: 0 },
    ov: [], shots: [], ppRuns: 0, fow: [], hist: [], free: false, part: 0, overRuns: 0, overWk: 0, overTotal: 0
  });
  bt[G.striker].in = bt[G.non].in = true;
  U = []; R = [];
}

/* ---------- undo ---------- */
function pushU() { R = []; U.push(JSON.stringify(G)); if (U.length > 60) U.shift(); }
function undo() {
  if (!U.length || !G || G.done || G.brk) return;
  R.push(JSON.stringify(G)); G = JSON.parse(U.pop());
  render(); save();
  $("event").innerText = "Last ball undone.";
}
function redo() {
  if (!R.length || !G || G.done || G.brk) return;
  U.push(JSON.stringify(G)); G = JSON.parse(R.pop());
  render(); save();
  $("event").innerText = "Ball redone.";
}

/* ---------- scoring input ---------- */
function addRuns(n) {
  if (!G || G.done || G.brk) return;
  if (G.wheel && n > 0) return choose("Shot direction?", ZONES.map((t, i) => ({ t, v: i })), z => deliver({ n, z }));
  deliver({ n });
}

function addExtra(kind) {
  const name = { wd: "Wide", nb: "No Ball", b: "Byes", lb: "Leg Byes" }[kind];
  const isWN = kind === "wd" || kind === "nb";
  const list = kind === "wd" ? [0,1,2,3,4] : kind === "nb" ? [0,1,2,3,4,6] : [1,2,3,4];
  choose(isWN ? `${name} — extra runs on top of +1?` : `${name} — how many runs?`,
    list.map(n => ({ t: isWN ? (n ? "+" + n : "Only +1") : String(n), v: n })),
    n => deliver({ ex: kind, n }));
}

function addWicket() {
  if (!G || G.done || G.brk) return;
  const types = G.free ? ["Run Out"] : ["Bowled", "Caught", "LBW", "Stumped", "Run Out"];
  choose(G.free ? "FREE HIT — only Run Out possible" : "How was the batter out?",
    types.map(t => ({ t, v: t })),
    type => {
      const fin = (who, f) => deliver({ n: 0, out: { type, who, f } });
      const fld = who => (type === "Bowled" || type === "LBW") ? fin(who)
        : choose(type === "Caught" ? "Caught by?" : type === "Stumped" ? "Wicketkeeper?" : "Fielder (run out)?",
            P[G.bowl].map(p => ({ t: p, v: p })), f => fin(who, f));
      if (type !== "Run Out") return fld(G.striker);
      choose("Who is run out?", [G.striker, G.non].map(p => ({ t: p, v: p })), fld);
    });
}

/* ---------- core: one delivery ---------- */
function deliver(o) {
  if (!G || G.done || G.brk) return;
  pushU();
  if (o.z !== undefined) G.shots.push({ z: o.z, n: o.n });
  ballAnim();

  const n = o.n || 0, ex = o.ex || null;
  const B = G.bt[G.striker], W = G.bw[G.bowler];
  const legal = ex !== "wd" && ex !== "nb";
  const bowlerName = G.bowler, strikerName = G.striker;
  let tot = n, chg = n, lab = n === 0 ? "•" : String(n), text = "", sound = "click";

  if (ex === "wd") {
    tot = chg = 1 + n; G.ex.wd += tot; lab = "Wd" + (n ? "+" + n : "");
    text = `Wide! ${bowlerName} strays down the leg side. ${tot} run${tot > 1 ? "s" : ""} added.`;
  } else if (ex === "nb") {
    tot = chg = 1 + n; G.ex.nb++; B.r += n; B.b++;
    if (n === 4) B.f++; if (n === 6) B.s++;
    lab = "Nb" + (n ? "+" + n : "");
    text = `No ball! ${bowlerName} oversteps. It's a FREE HIT next!`;
  } else if (ex) {
    chg = 0; G.ex[ex] += n; B.b++; lab = n + ex;
    text = `${n} ${ex === "b" ? "bye" : "leg bye"}${n > 1 ? "s" : ""}. The ball beats everyone.`;
  } else {
    B.r += n; B.b++;
    if (n === 4) B.f++; if (n === 6) B.s++;
    text = n === 0 ? pick([`${bowlerName} beats the bat. Dot ball.`, `Good delivery from ${bowlerName}. No run.`, `${strikerName} can't find the gap. Dot ball.`])
      : n === 4 ? pick([`FOUR! ${strikerName} finds the boundary! What a shot!`, `That's four! ${strikerName} times it brilliantly!`])
      : n === 6 ? pick([`SIX! ${strikerName} has launched that into the stands!`, `Massive six! ${strikerName} sends it out of the park!`])
      : `${strikerName} takes ${n} run${n > 1 ? "s" : ""}.`;
  }
  if ((!ex || ex === "nb") && n === 4) { sound = "four"; popup("FOUR! 🏏"); flash("four"); }
  if ((!ex || ex === "nb") && n === 6) { sound = "six"; popup("SIX! 🚀"); confetti(); flash("six"); }

  G.score += tot; W.r += chg; G.overRuns += chg; G.overTotal += tot; G.part += tot;

  if (G.balls < ppOvers() * 6) G.ppRuns = (G.ppRuns || 0) + tot;
  let hi = ex === "wd" ? "वाइड बॉल! एक रन अतिरिक्त।" : ex === "nb" ? "नो बॉल! अगली गेंद फ्री हिट!" : ex ? `${n} रन अतिरिक्त।`
    : n === 4 ? `चौका! ${strikerName} ने शानदार शॉट खेला!` : n === 6 ? `छक्का! ${strikerName} ने गेंद स्टेडियम के बाहर भेज दी!`
    : n === 0 ? "डॉट बॉल।" : `${n} रन।`;
  if (o.z !== undefined && (!ex || ex === "nb") && n > 0) {
    const sh = shotText(n, o.z, strikerName), nbp = ex === "nb" ? "No ball! " : "", nbs = ex === "nb" ? " Free hit next!" : "";
    text = nbp + sh.en + nbs;
    hi = (ex === "nb" ? "नो बॉल! " : "") + sh.hi + (ex === "nb" ? " अगली गेंद फ्री हिट!" : "");
  }
  const br = (!ex || ex === "nb") ? n : 0, streak = G.dots || 0;
  G.dots = (!ex && n === 0 && !o.out) ? streak + 1 : (legal ? 0 : streak);
  const kind = ex === "wd" ? "wide" : ex === "nb" ? "nb" : ex ? "bye" : n === 4 ? "four" : n === 6 ? "six" : n === 0 ? "dot" : "run";
  if (!(ex === "nb" && o.z !== undefined && n > 0)) text = cm(kind, { s: strikerName, b: bowlerName, n, z: o.z !== undefined ? ZONES[o.z] : null }, text);
  if (kind === "dot" && G.dots >= 3) text += " " + cx("dots");
  if ((kind === "four" || kind === "six") && streak >= 3) text += " " + cx("brk");
  if ((kind === "four" || kind === "six") && G.free) text += " " + cx("fh");
  if (br && Math.floor(B.r / 50) > Math.floor((B.r - br) / 50)) { text += " " + cx(B.r >= 100 ? "100" : "50", { s: strikerName, r: B.r, b: B.b }); confetti(); }
  const wasFree = G.free;
  if (ex === "nb") G.free = true; else if (legal) G.free = false;
  if (legal) { G.balls++; W.b++; }
  if (n % 2 === 1) [G.striker, G.non] = [G.non, G.striker];

  if (o.out) {
    const { type, who } = o.out;
    G.wkts++; G.overWk++;
    const f = o.out.f;
    G.bt[who].out = type === "Run Out" ? `run out${f ? " (" + f + ")" : ""}` : type === "Caught" ? `c ${f} b ${bowlerName}` : type === "Stumped" ? `st ${f} b ${bowlerName}` : `${type.toLowerCase()} b ${bowlerName}`;
    if (type !== "Run Out") W.w++;
    G.fow.push(`${G.score}/${G.wkts} (${who}, ${fmt(G.balls)} ov)`);
    G.part = 0; lab = "W"; sound = "wicket"; popup("WICKET! ☝️"); flash("wkt");
    hi = `विकेट! ${who} आउट हो गए!`;
    { const r0 = G.bt[who].r, b0 = G.bt[who].b;
      text = cm("w" + type.replace(" ", "").toLowerCase(), { w: who, b: bowlerName, f: o.out.f, x: r0 === 0 ? "zero" : `${r0} (${b0})` }, text) + (G.wkts >= (G.maxW || 10) ? " That's the last wicket!" : ""); }
    if (G.wkts < (G.maxW || 10) && G.next < P[G.bat].length) {
      const nb = P[G.bat][G.next++];
      G.bt[nb].in = true;
      if (G.striker === who) G.striker = nb; else G.non = nb;
      text += ` ${nb} comes in.`;
    }
  }
  G.hist.push(lab);
  if (ex === "nb") text += "";

  // end conditions
  if (G.inning === 2 && G.score >= G.target) { say(text, sound, hi); return finish(); }
  if (G.wkts >= (G.maxW || 10) || G.balls >= G.maxBalls) { say(text, sound, hi); return endInnings(); }
  if (legal && G.balls % 6 === 0) { text += " " + endOver(); hi += ` ओवर पूरा। ${G.score} रन, ${G.wkts} विकेट।`; }
  say(text, sound, hi);
  render(); save();
}

/* ---------- over complete ---------- */
function endOver() {
  const W = G.bw[G.bowler];
  const maiden = G.overRuns === 0;
  if (maiden) W.m++;
  const overNo = Math.floor(G.balls / 6);
  const summary = overLine(overNo, G.overTotal, G.overWk, maiden);
  G.ov.push(G.overTotal);
  G.overRuns = 0; G.overTotal = 0; G.overWk = 0;
  [G.striker, G.non] = [G.non, G.striker];

  // next bowler: rotate through last 5 players, respecting quota
  const list = P[G.bowl].slice(-5);
  for (let i = 1; i <= list.length; i++) {
    const idx = (G.bi + i) % list.length, c = list[idx];
    if (c !== G.bowler && G.bw[c].b / 6 < G.quota) { G.bi = idx; G.bowler = c; break; }
  }
  playSound("over");
  return summary;
}

/* ---------- innings break & result ---------- */
function endInnings() {
  if (G.done) return;
  if (G.inning === 1) {
    G.i1 = snap();
    G.target = G.score + 1;
    G.brk = true;
    render(); save();
    say(`First innings complete! ${G.bat} scored ${G.score} for ${G.wkts} in ${fmt(G.balls)} overs. ${G.bowl} need ${G.target} to win.`, "over");
    showBreak();
  } else finish();
}

function showBreak() {
  choose(`${G.i1.team}: ${G.i1.score}/${G.i1.wkts} (${fmt(G.i1.balls)} ov)\n${G.bowl} need ${G.target} to win`,
    [{ t: "▶ Start 2nd Innings", v: 1 }], startSecond, true);
}

function startSecond() {
  const a = G.bat, b = G.bowl;
  newInnings(b, a, 2);
  G.brk = false;
  G.r2 = Rn(G.maxBalls / 6, 0);
  if (!G.so && G.r1 && Math.abs(G.r1 - G.r2) > 0.01) { G.target = Math.floor(G.i1.score * G.r2 / G.r1) + 1; G.dls = true; }
  render();
  say(`Second innings begins! ${G.bat} need ${G.target} runs. ${G.striker} and ${G.non} are opening.`, "click");
  save();
}

function finish() {
  G.done = true; G.brk = false; G.i2 = snap();
  const t = G.target, sc = G.score;
  if (sc === t - 1 && !G.so) {
    G.done = false; G.brk = true; G.main = [G.i1, G.i2];
    return choose("🤝 Match tied!", [{ t: "⚡ Super Over", v: 1 }, { t: "Call it a tie", v: 0 }],
      v => { if (v) startSuper(); else { G.so = true; G.main = null; finish(); } }, true);
  }
  let w, d;
  if (sc >= t) { w = `🏆 ${G.bat} WON!`; d = `by <b>${(G.maxW || 10) - G.wkts} wickets</b> (${G.maxBalls - G.balls} balls left)`; }
  else if (sc === t - 1) { w = "🤝 MATCH TIED"; d = "Both teams scored the same."; }
  else { w = `🏆 ${G.bowl} WON!`; d = `by <b>${t - 1 - sc} runs</b>`; }
  if (G.dls) d += ` <small>(approx. DLS, target ${t})</small>`;
  if (G.main) d = "⚡ Super Over<br>" + d;
  $("winner").innerHTML = w;
  $("resultDetails").innerHTML = `${d}<br><br>${G.i1.team}: <b>${G.i1.score}/${G.i1.wkts}</b> (${fmt(G.i1.balls)} ov)<br>${G.bat}: <b>${sc}/${G.wkts}</b> (${fmt(G.balls)} ov)`;
  const ml = momList();
  G.mom = ml[0] || "";
  $("momSelect").innerHTML = ml.map(p => `<option>${p}</option>`).join("");
  $("momSelect").onchange = e => { G.mom = e.target.value; };
  $("resultCards").innerHTML = (G.main || []).map(x => cardHTML(x)).join("") + cardHTML(G.i1) + cardHTML(G.i2);
  saveHistory(w.replace(/<[^>]+>/g, ""), d.replace(/<[^>]+>/g, ""), sc >= t ? G.bat : sc === t - 1 ? "" : G.bowl);
  confetti();
  showScreen("resultScreen");
  speak(w.replace(/[^\w\s!]/g, "") + " " + d.replace(/<[^>]+>/g, ""));
  try { localStorage.removeItem(KEY); } catch (e) {}
}

/* ---------- reset / new match ---------- */
function resetMatch() {
  if (!G || G.brk || G.done) return;
  if (confirm("Restart this innings from zero?")) {
    newInnings(G.bat, G.bowl, G.inning);
    render(); save();
    $("event").innerText = "Innings restarted.";
  }
}
function newMatch() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  G = null; U = [];
  goHome();
}

/* ---------- render ---------- */
function fillSelect(id, list, cur, onchange) {
  const s = $(id);
  s.innerHTML = list.map(n => `<option value="${n}">${n}</option>`).join("");
  s.value = cur;
  s.onchange = () => { onchange(s.value); save(); render(); };
}

function render() {
  const t = (id, v) => { $(id).innerText = v; };
  t("inningsText", (G.so ? "⚡ Super Over • " : "") + (G.inning === 1 ? "1st Innings" : "2nd Innings"));
  t("battingTeam", G.bat);
  t("runs", G.score); t("wickets", G.wkts); bump(); t("overs", fmt(G.balls));
  t("runRate", G.balls ? (G.score * 6 / G.balls).toFixed(2) : "0.00");

  let tg = "";
  if (G.inning === 2) {
    const need = Math.max(0, G.target - G.score), left = G.maxBalls - G.balls;
    tg = `Target ${G.target} • Need ${need} from ${left} balls • RRR ${left ? (need * 6 / left).toFixed(2) : "-"}`;
  }
  t("targetText", tg);
  const pp = ppOvers();
  t("partnership", `Partnership: ${G.part} runs` + (pp ? ` • ${G.balls < pp * 6 ? "⚡ Powerplay on (overs 1-" + pp + ")" : "Powerplay: " + (G.ppRuns || 0) + " runs"}` : ""));
  $("freeHit").classList.toggle("hidden", !G.free);
  $("chart").innerHTML = chartSVG(G.ov.concat(G.overTotal > 0 ? [G.overTotal] : []));
  $("wheel").innerHTML = wheelSVG(G.shots);
  $("wheelChk").checked = !!G.wheel;
  $("commLog").innerHTML = (G.log || []).map(x => `<div>${x}</div>`).join("");
  updateBoard();

  fillSelect("striker", P[G.bat], G.striker, v => G.striker = v);
  fillSelect("nonStriker", P[G.bat], G.non, v => G.non = v);
  fillSelect("bowler", P[G.bowl], G.bowler, v => G.bowler = v);

  // batting
  $("battingTable").innerHTML = P[G.bat].filter(p => G.bt[p].in).map(p => {
    const s = G.bt[p];
    const sr = s.b ? (s.r * 100 / s.b).toFixed(1) : "0.0";
    const status = s.out ? s.out : "not out";
    return `<tr><td>${p}${p === G.striker ? " 🏏" : ""}<small>${status}</small></td><td>${s.r}</td><td>${s.b}</td><td>${s.f}</td><td>${s.s}</td><td>${sr}</td></tr>`;
  }).join("");

  // bowling
  $("bowlingTable").innerHTML = P[G.bowl].filter(p => G.bw[p].b > 0 || p === G.bowler).map(p => {
    const w = G.bw[p];
    const eco = w.b ? (w.r * 6 / w.b).toFixed(2) : "0.00";
    return `<tr><td>${p}${p === G.bowler ? " 🎯" : ""}</td><td>${fmt(w.b)}</td><td>${w.m}</td><td>${w.r}</td><td>${w.w}</td><td>${eco}</td></tr>`;
  }).join("");

  const e = G.ex, et = e.wd + e.nb + e.b + e.lb + (e.pen || 0);
  t("extrasLine", `Extras: ${et} (wd ${e.wd}, nb ${e.nb}, b ${e.b}, lb ${e.lb}, pen ${e.pen || 0})`);
  t("fowLine", "Fall of wickets: " + (G.fow.length ? G.fow.join(" • ") : "—"));

  // ball history
  $("ballHistory").innerHTML = G.hist.length
    ? G.hist.map(b => {
        const c = b === "W" ? "ball-wicket" : (b === "4" || b === "6") ? "ball-boundary" : /^(Wd|Nb|\d+(b|lb))/.test(b) ? "ball-extra" : "ball-normal";
        return `<span class="ball-item ${c}">${b}</span>`;
      }).join("")
    : "No balls yet";
}

/* ---------- init ---------- */
initCreate();
refreshHome();
window.addEventListener("beforeunload", stopSpeech);

/* =========================================================
   EXTRA FEATURES (v3)
   ========================================================= */

/* toggles: sound / voice / theme */
function toggle(k) {
  if (k === "sound") soundOn = !soundOn;
  if (k === "voice") { voiceOn = !voiceOn; if (!voiceOn) stopSpeech(); }
  if (k === "theme") document.body.classList.toggle("light");
  if (k === "lang") hindiOn = !hindiOn;
  if (k === "style") { cstyle = (cstyle + 1) % 3; say("Commentary style: " + ["Josh 🔥", "Analyst 🧠", "Classic 📻"][cstyle]); }
  try { localStorage.setItem("ctPrefs", JSON.stringify({ soundOn, voiceOn, hindiOn, cstyle, light: document.body.classList.contains("light") })); } catch (e) {}
  $("tgSound").innerText = soundOn ? "🔊" : "🔇";
  $("tgVoice").innerText = voiceOn ? "🗣️" : "🤐";
  $("tgLang").innerText = hindiOn ? "हि" : "EN";
  $("tgStyle").innerText = ["🔥", "🧠", "📻"][cstyle];
}
try {
  const pr = JSON.parse(localStorage.getItem("ctPrefs") || "{}");
  if (pr.soundOn === false) soundOn = false;
  if (pr.voiceOn === false) voiceOn = false;
  if (pr.light) document.body.classList.add("light");
  if (pr.hindiOn) hindiOn = true;
  if (pr.cstyle) cstyle = pr.cstyle;
} catch (e) {}
toggle("init");

/* confetti */
function confetti() {
  for (let i = 0; i < 60; i++) {
    const d = document.createElement("i");
    d.className = "confetti";
    d.style.cssText = `left:${Math.random() * 100}vw;background:hsl(${Math.random() * 360},90%,60%);animation-delay:${Math.random() * .5}s`;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2800);
  }
}

/* innings snapshot + charts */
function snap() {
  return { team: G.bat, bowl: G.bowl, score: G.score, wkts: G.wkts, balls: G.balls, bt: G.bt, bw: G.bw, ex: G.ex, fow: G.fow, shots: G.shots,
    ov: G.ov.concat(G.overTotal > 0 ? [G.overTotal] : []) };
}
function chartSVG(l) {
  if (!l || !l.length) return "<p class='muted'>No overs yet</p>";
  const W = 320, H = 130, bw = W / Math.max(l.length, 6), m = Math.max(...l, 6), tot = l.reduce((a, b) => a + b, 0) || 1;
  let cum = 0;
  const bars = l.map((r, i) => {
    const h = (r / m) * (H - 30);
    return `<rect x="${i * bw + 3}" y="${H - 12 - h}" width="${bw - 6}" height="${h}" fill="#3b82f6"/>` +
      `<text x="${i * bw + bw / 2}" y="${H - 1}" font-size="9" fill="#8fa3bd" text-anchor="middle">${i + 1}</text>` +
      `<text x="${i * bw + bw / 2}" y="${H - 15 - h}" font-size="9" fill="currentColor" text-anchor="middle">${r}</text>`;
  }).join("");
  const pts = l.map((r, i) => { cum += r; return `${i * bw + bw / 2},${H - 12 - (cum / tot) * (H - 30)}`; }).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${bars}<polyline points="${pts}" fill="none" stroke="#ffd54a" stroke-width="2"/></svg>` +
    `<p class="muted">Blue bars = runs per over • Yellow line = progression</p>`;
}

/* full scorecard (result screen) */
function cardHTML(i) {
  const th = (a) => `<thead><tr><th>${a}</th><th>${a === "Batsman" ? "R" : "O"}</th><th>${a === "Batsman" ? "B" : "M"}</th><th>${a === "Batsman" ? "4s" : "R"}</th><th>${a === "Batsman" ? "6s" : "W"}</th><th>${a === "Batsman" ? "SR" : "Eco"}</th></tr></thead>`;
  const rows = P[i.team].filter(p => i.bt[p].in).map(p => {
    const s = i.bt[p];
    return `<tr><td>${p}<small>${s.out || "not out"}</small></td><td>${s.r}</td><td>${s.b}</td><td>${s.f}</td><td>${s.s}</td><td>${s.b ? (s.r * 100 / s.b).toFixed(1) : "0.0"}</td></tr>`;
  }).join("");
  const bw = P[i.bowl].filter(p => i.bw[p].b > 0).map(p => {
    const w = i.bw[p];
    return `<tr><td>${p}</td><td>${fmt(w.b)}</td><td>${w.m}</td><td>${w.r}</td><td>${w.w}</td><td>${(w.r * 6 / w.b).toFixed(2)}</td></tr>`;
  }).join("");
  const e = i.ex;
  return `<h3>${i.team} ${i.score}/${i.wkts} (${fmt(i.balls)} ov)</h3>` +
    `<div class="table-container"><table>${th("Batsman")}<tbody>${rows}</tbody></table></div>` +
    `<p class="muted">Extras ${e.wd + e.nb + e.b + e.lb + (e.pen || 0)} (pen ${e.pen || 0}, wd ${e.wd}, nb ${e.nb}, b ${e.b}, lb ${e.lb}) • FOW: ${i.fow.join(" • ") || "—"}</p>` +
    `<div class="table-container"><table>${th("Bowler")}<tbody>${bw}</tbody></table></div>${chartSVG(i.ov)}${i.shots && i.shots.length ? wheelSVG(i.shots) : ""}`;
}

/* man of the match */
function momList() {
  const pts = {};
  [G.i1, G.i2].concat(G.main || []).forEach(i => {
    for (const p in i.bt) if (i.bt[p].in) pts[p] = (pts[p] || 0) + i.bt[p].r + i.bt[p].f + i.bt[p].s * 2;
    for (const p in i.bw) pts[p] = (pts[p] || 0) + i.bw[p].w * 25;
  });
  return Object.keys(pts).sort((a, b) => pts[b] - pts[a]);
}

/* share */
function shareResult() {
  const t = `🏏 ${$("winner").innerText} ${$("resultDetails").innerText.replace(/\s+/g, " ")}` + (G.mom ? ` ⭐ Man of the Match: ${G.mom}` : "");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
}

/* match history */
function saveHistory(w, d, win) {
  try {
    const h = JSON.parse(localStorage.getItem("ctHistory") || "[]");
    h.unshift({ date: new Date().toLocaleString(), w, d, s1: `${G.i1.team} ${G.i1.score}/${G.i1.wkts}`, s2: `${G.i2.team} ${G.i2.score}/${G.i2.wkts}`, mom: G.mom, win, inn: (G.main || [G.i1, G.i2]).map(i => ({ t: i.team, s: i.score, b: i.wkts >= 10 ? G.fullOvers * 6 : i.balls })) });
    localStorage.setItem("ctHistory", JSON.stringify(h.slice(0, 30)));
  } catch (e) {}
}
function showHistory() {
  let h = [];
  try { h = JSON.parse(localStorage.getItem("ctHistory") || "[]"); } catch (e) {}
  $("historyList").innerHTML = h.length
    ? h.map(m => `<div class="hist-item"><b>${m.w}</b> ${m.d}<br>${m.s1} vs ${m.s2}<br><span class="muted">⭐ ${m.mom || "-"} • ${m.date}</span></div>`).join("")
    : "<p class='muted'>No matches played yet</p>";
  showScreen("historyScreen");
}
function clearHistory() {
  if (confirm("Delete all match history?")) { try { localStorage.removeItem("ctHistory"); } catch (e) {} showHistory(); }
}

/* =========================================================
   v4: PENALTY, RETIRED HURT, WAGON WHEEL, SUPER OVER,
       DLS (approximate), POINTS TABLE, PWA
   ========================================================= */

function penalty() {
  if (!G || G.done || G.brk) return;
  pushU();
  G.score += 5; G.part += 5; G.overTotal += 5; G.ex.pen = (G.ex.pen || 0) + 5; G.hist.push("P5");
  say(`Five penalty runs awarded to ${G.bat}!`, "click");
  if (G.inning === 2 && G.score >= G.target) return finish();
  render(); save();
}

function retire() {
  if (!G || G.done || G.brk) return;
  if (G.next >= P[G.bat].length) return alert("No batters left to come in.");
  choose("Who retires hurt?", [G.striker, G.non].map(p => ({ t: p, v: p })), who => {
    pushU();
    const nb = P[G.bat][G.next++];
    G.bt[who].out = "retired hurt"; G.bt[nb].in = true;
    if (G.striker === who) G.striker = nb; else G.non = nb;
    say(`${who} retires hurt. ${nb} comes in.`);
    render(); save();
  });
}

/* wagon wheel */
const ZONES = ["Long-off", "Cover", "Point", "Third man", "Fine leg", "Square leg", "Mid-wicket", "Long-on"];
function wheelSVG(s) {
  if (!s || !s.length) return "<p class='muted'>No shots yet — tick “Track shot direction”.</p>";
  const L = s.map(x => {
    const a = (x.z * 45 - 90) * Math.PI / 180, r = x.n === 6 ? 92 : x.n === 4 ? 80 : 35 + x.n * 8;
    return `<line x1="100" y1="100" x2="${100 + r * Math.cos(a)}" y2="${100 + r * Math.sin(a)}" stroke="${x.n === 6 ? "#ffd54a" : x.n === 4 ? "#3b82f6" : "#cbd5e1"}" stroke-width="2"/>`;
  }).join("");
  return `<svg viewBox="0 0 200 200" width="230" style="display:block;margin:auto"><circle cx="100" cy="100" r="96" fill="#1c5d2c" stroke="#fff"/><rect x="96" y="82" width="8" height="36" fill="#d9b77e"/>${L}</svg><p class="muted">Gold = six • Blue = four • Grey = other runs</p>`;
}

/* Super Over */
function startSuper() {
  const a = G.bat, b = G.bowl;
  Object.assign(G, { so: true, maxW: 2, maxBalls: 6, quota: 1, done: false });
  newInnings(a, b, 1);
  G.brk = false; G.target = 0;
  showScreen("scoreScreen"); render();
  say(`Super Over! ${a} bat first. One over, two wickets.`, "toss");
  save();
}

/* DLS-style resource calculator.
   NOTE: approximate model, NOT the official ICC DLS tables. */
const Rf = (u, w) => (1 - Math.exp(-0.1 * u)) * Math.pow((10 - w) / 10, 0.6);
const Rn = (u, w) => 100 * Rf(u, w) / Rf(G.fullOvers || G.overs, 0);

function reduceOvers() {
  if (!G || G.done || G.brk || G.so) return;
  const cur = G.maxBalls / 6;
  const n = Number(prompt(`Rain interruption! New TOTAL overs for this innings?\n(currently ${cur}, must be more than ${Math.floor(G.balls / 6)})`));
  if (!n || n >= cur || n * 6 <= G.balls) return alert("Enter a valid reduced number of overs.");
  pushU();
  const w = G.wkts, u0 = (G.maxBalls - G.balls) / 6, u1 = n - G.balls / 6;
  const prior = G.inning === 1 ? G.r1 : G.r2;
  const res = prior - Rn(u0, w) + Rn(u1, w);
  G.maxBalls = n * 6; G.quota = Math.ceil(n / 5); G.dls = true;
  let msg = `Rain! Innings reduced to ${n} overs.`;
  if (G.inning === 1) G.r1 = res;
  else {
    G.r2 = res;
    G.target = Math.floor(G.i1.score * G.r2 / G.r1) + 1;
    msg += ` Revised target: ${G.target} (resources ${G.r2.toFixed(1)}% vs ${G.r1.toFixed(1)}%).`;
    if (G.score >= G.target) { say(msg); return finish(); }
  }
  say(msg); render(); save();
}

/* Points table (built from saved match history) */
function showTable() {
  let h = [];
  try { h = JSON.parse(localStorage.getItem("ctHistory") || "[]"); } catch (e) {}
  const T = {}, g = t => (T[t] = T[t] || { t, P: 0, W: 0, L: 0, T: 0, rf: 0, bf: 0, ra: 0, ba: 0 });
  h.filter(m => m.inn && m.inn.length === 2).forEach(m => {
    const [a, b] = m.inn;
    [[a, b], [b, a]].forEach(([x, y]) => {
      const r = g(x.t);
      r.P++; r.rf += x.s; r.bf += x.b; r.ra += y.s; r.ba += y.b;
      if (!m.win) r.T++; else if (m.win === x.t) r.W++; else r.L++;
    });
  });
  const rows = Object.values(T).map(r => ({ ...r, pts: r.W * 2 + r.T, nrr: (r.bf ? r.rf * 6 / r.bf : 0) - (r.ba ? r.ra * 6 / r.ba : 0) }))
    .sort((x, y) => y.pts - x.pts || y.nrr - x.nrr);
  $("historyList").innerHTML = rows.length
    ? `<h2>🏆 Points Table</h2><div class="table-container"><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th><th>NRR</th></tr></thead><tbody>` +
      rows.map(r => `<tr><td>${r.t}</td><td>${r.P}</td><td>${r.W}</td><td>${r.L}</td><td>${r.T}</td><td>${r.pts}</td><td>${r.nrr.toFixed(3)}</td></tr>`).join("") + `</tbody></table></div><p class="muted">Win = 2 pts, tie = 1 pt. Uses matches played from now on.</p>`
    : "<p class='muted'>Play some matches first (matches saved before this update are not counted).</p>";
  showScreen("historyScreen");
}

/* PWA */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

/* =========================================================
   v5: POWERPLAY, DECLARE, DISPLAY MODE, SCORECARD IMAGE
   ========================================================= */

function ppOvers() {
  if (!G || G.so) return 0;
  const o = G.fullOvers || G.overs;
  return o >= 50 ? 10 : o >= 20 ? 6 : Math.max(1, Math.floor(o / 3));
}

function declare() {
  if (!G || G.done || G.brk) return;
  if (confirm("Declare / close this innings now?")) endInnings();
}

function toggleBoard() {
  const b = $("board");
  b.classList.toggle("hidden");
  if (!b.classList.contains("hidden")) {
    updateBoard();
    try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); } catch (e) {}
  } else {
    try { document.fullscreenElement && document.exitFullscreen(); } catch (e) {}
  }
}
function updateBoard() {
  const b = $("board");
  if (!G || !G.bat || b.classList.contains("hidden")) return;
  const need = G.inning === 2 ? `Need ${Math.max(0, G.target - G.score)} from ${G.maxBalls - G.balls} balls` : "";
  $("boardTxt").innerHTML = `<h2>${G.bat}</h2><div class="big">${G.score}/${G.wkts}</div><p>Overs ${fmt(G.balls)} / ${G.maxBalls / 6}</p><p>${need}</p><p>🏏 ${G.striker} • 🎯 ${G.bowler}</p><small style="color:#666">tap to close</small>`;
}

function downloadImage() {
  const inn = (G.main || []).concat([G.i1, G.i2]);
  const L = [[$("winner").innerText + " " + $("resultDetails").innerText.replace(/\s+/g, " "), "b"]];
  inn.forEach(i => {
    L.push([`${i.team}  ${i.score}/${i.wkts}  (${fmt(i.balls)} ov)`, "h"]);
    P[i.team].filter(p => i.bt[p].in).forEach(p => { const s = i.bt[p]; L.push([`${p}  ${s.r} (${s.b})  4s:${s.f}  6s:${s.s}  ${s.out || "not out"}`, ""]); });
    P[i.bowl].filter(p => i.bw[p].b > 0).forEach(p => { const w = i.bw[p]; L.push([`${p}  ${fmt(w.b)}-${w.m}-${w.r}-${w.w}`, "g"]); });
  });
  if (G.mom) L.push(["Man of the Match: " + G.mom, "b"]);
  const c = document.createElement("canvas");
  c.width = 900; c.height = 60 + L.length * 30;
  const x = c.getContext("2d");
  x.fillStyle = "#07111f"; x.fillRect(0, 0, c.width, c.height);
  L.forEach(([t, k], i) => {
    x.fillStyle = k === "h" ? "#ffd54a" : k === "g" ? "#9ec5ff" : "#fff";
    x.font = (k === "h" || k === "b" ? "bold " : "") + "20px Arial";
    x.fillText(t, 20, 40 + i * 30, 860);
  });
  const a = document.createElement("a");
  a.download = "scorecard.png"; a.href = c.toDataURL("image/png"); a.click();
}

/* shot-direction based commentary (used when wagon wheel tracking is ON) */
const ZH = ["लॉन्ग-ऑफ", "कवर", "पॉइंट", "थर्ड मैन", "फाइन लेग", "स्क्वेयर लेग", "मिड-विकेट", "लॉन्ग-ऑन"];
function shotText(n, z, who) {
  const zn = ZONES[z], zh = ZH[z];
  if (n === 6) return {
    en: pick([`SIX! ${who} launches it over ${zn}!`, `Huge six! ${who} smashes it high over ${zn}!`, `That's gone all the way! ${who} clears ${zn} for six!`]),
    hi: pick([`छक्का! ${who} ने ${zh} के ऊपर से गेंद बाहर भेज दी!`, `क्या छक्का! ${who} ने ${zh} की तरफ गेंद उड़ा दी!`])
  };
  if (n === 4) return {
    en: pick([`FOUR! ${who} finds the gap at ${zn}!`, `Cracking shot! ${who} pierces ${zn} for four!`, `Beautifully timed towards ${zn}. That's four!`]),
    hi: pick([`चौका! ${who} ने ${zh} की तरफ शानदार शॉट खेला!`, `क्या टाइमिंग! ${zh} की तरफ चौका!`])
  };
  return {
    en: `${who} works it towards ${zn} for ${n} run${n > 1 ? "s" : ""}.`,
    hi: `${who} ने ${zh} की तरफ खेलकर ${n} रन लिए।`
  };
}

/* =========================================================
   v6: ANIMATION HELPERS + COMMENTARY STYLES
   (original Hinglish lines, inspired by the Indian commentary
    box — not quotes from any real commentator)
   ========================================================= */
let _ls = null;
function bump() {
  if (_ls !== null && _ls !== G.score) { const r = $("runs"); r.classList.remove("pop"); void r.offsetWidth; r.classList.add("pop"); }
  _ls = G.score;
}
function ballAnim() { const b = $("ballDot"); b.classList.remove("fly"); void b.offsetWidth; b.classList.add("fly"); }
function flash(t) {
  const f = $("fx"); f.className = ""; void f.offsetWidth; f.className = "fx-" + t;
  if (t === "wkt") { const c = document.querySelector(".score-card"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); }
  try { navigator.vibrate && navigator.vibrate(t === "wkt" ? [80, 40, 80] : t === "six" ? 120 : 60); } catch (e) {}
}

const DELV = {
  hype: ["Full length, off stump ke bahar —", "Short gend, seedhi body par —", "Yorker length par —", "Slower ball, hawa mein —", "Leg stump par seedhi —", "Good length, thoda sa moov —"],
  analyst: ["Full and wide outside off —", "Short of a length, into the body —", "Back of a length, hitting the deck —", "A slower one, held back —", "Fuller on the pads —", "Good length, a hint of seam —"],
  classic: ["Poori lambai ki gend, off stump ke bahar —", "Chhoti gend, sharir ki taraf —", "Yorker lambai par —", "Dheemi gend, hawa mein —", "Leg stump par seedhi gend —", "Sahi lambai, thodi si gati —"]
};
const PRE = ["four", "six", "dot", "run", "wbowled", "wlbw"];
const COMM = {
  hype: {
    four: ["{s} ne {z} ki taraf thok di — chauka!", "Kya timing! Gend ne seema ka raasta pakda — chauka!", "Bat ka beech, gend seemarekha ke paar. Chauka!", "Gap mila aur {s} ne use dhoondh liya — FOUR!"],
    six: ["Uda di! {s} ne {z} ke upar se stand mein bhej di — chhakka!", "Gaya gaya gaya — chhakka! {s} ne poori taakat laga di!", "Seedha aasmaan mein, seedha stand mein! SIX!", "Kya hit hai! Gend park ke bahar, public jhoom uthi!"],
    dot: ["{s} ne rok liya, koi run nahi.", "Beat ho gaye! {b} ki gend ne {s} ko pareshaan kar diya.", "Dot ball. {b} ki line bilkul tight hai.", "{s} ne chhod di, seedhi keeper ke dastaano mein."],
    run: ["{s} ne {z} mein khel kar {n} run liye.", "Gend dhakel di, {n} run bhaag kar!", "Smart cricket, {n} run, strike rotate!", "Gap mein khela aur {n} run aaram se."],
    wide: ["Wide! {b} line se bhatak gaye, ek extra run.", "Leg side ke bahar, wide! {b} ko sudharna hoga."],
    nb: ["No ball! {b} ne line cross kar di — free hit aa rahi hai!", "Over step! No ball, aur agli gend free hit!"],
    bye: ["Bye! Keeper ke haath se nikal gayi, run mil gaye.", "Gend balle se nahi lagi, bye ke run!"],
    wbowled: ["Bowled! Stumps bikhar gaye! {w} {x} par out, {b} ka kamaal!", "Clean bowled! {w} ko samajh hi nahi aaya!"],
    wcaught: ["Uthi hai... aur pakad li {f} ne! {w} {x} par out!", "Catch! {f} ne koi galti nahi ki! {w} gaye!"],
    wlbw: ["Ungli uth gayi! LBW! {w} {x} par out, plumb in front!", "Pad par lagi, appeal, aur out! LBW!"],
    wstumped: ["{f} ne gilliyan bikher di! {w} crease se bahar, stumped!", "Bahar nikle aur chook gaye — stumped! {w} out!"],
    wrunout: ["Run out! Seedha nishana — {f} ne kar diya! {w} {x} par laute.", "Galat call, galat jagah! {w} run out!"]
  },
  analyst: {
    four: ["Textbook shot. {s} waits for it and finds the gap at {z}. Four.", "Short and wide, and punished. That's four.", "Superb timing, no need for power there."],
    six: ["Clean strike. {s} gets under it and sends it over {z}.", "Brilliant intent. Full swing, and it clears the rope with ease."],
    dot: ["Defended solidly. {b} is building pressure.", "Beaten! {b} found a hint of movement and {s} had no answer.", "Dot ball. {s} will need to rotate the strike soon."],
    run: ["Good running between the wickets, {n} taken towards {z}.", "Pushed into the gap for {n}. Sensible cricket."],
    wide: ["Wide. {b} has lost his line there."], nb: ["No ball. An unforced error from {b}, and a free hit is coming."],
    bye: ["Byes. Missed by the keeper and the batters scamper through."],
    wbowled: ["Bowled him! {w} out for {x}, beaten completely.", "Through the gate! {w} for {x}, and the stumps are shattered."],
    wcaught: ["In the air and taken by {f}! {w} departs for {x}.", "Edged and gone, {f} makes no mistake. {w} for {x}."],
    wlbw: ["Plumb in front! {w} is gone for {x}.", "Trapped on the pads. Umpire says out, {w} for {x}."],
    wstumped: ["Out of the crease and {f} whips the bails off. {w} for {x}."],
    wrunout: ["Run out! A direct hit from {f}, {w} for {x} is short of the crease."]
  },
  classic: {
    four: ["Aur yeh hai chauka! {s} ne {z} ki taraf gend ko seema paar bheja.", "Khoobsurat shot, gend seemarekha ko choomti hui gayi."],
    six: ["Chhakka! {s} ne gend ko darshakon ke beech pahuncha diya.", "Kitna oonchha shot! Gend seema ke bahar."],
    dot: ["Gend balle se milti hai, par koi run nahi.", "{b} ki accha gend, ballebaaz rakshatmak."],
    run: ["{s} ne {z} ki taraf gend khelkar {n} run batore.", "Dono ballebaaz dauden, {n} run poore."],
    wide: ["Wide gend, ballebaaz ko ek extra run."], nb: ["No ball, aur agli gend free hit hogi."], bye: ["Bye ke run, wicketkeeper ke paas se nikal gayi."],
    wbowled: ["Bowled! {w} {x} par ki gilliyan bikhar gayi.", "Gend ne stumps ko chhoo liya, {w} pavilion laute."],
    wcaught: ["Catch! {f} ne gend ko hathon mein samet liya. {w} {x} par out."],
    wlbw: ["LBW! Pad par lagi, ungli uthi, {w} {x} par out."],
    wstumped: ["Stumped! {f} ne bails uda di, {w} {x} par out."],
    wrunout: ["Run out! {f} ke seedhe nishane ne {w} {x} par ko laut diya."]
  }
};
const CX = {
  hype: { dots: ["Teen dot ball lagaatar — dabaav bhaari!", "Dot ball pe dot ball, ab kuch toh karna padega!"], brk: ["Dabaav ko ek hi shot mein tod diya!", "Pressure release! Kya jawab diya!"], fh: ["Free hit ka poora fayda!"],
    "50": ["Half-century! {s} ke {r} run sirf {b} gendon mein, poora stadium khada!"], "100": ["SHATAK! {s} ne {b} gendon mein {r} run thok diye — kya pari!"] },
  analyst: { dots: ["Three dots in a row. The pressure is mounting."], brk: ["That releases the pressure in one shot."], fh: ["Free hit, and he has made it count."],
    "50": ["Fifty for {s}, off {b} balls. A fine knock."], "100": ["A hundred for {s}! {r} off {b}, a magnificent innings."] },
  classic: { dots: ["Lagaatar teen dot gend, dabaav badh raha hai."], brk: ["Ek hi shot mein dabaav khatam."], fh: ["Free hit ka behtareen istemaal."],
    "50": ["{s} ka ardhshatak! {b} gendon mein {r} run."], "100": ["{s} ka shatak! {b} gendon mein {r} run, shaandaar pari."] }
};
const STY = () => ["hype", "analyst", "classic"][cstyle];
const fill = (t, v) => t.replace(/\{(\w)\}/g, (m, k) => (v[k] != null ? v[k] : ""));
function cm(kind, v, fb) {
  const pool = (COMM[STY()] || {})[kind];
  if (!pool) return fb;
  let l = pool.filter(x => v.z || !x.includes("{z}"));
  if (!l.length) l = pool;
  return (PRE.includes(kind) ? pick(DELV[STY()]) + " " : "") + fill(pick(l), v);
}
function cx(key, v) { return fill(pick(CX[STY()][key]), v || {}); }

function overLine(no, r, w, m) {
  const st = cstyle, ch = G.inning === 2;
  const need = Math.max(0, G.target - G.score), left = G.maxBalls - G.balls, rrr = left ? (need * 6 / left).toFixed(1) : "-";
  const chase = !ch ? "" : st === 1 ? ` Need ${need} from ${left} balls, RRR ${rrr}.` : ` Jeet ke liye ${need} run chahiye ${left} gendon mein, RRR ${rrr}.`;
  const sc = `${G.score}/${G.wkts}`;
  if (st === 1) return `End of over ${no}: ${r} run${r === 1 ? "" : "s"}${w ? `, ${w} wicket${w > 1 ? "s" : ""}` : ""}${m ? ", a maiden" : ""}. ${G.bat} are ${sc}.${chase}`;
  if (st === 2) return `${no} over poore. ${r} run${w ? `, ${w} wicket` : ""}${m ? ", maiden over" : ""}. Score ${sc}.${chase}`;
  return `Over ${no} khatam — ${r} run${w ? `, ${w} wicket` : ""}${m ? ", maiden over, kya kasi hui bowling!" : ""}. Score ${sc}.${chase}`;
}
