import type { Dict } from "../types";
import type { statistics as base } from "../en/statistics";

export const statistics: Dict<typeof base> = {
  title: "Статистика",
  description: "Як живе сервер. Цю сторінку бачать лише адміністратори сервера.",
  period: { label: "Період", days: "{days} днів" },
  tiles: {
    members: "Учасники",
    membersHint: "з даними в боті: {count}",
    messages: "Повідомлення",
    commands: "Команди",
    components: "Натискання кнопок і меню",
    flow: "Прийшли / пішли",
    flowHint: "разом: {change}",
    cases: "Кейси модерації",
    coins: "Монет в обігу",
    voice: "Час у голосових каналах",
    level: "Середній рівень",
    allTime: "нинішні учасники, за весь час",
  },
  delta: "{change} до минулого періоду",
  charts: {
    messages: "Повідомлення по днях",
    commands: "Команди та взаємодії по днях",
    members: "Рух учасників",
    commandsSeries: "Команди",
    componentsSeries: "Кнопки та меню",
    joins: "Прийшли",
    leaves: "Пішли",
  },
  lists: {
    commands: "Найчастіші команди",
    noCommands: "За цей період команди не запускали.",
    cases: "Дії модерації",
    noCases: "За цей період дій модерації не було.",
    topXp: "Найбільше досвіду",
    topVoice: "Найбільше часу в голосових",
    noMembers: "Поки ніхто нічого не заробив.",
  },
  unknownMember: "Учасник {id}",
  empty: {
    title: "Статистики поки немає",
    text: "Бот починає рахувати, щойно опиняється на сервері. Загляньте за кілька хвилин.",
  },
  unavailable: "Не вдалося прочитати статистику з бази даних.",
};
