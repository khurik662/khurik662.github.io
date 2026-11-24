// ─────────────────────────────────────────────────────────────
//  Everything you might want to edit lives in this file.
//  Fill in the empty contact fields and they appear on the site.
// ─────────────────────────────────────────────────────────────

export const PROFILE = {
  handle: 'khurik662',
  name: 'khurik662',            // your real name, e.g. 'Ivan Petrov'
  github: 'https://github.com/khurik662',
  email: '',                    // e.g. 'you@example.com'
  telegram: '',                 // e.g. 'https://t.me/yourname'
  linkedin: '',                 // e.g. 'https://linkedin.com/in/yourname'
  resume: '',                   // e.g. 'assets/resume.pdf'
};

export const PROJECTS = [
  {
    id: 'ctps',
    side: 1, // 1 = right wall, -1 = left wall
    accent: '#ffb547',
    effect: 'slideshow',
    images: [
      'assets/ctps/01-club-floor.jpg',
      'assets/ctps/02-checkout.jpg',
      'assets/ctps/03-owner-report.jpg',
      'assets/ctps/04-inventory.jpg',
    ],
    repo: 'https://github.com/khurik662/ctps-showcase',
    live: null,
    tags: ['Local-first', 'POS', 'Inventory', 'Reporting'],
    en: {
      title: 'CTPS',
      subtitle: 'Gaming club operations',
      medium: 'Local app · Point of sale',
      short: 'See which stations are free, charge for play and purchases, and reconcile the shift.',
      body: [
        'A local prototype for running a gaming club: live station status, play sessions, checkout, stock, and an owner report that traces every sale.',
        'All screenshots come from the same clean demo run with a fictional club and sample transactions.',
      ],
      features: [
        ['Club floor', 'Free, occupied, and maintenance stations at a glance, with elapsed time, hourly rate, and the running bill.'],
        ['Checkout', 'One itemised bill for play time and products.'],
        ['Owner report', 'Payments traced back to bills, plus cost of sales and gross margin.'],
        ['Stock', 'Packaged products, ingredients, and how many portions can still be prepared.'],
      ],
      captions: ['Club floor', 'Checkout', 'Owner report', 'Stock and ingredients'],
      bubble: 'Gaming club software: stations, bills, and stock in one app.',
    },
    ru: {
      title: 'CTPS',
      subtitle: 'Управление игровым клубом',
      medium: 'Локальное приложение · касса',
      short: 'Видно, какие станции свободны. Можно взять оплату за игру и покупки и закрыть смену.',
      body: [
        'Локальный прототип для игрового клуба: статус станций в реальном времени, игровые сессии, касса, склад и отчёт владельца, где видна каждая продажа.',
        'Все скриншоты сделаны в одном демо-прогоне с вымышленным клубом и тестовыми операциями.',
      ],
      features: [
        ['Зал', 'Свободные, занятые и станции на обслуживании. Видны время сессии, тариф и текущий счёт.'],
        ['Касса', 'Один подробный счёт за игровое время и товары.'],
        ['Отчёт владельца', 'Платежи привязаны к счетам. Есть себестоимость и валовая маржа.'],
        ['Склад', 'Товары, ингредиенты и сколько порций ещё можно приготовить.'],
      ],
      captions: ['Зал клуба', 'Касса', 'Отчёт владельца', 'Склад и ингредиенты'],
      bubble: 'Софт для игрового клуба: станции, счета и склад в одном приложении.',
    },
  },
  {
    id: 'cars',
    side: -1,
    accent: '#5cf2ff',
    effect: 'parallax',
    images: ['assets/cars/main-car.png', 'assets/cars/order-car.png'],
    repo: 'https://github.com/khurik662/cars',
    live: 'https://khurik662.github.io/cars/',
    tags: ['Angular', 'SPA', 'REST API', 'Forms'],
    en: {
      title: 'Cars',
      subtitle: 'Car-rental web app',
      medium: 'Angular · Single-page app',
      short: 'An Angular car-rental demo with a filterable catalog and a booking enquiry form.',
      body: [
        'A single-page Angular app: browse the fleet, filter the catalog, and send a booking enquiry for the selected car.',
        'The catalog and filters load from a third-party API. The live demo is deployed on GitHub Pages.',
      ],
      features: [
        ['Catalog', 'Cars load from an API and can be filtered on the fly.'],
        ['Booking form', 'Sends the selected car, name, and phone number as an enquiry.'],
        ['Deployed', 'Compiled build served from GitHub Pages.'],
      ],
      captions: ['Landing page', 'Booking'],
      bubble: 'This one is live. Click the frame to try it.',
    },
    ru: {
      title: 'Cars',
      subtitle: 'Сервис аренды автомобилей',
      medium: 'Angular · SPA',
      short: 'Демо аренды авто на Angular: каталог с фильтрами и форма заявки на бронирование.',
      body: [
        'Одностраничное приложение на Angular: можно посмотреть автопарк, отфильтровать каталог и отправить заявку на выбранную машину.',
        'Каталог и фильтры работают через сторонний API. Живое демо размещено на GitHub Pages.',
      ],
      features: [
        ['Каталог', 'Машины загружаются из API и фильтруются на лету.'],
        ['Форма брони', 'Отправляет выбранную машину, имя и телефон как заявку.'],
        ['Деплой', 'Собранный билд работает на GitHub Pages.'],
      ],
      captions: ['Главная', 'Бронирование'],
      bubble: 'Этот проект работает вживую. Нажми на раму и попробуй.',
    },
  },
  {
    id: 'emodet',
    side: 1,
    accent: '#7dff9b',
    effect: 'scan',
    images: ['assets/emodet/preview.jpg'],
    gif: 'assets/emodet/demo.gif',
    repo: 'https://github.com/khurik662/EmoDet_cl',
    live: null,
    tags: ['Python', 'Flask', 'OpenCV', 'DeepFace', 'JavaScript'],
    en: {
      title: 'EmoDet',
      subtitle: 'Facial expression detection',
      medium: 'Python · Computer vision',
      short: 'A computer vision demo that estimates facial expression labels from webcam frames.',
      body: [
        'Two interfaces share one DeepFace detector: a Flask browser app that analyses frames sent from the webcam, and an OpenCV desktop app with a live preview.',
        'The browser draws face boxes and expression scores on top of the video. A /health endpoint shows whether the server is running.',
      ],
      features: [
        ['Browser mode', 'Flask serves the UI and analyses frames posted to /analyze.'],
        ['Desktop mode', 'OpenCV captures and annotates frames. P pauses and Q quits.'],
        ['Shared detector', 'One detector module handles face detection and scoring for both modes.'],
      ],
      pipeline: ['Webcam', 'Flask', 'DeepFace + OpenCV', 'Overlay & scores'],
      captions: ['Web interface'],
      bubble: 'Computer vision: Python reads facial expressions from a webcam.',
    },
    ru: {
      title: 'EmoDet',
      subtitle: 'Распознавание выражений лица',
      medium: 'Python · Компьютерное зрение',
      short: 'Демо компьютерного зрения: определяет выражение лица по кадрам с веб-камеры.',
      body: [
        'Два интерфейса используют один детектор DeepFace: веб-приложение на Flask анализирует кадры с камеры, а десктопное приложение на OpenCV показывает живое превью.',
        'Браузер рисует рамки лиц и оценки выражений прямо поверх видео. По адресу /health видно, работает ли сервер.',
      ],
      features: [
        ['Веб-режим', 'Flask отдаёт интерфейс и анализирует кадры, присланные на /analyze.'],
        ['Десктоп', 'OpenCV снимает и размечает кадры. P ставит паузу, Q закрывает.'],
        ['Общий детектор', 'Один модуль отвечает за поиск лиц и оценки в обоих режимах.'],
      ],
      pipeline: ['Веб-камера', 'Flask', 'DeepFace + OpenCV', 'Разметка и оценки'],
      captions: ['Веб-интерфейс'],
      bubble: 'Компьютерное зрение: Python читает выражение лица с камеры.',
    },
  },
];

export const I18N = {
  en: {
    loading: 'Preparing the gallery',
    enter: 'Enter the gallery',
    eyebrow: 'Interactive portfolio',
    heroTitle: 'Selected works',
    heroBy: 'by',
    heroBio: 'I build local operations software, web demos, and Python computer vision projects.',
    scroll: 'Scroll to start the tour',
    keys: 'Scroll · ↑ ↓ · Space',
    open: 'Open exhibit',
    code: 'Source code',
    live: 'Live demo',
    tryLive: 'Launch live demo',
    exhibit: 'Exhibit',
    features: 'What it does',
    pipeline: 'How it works',
    stack: 'Tags',
    close: 'Close',
    view: 'View',
    hi: 'Hi! Scroll and I’ll show you around.',
    clicks: ['Hey, that tickles!', 'I’m the tour guide here.', 'Built with Three.js, not a single 3D model file.', 'Keep scrolling, there’s more.'],
    finalBubble: 'Thanks for visiting! Let’s talk?',
    finalEyebrow: 'End of the exhibition',
    finalTitle: 'Let’s build something together.',
    finalText: 'Open to work and interesting projects. The fastest way to reach me is below.',
    stops: ['Entrance', 'CTPS', 'Cars', 'EmoDet', 'Contact'],
    contact: 'Contact',
    resume: 'Résumé',
    profile: 'GitHub profile',
    noWebgl: 'Your browser can’t render the 3D gallery, so here is the plain version.',
  },
  ru: {
    loading: 'Готовим галерею',
    enter: 'Войти в галерею',
    eyebrow: 'Интерактивное портфолио',
    heroTitle: 'Избранные работы',
    heroBy: '',
    heroBio: 'Делаю софт для локального бизнеса, веб-демо и проекты по компьютерному зрению на Python.',
    scroll: 'Скролль, чтобы начать экскурсию',
    keys: 'Скролл · ↑ ↓ · Пробел',
    open: 'Открыть экспонат',
    code: 'Исходный код',
    live: 'Живое демо',
    tryLive: 'Запустить демо',
    exhibit: 'Экспонат',
    features: 'Что умеет',
    pipeline: 'Как работает',
    stack: 'Теги',
    close: 'Закрыть',
    view: 'Смотреть',
    hi: 'Привет! Скролль, я всё покажу.',
    clicks: ['Эй, щекотно!', 'Я здесь экскурсовод.', 'Я сделан на Three.js без единой 3D-модели.', 'Скролль дальше, там ещё интереснее.'],
    finalBubble: 'Спасибо, что зашли! Поговорим?',
    finalEyebrow: 'Конец экспозиции',
    finalTitle: 'Давайте сделаем что-то вместе.',
    finalText: 'Открыт к работе и интересным проектам. Связаться со мной быстрее всего так:',
    stops: ['Вход', 'CTPS', 'Cars', 'EmoDet', 'Контакты'],
    contact: 'Контакты',
    resume: 'Резюме',
    profile: 'Профиль GitHub',
    noWebgl: 'Браузер не может показать 3D-галерею, поэтому вот обычная версия.',
  },
};

export const TECH = ['Python', 'JavaScript', 'Angular', 'Flask', 'OpenCV', 'DeepFace'];
