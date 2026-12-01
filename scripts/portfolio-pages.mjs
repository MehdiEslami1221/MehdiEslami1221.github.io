import { SITE_URL, homePath, personSchema, websiteSchema, servicePath } from "../seo.mjs";
import { services } from "../content/services.mjs";
import { pageHead } from "./service-pages.mjs";
import { launchBody } from "./pwa-shell.mjs";

export const portfolioPages = [
  { en: "/projects/gorgan-warehouse/", fa: "/fa/projects/gorgan-warehouse/", render: warehouse },
  { en: "/tools/", fa: "/fa/tools/", render: tools },
];

function warehouse(t, home) {
  const title = t("Gorgan Warehouse", "سامانهٔ انبار گرگان");
  const description = t(
    "A local Persian inventory application for one operator. Follow a stock receipt through departmental delivery and see how each document updates the ledger.",
    "نمونه‌کار یک سامانهٔ محلی و فارسی برای یک انباردار. ببینید ورود کالا، تحویل به واحدها و ثبت گردش موجودی چگونه در یک سند قابل پیگیری به هم متصل می‌شوند."
  );
  return { title, description, body: `
    <figure><img src="/assets/warehouse.webp" alt="${t("Inventory dashboard showing sample stock levels", "داشبورد انبار و خلاصهٔ موجودی کالاهای نمونه")}"><figcaption>${t("Warehouse dashboard with demonstration records.", "نمای داشبورد انبار با داده‌های نمونه.")}</figcaption></figure>
    <section><h2>${t("From receipt to handover", "از ورود کالا تا تحویل به واحد")}</h2>
    <ol><li>${t("Record an incoming receipt with the items and quantities received.", "کالاهای دریافتی و تعداد هرکدام را در سند ورود ثبت کنید.")}</li>
    <li>${t("For a delivery, select the receiving employee and department, then enter the quantities issued.", "برای تحویل کالا، کارمند و واحد دریافت‌کننده را مشخص کنید و مقدار خروج هر کالا را بنویسید.")}</li>
    <li>${t("Print the numbered receipt and use the movement report to trace the transaction.", "رسید شماره‌دار را چاپ کنید و سابقهٔ سند را در گزارش گردش کالا ببینید.")}</li></ol></section>
    <figure><img loading="lazy" src="/assets/warehouse-delivery.webp" alt="${t("Delivery document form in the Persian warehouse interface", "فرم ثبت سند خروج و تحویل کالا در سامانهٔ انبار")}"><figcaption>${t("The delivery workspace in a local demonstration database.", "محیط ثبت تحویل کالا در نسخهٔ محلی با پایگاه دادهٔ آزمایشی.")}</figcaption></figure>
    <section><h2>${t("Keeping the ledger consistent", "هماهنگ نگه‌داشتن سند و موجودی")}</h2>
    <p>${t("One receipt can contain several items. Its lines and stock movements are saved in one SQLite transaction. If a single line would issue more than is available, the entire operation rolls back. The operator can correct the quantity and submit again.", "هر سند می‌تواند چند ردیف کالا داشته باشد. ردیف‌ها و تغییر موجودی در یک تراکنش SQLite ثبت می‌شوند. اگر حتی یک ردیف بیش از موجودی درخواست کند، کل عملیات لغو می‌شود تا انباردار مقدار را اصلاح کند و سند را دوباره ثبت کند.")}</p></section>
    <a class="button primary" href="${home}#project-warehouse">${t("Try the stock demo", "آزمایش ورود و خروج کالا")}</a>
    <a class="text-link" href="https://github.com/MehdiEslami1221/gorgan-warehouse">${t("View source code", "مشاهدهٔ کد پروژه")}</a>` };
}

function tools(t, home) {
  const entries = [
    ["tools/image-optimizer/", t("Image compressor", "کاهش حجم عکس"), t("Resize, compress or convert photos to WebP.", "ابعاد عکس را تغییر دهید، حجم آن را کم کنید یا آن را به WebP تبدیل کنید.")],
    ["tools/profile-text/", t("Profile lettering", "متن پروفایل"), t("Style a name and copy the result.", "نام خود را با حروف و قاب‌های مختلف بنویسید و کپی کنید.")],
    ["tools/date-converter/", t("Date converter", "تبدیل تاریخ"), t("Convert dates between calendars and calculate age.", "تاریخ را بین تقویم‌ها تبدیل کنید و سن را محاسبه کنید.")],
    ["#lab", t("Developer tools", "ابزارهای توسعه‌دهنده"), t("Format JSON, count text or check colour contrast.", "JSON را مرتب کنید، کلمات و نویسه‌ها را بشمارید یا کنتراست رنگ‌ها را بسنجید.")],
  ];
  return {
    title: t("Free browser tools", "ابزارهای رایگان آنلاین"),
    description: t("Choose a browser tool for compressing photos, converting dates, styling profile text, formatting JSON or checking colour contrast.", "ابزار مورد نیازتان را برای کاهش حجم عکس، تبدیل تاریخ، ساخت متن پروفایل، مرتب‌سازی JSON یا بررسی کنتراست رنگ‌ها انتخاب کنید."),
    body: `<div class="service-list">${entries.map(([path, label, detail]) =>
      `<a class="service-tile" href="${home + path}"><h2>${label}</h2><p>${detail}</p></a>`).join("")}</div>`,
  };
}

export function renderPortfolioPage(page, lang) {
  const fa = lang === "fa";
  const t = (en, persian) => fa ? persian : en;
  const home = homePath(lang);
  const { title, description, body } = page.render(t, home);
  const owner = personSchema(lang);
  const url = SITE_URL + page[lang];
  const schema = { "@context": "https://schema.org", "@graph": [websiteSchema(), owner, {
    "@type": page.render === tools ? "CollectionPage" : "WebPage", "@id": url + "#page",
    url, name: title, description, inLanguage: lang, author: { "@id": owner["@id"] },
  }] };
  const head = pageHead(lang, { title: title + " | " + owner.name, description }, page, schema);
  const other = fa ? "en" : "fa";
  return `<!doctype html>
<html lang="${lang}" dir="${fa ? "rtl" : "ltr"}"><head>${head}
<link rel="stylesheet" href="/portfolio-features.css"></head><body class="service-page">${launchBody(lang)}
<a class="skip" href="#main">${t("Skip to content", "رفتن به محتوا")}</a>
<header class="wrap service-header"><a class="service-brand" href="${home}"><img width="48" height="36" src="/assets/logo.svg" alt="">${owner.name}</a>
<a class="service-switch" href="${page[other]}" hreflang="${other}" lang="${other}">${fa ? "English" : "فارسی"}</a></header>
<main id="main" class="wrap feature-page"><h1>${title}</h1><p>${description}</p>${body}</main>
<footer class="wrap service-footer"><a href="${home}">${t("Home", "صفحهٔ اصلی")}</a>
${services.map(s => `<a href="${servicePath(lang, s.slug)}">${s[lang].name}</a>`).join(" ")}
<a href="${home}#contact">${t("Contact", "تماس")}</a></footer></body></html>\n`;
}
