<div align="center">

<a href="https://sin2akshay.github.io/exile-survival-kit/"><img src="docs/screenshots/banner.webp" alt="Exile Survival Kit: Path of Exile 2 farming, crafting and bossing guides with live prices" width="100%"></a>

<br>

[![Live site](https://img.shields.io/badge/Open_the_site-ffb13e?style=for-the-badge&logoColor=black)](https://sin2akshay.github.io/exile-survival-kit/)

[![Deploy](https://github.com/sin2akshay/exile-survival-kit/actions/workflows/deploy.yml/badge.svg)](https://github.com/sin2akshay/exile-survival-kit/actions/workflows/deploy.yml)
![Last commit](https://img.shields.io/github/last-commit/sin2akshay/exile-survival-kit?color=ffb13e)
![Path of Exile 2](https://img.shields.io/badge/Path_of_Exile_2-1.0-8a6d3b)
![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Preact](https://img.shields.io/badge/Preact-islands-673AB8?logo=preact&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)

[Features](#-whats-inside) · [How it works](#-how-it-works) · [Quick start](#-quick-start) · [Write a guide](#-write-a-guide) · [Changelog](CHANGELOG.md)

</div>

---

**Exile Survival Kit** replaces the pile of community spreadsheets with one fast site: what is worth farming right now, which crafts make money, which bosses pay for their keys, and who holds which castle.

<div align="center">
<a href="https://sin2akshay.github.io/exile-survival-kit/"><img src="docs/screenshots/home.webp" alt="Home board ranking farming strategies by live drop prices" width="100%"></a>
</div>

## ✨ What's inside

<table>
<tr>
<td width="50%" valign="top">

### 🌾 [Farming](https://sin2akshay.github.io/exile-survival-kit/farming/)
Strategies ranked by what their drops sell for now, with cost, speed, risk and chase items at a glance.

<a href="https://sin2akshay.github.io/exile-survival-kit/farming/"><img src="docs/screenshots/farming.webp" alt="Farming strategy cards with drop icons and live values"></a>

</td>
<td width="50%" valign="top">

### 🔨 [Crafting](https://sin2akshay.github.io/exile-survival-kit/crafting/)
Step-by-step guides by item type, with cost against sale price and the best returns up top.

<a href="https://sin2akshay.github.io/exile-survival-kit/crafting/"><img src="docs/screenshots/crafting.webp" alt="Crafting index with the most profitable crafts and item type tiles"></a>

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 💀 [Bossing](https://sin2akshay.github.io/exile-survival-kit/bosses/)
Entry cost, average return and a simulation of up to 100 kills, so you know a farm from a gamble.

<a href="https://sin2akshay.github.io/exile-survival-kit/bosses/"><img src="docs/screenshots/bosses.webp" alt="Boss table with entry cost, average return and verdict"></a>

</td>
<td width="50%" valign="top">

### 🛡️ [Factions](https://sin2akshay.github.io/exile-survival-kit/factions/)
Every stronghold building and troop, what it costs to max each side, and what betraying one means.

<a href="https://sin2akshay.github.io/exile-survival-kit/factions/"><img src="docs/screenshots/factions.webp" alt="Supplies needed to max each of the three factions"></a>

</td>
</tr>
</table>

### 🏰 [Live castle map](https://sin2akshay.github.io/exile-survival-kit/castles/)

The Conquerors of Wraeclast war on a rendered 3D map: frontlines, castles under attack, fresh captures, Trade and SSF, and search by player or castle.

<a href="https://sin2akshay.github.io/exile-survival-kit/castles/"><img src="docs/screenshots/castles.webp" alt="3D castle map with faction ownership and frontlines" width="100%"></a>

### 🔎 The small things

<table>
<tr>
<td width="50%" valign="top">

**Search everything** with <kbd>Ctrl</kbd> + <kbd>K</kbd> from any page.

<img src="docs/screenshots/search.webp" alt="Search overlay showing farming and crafting results">

</td>
<td width="50%" valign="top">

**In-game tooltips** on every currency icon.

<img src="docs/screenshots/tooltip.webp" alt="Divine Orb tooltip over a crafting guide">

</td>
</tr>
</table>

### 📱 On your phone, next to the game

<div align="center">
<img src="docs/screenshots/phone.webp" alt="Home, bossing and factions pages on a phone" width="85%">
</div>

<sub>Prices and castle ownership in the screenshots are a snapshot from 1 January 2027. The site shows current ones.</sub>

## ⚙️ How it works

A static site with no server and no database. GitHub Actions does the fetching and GitHub Pages does the hosting.

<img src="docs/screenshots/flow.webp" alt="Data flow: poe.ninja prices go through poe-market-helper, GGG castle data through an Actions snapshot to the castle-data branch, and guides are built into GitHub Pages. The browser loads all three." width="100%">

- **Prices** come from [poe-market-helper](https://github.com/sin2akshay/poe-market-helper). If they fail to load, a page shows the guide's own price or a dash.
- **Castles** are snapshotted by a workflow, so fresh ownership never needs a site rebuild.
- **Guides are checked** against game data: `npm run check:guides` fails on an item mod whose value or tier does not exist, before it can be deployed.

Built with [Astro](https://astro.build), MDX, [Preact](https://preactjs.com) islands and [Pagefind](https://pagefind.app).

## 🚀 Quick start

You need Node.js 22.

```bash
git clone https://github.com/sin2akshay/exile-survival-kit.git
cd exile-survival-kit
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Build the site and the search index |
| `npm run check` | Type check |
| `npm run check:guides` | Compare every item card with game data |
| `npm run icons` | Sync game icons ([details](docs/icons.md)) |

## 📝 Write a guide

Add an `.mdx` file to `src/content/farming/` or `src/content/crafting/`. The frontmatter is type-checked and sources are required. Ready-made components draw currency icons, craft flowcharts, Atlas picks and live price calculators.

## 📚 Documentation

| Read | For |
| --- | --- |
| [Development notes](docs/development.md) | How each page works and how to extend it |
| [Knowledge base](docs/kb/README.md) | The facts guides are written from, and the writing style |
| [Sources](docs/sources.md) | 1.0 guide sources and known gaps |
| [Icons](docs/icons.md) | Icon pipeline and fan-content note |
| [Changelog](CHANGELOG.md) | What changed and when |

## ⚖️ Copyright

© Akshay Kumar. All rights reserved. The code and writing here are public to read, not to copy or reuse without permission. Game art and data, fonts and libraries belong to their own owners. See [LICENSE](LICENSE). AI tools are asked to follow [AGENTS.md](AGENTS.md).

---

<div align="center">
<sub>Fan-made and not affiliated with or endorsed by Grinding Gear Games. Path of Exile 2 and its art belong to Grinding Gear Games.<br>Fontin SmallCaps is by Jos Buivenga (<a href="https://www.exljbris.com">exljbris</a>).</sub>
</div>
