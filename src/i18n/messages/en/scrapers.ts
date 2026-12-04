export const scrapers = {
  levels: {
    clear: "All good",
    watch: "Under watch",
    high: "High suspicion",
    confirmed: "Confirmed self-bot",
    cleared: "Suspicions cleared",
  },
  kinds: {
    cross_guild_join: "Joined several servers in a short time",
    spammer_flag: "Discord flagged the account as a spammer",
    quarantined: "Discord restricted the account",
    shared_avatar: "Same avatar as a confirmed self-bot",
    report: "Reported by server moderators",
    inactive: "No message and no voice since joining a server",
    onboarding: "Never started a server's onboarding",
    young_account: "Recently created account",
    default_avatar: "Default avatar",
    honeypot: "Touched the bait in a trap channel",
    cohort: "Joined with a batch of similar new accounts",
    import: "Listed in a public list of self-bots",
  },
  lookup: {
    title: "Self-bot check",
    metaDescription:
      "Check whether a Discord account is listed in Amelia's database of self-bots that scrape servers.",
    intro:
      "Look an account up in the database of self-bots: accounts driven by a script that join servers to copy their members and messages.",
    myStanding: "My account standing",
    label: "Discord ID, mention or username",
    submit: "Check",
    hint: "Username search only finds confirmed accounts. Any account can be checked by ID.",
    signIn: "Sign in with Discord to check accounts.",
    rateLimited: "Too many checks in a short time. Try again in a few minutes.",
    invalid: "Enter a Discord ID (17–20 digits), a mention or a username of at least 2 characters.",
    unavailable: "The check is unavailable right now. Try again later.",
    noResults: "No confirmed account matches this username.",
    placeholderTitle: "Nothing checked yet",
    placeholderText: "Paste a Discord ID or a mention above, or type a username.",
    status: {
      none: "No record",
      suspected: "Under suspicion",
      confirmed: "Confirmed self-bot",
    },
    explain: {
      none: "The account is not listed as a self-bot.",
      suspected:
        "The bot noticed signs of automated scraping, but no administrator has confirmed anything. Suspicion is not proof: details are only shown to the owner of the account.",
      confirmed:
        "Administrators reviewed the evidence and confirmed that the account scrapes servers.",
    },
    evidence: "Based on",
    stats: {
      servers: "Servers with evidence",
      confirmed: "Confirmed",
    },
    mine: "This is your account. The reasons and the appeal are on your standing page.",
    statusesTitle: "What the answers mean",
    howItWorks: "How it works",
    howItWorksText:
      "The bot never reads private messages and stores no message content. It notices how accounts join servers and behave there; a person makes the final decision, and the owner of an account can always see why and appeal.",
  },
  standing: {
    title: "Account standing",
    description: "Whether Amelia's anti-scraper suspects your account, why, and how to appeal.",
    card: "Account standing",
    cardText: "Whether the anti-scraper suspects your account",
    scaleLabel: "Level of your account",
    meaning: "What it means",
    explain: {
      clear: "The anti-scraper does not suspect your account of anything.",
      watch:
        "The bot noticed signs that look like automated scraping. Nothing is restricted: the bot keeps watching, and the signs expire on their own.",
      high: "The moderators of servers protected by Amelia are alerted when you join them. Nothing else happens until an administrator reviews the account.",
      confirmed:
        "Administrators confirmed that the account scrapes servers. Protected servers may restrict your access. If this is a mistake, appeal below.",
      cleared: "Administrators reviewed the suspicions and cleared them.",
    },
    clearedOn: "Cleared on {date}",
    reasons: "Why",
    reasonsHint:
      "What the bot noticed. Each sign stops counting after a while; the exact weights are not shown, so they cannot be used to dodge the checks.",
    noReasons: "Nothing.",
    seenOn: "Seen on {date}",
    expires: "counts until {date}",
    disputed: "disputed",
    appeal: {
      title: "Appeal",
      intro:
        "Think it is a mistake? Tell the administrators why. You can point at the signs you disagree with.",
      disputeLabel: "Signs you disagree with",
      text: "Your explanation",
      textHint: "{min}–{max} characters. Do not share passwords or tokens.",
      submit: "Send appeal",
      sent: "Appeal sent. You will get the answer here and by direct message.",
      blocked: {
        level: "There is nothing to appeal.",
        pending: "Your appeal is being reviewed.",
        cooldown: "Your last appeal was rejected. You can file a new one after {date}.",
      },
      history: "Your appeals",
      status: { pending: "Pending", approved: "Approved", rejected: "Rejected" },
      answer: "Answer",
    },
    errors: {
      signIn: "Sign in to see your account standing.",
      textLength: "The explanation must be {min}–{max} characters long.",
      nothingToAppeal: "There is nothing to appeal.",
      pending: "You already have an appeal under review.",
      cooldown: "You cannot appeal again yet.",
      failed: "Could not send the appeal. Try again later.",
    },
  },
  guild: {
    title: "Self-bot protection",
    description:
      "Finds accounts that join to scrape the server. While the weights are being tuned the bot punishes no one: it records, or also alerts the moderators.",
    general: {
      title: "Protection",
      description: "Check every member who joins.",
      mode: "Mode",
      modes: {
        shadow: "Record only",
        alert: "Alert the moderators",
      },
      share: "Take part in the shared database",
      shareHint:
        "Joins, members who never write and your reports are added to the database shared by every server. Without it the server only reads the database, and /antiscraper report is unavailable.",
      alertChannel: "Alert channel",
      alertChannelHint: "Empty: the moderation log channel.",
      threshold: "Alert threshold",
      thresholdHint:
        "Score from which the moderators are alerted ({min}–{max}). Confirmed accounts are always reported.",
      inactiveDays: "Activity check after (days)",
      inactiveDaysHint:
        "A member who has not written nor entered voice by then counts as inactive ({min}–{max}).",
      applies: "Changes apply within a minute.",
      saved: "Settings saved",
    },
    trap: {
      title: "Trap channel",
      description:
        "A channel with a bait that looks like a giveaway. People are warned not to touch it; self-bots that join giveaways on their own do not read warnings.",
      none: "No trap yet. Create it in Discord with /antiscraper honeypot action:Create the trap — the bot makes the channel and the bait itself.",
      channel: "Channel",
      created: "Created {date}",
      beacon: "Beacon link",
      beaconHint:
        "A link inside the bait. Opened outside Discord, it means someone copied the channel. It cannot tell who.",
      noBeacon: "No beacon: the bot has no website address (DASHBOARD_URL).",
      hits: "{count, plural, =0 {No visits} one {# visit} other {# visits}} in 30 days",
      lastHits: "Latest visits",
      noHits: "Nobody opened the link yet.",
      browser: "Browser",
      from: "From",
      unknown: "unknown",
    },
    seen: {
      title: "Seen on this server",
      description:
        'Accounts with evidence from this server, at "Under watch" and above. To check every member, use /antiscraper scan in Discord.',
      empty: "No suspicious account was seen here yet.",
      account: "Account",
      level: "Level",
      score: "Score",
      reasons: "Reasons",
      lastSeen: "Last seen",
    },
    errors: {
      invalid: "Some values are out of range.",
      channel: "The alert channel does not exist on this server.",
      saveFailed: "Could not save the settings.",
    },
  },
};
