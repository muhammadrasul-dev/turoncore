# TuronCore • Telegram va sayt analitikasi

[Hisoblagich 116103328](https://metrika.yandex.ru/overview?id=116103328) · [Sayt](https://turoncore.uz)

## Har hafta javob oladigan uch savol

1. Qaysi reklama Telegramga o‘tish yoki forma orqali tasdiqlangan murojaat olib keldi?
2. Qaysi loyiha yoki xizmat ko‘rilgandan keyin odam aloqa qildi?
3. Formani boshlaganlar qaysi bosqichda to‘xtadi? Qaysi qurilma va tilda xatolar ko‘p?

## Kabinetda ishga tushirish

Sayt hodisalarni yuboradi. Kabinetdagi maqsadlar alohida sozlanadi. Avval mavjud maqsadlarni tekshiring. Yetishmayotganlari uchun [JavaScript hodisasi](https://yandex.com/support/metrica/en/objects/reachgoal) turini va identifikator bilan aniq moslikni tanlang. Har bir kod alohida maqsad. Avtomatik maqsadlar sonini shu sonlarga qo‘shmang.

| Navbat | Identifikatorlar | Hisobotda qanday ishlatiladi |
|---|---|---|
| 1 | `lead_received` | Telegramga yetkazish tasdiqlangan forma. Spam va xatolar kirmaydi. Bitta mijoz qayta yuborishi mumkin. |
| 1 | `telegram_click`, `phone_click`, `email_click` | Bog‘lanishga urinish. Telegramda yozish yoki qo‘ng‘iroq bo‘lgani noma’lum. |
| 1 | `contact_cta_click`, `form_view`, `form_start`, `form_submit` | Aloqa tugmasi, ko‘rinish, birinchi kiritish va tekshiruvdan o‘tgan urinish. Tugma bosmay ham forma ochilishi mumkin. |
| 1 | `form_invalid`, `form_error` | Maydon va sabab yoki server kodi va tarmoq xatosi. |
| 2 | `form_field_start`, `interest_select` | Maydon birinchi tahrirlanganda uning nomi, xizmat tanlanganda oldindan belgilangan kod. |
| 2 | `section_view`, `project_view` | Bo‘lim yoki portfolio kartasining bir qismi kamida bir soniya ko‘rinadi. Har bir element sahifada bir marta. |
| 2 | `showcase_select`, `gallery_scroll` | Ilova tanlash usuli, portfolio yoki skrinshotlar qatorini surish yo‘nalishi. |
| 2 | `project_open`, `service_open`, `article_open` | Ichki havolaga bosish va obyekt kodi. Sahifa ochilganini sahifa ko‘rish hisobotidan tekshiring. |
| 2 | `faq_open`, `faq_close` | Savolning sahifadagi tartib raqami. Tartib o‘zgarsa, taqqoslash davrini ajrating. |
| 2 | `modal_view`, `modal_close` | Chiqishda taklif ko‘rinishi va yopish sababi. |
| 3 | `language_change`, `navigation_click`, `menu_open`, `menu_close` | Til, yo‘nalish, mobil menyu, til menyusi va tezkor aloqa paneli. |
| 3 | `instagram_click`, `youtube_click`, `store_link_click`, `external_click` | Tashqi kanal yoki do‘kon. Ilova o‘rnatilgani aniqlanmaydi. |
| 3 | `scroll_depth_25`, `scroll_depth_50`, `scroll_depth_75`, `scroll_depth_90`, `scroll_depth_100` | Surish mumkin bo‘lgan masofa ulushi. Pastga sakrash ham chegaralardan o‘tadi. |
| 3 | `visible_time_15`, `visible_time_30`, `visible_time_60`, `visible_time_120` | Sahifa ko‘rinib turgan soniyalar. O‘qish yoki diqqat kafolatlanmaydi. |

Hodisada `language` va `page` bor. `source` tugma joyi yoki forma turi, reklama manbasini UTM orqali ajrating. Sessiya parametrlarida `actions → hodisa → parametr` bo‘yicha tekshiring. Masalan, `actions → telegram_click → source`. Maqsadlar bo‘yicha tez takrorlangan bosishlar va brauzer bloklagan so‘rovlar yo‘qolishi mumkin.

## Haftalik hisobot

Oxirgi 7 kunni avvalgi 7 kun bilan, kam trafikda 28 kunni avvalgi 28 kun bilan solishtiring. Har bir foiz yonida surat va maxrajni yozing. Maxraj nol bo‘lsa «ma’lumot yo‘q» deb belgilang. Segmentlar — UTM, qurilma, til, kirish sahifasi va forma turi.

- **Forma konversiyasi** — lead_received bor tashriflar / barcha tashriflar. Telegramdagi tasdiqlangan murojaatlar bilan solishtiring.
- **Telegramga o‘tish** — telegram_click bor tashriflar / barcha tashriflar. Ikkala kanaldan foydalanganlarni umumiy kontakt hisobotida bir marta hisoblang.
- **Forma bosqichlari** — form_view → form_start → form_submit → lead_received. Bosqichlar orasida oldingi qadamdan keyingisiga o‘tgan tashriflar ulushini hisoblang. Tez to‘ldirgan odamda form_view bo‘lmasligi mumkin. Boshlagan barcha tashriflarni ham alohida tekshiring.
- **Tugallanmagan forma** — yakunlangan tashrifda form_start bor, lead_received yo‘q. Telegramga o‘tganlar, form_invalid va form_error guruhlarini ajrating. Maydonlar erkin tartibda to‘ldiriladi, shu sababli maydon tahriridan chiqish sababini aniq bilib bo‘lmaydi.
- **Portfolio** — project_view → project_open → telegram_click yoki lead_received. Bir xil loyiha va vaqt tartibini tekshiring. Bir sessiyada ikkala hodisaning borligi sababiy bog‘lanishni isbotlamaydi.

Telegram reklama namunasi — https://turoncore.uz/?utm_source=telegram&utm_medium=paid_social&utm_campaign=mobile_uz&utm_content=fasgo_video
Har e’lon uchun alohida utm_content tanlang. URL va UTM ga mijoz ma’lumotlarini yozmang. Savdo jamoasi Telegramda haqiqiy suhbat, mos mijoz, uchrashuv va shartnomalar sonini haftalik qayd etadi. Sayt kuzatuvi shaxsiy yozishmalarni o‘qimaydi.

## Tekshiruv va keyingi bosqich

- Har relizda `npm run build`, `node --test QA/lead-validation.test.mjs`, Playwright va Chromium mavjud muhitda `node QA/metrica.test.cjs`. Testlar ma’lumotni Yandex yoki Telegramga jo‘natmaydi.
- Productionda Check tag, tarmoq javobi va kabinetdagi maqsad hisobotini alohida tekshiring. Dastlabki hafta server natijalari bilan solishtiring. Tafovutda bloklovchi, navigatsiya, noto‘g‘ri ID va takroriy urinishlarni tekshiring.
- Webvisor o‘chiq. Sessiyani yozishdan oldin xabarnoma va rozilik, yozuvga kirish, saqlash muddati, formalarni niqoblash va sinov yozuvi bo‘yicha qaror kerak. Maydon qiymatlari, bosilgan klavishlar va shaxsiy xabarlar maxsus hodisalarga kiritilmaydi.
- 2–4 hafta bazaviy natija yig‘ilgach, eng katta yo‘qotish bo‘lgan bitta bosqichni tanlang. O‘zgarishdan keyin asosiy mezon sifatida tasdiqlangan murojaatlar ulushini kuzating.
