import type { Dict } from "../types";
import type { statistics as base } from "../en/statistics";

export const statistics: Dict<typeof base> = {
  title: "Статистика",
  description: "Как живёт сервер. Эту страницу видят только администраторы сервера.",
  period: { label: "Период", days: "{days} дней" },
  tiles: {
    members: "Участники",
    membersHint: "с данными в боте: {count}",
    messages: "Сообщения",
    commands: "Команды",
    components: "Нажатия кнопок и меню",
    flow: "Пришли / ушли",
    flowHint: "итого: {change}",
    cases: "Кейсы модерации",
    coins: "Монет в обороте",
    voice: "Время в голосовых каналах",
    level: "Средний уровень",
    allTime: "нынешние участники, за всё время",
  },
  delta: "{change} к прошлому периоду",
  charts: {
    messages: "Сообщения по дням",
    commands: "Команды и взаимодействия по дням",
    members: "Движение участников",
    commandsSeries: "Команды",
    componentsSeries: "Кнопки и меню",
    joins: "Пришли",
    leaves: "Ушли",
  },
  lists: {
    commands: "Самые частые команды",
    noCommands: "За этот период команды не запускали.",
    cases: "Действия модерации",
    noCases: "За этот период действий модерации не было.",
    topXp: "Больше всего опыта",
    topVoice: "Больше всего времени в голосовых",
    noMembers: "Пока никто ничего не заработал.",
  },
  unknownMember: "Участник {id}",
  empty: {
    title: "Статистики пока нет",
    text: "Бот начинает считать, как только оказывается на сервере. Загляните через несколько минут.",
  },
  unavailable: "Не удалось прочитать статистику из базы данных.",
};
