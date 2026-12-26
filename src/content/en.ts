import type { Content } from './types';

export const en: Content = {
  meta: {
    title: 'Khidirbek Oktyabrov, software engineer',
    description:
      'Khidirbek Oktyabrov is a software engineer who builds web systems for a 70+ store retail chain and designs electronic devices and their firmware.',
  },
  bar: {
    work: 'Work',
    path: 'Experience',
    contact: 'Contact',
    cv: 'Download CV',
    language: 'Language',
    home: 'Back to the start',
  },
  hud: {
    play: 'Scroll to play',
    label: 'Film chapters',
    chapters: {
      intro: 'Intro',
      badge: 'Audio badge',
      retail: 'Retail systems',
      usv: 'Surface vehicle',
    },
  },
  card: { first: 'Khidirbek', last: 'Oktyabrov', role: 'Software Engineer' },
  hero: {
    h1: 'Khidirbek Oktyabrov, software engineer',
    thesis: ['I build web systems', 'and electronic devices.'],
    lede: 'At DILMUSS, a chain of 70+ clothing stores, I work on the warehouse system, the online shop and the loyalty bot. I also design circuit boards and write firmware.',
    hint: 'Scroll to play',
  },
  about: {
    lines: [
      'This badge is my own design: the circuit board, the case and the firmware.',
      'I work as a software engineer at DILMUSS and study for a master’s degree in artificial intelligence at the National University of Uzbekistan.',
    ],
    hint: 'Keep scrolling to open it.',
  },
  badge: {
    title: 'Smart Audio Badge',
    kind: 'A wearable for retail sales staff. Prototype, 2026.',
    body: 'From the outside it is an ordinary name card. Inside are two microphones: it records sales-floor conversations all day and, on the charger in the evening, uploads them over Wi-Fi for AI-based coaching.',
    note: 'I built all three layers: hardware, firmware and backend.',
  },
  hardware: {
    title: 'One custom 4-layer board',
    body: 'Everything sits on a single 22 × 92 mm PCB that I designed: processor, microphones, storage, charging and power.',
    tags: {
      esp: 'ESP32-S3, Wi-Fi',
      mic1: 'Microphone 1',
      mic2: 'Microphone 2',
      sd: 'microSD, encrypted recordings',
      usb: 'USB-C, charging',
      battery: 'Li-Po battery',
      card: 'Swappable name card',
      button: 'Pause button',
    },
  },
  firmware: {
    title: 'Firmware in C on ESP-IDF',
    body: 'Sound travels from the microphones to the server in five steps.',
    steps: [
      { name: 'Capture', detail: 'two microphones over I2S' },
      { name: 'Noise suppression', detail: 'cleans up the sales-floor noise' },
      { name: 'Opus encoding', detail: 'compresses speech' },
      { name: 'AES-256', detail: 'encrypts before writing to the card' },
      { name: 'HTTPS upload', detail: 'sends to the server while charging' },
    ],
    tail: 'A Python backend receives and processes the recordings.',
  },
  retail: {
    title: 'DILMUSS: systems for 70+ stores',
    body: 'Since September 2026 I’ve been building the internal software of a fashion retail chain: warehouse, online shop, loyalty, payments and investor reporting.',
  },
  wms: {
    beats: [
      {
        title: 'Warehouse management system',
        body: 'The full warehouse cycle in one system: receiving, putaway, picking with reservations, transfers, stocktaking and handheld-scanner workflows.',
      },
      {
        title: 'Piece-level tracking',
        body: 'Goods are tracked piece by piece from receiving to the store bag. A 3D map shows both floors of the warehouse, cell by cell.',
      },
      {
        title: 'Integration with the tills',
        body: 'Two-way integration with the BILLZ POS system, plus a demand-based allocation engine that distributes stock across stores. In production since December 2026.',
      },
    ],
    facts: [
      { k: 'Team', v: '2 developers' },
      { k: 'Screens', v: '93' },
      { k: 'Database tables', v: '121' },
      { k: 'Automated tests', v: 'about 1,040' },
    ],
    stack: 'TypeScript, Node.js, Express, Prisma, PostgreSQL, React, Vite, Zod, Three.js, Docker, GitHub Actions',
    tags: {
      receiving: 'Receiving',
      gate: 'Scan',
      racks: 'Two floors of cells',
      dispatch: 'Dispatch to stores',
    },
  },
  shop: {
    title: 'Online shop',
    url: 'shop.dilmuss.com',
    body: 'The chain’s e-commerce platform. Payme and Click payments with fiscal receipts, cashback shared with the tills, a role-based admin panel, and search that forgives typos in both Cyrillic and Latin.',
    stack: 'TypeScript monorepo, React 19 with SSR and client islands, NestJS, Prisma, PostgreSQL, Docker, GitHub Actions',
  },
  money: {
    items: [
      {
        title: 'Kassa Notifier',
        body: 'Receives bank QR payment webhooks, verifies their HMAC signatures and sends real-time and daily per-store revenue reports to Telegram groups for 70+ points of sale.',
      },
      {
        title: 'Investor reporting platform',
        body: 'Pulls sales and stock from the POS and calculates sales, cost-based payouts and remaining stock for goods supplied by 300+ investors. Nightly syncs replaced manual spreadsheet reconciliation.',
      },
    ],
  },
  loyalty: {
    title: 'Loyalty bot',
    kind: 'Telegram bot and Mini App',
    body: 'Customers check their cashback balance and pay with a QR card at the checkout. Every balance change arrives as a notification.',
    facts: [
      { k: 'Receipts processed', v: '10,000+ a day' },
      { k: 'Load test', v: '3,000 concurrent users, zero errors' },
    ],
    ui: { card: 'Cashback card', balance: 'Balance', amount: '48 500', show: 'Show at checkout' },
    chips: ['Cashback received: +12 000', 'Cashback used: −30 000'],
  },
  usv: {
    beats: [
      {
        title: 'Unmanned surface vehicle',
        body: 'The autonomy stack for our team’s TEKNOFEST boat. A Pixhawk 6X with ArduPilot handles real-time control; an NVIDIA Jetson Orin Nano running ROS 2 handles perception and planning. They talk over MAVLink 2.0.',
      },
      {
        title: 'Perception, planning and communication',
        body: 'LiDAR and camera data are fused with a TensorRT-accelerated YOLOv11n model, and a DWA planner steers around obstacles. A 433 MHz LoRa link, a dual-stage emergency cutoff and a web-based ground control station with live telemetry complete the system.',
      },
    ],
    note: 'We competed at TEKNOFEST in 2025 and 2026, and reached the final in 2026.',
    stack: 'ROS 2, Python, ArduPilot, MAVLink, YOLOv11n, TensorRT, OpenCV, Jetson, LoRa',
    tags: {
      lidar: 'LiDAR',
      camera: 'Camera, YOLOv11n',
      lora: 'LoRa 433 MHz',
      fc: 'Pixhawk 6X, ArduPilot',
      jetson: 'Jetson Orin Nano, ROS 2',
    },
  },
  outro: {
    title: 'Those were the main projects.',
    body: 'More work, my experience and contact details are below.',
  },
  more: {
    title: 'More work',
    groups: [
      {
        title: 'Hardware and prototypes',
        items: [
          {
            name: 'Interactive sales model',
            what: 'A physical scale model for a housing sales office. Choose a building, floor or apartment on screen and the matching LEDs light up on the model. Two versions for Apex Development.',
            stack: 'ESP32, WebSocket/HTTP, React',
            when: '2025–2026',
          },
          {
            name: 'Smart home with Yandex Alice',
            what: 'A voice-controlled smart home prototype: an Alice skill relays commands to ESP32 nodes over MQTT in real time.',
            stack: 'ESP32, MQTT, Yandex Dialogs API, C++',
          },
          {
            name: 'HRMS for East Telecom',
            what: 'Designed the interface in Figma and built the frontend of an HR management system during my internship.',
            stack: 'Figma, frontend',
            when: '2024',
            href: 'https://github.com/hidirbek/hrms-ET',
            hrefLabel: 'Code on GitHub',
          },
        ],
      },
      {
        title: 'Also built at DILMUSS',
        items: [
          {
            name: 'Single sign-on',
            what: 'One login for every internal app over OpenID Connect, with per-app roles, Telegram login and an audit log.',
            stack: 'Node.js, TypeScript, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Giveaway bot',
            what: 'Runs Telegram channel giveaways from the post to the winners. Every draw keeps its random seed, so any result can be verified again.',
            stack: 'Python, Telegram Bot API',
            when: '2026',
          },
          {
            name: 'Barcode scanner app',
            what: 'Scan a barcode with a phone camera to see price, stock and sales, served instantly from a local mirror of 30,000 products.',
            stack: 'React, Express, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Micro-blogger vouchers',
            what: 'Tracks blogger collaborations from the planned store visit to the voucher and the delivered videos. A state machine guards every step.',
            stack: 'React, Express, Prisma, PostgreSQL',
            when: '2026',
          },
          {
            name: 'Mobile app',
            what: 'The shop on iOS and Android from one codebase: catalogue, cashback QR card, checkout with Click and Payme. In development.',
            stack: 'React Native, Expo',
            when: '2026',
          },
          {
            name: 'Nearest-store bot',
            what: 'Send a location in Telegram and get the nearest store with its address, opening hours and directions, in Uzbek, Russian or English.',
            stack: 'Python, Telegram Bot API',
            when: '2026',
          },
          {
            name: 'Control Center prototype',
            what: 'A commercial control dashboard: stock ageing, slow-moving articles, redistribution proposals between stores, cross-team tickets and KPIs.',
            stack: 'React, Vite, TypeScript',
            when: '2026',
          },
        ],
      },
    ],
  },
  path: {
    title: 'Experience and education',
    workTitle: 'Work',
    work: [
      { when: '09/2026 – present', role: 'Software Engineer', org: 'DILMUSS' },
      { when: '08/2025 – 07/2026', role: 'IT and Robotics Head Teacher', org: 'Top Level School' },
      { when: '06/2025 – 06/2026', role: 'Robotics Mentor', org: 'Mars IT School' },
      {
        when: '03/2026 – 04/2026',
        role: 'Software Developer',
        org: 'Apex Development',
        note: 'Interactive prototype for the sales department, v2.0',
      },
      { when: '03/2025 – 03/2026', role: 'Embedded Developer', org: 'SmartRobotics MCHJ' },
      {
        when: '09/2025 – 10/2025',
        role: 'Software Developer',
        org: 'Apex Development',
        note: 'Interactive prototype for the sales department, v1.0',
      },
      { when: '06/2024 – 08/2024', role: 'Software Developer', org: 'East Telecom' },
      { when: '02/2023 – 08/2023', role: 'Frontend Mentor', org: 'Richmond School' },
    ],
    eduTitle: 'Education',
    edu: [
      {
        when: '09/2025 – present',
        role: 'Master’s degree, Artificial Intelligence',
        org: 'National University of Uzbekistan',
      },
      {
        when: '09/2021 – 07/2025',
        role: 'Bachelor’s degree, Electrical and Computer Engineering',
        org: 'Ajou University in Tashkent',
      },
    ],
    coursesTitle: 'Courses',
    courses: [
      { when: '12/2022 – 05/2023', role: 'Backend', org: 'Najot Ta’lim' },
      { when: '06/2022 – 11/2022', role: 'Front-end', org: 'Najot Ta’lim' },
    ],
    langsTitle: 'Languages',
    langs: [
      { k: 'Uzbek', v: 'native' },
      { k: 'Russian', v: 'advanced' },
      { k: 'English', v: 'B2' },
    ],
  },
  skills: {
    title: 'Tools',
    groups: [
      {
        name: 'Backend',
        items: 'Node.js, TypeScript, Express, NestJS, PostgreSQL, MongoDB, Redis, Prisma, REST, GraphQL, Telegram bots, Docker',
      },
      {
        name: 'Frontend',
        items: 'React, Redux, JavaScript (ES6+), HTML, CSS, Sass, Tailwind, Bootstrap, Three.js',
      },
      {
        name: 'Embedded',
        items: 'ESP32, ESP32-S3 and ESP32-C3, ESP-IDF, Arduino (Uno, Nano, Mega), Raspberry Pi, Jetson Orin Nano, Pixhawk with SIYI',
      },
      { name: 'Also', items: 'Python, C, Java, ROS 2, KiCad' },
    ],
  },
  contact: {
    title: ['Contact'],
    body: 'Write to me here, by email or on Telegram.',
    links: { email: 'Email', telegram: 'Telegram', github: 'GitHub', cv: 'Download CV (PDF)' },
    form: {
      name: 'Your name',
      contact: 'Email or Telegram',
      message: 'Message',
      send: 'Send message',
      sending: 'Sending…',
      sent: 'Message sent. I’ll reply soon.',
      again: 'Write another message',
      errors: {
        name: 'Enter your name.',
        contact: 'Enter an email or Telegram so I can reply.',
        message: 'Write at least 10 characters.',
        rate: 'Too many messages from this address. Try again in a few minutes.',
        save: 'The message could not be saved. Write to me on Telegram instead.',
        network: 'No connection to the server. Check your internet and send again.',
      },
    },
  },
  footer: {
    rights: '© 2026 Khidirbek Oktyabrov',
    colophon: 'The badge in the film is rendered from the real board and case files. Built with React, Three.js and Node.js.',
    stats: {
      text: 'Visits are counted by Yandex Metrica, which uses cookies.',
      link: 'How to opt out',
      href: 'https://yandex.com/support/metrica/en/general/opt-out',
    },
  },
};
