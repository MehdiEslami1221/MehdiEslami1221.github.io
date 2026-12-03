const root = document.querySelector("#local-weather");
const key = "portfolio-weather-1";
function read(suffix) {
  try { return JSON.parse(localStorage.getItem(key + suffix)); } catch { return null; }
}
function save(suffix, value) {
  try { localStorage.setItem(key + suffix, JSON.stringify(value)); } catch {}
}
const fa = () => document.documentElement.lang === "fa";
const t = (en, persian) => fa() ? persian : en;
const number = value => new Intl.NumberFormat(fa() ? "fa" : "en").format(value);
const conditions = {
  clear: ["Clear", "صاف", "☀"], night: ["Clear night", "شب صاف", "☾"],
  partly: ["Partly cloudy", "نیمه‌ابری", "☁"], cloud: ["Cloudy", "ابری", "☁"],
  rain: ["Rain", "بارانی", "☂"], snow: ["Snow", "برفی", "❄"],
  sleet: ["Sleet", "باران و برف", "❄"], thunder: ["Thunderstorms", "رعدوبرق", "ϟ"],
  fog: ["Fog", "مه‌آلود", "≋"], other: ["Weather", "وضعیت هوا", "◌"]
};
function condition(code, daylight) {
  if (code === 113) return daylight ? "clear" : "night";
  if (code === 116) return "partly";
  if ([119,122].includes(code)) return "cloud";
  if ([143,248,260].includes(code)) return "fog";
  if ([200,386,389,392,395].includes(code)) return "thunder";
  if ([179,227,230,323,326,329,332,335,338,368,371].includes(code)) return "snow";
  if ([182,185,281,284,311,314,317,320,350,362,365,374,377].includes(code)) return "sleet";
  if ([176,263,266,293,296,299,302,305,308,353,356,359].includes(code)) return "rain";
  return "other";
}
// Approximate solar elevation at the forecast coordinates, independent of the visitor's time zone.
function daylight(lat, lon, now) {
  const rad = Math.PI / 180;
  const day = (now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86400000;
  const declination = 23.44 * Math.sin((360 / 365 * (day - 81)) * rad) * rad;
  const hourAngle = ((now.getUTCHours() + now.getUTCMinutes()/60 - 12) * 15 + lon) * rad;
  return Math.sin(lat*rad)*Math.sin(declination) + Math.cos(lat*rad)*Math.cos(declination)*Math.cos(hourAngle) > 0;
}
const el = selector => root.querySelector(selector);
root.innerHTML = `
  <div class="wx-tip" hidden><button class="wx-invite"></button><button class="wx-dismiss">×</button></div>
  <section class="wx-panel" id="weather-panel" hidden>
    <header><strong class="wx-title"></strong><button class="wx-close">×</button></header>
    <div class="wx-report" hidden><div class="wx-scene" aria-hidden="true"><i></i><b></b><em></em></div>
      <div class="wx-city"></div><small class="wx-updated"></small><strong class="wx-temp" dir="ltr"></strong><span class="wx-condition"></span><small class="wx-range"></small><small class="wx-outlook"></small>
      <a href="https://wttr.in/" rel="external">wttr.in</a></div>
    <form><label for="weather-city"></label><div><input id="weather-city" maxlength="80" required autocomplete="off"/><button class="wx-search"></button></div></form>
    <button class="wx-location"></button><small class="wx-status" role="status"></small>
  </section>
  <button class="wx-toggle" aria-controls="weather-panel"><span aria-hidden="true">☁</span> <b dir="ltr"></b></button>`;
let selection = read("-city"), report = null, status = null, serial = 0, controller;
let tip = !read("-dismissed") && !selection;
let open = false;
let fetchedAt = 0, refreshFailed = false;
const maxAge = 30 * 60 * 1000;
function localClock(date, zone) {
  return new Intl.DateTimeFormat("sv-SE", {timeZone: zone, year:"numeric", month:"2-digit",
    day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(date);
}
function outlook(report, now) {
  if (!report.slots?.length || !report.zone) return "";
  const cityTime = localClock(now, report.zone);
  const localMs = Date.parse(cityTime.replace(" ", "T") + ":00Z");
  let previousChance = null;
  for (const slot of report.slots) {
    const ahead = slot.time - localMs;
    if (ahead <= 0) { previousChance = slot.rain; continue; }
    if (ahead > 9 * 3600000) break;
    const clock = new Intl.DateTimeFormat(fa() ? "fa-IR" : "en-GB", {timeZone:"UTC",hour:"2-digit",minute:"2-digit"}).format(slot.time);
    if (slot.rain >= 50 && previousChance !== null && slot.rain - previousChance >= 25)
      return t("Rain chance rises to ", "احتمال باران تا ساعت " + clock + " به ") +
        number(slot.rain) + t("% by " + clock + ".", "٪ می‌رسد.");
    previousChance = slot.rain;
    if (slot.temp === null) continue;
    const delta = Math.round(slot.temp - report.temp);
    if (Math.abs(delta) >= 3)
      return t("Around " + clock + ", expect ", "تا ساعت " + clock + " هوا حدود ") +
        number(Math.abs(delta)) + (delta > 0 ? t("° warmer.", " درجه گرم‌تر می‌شود.") : t("° cooler.", " درجه خنک‌تر می‌شود."));
  }
  return "";
}
function numeric(value) {
  return value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
}
function intensity(code) {
  if ([230,284,305,308,314,320,335,338,356,359,365,371,377,389,395].includes(code)) return "heavy";
  if ([176,179,182,185,263,266,281,293,296,311,323,326,350,353,368].includes(code)) return "light";
  return "normal";
}
function render() {
  const label = t("Local weather","آب‌وهوای محلی");
  root.setAttribute("aria-label", label);
  el(".wx-title").textContent = label;
  el(".wx-toggle").setAttribute("aria-label", label);
  el(".wx-toggle").setAttribute("aria-expanded", String(open));
  el(".wx-panel").hidden = !open;
  el(".wx-tip").hidden = !tip || open;
  el(".wx-close").ariaLabel = el(".wx-dismiss").ariaLabel = t("Close","بستن");
  el(".wx-invite").textContent = t("See your local weather","هوای شهرت رو ببین");
  el("label").textContent = t("City name","نام شهر");
  el(".wx-search").textContent = t("Search","جست‌وجو");
  el(".wx-location").textContent = t("Use my location","موقعیت من");
  el(".wx-status").textContent = status ? t(...status) : "";
  el(".wx-report").hidden = !report;
  el(".wx-toggle b").textContent = report ? number(report.temp) + "°" : t("Weather","هوا");
  if (!report) return;
  const day = daylight(report.lat, report.lon, new Date());
  const kind = condition(report.code, day);
  const stale = refreshFailed || !navigator.onLine || Date.now() - fetchedAt >= maxAge;
  const stamp = new Intl.DateTimeFormat(fa() ? "fa-IR" : "en-GB", {
    timeZone:report.zone || undefined, month:"short", day:"numeric", hour:"2-digit", minute:"2-digit"
  }).format(fetchedAt);
  el(".wx-updated").textContent = (stale ? t("Last report received · ","آخرین گزارش دریافتی · ") :
    t("Received · ","دریافت · ")) + stamp;
  el(".wx-outlook").textContent = stale ? "" : outlook(report, new Date());
  el(".wx-scene").dataset.intensity = intensity(report.code);
  el(".wx-scene").dataset.sky = kind;
  el(".wx-scene").classList.toggle("wx-dark", !day);
  el(".wx-toggle span").textContent = conditions[kind][2];
  el(".wx-city").textContent = report.city;
  el(".wx-temp").textContent = number(report.temp) + "°C";
  el(".wx-condition").textContent = t(...conditions[kind]);
  el(".wx-range").textContent = [
    t("Low ","کمینه ") + number(report.low) + "°",
    t("High ","بیشینه ") + number(report.high) + "°",
    ...(report.chance === null ? [] : [t("Peak rain chance ","بیشترین احتمال باران ") + number(report.chance) + "٪"])
  ].join(" · ");
}
function panel(value) {
  open = value; tip = false; save("-dismissed", true); render();
  (open ? el(".wx-close") : el(".wx-toggle")).focus();
}
el(".wx-toggle").onclick = () => panel(!open);
el(".wx-invite").onclick = () => panel(true);
el(".wx-dismiss").onclick = el(".wx-close").onclick = () => panel(false);
root.addEventListener("keydown", event => { if (event.key === "Escape") panel(false); });
function start(message) {
  controller?.abort(); controller = null; serial++; status = message; render(); return serial;
}
async function load(place) {
  const id = start(["Checking weather…","در حال دریافت آب‌وهوا…"]);
  controller = new AbortController();
  const request = controller;
  const timer = setTimeout(() => request.abort(), 15000);
  try {
    const response = await fetch("https://wttr.in/" + encodeURIComponent(place.query) + "?format=j1", {signal: request.signal, credentials:"omit"});
    if (!response.ok) throw Error();
    const data = await response.json();
    const current = data.current_condition[0], today = data.weather[0], area = data.nearest_area[0];
    const chance = today.hourly.map(h => h.chanceofrain).filter(x => x != null && x !== "").map(Number).filter(Number.isFinite);
    const next = {temp:+current.temp_C, code:+current.weatherCode, low:+today.mintempC, high:+today.maxtempC,
      lat:+area.latitude, lon:+area.longitude, city: place.name || area.areaName[0].value,
      chance: chance.length ? Math.max(...chance) : null};
    if (![next.temp,next.low,next.high,next.code,next.lat,next.lon].every(Number.isFinite)) throw Error();
    const {default: zoneAt} = await import("./assets/vendor/tz-lookup/index.mjs");
    next.zone = zoneAt(next.lat, next.lon);
    next.slots = data.weather.flatMap(day => (day.hourly || []).map(h => {
      const hour = String(h.time).padStart(4, "0");
      return {time:Date.parse(day.date + "T" + hour.slice(0,2) + ":" + hour.slice(2) + ":00Z"),
        rain:numeric(h.chanceofrain), temp:numeric(h.tempC)};
    })).filter(h => Number.isFinite(h.time)).sort((a,b) => a.time-b.time);
    if (id !== serial) return;
    fetchedAt = Date.now(); refreshFailed = false;
    report = next; selection = place; save("-city",place);
    save("-cache",{query:place.query, time:fetchedAt,report}); status = null;
  } catch {
    if (id !== serial) return;
    refreshFailed = true;
    status = ["Weather unavailable. Try the city and country again.","دریافت هوا ممکن نشد. نام شهر و کشور را دوباره امتحان کنید."];
  } finally { clearTimeout(timer); if (id === serial) { controller = null; render(); } }
}
el("form").onsubmit = event => {
  event.preventDefault();
  const name = el("input").value.trim();
  if (/^[\p{L}\p{M}][\p{L}\p{M}\p{N}\s.,،’'‌-]{0,79}$/u.test(name)) load({query:name,name});
  else { status = ["Enter a city name.","نام شهر را وارد کنید."]; render(); }
};
el(".wx-location").onclick = () => {
  const id = start(["Waiting for location…","در انتظار موقعیت…"]);
  const fail = () => { if (id === serial) {status = ["Enter your city to continue.","برای ادامه نام شهر را وارد کنید."]; render();} };
  if (!navigator.geolocation) return fail();
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if (id === serial) load({query:coords.latitude.toFixed(1) + "," + coords.longitude.toFixed(1)});
  }, fail, {timeout:10000,maximumAge:600000});
};
function refresh() {
  if (!selection?.query || document.hidden) return;
  const cached = read("-cache");
  if (cached?.query === selection.query && cached.report && Number.isFinite(cached.time)) {
    report = cached.report; fetchedAt = cached.time; render();
    if (report.zone && !refreshFailed && Date.now()-fetchedAt < maxAge) return;
  }
  if (navigator.onLine) load(selection);
}
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
render(); root.hidden = false; refresh();
window.addEventListener("offline", render);
window.addEventListener("online", refresh);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !controller) refresh(); });
setInterval(() => { if (!controller) refresh(); }, maxAge);
