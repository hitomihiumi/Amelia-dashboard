import type { Dict } from "../types";
import type { docs as en } from "../en/docs";

export const docs: Dict<typeof en> = {
  header: {
    searchPlaceholder: "Поиск по документации…",
  },
  kbar: {
    sectionNavigation: "Навигация",
    sectionDocumentation: "Документация",
    sectionTheme: "Тема",
    home: "Главная",
    homeKeywords: "главная, домашняя страница, home, landing page",
    lightMode: "Светлая тема",
    darkMode: "Тёмная тема",
    themeKeywords:
      "светлая тема, тёмная тема, тема, переключить, оформление, light mode, dark mode, theme",
    defaultKeywords: "{title}, документация, docs, documentation",
  },
  page: {
    label: "Страница",
    onThisPage: "На этой странице",
    lastUpdate: "Обновлено: {date}",
    viewOnGithub: "Открыть на GitHub",
    thumbnailAlt: "Миниатюра: {title}",
  },
  catalog: {
    search: "Найти команду",
    all: "Все",
    empty: "Ничего не найдено. Попробуйте слово покороче или другую категорию.",
    count: "{count, plural, one {# команда} few {# команды} many {# команд} other {# команды}}",
    options: "Параметры",
    categories: {
      mod: "Модерация",
      eco: "Экономика",
      user: "Профиль и уровни",
      ai: "Чат с ИИ",
      setting: "Настройки сервера",
      custom: "Сообщения и сценарии",
      antiscraper: "Анти-скрейпер",
      util: "Утилиты",
      bot: "Бот",
      root: "Развлечения",
    },
  },
  tldr: "Коротко",
  mdx: {
    errorTitle: "Не удалось отобразить содержимое",
    errorText: "При отображении этого содержимого произошла ошибка. Попробуйте обновить страницу.",
  },
};
