import type { Dict } from "../types";
import type { docs as en } from "../en/docs";

export const docs: Dict<typeof en> = {
  header: {
    searchPlaceholder: "Пошук у документації…",
  },
  kbar: {
    sectionNavigation: "Навігація",
    sectionDocumentation: "Документація",
    sectionTheme: "Тема",
    home: "Головна",
    homeKeywords: "головна, домашня сторінка, home, landing page",
    lightMode: "Світла тема",
    darkMode: "Темна тема",
    themeKeywords:
      "світла тема, темна тема, тема, перемкнути, оформлення, light mode, dark mode, theme",
    defaultKeywords: "{title}, документація, docs, documentation",
  },
  page: {
    label: "Сторінка",
    onThisPage: "На цій сторінці",
    lastUpdate: "Оновлено: {date}",
    viewOnGithub: "Відкрити на GitHub",
    thumbnailAlt: "Мініатюра: {title}",
  },
  catalog: {
    search: "Знайти команду",
    all: "Усі",
    empty: "Нічого не знайдено. Спробуйте коротше слово або іншу категорію.",
    count: "{count, plural, one {# команда} few {# команди} many {# команд} other {# команди}}",
    options: "Параметри",
    categories: {
      mod: "Модерація",
      eco: "Економіка",
      user: "Профіль і рівні",
      ai: "Чат із ШІ",
      setting: "Налаштування сервера",
      custom: "Повідомлення та сценарії",
      antiscraper: "Анти-скрейпер",
      util: "Утиліти",
      bot: "Бот",
      root: "Розваги",
    },
  },
  tldr: "Коротко",
  mdx: {
    errorTitle: "Не вдалося показати вміст",
    errorText: "Під час показу цього вмісту сталася помилка. Спробуйте оновити сторінку.",
  },
};
