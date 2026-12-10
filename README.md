# EgyHardware

**محرك بحث ومقارنة لقطع الكمبيوتر الجديدة والمستعملة في مصر — أسعار بالجنيه المصري وروابط للمصدر الأصلي.**
**Arabic-first PC hardware search and comparison for Egypt — new + used listings, EGP prices and links to the original source.**

> ⚠️ الأسعار إرشادية وتتغير بسرعة. تحقق دائماً من السعر والتوافر على الإعلان الأصلي قبل الشراء.
>
> ⚠️ Prices are indicative and change quickly. Always verify price and availability on the original listing before buying.

---

## العربية

### نظرة عامة

EgyHardware يجمع إعلانات قطع الكمبيوتر من متاجر وإعلانات مبوبة مصرية في بحث واحد:

- **بحث عربي/إنجليزي** مع مرادفات تقنية (كارت شاشة / GPU، رام / RAM، هارد / HDD…).
- **جديد + مستعمل + كسر زيرو** مع استنتاج الحالة من نص الإعلان.
- **أسعار بالجنيه المصري**، وروابط `rel="noopener noreferrer nofollow"` إلى الإعلان الأصلي.
- **مقارنة على مستوى المنتج**: صفحة لكل منتج تجمع العروض من أكثر من مصدر.
- **استوديو تجميع PC**: اختيار كل قطعة، حساب الإجمالي، فحص التوافق، حفظ التجميعة ومشاركتها برابط.
- **دليل 54 مصدراً مصرياً** مع حالة التغطية وروابط البحث المباشرة.
- **عربي أولاً (RTL)** مع تبديل إنجليزي، وضع داكن، وتصميم يبدأ من الموبايل.
- **تحديث كتالوج تلقائي كل 3 ساعات** عبر GitHub Actions.
- **عداد زائرين الآن**: عدّاد مباشر للجلسات النشطة في المتصفح، يحدّث كل 30 ثانية.

### كيف يعمل

1. ملف `apps/web/lib/market/catalog.json` هو مصدر البيانات وقت التشغيل: لقطة حقيقية من السوق المصري.
2. سكربت `scripts/build-catalog.mjs` يقرأ صفحات/واجهات عامة من المتاجر، ينظّف العناوين، يستنتج التصنيف والحالة، ويكتب اللقطة.
3. GitHub Actions يشغّل السكربت كل 3 ساعات ويثبّت تغييرات الكتالوج، ثم يعيد Vercel النشر تلقائياً.
4. لا يتم كشط المواقع أثناء طلب الزائر؛ الصفحات تُبنى من اللقطة، لذلك الموقع سريع ويعمل حتى بدون قاعدة بيانات.

**لا نعيد استضافة صور البائعين ولا ننسخ أوصافهم.** نحتفظ بالعنوان والسعر والصورة المصغرة والمدينة ووقت الرصد والرابط فقط.

### البدء السريع

```bash
git clone https://github.com/RaGAEIDOS/EgyHardware.git
cd EgyHardware
npm install
npm run dev          # http://localhost:3000
```

لا تحتاج إلى قاعدة بيانات أو مفاتيح API للتشغيل الأساسي. كل المتغيرات في `.env.example` اختيارية ما عدا `NEXT_PUBLIC_SITE_URL` عند النشر.

### الأوامر

| الأمر | الوصف |
| --- | --- |
| `npm run dev` | تشغيل تطبيق الويب على المنفذ 3000 |
| `npm run build` | بناء Next.js للإنتاج |
| `npm start -w @egy/web` | تشغيل نسخة الإنتاج |
| `npm run catalog` | إعادة بناء كتالوج السوق من المصادر العامة |
| `npm run lint` | ESLint على المشروع |
| `npm run typecheck` | فحص TypeScript لكل الحزم |
| `npm run test` | اختبارات Vitest |

### متغيرات البيئة

| المتغير | مطلوب؟ | الاستخدام |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | يُفضّل | الروابط الأساسية، sitemap، Open Graph |
| `DATABASE_URL` | اختياري | تنبيهات البحث المحفوظ وإعدادات المصادر فقط |
| `GOOGLE_API_KEY` + `GOOGLE_CSE_ID` | اختياري | اكتشاف نتائج إضافية عبر Google Programmable Search |
| `SCRAPER_BASE_URL` + `SCRAPER_API_KEY` | اختياري | تشغيل السكرابر عند الطلب من لوحة المصادر |
| `ALERT_TELEGRAM_BOT_TOKEN` … | اختياري | قنوات تنبيهات الأسعار |

بدون `DATABASE_URL` تعمل الصفحات والبحث والاستوديو بالكامل، وتعيد مسارات التنبيهات/إعدادات المصادر `503 database_not_configured`.

### تحديث الكتالوج

```bash
npm run catalog
```

- يعمل بدون أي مفاتيح، ويستخدم فقط الصفحات والواجهات العامة.
- يحترم `robots.txt` وحدود المعدل، ولا يتجاوز تسجيل الدخول أو حماية المواقع.
- عند توفر مفاتيح Google يضيف نتائج الاكتشاف تلقائياً.
- `.github/workflows/catalog.yml` يشغّله كل 3 ساعات (`0 */3 * * *`) أو يدوياً من تبويب Actions، ثم يثبّت `catalog.json` إذا تغيّر.

### المصادر

دليل المصادر في `apps/web/lib/market/sources.json` ويشمل 54 موقعاً/مجموعة مصرية. بعض المصادر توفر صفحات عامة قابلة للقراءة، وبعضها (Dubizzle وAmazon وFacebook وB.TECH وغيرها) يظهر كرابط بحث مباشر فقط لأن القراءة الآلية محجوبة أو غير مسموحة. صفحة `/sources` تعرض التغطية الحالية لكل مصدر.

### استوديو التجميع

- يختار القطع من نفس كتالوج السوق، مع السعر والحالة والمصدر والمدينة.
- يحسب الإجمالي والمتبقي من الميزانية.
- يفحص توافق السوكيت، نوع الرام، قدرة الباور، حجم الصندوق، المبرد، واستهلاك كارت الشاشة.
- التوصيات تقديرية؛ يجب مراجعة أبعاد الصندوق ودعم المبرد على موقع الشركة المصنّعة.
- التجميعات تُحفظ محلياً في المتصفح (localStorage)، ويمكن مشاركتها برابط `?b=...&budget=...`.

### النشر على Vercel

1. استورد المستودع في Vercel.
2. اضبط **Root Directory** على `apps/web`.
3. أضف `NEXT_PUBLIC_SITE_URL` (مثلاً `https://egyhardware.vercel.app`).
4. أضف الأسرار الاختيارية في GitHub: `GOOGLE_API_KEY` و`GOOGLE_CSE_ID` إن رغبت في الاكتشاف عبر Google.
5. التحديث التلقائي للكتالوج يتم من GitHub Actions، ثم يُطلق Vercel نشراً جديداً بعد الدفع.

### بنية المشروع

```
apps/web                 تطبيق Next.js (App Router)
  app/                   الصفحات وواجهات API
  components/            مكوّنات الواجهة
  lib/builder/           منطق استوديو التجميع والتوافق
  lib/market/            الكتالوج، البحث، المصادر، التطبيع
  lib/market/catalog.json لقطة بيانات السوق
apps/scraper             سكرابر اختياري (Node + Cheerio)
packages/shared          أنواع، تطبيع، تنبيهات، مخطط قاعدة البيانات
scripts/build-catalog.mjs بناء الكتالوج من المصادر العامة
.github/workflows/       تحديث الكتالوج كل 3 ساعات
```

### قانوني وإخلاء مسؤولية

- EgyHardware دليل بحث فقط: لا يبيع القطع ولا يتوسط في الدفع ولا ينشئ حسابات مستخدمين.
- لا تسجيل دخول آلي، ولا تجاوز حماية، ولا تخزين بيانات دخول أو بيانات شخصية.
- Facebook وAmazon وDubizzle وغيرها تُعرض كروابط بحث مباشرة فقط.
- العلامات التجارية والصور مملوكة لأصحابها. لطلب تصحيح أو إزالة بيانات، افتح Issue على GitHub.
- راجع [`/privacy`](https://egyhardware.vercel.app/privacy) و[`/terms`](https://egyhardware.vercel.app/terms) على الموقع.

---

## English

### Overview

EgyHardware unifies PC hardware listings from Egyptian stores and classifieds into one Arabic-first search:

- **Arabic + English search** with hardware synonyms (GPU / كارت شاشة, RAM / رام, HDD / هارد…).
- **New, used and open-box** listings with condition inferred from the listing text.
- **EGP prices** and outbound links marked `rel="noopener noreferrer nofollow"`.
- **Product-level comparison** pages that group offers across sources.
- **PC build studio**: pick every part, calculate the total, check compatibility, save and share builds.
- **54-source Egyptian directory** with coverage state and direct search links.
- **Arabic-first RTL** with an English toggle, dark mode and mobile-first layout.
- **Automatic catalog refresh every 3 hours** through GitHub Actions.
- **Live visitors now**: real-time badge for active sessions (random browser id, heartbeat every 30 seconds).

### How it works

1. `apps/web/lib/market/catalog.json` is the runtime data source: a real snapshot of the Egyptian market.
2. `scripts/build-catalog.mjs` reads public pages/APIs, cleans titles, infers category and condition, and writes the snapshot.
3. GitHub Actions runs the script every 3 hours, commits catalog changes, and Vercel redeploys automatically.
4. Nothing is scraped during a visitor request. Pages render from the snapshot, so the site is fast and works without a database.

**We do not rehost seller images or copy their descriptions.** We store only title, price, thumbnail URL, city, observation time and the original link.

### Quick start

```bash
git clone https://github.com/RaGAEIDOS/EgyHardware.git
cd EgyHardware
npm install
npm run dev          # http://localhost:3000
```

No database or API keys are required for the core site. Everything in `.env.example` is optional, except `NEXT_PUBLIC_SITE_URL` when deploying.

### Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the web app on port 3000 |
| `npm run build` | Production Next.js build |
| `npm start -w @egy/web` | Run the production build |
| `npm run catalog` | Rebuild the market catalog from public sources |
| `npm run lint` | ESLint across the monorepo |
| `npm run typecheck` | TypeScript check in all workspaces |
| `npm run test` | Vitest unit tests |

### Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical URLs, sitemap, Open Graph |
| `DATABASE_URL` | Optional | Saved-search alerts and source settings only |
| `GOOGLE_API_KEY` + `GOOGLE_CSE_ID` | Optional | Extra discovery via Google Programmable Search |
| `SCRAPER_BASE_URL` + `SCRAPER_API_KEY` | Optional | On-demand scraper runs from the sources UI |
| `ALERT_TELEGRAM_BOT_TOKEN` … | Optional | Price-alert channels |

Without `DATABASE_URL`, browsing, search and the builder fully work; alert/source-setting routes return `503 database_not_configured`.

### Refreshing the catalog

```bash
npm run catalog
```

- Runs without keys and uses public pages/APIs only.
- Respects `robots.txt` and rate limits; no logins and no anti-bot bypass.
- Adds discovery results automatically when Google keys are present.
- `.github/workflows/catalog.yml` runs every 3 hours (`0 */3 * * *`) or manually from the Actions tab, then commits `catalog.json` if it changed.

### Sources

The source directory lives in `apps/web/lib/market/sources.json` and covers 54 Egyptian stores, classifieds and groups. Some expose public pages we can read; others (Dubizzle, Amazon, Facebook, B.TECH and more) are search-link only because automated reading is blocked or not permitted. `/sources` shows current coverage per source.

### PC build studio

- Picks parts from the same market catalog, with price, condition, source and city.
- Calculates the total and remaining budget.
- Checks socket, RAM type, PSU capacity, case support, cooler support and estimated GPU power.
- Recommendations are estimates; verify case dimensions and cooler support on the manufacturer site.
- Builds are saved in browser local storage and can be shared through `?b=...&budget=...`.

### Deploying to Vercel

1. Import the repository into Vercel.
2. Set **Root Directory** to `apps/web`.
3. Add `NEXT_PUBLIC_SITE_URL` (for example `https://egyhardware.vercel.app`).
4. Optionally add `GOOGLE_API_KEY` and `GOOGLE_CSE_ID` as GitHub Actions secrets for Google discovery.
5. The scheduled workflow commits the refreshed catalog, and Vercel redeploys from that commit.

### Project structure

```
apps/web                 Next.js app (App Router)
  app/                   Pages and API routes
  components/            UI components
  lib/builder/           Build studio and compatibility logic
  lib/market/            Catalog, search, sources, normalization
  lib/market/catalog.json Market data snapshot
apps/scraper             Optional scraper (Node + Cheerio)
packages/shared          Types, normalization, alerts, DB schema
scripts/build-catalog.mjs Catalog builder for public sources
.github/workflows/       Catalog refresh every 3 hours
```

### Legal and disclaimer

- EgyHardware is a search directory. It does not sell parts, process payments or create user accounts.
- No automated logins, no protection bypass, no stored credentials or personal data.
- Facebook, Amazon, Dubizzle and similar sites are deep-link search targets only.
- Trademarks and images belong to their owners. To request a correction or removal, open a GitHub issue.
- See [`/privacy`](https://egyhardware.vercel.app/privacy) and [`/terms`](https://egyhardware.vercel.app/terms).
