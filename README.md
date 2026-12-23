# Action Pack Enhanced

![Latest Downloads](https://dungeonsandderps.com/badges/badge.php?repo=action-pack-enhanced&type=downloads)
![Current Version](https://dungeonsandderps.com/badges/badge.php?repo=action-pack-enhanced&type=version)
![Foundry Compatibility](https://dungeonsandderps.com/badges/badge.php?repo=action-pack-enhanced&type=foundry) 

Enhances the Action Pack module by adding additional features and functionality as well as updating the module to support FoundryVTT v13+.

**NOTE:** APE Has no dependencies. While it will work all by itself without any other modules, it is recommeded to use MIDI-QoL on v13 and v14 (both dnd5e v5.3.3 and v6.x) as it will help to facilitate the flow of things like using items and combat scenarios. 

<img src="images/readme/overview.webp" alt="The tray open beside the map, with a wizard selected" width="900">

## New Features

- Added support for FoundryVTT v13+ and D&D5e 5.2.4
- Added a character sheet style header: your portrait in the middle, with abilities, saving throws, hit points, AC, initiative, speed, proficiency bonus and spell save DC around it. Collapse it to just the name, AC and hit points with the arrow in the top right. It starts collapsed when the tray size is set to small, and each tray size remembers your choice.
- Added tabs for Actions, Spells, Items, Skills and Info, each with a filter where there is a list to search.
- Added the selected tokens race, classes, class levels and sublasses to the Info tab.
- Added legendary actions and legendary resistances to the header display. Click one to spend it, and click again to regain it.
- Added the armor class of the selected token to the header display for when the DM says "What's your AC?" or "Does a ?? hit?"
- Added ability checks and saving throws to the header display, that suport modifier keys for Advantage (Alt) and Disadvantage (Ctrl).
- When the token is in the unconscious state, the header display will show a saving throw UI, simply click **Roll death save** to make a saving throw. Passes and fails will be marked accordingly. No need to open the chracter sheet anymore.
- Updated the item display to show the item's description when clicking on the text, and use the item when clicking on its icon.
- Added color coding to the item display to show the item's rarity (common (white), uncommon (green), rare (purple), very rare (gold)).
- Added a requested feature of Action Pack - drag to target. Drag an item, weapon or spell from the tray onto a token to target that token and use the item.
  - The token you are about to target is outlined while you drag. Where tokens overlap, the smallest one is picked.
  - For something that can hit several creatures, like Magic Missile or Scorching Ray, a bar appears after you drop it. Click the creatures to target, then click **Use** (or press Enter). Click a creature again to remove it, and press Esc to cancel.
  - Drop an item on an empty part of the map to pick its target from there. Items that place a template are used right away.
- Right-click an item's icon to choose between everything the item can do, such as the first cast of Witch Bolt or its damage on later turns. APE asks on its own when an attack has a later use like that.
- Added a chat message that tells GMs when a new version of APE is available, with a link to what changed. It is sent once for each new version.
- Added a weapon mastery picker. After a long rest, characters with the Weapon Mastery feature choose which weapons to use the mastery of. When the GM runs the rest, the player is asked.

## Screenshots

Spells, Items, Skills and Info each have their own tab.

<img src="images/readme/tabs.webp" alt="The Spells, Items, Skills and Info tabs" width="900">

The tray comes in three sizes. On a small tray the header starts collapsed.

<img src="images/readme/tray-sizes.webp" alt="The large, medium and small trays side by side" width="800">

Drop Magic Missile on a creature, then click any others you want to target.

<img src="images/readme/targeting.webp" alt="Two goblins targeted, with the bar showing 2 of 3 targets for Magic Missile" width="700">

With several tokens selected, use the arrows to switch between them. The one shown in the tray is highlighted on the map.

<img src="images/readme/several-tokens.webp" alt="Arrows at the top of the tray, and a yellow outline around the active token" width="640">

Legendary actions and resistances, death saves, and the weapon mastery picker.

<img src="images/readme/legendary.webp" alt="An adult red dragon with legendary actions and resistances in the header" width="280">
<img src="images/readme/death-saves.webp" alt="A fighter at 0 hit points with the death save button" width="280">
<img src="images/readme/weapon-mastery.webp" alt="Choosing four weapon masteries" width="280">

## Anonymous usage data
So I can see how many games are actively using the module, the primary GM's client sends a small anonymous ping when the world loads, every 30 minutes while it is open, and when it closes. It contains a randomly generated world id, the module name, the module, Foundry, and game system versions, and the client language. No account information, world content, or player data is sent. GMs can turn it off in the module settings by unchecking **Share anonymous usage data**.

## Announcement
I now have a Patreon!!!

With the latest update (1.4.0) I have added Patreon support to the module, and that means I have also added Patreon only features to the module.

The features are not required to use the module in any way. The APE module is my expression of love for the community and for the Foundry Platform. I am a player and enjoy my games when they are not bogged down by having to click on numerous things in the middle of a game to do things that should be simple and easy to access and do. So I took this module that was originally made for v12, and I revamped it to support newer versions of Foundry.

However, that support takes time and effort, and while I do write code for a living full time during the day, I have to take time out of my free time to continue supporting this module. A few updates ago I added some basic stat tracking to this readme and I watched day after day as the number of downloads increased to over 10,000, and I thought, if I had just $1 for each of those downloads, just a single one-time dollar from each of them, it would drastically change my life. So I set out to add Patreon support that is in no way mandatory to use the module. If you would like to support me and help me get to the point where I can do this full time, that would be awesome, and that is the goal.

I have other modules that I have made for myself and my campaigns, but I have not put those modules out there becasue I don't think anyone would really use them the way I do and they are not really production quality if I am honest, but if the Patreon takes off, I may just add them as part of a tier reward like other creators do.

So with that, please find me on [Patreon](https://www.patreon.com/dungeonsandderps) if you would like to donate or get your mits on the newset shiny feature. Below are some screenshots of the new UI for Patreon, the verison number, and the Spell and Inventory when you are a supporter.

The bar at the bottom of the tray is different for DMs and players. DMs see the version number and a button to connect Patreon. Players see nothing here until their DM has connected.

<img src="images/readme/header-bar-dm-normal.png" alt="What a DM sees before connecting: the version number and Connect Patreon" width="350">

Once connected, the DM sees their supporter tier.

<img src="images/readme/header-bar-dm-supporter.png" alt="What a connected DM sees: the version number, their supporter tier and Disconnect" width="350">

Players see that their DM has unlocked the feature for the table.

<img src="images/readme/header-bar-player.png" alt="What players see: Spell/inventory management unlocked by GM" width="350">

The spell and inventory section when your DM is logged in as a supporter. Players do not need to support to use the feature.

<img src="images/readme/spells-inv-supporter.png" alt="The Spells and Items tabs while managing" width="720">

APE's own compendium browser, opened with **Add spell**.

<img src="images/readme/compendium-browser.webp" alt="The compendium browser filtered to wizard spells" width="820">

- Click **Manage** on the Actions, Spells or Items tab to edit what is there, and **Done** when you are finished.
- **Add spell** and **Add item** appear at the top of the Spells and Items tabs while managing. They open APE's own compendium browser, where spells start filtered to your class and level, school, casting time, rarity, source and more are one click away. Click an entry to read it, and **Add** to put it on your character sheet. APE shows it instantly, and the browser stays open so you can add more. Something found in several books is listed once; open it to choose which book's version you want. For magic that goes on an ordinary item, like a Weapon of Warning, click **Choose item** and pick one of your weapons or a new one to turn into it. Whatever you add can be equipped and attuned to right there. Adding weapons will place them in the weapon section and not the inventory section.
- The compendium browser also works with older compendiums that have not been migrated to the current dnd5e data format. Some details of those items, like their damage, may be missing from the list until the compendium is migrated.
- While managing, the Items tab lists everything you carry, including things that are normally left out because they have no uses, like Gauntlets of Ogre Power. Click **Equip** or **Attune** on an item to turn it on, and again to turn it off. Weapons have the same buttons on the Actions tab.
- Spells can now be prepared and unprepared right from APE. While managing, the Spells tab lists every spell you have, prepared or not. Click **Prepare** to prepare a spell. Prepared spells are highlighted in green.
- Every item can now be removed from your character sheet right inside of APE. Note: It does say it cannot be undone, but you can just add it back if you remove it accidentally through the compendium browser.
- inventory items, and weapons, have an inventory count that you can click on to increment and decrement in the absence of any automation modules. Automation modules will do it for you.

This is a tough feature to implement, and I am sorry DMs, I know you guys pay out a lot already to run your campaigns and your adventures in order to get lots of module support and features that make your games super awesome, but again, this is not really a feature that you need to run your games, it's just a nice-to-have type thing.