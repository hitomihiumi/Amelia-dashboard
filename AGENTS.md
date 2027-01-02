# Amelia dashboard: rules for agents

## UI: compose, don't hand-write

All interface is composed from two sources: the components in `src/components/` and Once UI
(`@once-ui-system/core`, including `/data` for charts; `blocks`; `fx`). For each piece you need:

1. Reuse a component from `src/components/`.
2. Otherwise use a Once UI component. Look before deciding there is none:
   `ls node_modules/@once-ui-system/core/dist/components node_modules/@once-ui-system/core/dist/modules/*`,
   then read the `.d.ts` for its props.
3. Otherwise build a new component in `src/components/`, assembled from 1 and 2.

Markup is written with those components, never with HTML tags:

| Instead of | Use |
| --- | --- |
| `div`, `section`, `nav`, `ul`, `li` | `Column`, `Row`, `Flex`, `Grid` (keep the meaning with `as="ul"`) |
| `span`, `p`, `h1`–`h6`, `label` | `Text`, `Heading` |
| `button`, `a` | `Button`, `IconButton`, `ToggleButton`, `SmartLink` |
| `input`, `textarea`, `select` | `Input`, `Textarea`, `NumberInput`, `Switch`, `Select`, `ColorInput` |
| `img` | `Media`, `Avatar` |
| `table` | `Table` |
| hand-drawn charts and stat cards | `BarChart`, `LineChart`, `BreakdownList`, `StatTiles` |

Layout and colour come from component props (`gap`, `padding`, `background`, `onBackground`), with
SCSS modules only for what props cannot express. Older files still contain raw tags: leave them
alone unless the task is about them, and do not copy them. A drawing that no component can express
(SVG, canvas) lives inside one component in `src/components/`; say so in the pull request.

## Conventions

- Every visible string is a message key present in `src/i18n/messages/` for `en`, `ru` and `uk`.
- A settings page saves through the bar at the bottom: `useSettingsForm` with `Section` cards.
- A page under `/dashboard/[guildId]` awaits `requireGuildAccess` before reading anything; an admin
  page awaits `requireSiteAdminPage`. Server actions check access again.
- This Next.js differs from older releases: read the matching guide in `node_modules/next/dist/docs/`
  before using a framework API.
- The database schema is owned by the bot repository: read `prisma/README.md` before touching it.

## Verify

`pnpm exec prisma generate && pnpm exec tsc --noEmit && pnpm build`

## Pull requests

Release notes are generated from merged pull requests: the title is the line readers see, the label
picks the section (`.github/release.yml`).

- One task per pull request.
- Title: `type(scope): what changes`, in English, imperative, e.g.
  `feat(dashboard): add a statistics page for server admins`.
- Label: the same word as the type.

| Type and label | For | Release section |
| --- | --- | --- |
| `feat` | new behaviour | New Features |
| `fix` | a bug | Bug Fixes |
| `chore` | tooling, configuration, dependencies | Maintenance |
| `refactor` | same behaviour, different code | Maintenance |
| `docs` | documentation only | Documentation |

A change that breaks an existing setup also gets the `breaking` label. If the pull request needs
the bot repository to be merged or deployed first, say so at the top of its description.
