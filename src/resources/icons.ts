import type { IconName as CoreIconName } from "@once-ui-system/core";
import { IconType } from "react-icons";

import {
  IoSwapHorizontalOutline,
  IoIdCardOutline,
  IoHappyOutline,
  IoPinOutline,
  IoTimerOutline,
  IoShuffleOutline,
  IoLogOut,
  IoChevronBack,
  IoFolderOpen,
  IoAdd,
  IoMic,
  IoGrid,
  IoCart,
  IoCard,
  IoMail,
  IoSettings,
  IoTerminal,
  IoAirplane,
  IoDiamond,
  IoTrailSign,
  IoTicket,
  IoRocket,
  IoRibbon,
  IoGitNetwork,
  IoColorPalette,
  IoPerson,
  IoBonfire,
  IoSend,
  IoTrophy,
  IoEyeOff,
  IoEyeOutline,
  IoSearchOutline,
  IoLink,
  IoDocumentAttach,
  IoList,
  IoRemove,
  IoText,
  IoTrash,
  IoCubeOutline,
  IoToggleOutline,
  IoDocumentTextOutline,
  IoSparklesOutline,
  IoLayersOutline,
  IoListOutline,
  IoChatbubbleEllipsesOutline,
  IoPeopleOutline,
  IoMegaphoneOutline,
  IoMailOutline,
  IoPricetagOutline,
  IoChatbubblesOutline,
  IoCreateOutline,
  IoArrowRedoOutline,
  IoPlayForwardOutline,
  IoPlayOutline,
  IoChatboxEllipsesOutline,
  IoTrashOutline,
  IoShieldOutline,
  IoPersonAddOutline,
  IoClipboardOutline,
  IoVolumeHigh,
  IoMegaphone,
  IoRadio,
  IoArrowBackOutline,
  IoCartOutline,
  IoFileTrayFullOutline,
  IoGitNetworkOutline,
  IoSendOutline,
  IoMicOutline,
  IoOptionsOutline,
  IoRibbonOutline,
  IoShieldCheckmarkOutline,
  IoTerminalOutline,
  IoWalletOutline,
  IoHeartOutline,
  IoTrophyOutline,
  IoSkullOutline,
  IoFlameOutline,
  IoHomeOutline,
  IoNewspaperOutline,
  IoSettingsOutline,
  IoShieldHalfOutline,
  IoSpeedometerOutline,
  IoWarningOutline,
  IoServerOutline,
  IoGameController,
  IoGameControllerOutline,
  IoImage,
  IoImageOutline,
  IoRefresh,
  IoSquare,
  IoEllipse,
  IoBarChartOutline,
  IoPersonCircleOutline,
} from "react-icons/io5";

import { FaDiscord, FaGithub, FaHashtag } from "react-icons/fa";

export const iconLibrary = {
  discord: FaDiscord,
  github: FaGithub,
  hash: FaHashtag,
  speaker: IoVolumeHigh,
  megaphone: IoMegaphone,
  stage: IoRadio,
  gear: IoSettings,
  logout: IoLogOut,
  plus: IoAdd,
  back: IoChevronBack,
  boxes: IoGrid,
  command: IoTerminal,
  cart: IoCart,
  money: IoCard,
  microphone: IoMic,
  mail: IoMail,
  folder: IoFolderOpen,
  plane: IoAirplane,
  diamond: IoDiamond,
  sign: IoTrailSign,
  ticket: IoTicket,
  rocket: IoRocket,
  ribbon: IoRibbon,
  gitnet: IoGitNetwork,
  palette: IoColorPalette,
  user: IoPerson,
  bonfire: IoBonfire,
  send: IoSend,
  trophy: IoTrophy,
  eyeoff: IoEyeOff,
  link: IoLink,
  documentattach: IoDocumentAttach,
  list: IoList,
  minus: IoRemove,
  text: IoText,
  trash: IoTrash,
  target: IoCubeOutline,
  cube: IoCubeOutline,
  buttonIcon: IoToggleOutline,
  modalIcon: IoDocumentTextOutline,
  embedIcon: IoLayersOutline,
  selectIcon: IoListOutline,
  actionModal: IoCreateOutline,
  actionMessage: IoChatbubbleEllipsesOutline,
  actionEmbed: IoLayersOutline,
  actionRoleAdd: IoPeopleOutline,
  actionRoleRemove: IoPeopleOutline,
  actionThread: IoChatbubblesOutline,
  actionDm: IoMailOutline,
  actionVar: IoPricetagOutline,
  actionEdit: IoCreateOutline,
  actionDelete: IoTrashOutline,
  actionReply: IoChatboxEllipsesOutline,
  actionBroadcast: IoMegaphoneOutline,
  actionRoleToggle: IoSwapHorizontalOutline,
  actionNickname: IoIdCardOutline,
  actionReaction: IoHappyOutline,
  actionPin: IoPinOutline,
  actionWait: IoTimerOutline,
  actionRandom: IoShuffleOutline,
  trigger: IoPlayForwardOutline,
  play: IoPlayOutline,
  redo: IoArrowRedoOutline,
  shield: IoShieldOutline,
  invite: IoPersonAddOutline,
  clipboard: IoClipboardOutline,
  // Dashboard navigation: one outline set, so every row has the same visual weight.
  navGeneral: IoOptionsOutline,
  navCommands: IoTerminalOutline,
  navModeration: IoShieldCheckmarkOutline,
  navForms: IoClipboardOutline,
  navQueue: IoFileTrayFullOutline,
  navCases: IoListOutline,
  navAudit: IoDocumentTextOutline,
  navEconomy: IoWalletOutline,
  navShop: IoCartOutline,
  navTransfers: IoSwapHorizontalOutline,
  navQuests: IoTrophyOutline,
  navRpg: IoShieldOutline,
  navBoss: IoSkullOutline,
  navBosses: IoFlameOutline,
  navMarriage: IoHeartOutline,
  navLevels: IoRibbonOutline,
  navPrivate: IoMicOutline,
  navAi: IoSparklesOutline,
  navComponents: IoToggleOutline,
  navScenarios: IoGitNetworkOutline,
  navSend: IoSendOutline,
  navBack: IoArrowBackOutline,
  navOverview: IoSpeedometerOutline,
  navNews: IoNewspaperOutline,
  navIncidents: IoWarningOutline,
  navLogs: IoTerminalOutline,
  navServers: IoServerOutline,
  navScrapers: IoEyeOutline,
  search: IoSearchOutline,
  navSiteSettings: IoSettingsOutline,
  navAdminPanel: IoShieldHalfOutline,
  navHome: IoHomeOutline,
  navGames: IoGameControllerOutline,
  navBanners: IoImageOutline,
  gamepad: IoGameController,
  image: IoImage,
  refresh: IoRefresh,
  square: IoSquare,
  ellipse: IoEllipse,
  progress: IoBarChartOutline,
  avatar: IoPersonCircleOutline,
} satisfies Record<string, IconType>;

declare module "@once-ui-system/core" {
  interface IconLibraryOverrides {
    discord: true;
    github: true;
    hash: true;
    speaker: true;
    megaphone: true;
    stage: true;
    gear: true;
    logout: true;
    plus: true;
    back: true;
    boxes: true;
    command: true;
    cart: true;
    money: true;
    microphone: true;
    mail: true;
    folder: true;
    plane: true;
    diamond: true;
    sign: true;
    ticket: true;
    rocket: true;
    ribbon: true;
    gitnet: true;
    palette: true;
    user: true;
    bonfire: true;
    send: true;
    trophy: true;
    eyeoff: true;
    link: true;
    documentattach: true;
    list: true;
    minus: true;
    text: true;
    trash: true;
    target: true;
    cube: true;
    buttonIcon: true;
    modalIcon: true;
    embedIcon: true;
    selectIcon: true;
    actionModal: true;
    actionMessage: true;
    actionEmbed: true;
    actionRoleAdd: true;
    actionRoleRemove: true;
    actionThread: true;
    actionDm: true;
    actionVar: true;
    actionEdit: true;
    actionDelete: true;
    actionReply: true;
    actionBroadcast: true;
    actionRoleToggle: true;
    actionNickname: true;
    actionReaction: true;
    actionPin: true;
    actionWait: true;
    actionRandom: true;
    trigger: true;
    play: true;
    redo: true;
    shield: true;
    invite: true;
    clipboard: true;
    navGeneral: true;
    navCommands: true;
    navModeration: true;
    navForms: true;
    navQueue: true;
    navCases: true;
    navAudit: true;
    navEconomy: true;
    navShop: true;
    navTransfers: true;
    navQuests: true;
    navRpg: true;
    navBoss: true;
    navBosses: true;
    navMarriage: true;
    navLevels: true;
    navPrivate: true;
    navAi: true;
    navComponents: true;
    navScenarios: true;
    navSend: true;
    navBack: true;
    navOverview: true;
    navNews: true;
    navIncidents: true;
    navLogs: true;
    navServers: true;
    navScrapers: true;
    search: true;
    navSiteSettings: true;
    navAdminPanel: true;
    navHome: true;
    navGames: true;
    navBanners: true;
    gamepad: true;
    image: true;
    refresh: true;
    square: true;
    ellipse: true;
    progress: true;
    avatar: true;
  }
}

export type IconLibrary = typeof iconLibrary;
/** Every icon the site can render: the built-ins plus the registered ones above. */
export type IconName = CoreIconName;
