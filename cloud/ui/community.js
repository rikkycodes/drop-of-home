import { button, when, donorPlan } from "./network.js";
let filter = sessionStorage.campFilter || "all";
const keyFor = (e) => (e.id ? "shared" + e.id : e.area + "-" + e.d);
const hosts = [
  "Campus volunteers",
  "Neighbourhood collective",
  "Community sports club",
  "Centre team",
];
import { cities, places, banks, groups } from "./engine.js";
import { lang, t } from "./locale.js";
let ui;
const guideLink = '<small>NBTC · 2025 · PDF p. 7</small>';
const action = (key, label, primary = false) =>
  ui.btn(key, label, primary ? "red" : "");
const link = (to, name) => `<a class="go" href="#${to}">${name}</a>`;
const day = 86400000;
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const date = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString(lang + "-IN", {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone: "Asia/Kolkata",
  });
function campList(c) {
  const base = Date.parse(today());
  const offset = (6 - new Date(base).getUTCDay() + 7) % 7 || 7;
  const cloud = ui.snapshot().drives;
  const events =
    !ui.practice && !cloud
      ? []
      : cloud
        ? cloud
            .filter((x) => Math.floor(x.bank / 6) === c)
            .map((x) => ({
              ...x,
              area: x.bank,
              d: new Date(Date.parse(x.starts) + 19800000)
                .toISOString()
                .slice(0, 10),
            }))
        : Array.from({ length: 6 }, (_, i) => ({
            area:
              6 * c + ((Math.floor((base + offset * day) / (7 * day)) + i) % 6),
            d: new Date(base + (offset + 7 * i) * day)
              .toISOString()
              .slice(0, 10),
          }));
  for (const k of Object.keys(localStorage)) {
    if (cloud && !k.startsWith("drive-")) continue;
    const m = /^(?:drive|bookmark)-(\d+)-(\d{4}-\d{2}-\d{2})$/.exec(k);
    if (
      m &&
      Math.floor(+m[1] / 6) === c &&
      m[2] >= today() &&
      Number.isFinite(Date.parse(m[2])) &&
      !events.some((e) => e.area === +m[1] && e.d === m[2])
    )
      events.push({ area: +m[1], d: m[2] });
  }
  return events
    .map((e) => ({
      ...e,
      starts:
        e.starts ||
        e.d + "T" + ["09", "10", "12", "14"][e.area % 4] + ":00:00+05:30",
      host: e.host ?? e.area % 3,
    }))
    .sort((a, b) => Date.parse(a.starts) - Date.parse(b.starts));
}
function campCard(e) {
  const { area, d } = e,
    id = keyFor(e);
  const saved = localStorage.getItem("bookmark-" + id);
  const org = ui.snapshot().staff;
  const manage = org?.approved && org.bank === area && e.host === 3;
  const mine = localStorage["drive-" + id];
  const left = e.capacity - e.taken;
  return `<article class="drive"><div class="row"><strong>${date(d)}</strong><span class="pill">${mine ? "My plan" : "Demo camp"}</span></div><h3>${places[area][0]}</h3><p>${banks[area]}</p><b>${when(e.starts).split(",").slice(-1)[0]}</b>
 <p>${hosts[e.host]}</p>
 ${e.id ? `<div class="capacity"><progress max="${e.capacity}" value="${e.taken}"></progress><small>${left} / ${e.capacity} ${t("places left")}</small></div>${e.joined ? button("leave:" + e.id, "Cancel registration") : left ? button("join:" + e.id, ui.snapshot().user ? "Join demo camp" : "Sign in to join", "red") : e.waiting ? button("unwait:"+e.id,"Leave waitlist") : button("wait:"+e.id,"Join waitlist")}` : ""}
 <div class="row line">${action("bookmark:" + id, saved ? "Unsave" : "Save camp")}${action("calendar:" + id, "Calendar ↗")}</div>
 <details><summary>Event details</summary><p>${when(e.starts)} – ${new Date(Date.parse(e.starts) + 10800000).toLocaleTimeString(lang + "-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })} IST</p><p>Fictional venue. No travel or appointment required.</p>${link("donate", "Check eligibility →")}${manage ? button("cancelDrive:" + e.id, "Cancel camp") : ""}${mine ? action("remove:" + id, "Remove plan") : ""}</details></article>`;
}
function filtered(events) {
  if(filter==="joined" && !ui.snapshot().user)return `<article class="stack"><h3>Sign in to see your camps</h3>${action("account","Sign in",true)}${action("allcamps","All camps")}</article>`;
  const now = Date.parse(today());
  return (
    events
      .filter(
        (e) =>
          filter === "all" ||
          (filter === "saved" && localStorage["bookmark-" + keyFor(e)]) ||
          (filter === "joined" && (e.joined || e.waiting)) ||
          (filter === "week" && Date.parse(e.d) < now + 7 * day) ||
          (filter === "month" && e.d.slice(0, 7) === today().slice(0, 7)),
      )
      .map(campCard)
      .join("") || "<p>No events for this filter.</p>"
  );
}
export function share(id) {
  const url = location.origin + "/?match=" + id + "#requests";
  const msg =
    t(
      "Drop of Hope simulation only. No real blood request. Matching demo donors can sign in to accept or ignore.",
    ) +
    " " +
    url;
  return `<a class="wa" rel="noreferrer" target="_blank" href="https://wa.me/?text=${encodeURIComponent(msg)}">Share on WhatsApp ↗</a>`;
}
export function progress(s) {
  if (s.user?.role !== "donor") return "";
  const done = s.requests.filter((r) => r.status === "Closed");
  return `<section class="panel milestones"><h3>Donation history</h3><p>Completed demo matches</p><b>${done.length}</b><div class="row">${[1, 3, 5, 10].map((n) => `<span class="pill ${done.length >= n ? "green" : "muted"}">${done.length >= n ? "✓ " : ""}${n}</span>`).join("")}</div><small>Based on the latest 100 visible requests. These are simulated milestones.</small></section>`;
}
export function community(page, c, state, practice) {
  const name = cities[c],
    events = campList(c);
  const join = practice
    ? '<a class="go" href="/#donate">Open shared demo →</a>'
    : state.user
      ? link("requests", "Dashboard")
      : action("volunteer", "Create demo donor profile", true);
  const intro = `<section class="story joinStory">${localStorage.dohLite === "yes" || !navigator.onLine ? "" : '<img src="/donor.webp" alt="">'}<div><strong class="guideLabel">Blood donation · India</strong><h2>Plan your donation</h2><p>Choose a city to call a centre directly. No account needed.</p><div id="donorPlan">${donorPlan()}</div><div class="row">${action("screen","Eligibility check")}</div></div></section>

  <section class="practiceJoin row"><div><strong>Try donor matching</strong><p>Use fictional details. Demo profiles receive simulated requests only.</p></div>${join}</section>`;
  if (page === "home")
    return `<div class="row heading"><h2>Upcoming demo camps</h2>${link("camps", "View all →")}</div><div class="drives">${events.slice(0, 3).map(campCard).join("")}</div>`;
  if (page === "donate")
    return (
      intro +
      `<section class="duo"><article><h2>Eligibility check</h2><p>Explore basic whole blood criteria. Answers stay on this screen. A blood centre must assess each donor.</p>${link("guide", "Donation guide →")}</article><article><h2>How matching works</h2><p>Only available demo donors with the same group inside the requested radius see a match. Ignore it privately or accept it on your dashboard.</p>${link("camps","Find a camp →")}</article></section>` +
      progress(state) +
      `<div class="row heading"><h2>Upcoming demo camps</h2>${link("camps", "View all →")}</div><div class="drives">${events.slice(0, 3).map(campCard).join("")}</div>`
    );
  if (page === "camps")
    return `<section class="story campHero">${localStorage.dohLite === "yes" || !navigator.onLine ? "" : '<img src="/camp.webp" alt="">'}<div><strong class="cap">${name}</strong><h2>Donation camps</h2><a class="go" href="#donate">Plan your donation</a><p>Fictional events only. Save a reminder on this device. No appointments are made.</p></div></section><div class="row heading"><div class="tabs">${Object.entries(
      {
        all: "All camps",
        week: "Next 7 days",
        month: "This month",
        saved: "Saved",
        joined: "Joined",
      },
    )
      .map(([k, v]) => action(k === "all" ? "allcamps" : k, v, filter === k))
      .join(
        "",
      )}</div>${link("inventory", "Plan a camp →")}</div><div class="drives" id="drives">${filtered(events)}</div>`;
  if (page === "org")
    return `<section class="feature"><strong>${name}</strong><h1>Organisation workspace</h1><p>Compare stock, test demand and plan a fictional drive on this device. Local plans stay here. Approved demo staff can publish shared events.</p><div class="row">${action("planCamp", "Plan a camp →", true)}${action("csv", "Download city stock")}${link("insights", "Model lab")}</div></section>`;
  return `<section class="feature"><strong>Learn</strong><h1>Donation guide</h1><p>Explore the process before joining a drive.</p></section><section class="drives reading">
 <article><h3>First time donating?</h3><p>Ask the centre about screening and what to bring. A trained professional makes the final decision.</p>${guideLink}</article>
 <article><h3>Hosting a drive?</h3><p>Start with a licensed blood centre. Agree on capacity, a private screening space and a plan for follow-up.</p>${link("inventory", "Plan a camp →")}</article>
 <article><h3>How this demo works</h3><p>Stock and events are fictional. The web guide searches sourced answers. Model lab explains the separate ML experiments.</p>${link("insights", "Model lab")}</article></section>`;
}
function download(name, type, body) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function setup(opts) {
  ui = opts;
  const redraw = () => {
    const box = $("#drives");
    if (!box) return;
    box.innerHTML = filtered(campList(ui.city()));
    document
      .querySelectorAll(".tabs button")
      .forEach((b) =>
        b.classList.toggle(
          "red",
          b.dataset.act === (filter === "all" ? "allcamps" : filter),
        ),
      );
  };
  const $ = (s) => document.querySelector(s);

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const [act, id] = el.dataset.act.split(":");
    const c = ui.city();
    if (act === "remove") {
      localStorage.removeItem("drive-" + id);
      localStorage.removeItem("bookmark-" + id);
      redraw();
    }
    if (["allcamps", "saved", "week", "month", "joined"].includes(act)) {
      sessionStorage.campFilter = filter = act === "allcamps" ? "all" : act;
      redraw();
    }
    if (act === "bookmark") {
      const key = "bookmark-" + id;
      if (localStorage.getItem(key)) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      if (document.querySelector("#drives")) redraw();
      else {
        el.textContent = t(localStorage.getItem(key) ? "Unsave" : "Save camp");
        el.classList.toggle("red", !localStorage.getItem(key));
      }
    }
    if (act === "calendar") {
      const entry = campList(c).find((e) => keyFor(e) === id);
      if (!entry) return;
      const { area, starts } = entry;
      const stamp = (ms) =>
        new Date(Date.parse(starts) + ms)
          .toISOString()
          .replace(/[-:]/g, "")
          .split(".")[0] + "Z";
      download(
        "practice-camp.ics",
        "text/calendar",
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//Drop of Hope//Demo//EN",
          "BEGIN:VEVENT",
          "UID:" + id + "@drop-of-hope-india.netlify.app",
          "DTSTAMP:" +
            new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
            "Z",
          "DTSTART:" + stamp(0),
          "DTEND:" + stamp(10800000),
          "SUMMARY:DEMO ONLY - " + places[+area][0] + " practice camp",
          "DESCRIPTION:Fictional reminder. No event or appointment.",
          "END:VEVENT",
          "END:VCALENDAR",
          "",
        ].join("\r\n"),
      );
    }
    if (act === "csv") {
      const stock = [...ui.snapshot().stock, ...ui.snapshot().products];
      download(
        "demo-stock.csv",
        "text/csv",
        [
          "Simulated centre,Component," + groups.join(","),
          ...banks
            .slice(c * 6, c * 6 + 6)
            .flatMap((n, i) =>
              ["Whole blood", "Red cells", "Plasma", "Platelets"].map((v, j) =>
                [
                  n,
                  v,
                  ...stock.slice(
                    j * 240 + (6 * c + i) * 8,
                    j * 240 + (6 * c + i + 1) * 8,
                  ),
                ].join(","),
              ),
            ),
        ].join("\r\n"),
      );
    }
    if (act === "planCamp")
      ui.modal(
        "Plan a camp →",
        `<form id="drive" class="stack"><label>Area<select name="area">${places
          .slice(c * 6, c * 6 + 6)
          .map(([a], i) => `<option value="${c * 6 + i}">${a}</option>`)
          .join(
            "",
          )}</select></label><label>Date<input type="date" name="day" min="${new Date(Date.parse(today()) + day).toISOString().slice(0, 10)}" required></label><small>3 hours · Start time assigned by area</small><button class="red">Save on this device</button></form>`,
      );
    if (act === "screen")
      ui.modal(
        "Eligibility check",
        `<form class="stack" id="screen">${["Is this your first whole blood donation?", "Which age range applies?", "Do you feel well today?"].map((q, i) => `<label>${q}<select name="q${i}" required><option value="">—</option>${(i === 1 ? ["18–60", "61–65", "Outside these ranges", "Unsure"] : ["Yes", "No", "Unsure"]).map((v, j) => `<option value="${j}">${v}</option>`).join("")}</select></label>`).join("")}<button class="red">Review answers</button></form>${guideLink}`,
      );
  });
  document.addEventListener(
    "submit",
    (e) => {
      const f = e.target;
      if (!["screen", "drive"].includes(f.id)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const v = Object.fromEntries(new FormData(f));
      if (f.id === "screen") {
        const basic =
          (v.q1 === "0" || (v.q1 === "1" && v.q0 === "1")) && v.q2 === "0";
        ui.modal(
          "Eligibility check",
          `<p>${basic ? "The age and wellness answers fit these two basic criteria. Other checks are required." : "Please discuss your answers with a blood centre before planning a donation."}</p><strong>This is not clearance to donate.</strong>${guideLink}${action("screen", "Start again")}`,
        );
      } else {
        localStorage.setItem("drive-" + v.area + "-" + v.day, "1");
        document.querySelector("dialog").close();
        location.hash = "camps";
      }
    },
    true,
  );
}
