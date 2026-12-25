import { BellSlot, BirthdayEntry, CalendarEvent, DayOfWeek, WeeklySchedule } from '../types';

export const ZOOM_MEETING = {
  host: 'Кельманська Вероніка Антонівна',
  meetingId: '710 7349 6345',
  passcode: 'VvWPD3',
  schedulePdfUrl: './assets/aistudio/__________________________9536e0a6.pdf',
};

export const DEFAULT_BELL_SLOTS: BellSlot[] = [
  { lessonNumber: 1, start: '08:00', end: '08:35' },
  { lessonNumber: 2, start: '08:45', end: '09:20' },
  { lessonNumber: 3, start: '09:35', end: '10:10' },
  { lessonNumber: 4, start: '10:25', end: '11:00' },
  { lessonNumber: 5, start: '11:15', end: '11:50' },
];

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  1: [
    { id: 'mon-1', lessonNumber: 1, subject: 'Англійська мова', roomOrNote: 'Підручник Карпюк' },
    { id: 'mon-2', lessonNumber: 2, subject: 'Читання', roomOrNote: 'Буквар' },
    { id: 'mon-3', lessonNumber: 3, subject: 'Фіз-ра', roomOrNote: 'Спортивна форма' },
    { id: 'mon-4', lessonNumber: 4, subject: 'Письмо', roomOrNote: 'Прописи' },
    { id: 'mon-5', lessonNumber: 5, subject: 'Я досліджую світ', roomOrNote: 'Підручник Гільберг' },
  ],
  2: [
    { id: 'tue-1', lessonNumber: 1, subject: 'Фіз-ра', roomOrNote: 'Спортивна форма' },
    { id: 'tue-2', lessonNumber: 2, subject: 'Читання', roomOrNote: 'Буквар' },
    { id: 'tue-3', lessonNumber: 3, subject: 'Математика', roomOrNote: 'Підручник Скворцової' },
    { id: 'tue-4', lessonNumber: 4, subject: 'Малювання', roomOrNote: 'Альбом та фарби' },
    { id: 'tue-5', lessonNumber: 5, subject: 'Малювання', roomOrNote: 'Творча робота' },
  ],
  3: [
    { id: 'wed-1', lessonNumber: 1, subject: 'Математика', roomOrNote: 'Підручник Скворцової' },
    { id: 'wed-2', lessonNumber: 2, subject: 'Англійська мова', roomOrNote: 'Підручник Карпюк' },
    { id: 'wed-3', lessonNumber: 3, subject: 'Письмо', roomOrNote: 'Зошит у косу лінію' },
    { id: 'wed-4', lessonNumber: 4, subject: 'Я досліджую світ', roomOrNote: 'Підручник Гільберг' },
    { id: 'wed-5', lessonNumber: 5, subject: 'Праця', roomOrNote: 'Кольоровий папір та клей' },
  ],
  4: [
    { id: 'thu-1', lessonNumber: 1, subject: 'Читання', roomOrNote: 'Буквар' },
    { id: 'thu-2', lessonNumber: 2, subject: 'Математика', roomOrNote: 'Підручник Скворцової' },
    { id: 'thu-3', lessonNumber: 3, subject: 'Фіз-ра', roomOrNote: 'Спортивна форма' },
    { id: 'thu-4', lessonNumber: 4, subject: 'Письмо', roomOrNote: 'Прописи' },
    { id: 'thu-5', lessonNumber: 5, subject: 'Я досліджую світ', roomOrNote: 'Підручник Гільберг' },
  ],
  5: [
    { id: 'fri-1', lessonNumber: 1, subject: 'Читання', roomOrNote: 'Буквар' },
    { id: 'fri-2', lessonNumber: 2, subject: 'Письмо', roomOrNote: 'Зошит у косу лінію' },
    { id: 'fri-3', lessonNumber: 3, subject: 'Математика', roomOrNote: 'Підручник Скворцової' },
    { id: 'fri-4', lessonNumber: 4, subject: 'Я досліджую світ', roomOrNote: 'Підручник Гільберг' },
  ],
};

export const DAY_NAMES_UK: Record<DayOfWeek, string> = {
  1: 'Понеділок',
  2: 'Вівторок',
  3: 'Середа',
  4: 'Четвер',
  5: 'П’ятниця',
};

export const CALENDAR_EVENTS_2026_2027: CalendarEvent[] = [
  {
    id: 'cal-1',
    date: '2026-09-01',
    title: 'День знань — Перший дзвоник у 1-Г',
    category: 'school',
    description: 'Урочисте знайомство першокласників із Ліцеєм №6 та класним керівником.',
  },
  {
    id: 'cal-2',
    date: '2026-10-01',
    title: 'День захисників і захисниць України та Покрова',
    category: 'state',
    description: 'Державне і народне свято мужності, добра та вдячності захисникам.',
  },
  {
    id: 'cal-3',
    date: '2026-10-04',
    title: 'День працівників освіти (День вчителя)',
    category: 'school',
    description: 'Вітаємо нашого класного керівника Вероніку Антонівну та всіх учителів!',
  },
  {
    id: 'cal-4',
    date: '2026-10-26',
    title: 'Осінні шкільні канікули',
    category: 'school',
    description: 'Тиждень осіннього відпочинку, прогулянок у парку та читання казок.',
  },
  {
    id: 'cal-5',
    date: '2026-10-27',
    title: 'День української писемності та мови',
    category: 'state',
    description: 'Свято рідного слова — привід повторити всі букви абетки.',
  },
  {
    id: 'cal-6',
    date: '2026-12-06',
    title: 'День Святого Миколая',
    category: 'folk',
    description: 'Улюблене дитяче свято добрих справ, подарунків під подушкою та чудес.',
  },
  {
    id: 'cal-7',
    date: '2026-12-25',
    title: 'Різдво Христове',
    category: 'folk',
    description: 'Сімейне свято колядок, куті, тепла та святкового настрою.',
  },
  {
    id: 'cal-8',
    date: '2026-12-28',
    title: 'Зимові канікули',
    category: 'school',
    description: 'Зимовий відпочинок 1-Г класу: ялинка, сніжки та новорічні дива.',
  },
  {
    id: 'cal-9',
    date: '2027-01-01',
    title: 'Новий рік 2027',
    category: 'state',
    description: 'Зустрічаємо новий календарний рік із новими мріями та знаннями!',
  },
  {
    id: 'cal-10',
    date: '2027-01-22',
    title: 'День Соборності України',
    category: 'state',
    description: 'Свято єдності всіх українських земель і нашого великого народу.',
  },
  {
    id: 'cal-11',
    date: '2027-03-09',
    title: 'Шевченківські дні',
    category: 'folk',
    description: 'День народження Тараса Шевченка — читаємо вірші «Садок вишневий коло хати».',
  },
  {
    id: 'cal-12',
    date: '2027-03-22',
    title: 'Весняні шкільні канікули',
    category: 'school',
    description: 'Спостерігаємо за приходом весни, першими квітами та птахами.',
  },
  {
    id: 'cal-13',
    date: '2027-05-02',
    title: 'Великдень (Пасха)',
    category: 'folk',
    description: 'Світле весняне свято писанок, пасок та родинного затишку.',
  },
  {
    id: 'cal-14',
    date: '2027-05-20',
    title: 'День вишиванки',
    category: 'folk',
    description: 'Одягаємо красиві вишиванки до школи та милуємося українськими візерунками.',
  },
  {
    id: 'cal-15',
    date: '2027-05-28',
    title: 'Свято Останнього дзвоника',
    category: 'school',
    description: 'Підсумовуємо перший клас, радіємо успіхам 1-Г класу та зустрічаємо літо!',
  },
  {
    id: 'cal-16',
    date: '2027-06-28',
    title: 'День Конституції України',
    category: 'state',
    description: 'День головного Закону нашої держави.',
  },
  {
    id: 'cal-17',
    date: '2027-08-24',
    title: 'День Незалежності України',
    category: 'state',
    description: 'Головне державне свято України під синьо-жовтим прапором.',
  },
];

export const DEFAULT_BIRTHDAYS: BirthdayEntry[] = [
  // Січень
  { id: 'b-01-16', name: 'Фазильянов Самир', role: 'student', month: 1, day: 16 },
  // Лютий
  { id: 'b-02-11', name: 'Ляшенко Виктор', role: 'student', month: 2, day: 11 },
  { id: 'b-02-12', name: 'Пимонов Ярослав', role: 'student', month: 2, day: 12 },
  // Квітень
  { id: 'b-04-11', name: 'Сулима Іван', role: 'student', month: 4, day: 11 },
  { id: 'b-04-16-1', name: 'Плохотнюк Дарія', role: 'student', month: 4, day: 16 },
  { id: 'b-04-16-2', name: 'Остапова Вероніка', role: 'student', month: 4, day: 16 },
  { id: 'b-04-26', name: 'Гришко Глеб', role: 'student', month: 4, day: 26 },
  // Травень
  { id: 'b-05-05', name: 'Крошко Златослава', role: 'student', month: 5, day: 5 },
  { id: 'b-05-22', name: 'Колева Марія', role: 'student', month: 5, day: 22 },
  // Червень
  { id: 'b-06-07', name: 'Костилев Максим', role: 'student', month: 6, day: 7 },
  { id: 'b-06-14', name: 'Костоправов Артем', role: 'student', month: 6, day: 14 },
  { id: 'b-06-18', name: 'Цільник Софія', role: 'student', month: 6, day: 18 },
  // Липень
  { id: 'b-07-02', name: 'Катрук Варвара', role: 'student', month: 7, day: 2 },
  { id: 'b-07-09', name: 'Жук Лев', role: 'student', month: 7, day: 9 },
  // Серпень
  { id: 'b-08-01', name: 'Постєвка Кирило', role: 'student', month: 8, day: 1 },
  { id: 'b-08-11', name: 'Быков Демид', role: 'student', month: 8, day: 11 },
  { id: 'b-08-15', name: 'Пиляева Софія', role: 'student', month: 8, day: 15 },
  // Жовтень
  { id: 'b-10-05', name: 'Агеева Марія', role: 'student', month: 10, day: 5 },
  {
    id: 'b-10-18',
    name: 'Вероніка Антонівна',
    role: 'teacher',
    month: 10,
    day: 18,
    wish: 'Щиро вітаємо нашого улюбленого класного керівника 1-Г класу!',
  },
  { id: 'b-10-25', name: 'Жуков Кирил', role: 'student', month: 10, day: 25 },
  { id: 'b-10-30', name: 'Кузик Емілія', role: 'student', month: 10, day: 30 },
  // Листопад
  { id: 'b-11-14', name: 'Самухін Олександр', role: 'student', month: 11, day: 14 },
  // Грудень
  { id: 'b-12-11', name: 'Павленко Владислав', role: 'student', month: 12, day: 11 },
  { id: 'b-12-17', name: 'Дубініна Софія', role: 'student', month: 12, day: 17 },
  { id: 'b-12-25', name: 'Компанієць Мілана', role: 'student', month: 12, day: 25 },
];

