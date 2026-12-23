# Changelog

All notable changes to Action Pack Enhanced are documented in this file.

## [2.1.0] - 2026-12-20
- **Added**: GMs get a chat message when a new version of APE is available. It is sent once for each new version
- **Fixed**: The Spells tab only listed prepared spells while managing, so there was no way to prepare the others. It now lists every spell the character has (Patreon supporters)

## [2.0.1] - 2026-12-20
- **Fixed**: The compendium browser did not load when an enabled compendium had items saved in an older dnd5e data format

## [2.0.0] - 2026-12-13
## Updated
- **New tray design**: The whole tray has been redesigned
  - The header is laid out like a character sheet, with the portrait in the middle and abilities, saves, hit points, AC, initiative, speed, proficiency bonus and spell save DC around it
  - The header can be collapsed. It starts collapsed on a small tray, and each tray size remembers your choice
  - Actions, Spells, Items, Skills and Info are now tabs, and lists can be filtered by name
  - Collapse or expand every group on a tab with the button next to the filter
  - Items show their attack bonus, save DC, damage and range under the name (medium and large trays)
  - Click the hit point bar to apply damage, healing or temporary hit points. Positive amounts heal and negative amounts damage; type the amount, or click the box and automatically increase or decrease the amount with the scrollwheel
  - When it is time to roll initiative, the initiative number in the header lights up; click it to roll
  - Creatures with legendary actions or legendary resistances show what they have left in the header. Click one to spend it, and click again to regain it
  - Active conditions are listed in the header, where they can be added and removed
  - When more than a single token is selected on the map, you can cycle between them with the arrows at the top of the tray. The token currently selected token is highlighted on the map with a thinker, brighter selected indicator
  - Patreon supporters: The crazy clutter and icon nightmare has been addressed. Clicking the new Manage button switched the APE interface into a it's new and improved edit mode. The buttons to add, remove, adjust quantity and prepare spells now appear after clicking the Manage button and entering edit mode
  - Patreon supporters: Finally, actual inventory management has arrrived. While in edit mode, the Items tab lists everything the character carries, including things without uses, with buttons to equip and attune shoid an item need to be attuned too

## Addded
- **New compendium browser** (Patreon supporters): I had lots of people ask me about the compendium browser and how bad it was to use. Well, I decided it was time to do something about it. So I worked out a brand new compendium browser that is specific to APE. It carries a layout and design that matches the new look of APE, and adds features and functionality that the built in browser was just lacking
  - When picking an item in the browser, it can now be equipped and attuned to right in the browser 
  - When adding items that come from DMG templated items (i.e. Weapon of Warning, Armor +1, +2, +3, etc), you can choose from your inventory items or add a new item, and those templates will be applied automatically when you add the item to your inventory. No more dragging and dropping effects from one item to another
  - Spells now start filtered to the character's own class (I didn't test with multiclass casters, if you notice issues let me know)
  - Everything is filtered to the rules edition the world uses
  - Filter with one click by class, level, casting time, school, ritual, concentration, item type, rarity, attunement and source
  - See what the character already has, read descriptions, and add several things without having to reopen the browser after each item
  - Items and spells that appear in more than one source book are only listed once. Open the item to choose which source book you want to add it from; going forward that source will be used a the default selection for adding newer items
  - Containers bring their contents

## Fixed
- **Fixed drag to target**
  - No more tiny grab handle! Now when you want to drag an item to a target, the whole item can be dragged
  - Better target identification: the token you are about to target is now outlined in a bolder token indicator 
  - Works with any item, not only those set to affect exactly one creature
  - Drop something that can hit several creatures, like Magic Missile or Scorching Ray, and then click the creatures to target. There is no need to target them beforehand
  - Drop any item on an empty part of the map to choose its target from there
  - Hidden tokens are no longer picked, and the smallest token is picked where they overlap
  - Missing a token no longer uses the item right away

- **Changed**: Items are used when you release the mouse on their icon rather than when you press it, so that icons can be dragged
- **Removed**: The "static info" setting, which the collapsible header replaces
- **Fixed**: Attacks with a later use of their own, like the bonus action damage of Witch Bolt, now ask which one you want. With Midi-QOL on Foundry v13 only the attack could be used
- **Added**: Right-click an item's icon to choose between everything it can do
- **Changed**: The weapon mastery, delete and Patreon windows match the new tray design
- **Changed**: Weapon masteries no longer need the Automated Masteries 5e (wm5e) module. After any long rest you can change them, whether it was taken from the tray or the character sheet, or run by the GM. When the GM runs it, the character's player is asked if they are connected, and the GM if not. The "Show weapon masteries" setting works on its own
- **Fixed**: A long rest from the tray erased the chosen weapon masteries when wm5e was not active
- **Fixed**: Items with more than one kind of attack listed the damage of all of them added together
- **Fixed**: The tray kept asking for initiative when the result was 0
- **Fixed**: Hiding an item from its context menu on the character sheet did not work
- **Added anonymous usage data**: The primary GM's client sends an anonymous ping so I can see how many games actively use the module. No account, world, or player data is sent. Uncheck "Share anonymous usage data" in the module settings to opt out.

## [1.4.2] - 2026-07-23
- **Added custom tracking badges**: Added my own tracking badges becasue third party badges kept failing.
- **Added Ability Check/Save Proficiency**: Abilities that you are proficient in are no labled in green text in the Ability Check/Save section.

  ## Updated ##
- **Version indicator**: Updated the checking of the version number to use my own custom checking url rather than the raw github user content api. 

## [1.4.0] - 2026-07-16
- Added ammo display next to the weapon name for weapons that use ammo (Bows, Crossbows, etc)
- Added prepared spell count to the Spell section header for classes that have prepared spells; it won't stop you from preparing every spell you have though... maybe on the next update
- Added version number display for DMs with a color coded status indicator in the top left hand corner 
  - Green - you are on the latest version
  - Yellow - There is an update - hover over the version number to get the changelog details (hopefully this works, as I will not know if this is working correctly until I push this update 🤞)
- I have added patreon support to the module as well as a patreon only feature
  - You can now add/remove and increment/decrement items to/in your inventory directly from APE
  - You can now add/remove/prepare/unprepare spells directly from APE
  - Subscribing to patreon as the DM will unlock the feature for all players 
  - This was a decision I had to make in order to continue to develop this module and I appreciate everyone who has used and is using it and the feedback I have gotten on it
  - **Let me be clear - you do not need this feature to use this module**
  - **This module is a free module and will remain a free module that you are freely able to use**


## [1.3.0] - 2026-07-08
- Added more detailed info for actors
  - Speed
  - Damage Resistances/Immunities/Vulnerablities
  - Condition Immunities
  - Languages
  - Senses
  - Armor Proficiencies
  - Weapon Proficiencies
  - Weapon Masteries (shows the wepaon type choosen and the mastery it provides)
- Added a section for Legendary actions (*)
- Added a section for Legendary defenses (*)
  - While APE was originally designed for player characters, DMs also can use it for NPCs, since some NPCs have these features I added support to display and use them.
- Added support for condition display and toggle - while modules like MIDI-QOL and CPR automate this, there may be times where your DM asks you to apply or remove a condition narratively, so I added it to the APE display for convenience.

- *Bug fix* - Fixed: Alt/Ctrl(Cmd) Modifier keys not working for weapon and spell attack rolls, as well as drag and drop targeting.


## [1.2.7] - 2026-07-05
- Added Advancement Origin so users can see where spells and features originate from
- Added Ability value display to the Ability Checks/Saves section

## [1.2.6] - 2026-05-13
- Added support for the dnd5e Spell Points module
- Added stats to the README

## [1.2.5] - 2026-05-06
- Added support for shields in the equipment section

## [1.2.4] - 2026-04-07
- Fixed rechargeable items not being rechargeable from APE

## [1.2.3] - 2026-04-06
- Updates to UI elements
- Merged patch from community contribution (#3)

## [1.2.2] - 2026-04-06
- Updated to support FoundryVTT v14

## [1.2.1] - 2026-03-29
- Redesigned actor display with collapsible sections and visual updates

## [1.2.0] - 2026-01-31
- Introduced weapon sets feature for quick equipping
- Enhanced weapon display with unequipped status and quick equip
- Broadened weapon mastery selection to all available weapons

## [1.1.7] - 2026-01-25
- Enhanced item display with materials and properties

## [1.1.6] - 2026-01-25
- Enabled source map generation during build
- Updated canvas drop targeting logic to use activities data

## [1.1.5] - 2026-01-24
- Implemented flexible weapon mastery rules per class
- Fixed XP modification buttons not disabling at min/max

## [1.1.4] - 2026-01-23
- Added support for weapon masteries
- Added inspiration display and updated weapon mastery settings

## [1.1.3] - 2026-01-21
- Fixed incorrectly scoped setting text

## [1.1.2] - 2026-01-20
- Improved range display for touch and self units

## [1.1.1] - 2026-01-20
- Enhanced and refactored the Action Pack Enhanced module

## [1.1.0] - 2026-01-17
- Migrated the main application to LitElement-based UI components
- Introduced the Vite build system
- Updated localization for the module rename and new features

## [1.0.3] - 2026-01-16
- Fixed image paths for icons

## [1.0.2] - 2026-01-14
- Fixed multiclass display

## [1.0.1] - 2026-01-13
- Renamed module ID and namespace to `action-pack-enhanced`
- Added note about D&D5e spell preparation data

## [1.0.0] - 2026-01-13
- Initial release
