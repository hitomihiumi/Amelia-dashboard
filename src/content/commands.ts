// Generated from the bot's slash command definitions. Edit descriptions in the bot, then refresh this list.
export type CommandCategory = "mod" | "eco" | "user" | "ai" | "setting" | "custom" | "antiscraper" | "util" | "bot" | "root";

export interface CommandInfo {
  category: CommandCategory;
  name: string;
  description: { en: string; ru: string; uk: string };
  options: string[];
}

/**
 * Categories whose commands are registered as top-level slash commands (`/ban`) instead of
 * sub-commands of the category (`/eco work`). Mirrors `standalone` in the bot's manifests.
 */
const STANDALONE: CommandCategory[] = ["mod", "root"];

/** What a member types in Discord: `/ban` for standalone commands, `/eco work` for the rest. */
export function commandPath(c: Pick<CommandInfo, "category" | "name">): string {
  return STANDALONE.includes(c.category) ? `/${c.name}` : `/${c.category} ${c.name}`;
}

/** The part shared by every command of a category, e.g. `/eco`; `null` for standalone ones. */
export function groupPrefix(category: CommandCategory): string | null {
  return STANDALONE.includes(category) ? null : `/${category}`;
}

export const COMMANDS: CommandInfo[] = [
  { category: "ai", name: "ask", description: { en: "Ask Amelia something.", ru: "Задать вопрос Амелии.", uk: "Поставити запитання Амелії." }, options: ["message", "image", "file"] },
  { category: "ai", name: "memory", description: { en: "See what Amelia remembers about you, and make her forget it.", ru: "Посмотреть, что Амелия помнит о тебе, и заставить её это забыть.", uk: "Подивитися, що Амелія пам'ятає про тебе, і змусити її це забути." }, options: [] },
  { category: "ai", name: "reset", description: { en: "Make Amelia forget the recent conversation in this channel.", ru: "Заставить Амелию забыть недавний разговор в этом канале.", uk: "Змусити Амелію забути нещодавню розмову в цьому каналі." }, options: [] },
  { category: "ai", name: "usage", description: { en: "See how much of your AI chat limits you have used.", ru: "Посмотреть, сколько лимитов чата с ИИ ты использовал.", uk: "Подивитися, скільки лімітів чату зі ШІ ти використав." }, options: [] },
  { category: "antiscraper", name: "check", description: { en: "Show what the anti-scraper knows about an account.", ru: "Показать, что анти-скрейпер знает об аккаунте.", uk: "Показати, що анти-скрейпер знає про акаунт." }, options: ["user"] },
  { category: "antiscraper", name: "honeypot", description: { en: "Create or remove a trap channel for self-bots.", ru: "Создать или убрать канал-ловушку для self-ботов.", uk: "Створити або прибрати канал-пастку для self-ботів." }, options: ["action", "name", "hide_from"] },
  { category: "antiscraper", name: "report", description: { en: "Report an account you believe is a self-bot to the shared database.", ru: "Сообщить в общую базу об аккаунте, который похож на self-bot.", uk: "Повідомити до спільної бази про акаунт, схожий на self-bot." }, options: ["user", "reason"] },
  { category: "antiscraper", name: "scan", description: { en: "Look for the members of this server in the database of self-bots.", ru: "Найти участников этого сервера в базе self-bot аккаунтов.", uk: "Знайти учасників цього сервера в базі self-bot акаунтів." }, options: [] },
  { category: "antiscraper", name: "settings", description: { en: "Show or change the anti-scraper settings of this server.", ru: "Показать или изменить настройки анти-скрейпера на сервере.", uk: "Показати або змінити налаштування анти-скрейпера на сервері." }, options: ["enabled", "mode", "share", "alert_channel", "threshold", "inactive_days"] },
  { category: "bot", name: "stats", description: { en: "Get bot statistics", ru: "Получить статистику бота", uk: "Відобразити статистику бота" }, options: [] },
  { category: "custom", name: "button", description: { en: "Menu for creating and configuring custom buttons", ru: "Меню создания и настройки кастомных кнопок", uk: "Меню створення та налаштування кастомних кнопок" }, options: [] },
  { category: "custom", name: "embed", description: { en: "Menu for creating and configuring custom embeds", ru: "Меню создания и настройки кастомных эмбедов", uk: "Меню створення та налаштування кастомних ембедів" }, options: [] },
  { category: "custom", name: "modal", description: { en: "Menu for creating and configuring custom modals", ru: "Меню создания и настройки кастомных модальных окон", uk: "Меню створення та налаштування кастомних модальних вікон" }, options: [] },
  { category: "custom", name: "scenario", description: { en: "Create and edit interaction scenarios", ru: "Меню создания и настройки сценариев взаимодействия", uk: "Меню створення та налаштування сценаріїв взаємодії" }, options: [] },
  { category: "custom", name: "selectmenu", description: { en: "Menu for creating and configuring custom select menus", ru: "Меню создания и настройки кастомных селект меню", uk: "Меню створення та налаштування кастомних селект меню" }, options: [] },
  { category: "custom", name: "send", description: { en: "Compose and send messages with custom components", ru: "Собрать и отправить сообщение с кастомными компонентами", uk: "Зібрати та надіслати повідомлення з кастомними компонентами" }, options: [] },
  { category: "eco", name: "balance", description: { en: "Shows your, or someone else's, balance", ru: "Отображает информацию о балансе", uk: "Відображає інформацію про баланс" }, options: ["user"] },
  { category: "eco", name: "bank", description: { en: "Deposit or withdraw money from your bank account.", ru: "Положить или снять деньги с банковского счёта.", uk: "Покласти або зняти гроші з банківського рахунку." }, options: ["type", "amount"] },
  { category: "eco", name: "daily", description: { en: "Claim your daily reward.", ru: "Получите свою ежедневную награду.", uk: "Отримайте свою щоденну нагороду." }, options: [] },
  { category: "eco", name: "rob", description: { en: "Attempt to rob another user.", ru: "Попытаться ограбить другого пользователя.", uk: "Спробувати пограбувати іншого користувача." }, options: ["user"] },
  { category: "eco", name: "shop", description: { en: "Browse and purchase roles from the shop.", ru: "Просмотр и покупка ролей в магазине.", uk: "Перегляд та покупка ролей у магазині." }, options: [] },
  { category: "eco", name: "slots", description: { en: "Open the slot machine (virtual currency only).", ru: "Открыть слот-машину (только виртуальная валюта).", uk: "Відкрити слот-машину (лише віртуальна валюта)." }, options: [] },
  { category: "eco", name: "timely", description: { en: "Claim your hourly reward.", ru: "Получите свою ежечасную награду.", uk: "Отримайте свою щогодинну нагороду." }, options: [] },
  { category: "eco", name: "weekly", description: { en: "Claim your weekly reward.", ru: "Получите свою еженедельную награду.", uk: "Отримайте свою щотижневу нагороду." }, options: [] },
  { category: "eco", name: "work", description: { en: "Work to earn some money.", ru: "Работайте, чтобы заработать деньги.", uk: "Працюйте, щоб заробити гроші." }, options: [] },
  { category: "mod", name: "ban", description: { en: "Ban a user, permanently or for a limited time.", ru: "Забанить пользователя навсегда или на время.", uk: "Заблокувати користувача назавжди або на час." }, options: ["user", "duration", "reason", "delete_days"] },
  { category: "mod", name: "case", description: { en: "Show a moderation case by its number.", ru: "Показать дело модерации по его номеру.", uk: "Показати справу модерації за її номером." }, options: ["number"] },
  { category: "mod", name: "cases", description: { en: "Show the moderation history of a user or of the whole server.", ru: "Показать историю модерации пользователя или всего сервера.", uk: "Показати історію модерації користувача або всього сервера." }, options: ["user", "page"] },
  { category: "mod", name: "kick", description: { en: "Kick a member from the server.", ru: "Исключить участника с сервера.", uk: "Виключити учасника із сервера." }, options: ["user", "reason"] },
  { category: "mod", name: "link", description: { en: "Show the links to the report and appeal forms.", ru: "Показать ссылки на формы жалоб и обжалований.", uk: "Показати посилання на форми скарг та оскаржень." }, options: [] },
  { category: "mod", name: "mute", description: { en: "Time out a member.", ru: "Выдать участнику мут (тайм-аут).", uk: "Видати учаснику мут (тайм-аут)." }, options: ["user", "duration", "reason"] },
  { category: "mod", name: "note", description: { en: "Attach a private note to a user without punishing them.", ru: "Добавить пользователю заметку без наказания.", uk: "Додати користувачу нотатку без покарання." }, options: ["user", "text"] },
  { category: "mod", name: "purge", description: { en: "Bulk delete recent messages in this channel.", ru: "Массово удалить последние сообщения в этом канале.", uk: "Масово видалити останні повідомлення в цьому каналі." }, options: ["amount", "user", "contains"] },
  { category: "mod", name: "slowmode", description: { en: "Set the slowmode of a channel.", ru: "Настроить медленный режим канала.", uk: "Налаштувати повільний режим каналу." }, options: ["duration", "channel"] },
  { category: "mod", name: "unban", description: { en: "Lift a ban.", ru: "Снять бан с пользователя.", uk: "Зняти блокування з користувача." }, options: ["user", "reason"] },
  { category: "mod", name: "unmute", description: { en: "Remove the time out from a member.", ru: "Снять мут с участника.", uk: "Зняти мут з учасника." }, options: ["user", "reason"] },
  { category: "mod", name: "unwarn", description: { en: "Revoke an active case by its number.", ru: "Отменить активное дело по его номеру.", uk: "Скасувати активну справу за її номером." }, options: ["case", "reason"] },
  { category: "mod", name: "warn", description: { en: "Warn a member.", ru: "Выдать участнику предупреждение.", uk: "Видати учаснику попередження." }, options: ["user", "reason"] },
  { category: "root", name: "rp", description: { en: "Interact with others members", ru: "Взаимодействуйте с другими участниками", uk: "Взаємодійте з іншими учасниками" }, options: ["action", "target"] },
  { category: "setting", name: "ai", description: { en: "Setting up the AI chat on the server.", ru: "Настройка чата с ИИ на сервере.", uk: "Налаштування чату зі ШІ на сервері." }, options: [] },
  { category: "setting", name: "economy", description: { en: "Setting up the economy system on the server.", ru: "Настройка экономической системы на сервере.", uk: "Налаштування економічної системи на сервері." }, options: [] },
  { category: "setting", name: "games", description: { en: "Setting up the search for teammates.", ru: "Настройка системы поиска напарников.", uk: "Налаштування системи пошуку напарників." }, options: [] },
  { category: "setting", name: "jtc", description: { en: "Setting Join To Create", ru: "Настройка функционала Join To Create", uk: "Налаштування функціоналу Join To Create" }, options: [] },
  { category: "setting", name: "language", description: { en: "Setting the bot language on the server.", ru: "Настройка языка бота на сервере.", uk: "Налаштування мови бота на сервері." }, options: [] },
  { category: "setting", name: "levels", description: { en: "Setting up the leveling system on the server.", ru: "Настройка системы уровней на сервере.", uk: "Налаштування системи рівнів на сервері." }, options: [] },
  { category: "setting", name: "permissions", description: { en: "Control panel for command availability", ru: "Панель управления доступностью команд", uk: "Панель керування доступністю команд" }, options: [] },
  { category: "user", name: "appearance", description: { en: "Allows you to customize the appearance of the rank card and other elements.", ru: "Позволяет настроить внешний вид рангаовой карточки и других элементов.", uk: "Дозволяє налаштувати зовнішній вигляд картки рангу та інших елементів." }, options: [] },
  { category: "user", name: "leaderboard", description: { en: "Show server user leaderboard", ru: "Общий рейтинг пользователей сервера", uk: "Загальний рейтинг користувачів сервера" }, options: [] },
  { category: "user", name: "profile", description: { en: "Shows your, or someone else's, profile on the server", ru: "Показывает ваш, или чей-то, профиль на сервере", uk: "Показує ваш, або чиїсь, профіль на сервері" }, options: ["user"] },
  { category: "user", name: "rank", description: { en: "Shows your, or someone else's, level on the server", ru: "Показывает ваш, или чей-то, уровень на сервере", uk: "Показує ваш, або чиїйсь, рівень на сервері" }, options: ["user"] },
  { category: "user", name: "standing", description: { en: "See whether the anti-scraper suspects your account, and why.", ru: "Узнать, подозревает ли анти-скрейпер ваш аккаунт и почему.", uk: "Дізнатися, чи підозрює анти-скрейпер ваш акаунт і чому." }, options: [] },
  { category: "util", name: "backup", description: { en: "Create and restore server backups", ru: "Создание и восстановление бэкапов сервера", uk: "Створення та відновлення бекапів сервера" }, options: [] },
];
