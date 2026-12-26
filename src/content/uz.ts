import type { Content } from './types';

export const uz: Content = {
  meta: {
    title: 'Khidirbek Oktyabrov, dasturchi-muhandis',
    description:
      'Khidirbek Oktyabrov — dasturchi-muhandis: 70 dan ortiq do‘konli savdo tarmog‘i uchun veb-tizimlar quradi, elektron qurilmalar loyihalaydi va ularga proshivka yozadi.',
  },
  bar: {
    work: 'Ishlar',
    path: 'Tajriba',
    contact: 'Aloqa',
    cv: 'CV yuklab olish',
    language: 'Til',
    home: 'Boshiga qaytish',
  },
  hud: {
    play: 'Ko‘rish uchun aylantiring',
    label: 'Film boblari',
    chapters: {
      intro: 'Kirish',
      badge: 'Audiobeydj',
      retail: 'Savdo tizimlari',
      usv: 'Suv usti kemasi',
    },
  },
  card: { first: 'Khidirbek', last: 'Oktyabrov', role: 'Dasturchi-muhandis' },
  hero: {
    h1: 'Khidirbek Oktyabrov, dasturchi-muhandis',
    thesis: ['Veb-tizimlar va elektron', 'qurilmalar yarataman.'],
    lede: '70 dan ortiq do‘koni bor DILMUSS kiyim-kechak tarmog‘ida ombor tizimi, onlayn do‘kon va keshbek boti ustida ishlayman. Shuningdek, platalar loyihalayman va proshivka yozaman.',
    hint: 'Ko‘rish uchun aylantiring',
  },
  about: {
    lines: [
      'Bu beydjni o‘zim loyihalaganman: platasini, korpusini va proshivkasini.',
      'DILMUSS’da dasturchi-muhandis bo‘lib ishlayman va O‘zbekiston Milliy universitetida sun’iy intellekt bo‘yicha magistraturada o‘qiyman.',
    ],
    hint: 'Ichini ochish uchun aylantirishda davom eting.',
  },
  badge: {
    title: 'Aqlli audiobeydj',
    kind: 'Sotuvchilar taqadigan qurilma. Prototip, 2026.',
    body: 'Tashqaridan oddiy ism kartasi. Ichida ikkita mikrofon bor: kun bo‘yi savdo zalidagi suhbatlarni yozadi, kechqurun zaryadga qo‘yilganda ularni Wi-Fi orqali serverga yuboradi. Maqsad: AI yordamida sotuvchilarga maslahat berish.',
    note: 'Uch qatlamini ham o‘zim qilganman: qurilma, proshivka va backend.',
  },
  hardware: {
    title: 'Bitta maxsus 4 qavatli plata',
    body: 'Hammasi o‘zim chizgan bitta 22 × 92 mm platada joylashgan: protsessor, mikrofonlar, xotira, zaryad va quvvat.',
    tags: {
      esp: 'ESP32-S3, Wi-Fi',
      mic1: '1-mikrofon',
      mic2: '2-mikrofon',
      sd: 'microSD, shifrlangan yozuvlar',
      usb: 'USB-C, zaryad',
      battery: 'Li-Po batareya',
      card: 'Almashtiriladigan ism kartasi',
      button: 'Pauza tugmasi',
    },
  },
  firmware: {
    title: 'Proshivka: C tilida, ESP-IDF’da',
    body: 'Ovoz mikrofondan servergacha besh qadamda yetib boradi.',
    steps: [
      { name: 'Yozib olish', detail: 'ikki mikrofon, I2S orqali' },
      { name: 'Shovqinni pasaytirish', detail: 'savdo zali shovqinini tozalaydi' },
      { name: 'Opus kodlash', detail: 'nutqni siqadi' },
      { name: 'AES-256', detail: 'kartaga yozishdan oldin shifrlaydi' },
      { name: 'HTTPS orqali yuborish', detail: 'zaryad paytida serverga jo‘natadi' },
    ],
    tail: 'Yozuvlarni Python’da yozilgan backend qabul qilib, qayta ishlaydi.',
  },
  retail: {
    title: 'DILMUSS: 70 dan ortiq do‘kon uchun tizimlar',
    body: '2026-yil sentyabrdan beri kiyim-kechak tarmog‘ining ichki dasturlarini quraman: ombor, onlayn do‘kon, keshbek, to‘lovlar va investor hisobotlari.',
  },
  wms: {
    beats: [
      {
        title: 'Ombor boshqaruv tizimi',
        body: 'Omborning to‘liq sikli bitta tizimda: kirim, joylashtirish, rezerv bilan terish, ko‘chirish, inventarizatsiya va qo‘l skaneri bilan ishlash.',
      },
      {
        title: 'Tovarni donalab kuzatish',
        body: 'Tovar kirimdan to do‘kon qopigacha donalab kuzatiladi. 3D xaritada omborning ikkala qavati yacheykama-yacheyka ko‘rinadi.',
      },
      {
        title: 'Kassalar bilan integratsiya',
        body: 'BILLZ POS tizimi bilan ikki tomonlama integratsiya va tovarni do‘konlarga talabga qarab taqsimlaydigan dvigatel. 2026-yil dekabrdan beri ishlab turibdi.',
      },
    ],
    facts: [
      { k: 'Jamoa', v: '2 dasturchi' },
      { k: 'Ekranlar', v: '93' },
      { k: 'Bazadagi jadvallar', v: '121' },
      { k: 'Avtomatik testlar', v: 'taxminan 1 040' },
    ],
    stack: 'TypeScript, Node.js, Express, Prisma, PostgreSQL, React, Vite, Zod, Three.js, Docker, GitHub Actions',
    tags: {
      receiving: 'Kirim',
      gate: 'Skan',
      racks: 'Ikki qavat yacheyka',
      dispatch: 'Do‘konlarga jo‘natish',
    },
  },
  shop: {
    title: 'Onlayn do‘kon',
    url: 'shop.dilmuss.com',
    body: 'Tarmoqning e-commerce platformasi. Payme va Click to‘lovlari fiskal chek bilan, kassalar bilan umumiy keshbek, rollarga bo‘lingan admin panel, kirillda ham, lotinda ham xatoni kechiradigan qidiruv.',
    stack: 'TypeScript monorepo, React 19 (SSR va client islands), NestJS, Prisma, PostgreSQL, Docker, GitHub Actions',
  },
  money: {
    items: [
      {
        title: 'Kassa Notifier',
        body: 'Bank QR to‘lovlari webhook’larini qabul qiladi, HMAC imzosini tekshiradi va 70 dan ortiq savdo nuqtasi bo‘yicha tushum hisobotini Telegram guruhlariga real vaqtda va har kuni yuboradi.',
      },
      {
        title: 'Investor hisoboti platformasi',
        body: 'POS’dan savdo va qoldiqni olib, 300 dan ortiq investor tovarlari bo‘yicha savdo, tannarxdagi to‘lov va qoldiqni hisoblaydi. Jadvallarni qo‘lda solishtirish o‘rnini tungi avtomatik sinxronizatsiya egalladi.',
      },
    ],
  },
  loyalty: {
    title: 'Keshbek boti',
    kind: 'Telegram bot va Mini App',
    body: 'Mijoz keshbek balansini ko‘radi va kassada QR karta bilan to‘laydi. Balans o‘zgarishi bilan xabar keladi.',
    facts: [
      { k: 'Qayta ishlanadigan cheklar', v: 'kuniga 10 000+' },
      { k: 'Yuklama sinovi', v: 'bir vaqtda 3 000 foydalanuvchi, xatosiz' },
    ],
    ui: { card: 'Keshbek kartasi', balance: 'Balans', amount: '48 500', show: 'Kassada ko‘rsatish' },
    chips: ['Keshbek tushdi: +12 000', 'Keshbek ishlatildi: −30 000'],
  },
  usv: {
    beats: [
      {
        title: 'Uchuvchisiz suv usti kemasi',
        body: 'Jamoamizning TEKNOFEST qayig‘i uchun avtonomiya steki. Real vaqtdagi boshqaruv Pixhawk 6X va ArduPilot’da, idrok va rejalashtirish esa ROS 2 ishlaydigan NVIDIA Jetson Orin Nano’da. Ular MAVLink 2.0 orqali bog‘langan.',
      },
      {
        title: 'Idrok, rejalashtirish va aloqa',
        body: 'LiDAR va kamera ma’lumoti TensorRT bilan tezlashtirilgan YOLOv11n modeli orqali birlashtiriladi, DWA rejalashtiruvchisi to‘siqlarni aylanib o‘tadi. 433 MHz LoRa aloqasi, ikki bosqichli favqulodda o‘chirish va jonli telemetriyali veb yer stansiyasi tizimni to‘ldiradi.',
      },
    ],
    note: 'TEKNOFEST 2025 va 2026 da qatnashdik, 2026 da finalga chiqdik.',
    stack: 'ROS 2, Python, ArduPilot, MAVLink, YOLOv11n, TensorRT, OpenCV, Jetson, LoRa',
    tags: {
      lidar: 'LiDAR',
      camera: 'Kamera, YOLOv11n',
      lora: 'LoRa 433 MHz',
      fc: 'Pixhawk 6X, ArduPilot',
      jetson: 'Jetson Orin Nano, ROS 2',
    },
  },
  outro: {
    title: 'Asosiy loyihalar shular edi.',
    body: 'Boshqa ishlar, tajribam va aloqa ma’lumotlari pastda.',
  },
  more: {
    title: 'Boshqa ishlar',
    groups: [
      {
        title: 'Qurilmalar va prototiplar',
        items: [
          {
            name: 'Interaktiv savdo maketi',
            what: 'Uy-joy savdo ofisi uchun maket. Ekranda bino, qavat yoki xonadon tanlansa, maketda o‘sha joyning chiroqlari yonadi. Apex Development uchun ikki versiya.',
            stack: 'ESP32, WebSocket/HTTP, React',
            when: '2025–2026',
          },
          {
            name: 'Yandex Alisa bilan aqlli uy',
            what: 'Ovoz bilan boshqariladigan aqlli uy prototipi: Alisa ko‘nikmasi buyruqlarni MQTT orqali ESP32 tugunlariga real vaqtda uzatadi.',
            stack: 'ESP32, MQTT, Yandex Dialogs API, C++',
          },
          {
            name: 'East Telecom uchun HRMS',
            what: 'Amaliyot davomida kadrlar boshqaruvi tizimining interfeysini Figma’da chizdim va frontend qismini yozdim.',
            stack: 'Figma, frontend',
            when: '2024',
            href: 'https://github.com/hidirbek/hrms-ET',
            hrefLabel: 'GitHub’dagi kod',
          },
        ],
      },
      {
        title: 'DILMUSS’da yana qurilganlar',
        items: [
          {
            name: 'Yagona kirish (SSO)',
            what: 'Barcha ichki ilovalar uchun OpenID Connect asosidagi bitta login: ilova bo‘yicha rollar, Telegram orqali kirish va audit jurnali.',
            stack: 'Node.js, TypeScript, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Giveaway bot',
            what: 'Telegram kanallardagi konkurslarni postdan g‘oliblargacha o‘tkazadi. Har bir tanlovning tasodifiy kaliti saqlanadi, natijani istalgan payt qayta tekshirish mumkin.',
            stack: 'Python, Telegram Bot API',
            when: '2026',
          },
          {
            name: 'Shtrix-kod skaneri',
            what: 'Telefon kamerasi bilan shtrix-kod skanerlanadi va narx, qoldiq, sotuv ko‘rinadi. Ma’lumot 30 000 tovarli lokal nusxadan bir zumda keladi.',
            stack: 'React, Express, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Mikrobloger vaucherlari',
            what: 'Blogerlar bilan hamkorlikni rejalashtirilgan tashrifdan vaucher va topshirilgan videolargacha kuzatadi. Har bir qadamni state machine himoyalaydi.',
            stack: 'React, Express, Prisma, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Mobil ilova',
            what: 'Do‘kon iOS va Android’da bitta kod bazasidan: katalog, keshbek QR kartasi, Click va Payme bilan to‘lov. Ishlab chiqilmoqda.',
            stack: 'React Native, Expo',
            when: '2026',
          },
          {
            name: 'Eng yaqin filial boti',
            what: 'Telegram’da lokatsiya yuborilsa, eng yaqin do‘kon manzili, ish vaqti va yo‘nalishi keladi: o‘zbek, rus yoki ingliz tilida.',
            stack: 'Python, Telegram Bot API',
            when: '2026',
          },
          {
            name: 'Control Center prototipi',
            what: 'Tijorat nazorati paneli: zaxira yoshi, sekin sotilayotgan artikullar, do‘konlararo qayta taqsimot takliflari, bo‘limlararo murojaatlar va KPI.',
            stack: 'React, Vite, TypeScript',
            when: '2026',
          },
        ],
      },
    ],
  },
  path: {
    title: 'Tajriba va ta’lim',
    workTitle: 'Ish',
    work: [
      { when: '09/2026 – hozir', role: 'Dasturchi-muhandis', org: 'DILMUSS' },
      { when: '08/2025 – 07/2026', role: 'IT va robototexnika bosh o‘qituvchisi', org: 'Top Level School' },
      { when: '06/2025 – 06/2026', role: 'Robototexnika mentori', org: 'Mars IT School' },
      {
        when: '03/2026 – 04/2026',
        role: 'Dasturchi',
        org: 'Apex Development',
        note: 'Savdo bo‘limi uchun interaktiv prototip, v2.0',
      },
      { when: '03/2025 – 03/2026', role: 'Embedded dasturchi', org: 'SmartRobotics MCHJ' },
      {
        when: '09/2025 – 10/2025',
        role: 'Dasturchi',
        org: 'Apex Development',
        note: 'Savdo bo‘limi uchun interaktiv prototip, v1.0',
      },
      { when: '06/2024 – 08/2024', role: 'Dasturchi', org: 'East Telecom' },
      { when: '02/2023 – 08/2023', role: 'Frontend mentori', org: 'Richmond School' },
    ],
    eduTitle: 'Ta’lim',
    edu: [
      { when: '09/2025 – hozir', role: 'Magistratura, sun’iy intellekt', org: 'O‘zbekiston Milliy universiteti' },
      {
        when: '09/2021 – 07/2025',
        role: 'Bakalavr, elektrotexnika va kompyuter muhandisligi',
        org: 'Toshkent shahridagi Ajou universiteti',
      },
    ],
    coursesTitle: 'Kurslar',
    courses: [
      { when: '12/2022 – 05/2023', role: 'Backend', org: 'Najot Ta’lim' },
      { when: '06/2022 – 11/2022', role: 'Front-end', org: 'Najot Ta’lim' },
    ],
    langsTitle: 'Tillar',
    langs: [
      { k: 'O‘zbek', v: 'ona tili' },
      { k: 'Rus', v: 'yuqori daraja' },
      { k: 'Ingliz', v: 'B2' },
    ],
  },
  skills: {
    title: 'Texnologiyalar',
    groups: [
      {
        name: 'Backend',
        items: 'Node.js, TypeScript, Express, NestJS, PostgreSQL, MongoDB, Redis, Prisma, REST, GraphQL, Telegram botlar, Docker',
      },
      {
        name: 'Frontend',
        items: 'React, Redux, JavaScript (ES6+), HTML, CSS, Sass, Tailwind, Bootstrap, Three.js',
      },
      {
        name: 'Embedded',
        items: 'ESP32, ESP32-S3 va ESP32-C3, ESP-IDF, Arduino (Uno, Nano, Mega), Raspberry Pi, Jetson Orin Nano, Pixhawk va SIYI',
      },
      { name: 'Yana', items: 'Python, C, Java, ROS 2, KiCad' },
    ],
  },
  contact: {
    title: ['Aloqa'],
    body: 'Shu yerdan, email yoki Telegram orqali yozing.',
    links: { email: 'Email', telegram: 'Telegram', github: 'GitHub', cv: 'CV yuklab olish (PDF)' },
    form: {
      name: 'Ismingiz',
      contact: 'Email yoki Telegram',
      message: 'Xabar',
      send: 'Xabarni yuborish',
      sending: 'Yuborilmoqda…',
      sent: 'Xabar yuborildi. Tez orada javob beraman.',
      again: 'Yana xabar yozish',
      errors: {
        name: 'Ismingizni kiriting.',
        contact: 'Javob yozishim uchun email yoki Telegram kiriting.',
        message: 'Kamida 10 ta belgi yozing.',
        rate: 'Bu manzildan juda ko‘p xabar keldi. Bir necha daqiqadan keyin urinib ko‘ring.',
        save: 'Xabar saqlanmadi. Menga Telegram orqali yozing.',
        network: 'Server bilan aloqa yo‘q. Internetni tekshirib, qayta yuboring.',
      },
    },
  },
  footer: {
    rights: '© 2026 Khidirbek Oktyabrov',
    colophon: 'Filmdagi beydj haqiqiy plata va korpus fayllaridan chizilgan. React, Three.js va Node.js’da qurilgan.',
    stats: {
      text: 'Tashriflarni Yandex Metrika sanaydi, u cookie fayllaridan foydalanadi.',
      link: 'Qanday o‘chiriladi',
      href: 'https://yandex.com/support/metrica/en/general/opt-out',
    },
  },
};
