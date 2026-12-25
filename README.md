# NEXORA — Technology, Beyond Tomorrow.

Premium elektronika va texnologiya internet-do‘koni (Single Vendor E-commerce).  
18 ta sahifa, 11 ta kategoriya (22 ta mahsulot), uch til (`UZ` / `RU` / `EN`), uch valyuta (`UZS` / `USD` / `EUR`), gibrid yetkazib berish, to‘lov sandbox arxitekturasi va RBAC-himoyalangan Admin paneli bilan.

---

## 1. GitHub repozitoriyasiga yuklash

1. AI Studio chatidagi **GitHub** tugmasini bosing.
2. GitHub akkauntingizni ulang va yangi (masalan, `nexora-store`) yoki mavjud repozitoriyani tanlang.
3. Loyihani sync/push qiling — `.env*` fayllari `.gitignore` orqali avtomatik chiqarib tashlanadi, faqat bo‘sh shablon `.env.example` yuklanadi.

---

## 2. Render orqali deploy qilish *(Tavsiya etiladi — to‘liq full-stack)*

NEXORA hozirgi **sandbox rejimida** yagona Express server va server xotirasidagi katalog/buyurtmalar bilan ishlaydi. Shu sababli **Render Web Service** eng barqaror va qo‘shimcha o‘zgartirishsiz ishlaydigan variant hisoblanadi.

### Blueprint orqali (1 bosqich):
1. [Render Dashboard](https://dashboard.render.com/) ga kiring.
2. **New + → Blueprint** tugmasini bosing va GitHub’dagi `nexora-store` repozitoriyasini tanlang.
3. Render `render.yaml` faylini avtomatik o‘qiydi:
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Start Command:** `npx tsx server.ts`
   - **Health Check:** `/api/health`
   - `NODE_ENV=production` va `SESSION_SECRET` avtomatik sozlanadi.
4. *(Ixtiyoriy)* **Environment** bo‘limida `ADMIN_PASSCODE` ni o‘rnating (agar o‘rnatmasangiz, `/admin` sahifasiga birinchi kirishda parolni o‘zingiz o‘rnatasiz).
5. **Apply** tugmasini bosing va deploy tugashini kuting.

> **Eslatma (Free plan):** Render’ning bepul rejasida server 15 daqiqa faolsiz qolsa uyqu rejimiga o‘tadi va qayta ishga tushganda in-memory sandbox’dagi vaqtinchalik ma’lumotlar boshlang‘ich holatga qaytadi. Haqiqiy savdo uchun keyinchalik PostgreSQL (`DATABASE_URL`) ulashingiz mumkin (`prisma/schema.prisma` tayyor).

---

## 3. Vercel haqida eslatma *(Qo‘shimcha variant)*

Loyihada frontend SPA routing uchun `vercel.json` tayyorlangan (`dist` papkasi va `/index.html` rewrite).

- **Muhim:** Vercel serverless platforma bo‘lgani uchun doimiy ishlaydigan Express server (`server.ts`) va uning xotiradagi (`/api/*`) sandbox holatini saqlab turolmaydi.
- Hozirgi sandbox rejimida to‘liq frontend + backend API bilan ishlash uchun **Render** dan foydalaning.
- Agar kelajakda **Vercel** ga to‘liq o‘tishni istasangiz, avval PostgreSQL (`DATABASE_URL`) bazasini ulab, `/api/*` endpointlarini Vercel serverless funksiyalariga ko‘chirish kerak bo‘ladi.

---

## 4. Environment Variables (`.env.example`)

Maxfiy kalitlarni hech qachon GitHub’ga yubormang — ularni faqat Render/Vercel **Environment Variables** panelida kiriting:

- `ADMIN_PASSCODE` — Admin panelga kirish paroli (ixtiyoriy; belgilanmasa birinchi kirishda claim qilinadi).
- `DATABASE_URL` — PostgreSQL ulanish manzili (kelajakda Prisma migratsiyasi uchun).
- `SMS_PROVIDER_API_KEY`, `SMS_PROVIDER_SENDER` — SMS OTP provayderi (masalan, Eskiz.uz / PlayMobile).
- `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY` — Payme Merchant API.
- `CLICK_MERCHANT_ID`, `CLICK_SERVICE_ID`, `CLICK_SECRET_KEY` — Click Evolution API.
- `UZCARD_MERCHANT_ID`, `HUMO_MERCHANT_ID`, `CARD_GATEWAY_SECRET_KEY` — Karta shlyuzlari.
- `LOGISTICS_API_KEY` — Tashqi logistika hamkori API kaliti.

Tashqi kalitlar kiritilmaguncha to‘lovlar va SMS OTP shaffof **Sandbox** rejimida ishlaydi.

---

## 5. Lokal ishga tushirish

```bash
npm install
npm run dev
```

Production build tekshiruvi:

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

Ilova `http://localhost:3000` manzilida ishga tushadi.
