# RiftRush

[Play on GitHub Pages](https://parvgotnerfed-dev.github.io/riftrush/)

An original arena shooter for desktop and touch browsers. Choose **Play vs bots** for Solo or Teams, or **Multiplayer** for private rooms. Choose a loadout in either setup. Career is under your callsign. Sound, controls and fullscreen are under Settings.

- Solo supports Deathmatch and Arsenal. Teams supports Team Clash and Control.
- Bot difficulties are Easy, Normal (default), Hard and Elite. Lower levels react more slowly and pause longer between bursts. Easy caps a bot hit at 30 HP and the combined damage from all bots at 38 HP per 0.9-second window. Normal, Hard and Elite have progressively higher limits. Hard and Elite can use Speed and throw grenades.
- In **Loadout**, select Weapon 1 or Weapon 2 and pick a gun. Selecting the other slot's gun swaps the two. The USP .45 is always in slot 3. All three magazines refill on respawn. Weapon names are for gameplay, with stylized models and arena-balanced stats.

Your callsign, settings, career and earned cosmetic unlocks stay on the current device.

## Career and loadout

- Tap the match summary to change the target and player count or private room bot fill. The four mode buttons show which games are solo and which use teams.
- Eight guns include the M4A1, MP5, M870, AWM, USP .45, M16A4, M249 and MK 14. Choose one of six finishes per gun, including the pistol. Each starts with Signal. Earn skins at 3, 9, 18, 32 and 50 mastery. Eliminations earn one point for that weapon and a headshot elimination earns two. Finish a match to save progress. Previous XP finishes carry forward.
- Only completed Play vs bots matches change your rank. Each 100 RP advances you through Bronze, Silver, Gold, Platinum, Diamond, Master and Apex. Rating takes wins, difficulty, kills, deaths, headshots, damage and uncontested Control time into account. Higher ranks need stronger results. Private matches count toward career stats and skins.
- Press 4 or cycle to Knife with the touch weapon button to run 19% faster. Hold fire to slash. A strike deals 58 HP in a forward arc up to 2.05 m away. Switch back to a gun to aim or reload. Arsenal assigns guns automatically and disables the knife.


## Animated finishes

Tap a finish in Loadout for a 3D preview. A locked choice only previews the effect. On WebGL devices, Signal has moving chevrons, Icebreaker catches light on crystal facets, Volt arcs, Orchid has shifting ribbons, Gold rush has molten veins and Carbon has a reflective weave. Firing and eliminations briefly brighten the coating. Disable Camera motion to freeze the animation and clouds. Software graphics use static weapon images.

## Optional Google profiles

The callsign screen supports Sign in with Google when configured. To enable it, use Google Auth Platform to set up the app branding, audience and an OAuth client of type Web application. Add `https://parvgotnerfed-dev.github.io` as an authorized JavaScript origin. Set `googleClientId` in identity.mjs to the public web client ID and bump its import version in main.mjs and the main script version in index.html. Never publish a client secret. Leave the ID empty for guest-only play.

A signed-in player has a separate local career for that Google account in this browser. Sign out to return to the guest save. Reloading starts as a guest. Settings stay device-wide. The game verifies the ID token locally and derives a save key from the account identifier. It does not save the credential or share it with peers. There is no cloud sync, server-side authorization or protection against local save edits. When sign-in is enabled, opening Callsign loads the Google Identity Services script.

## Playing

- All play is first person. Teammates and opponents use a shared helmeted model with colour markings.
- A gold skull with a scope ring confirms a headshot elimination. An orange skull marks other eliminations. Headshots have a metallic ricochet. From the second kill in a life, a rising burst of pulses marks your streak, building up to five pulses. Each weapon has its own synthesized report, and Camera motion also controls animated weapon highlights.

- Move with WASD, jump with Space and tap Ctrl (Speed on touch) to dash about 7.2 m in 0.23 seconds. The dash follows your movement or goes forward from a standstill. It recharges in 3.2 seconds. Camera motion controls the field-of-view change, lean and peripheral streaks. Low crates are climbable by jumping. Aim with the mouse, hold left click to shoot and hold right click or Shift to scope in. Click the arena to capture the pointer if needed.
- R reloads, Q throws a frag, 1, 2 and 3 select weapons. X or the wheel cycles through them. E uses a medkit, F drinks a boost. The right edge shows medkits, Speed and drinks. Health is at the bottom left, ammunition and frag cooldown at the bottom right. Tab shows standings and Esc opens the menu. With no mouse capture, drag while shooting or use arrow keys to turn and Z to fire.
- Touch controls support simultaneous movement, aim, firing and actions. Drag on the arena or the large fire button to aim. The top-right bar shows ammo. Tap the gun name once per switch to cycle through both primaries, the pistol and the knife. Tap the circular arrow to reload or the grenade to throw. Scope, medkit, Speed and boost are together on the right. The up arrow jumps. Landscape is recommended. Fullscreen and haptic feedback depend on browser support.
- 100 HP per life. A medkit heals 65 after 1.5 seconds. A boost grants 9 seconds of faster movement and recovery. Firing interrupts either action. Green pickups heal 48 and return after 10 seconds. Health also recovers slowly after 6.5 seconds out of danger.
- Use cover. A cyan ring signals brief protection after spawning. Firing ends protection. Radar reveals nearby opponents and recent shots.
- Outpost 09, Nightfall, Frostline and Colossus scale with the number of people and bots at the start of each match. The lobby shows the current size. Bounds stay fixed for the round and update on rematch. A duel uses 50 × 50 m. Four, eight, twelve and sixteen players get 80, 140, 170 and 200 m per side respectively. Larger arenas open extra flanking routes, cover and health pickups. Spawns favour cover near the action. Deathmatch is free-for-all, Team Clash rewards squad eliminations, Control scores uncontested time on a rotating objective and Arsenal advances your weapon on each elimination. In Arsenal, throwables and manual weapon changes are disabled.
- Everyone should reload before joining a room after a map update. The host starts and rematches. Each room accepts up to 16 people including the host. Team modes support 8 v 8. Bot fill defaults to Off. When enabled, it sets a minimum total including humans. Friends joining above that total replace bot slots or enlarge the roster. Seats alternate teams in join order.
- Private rooms use PeerJS Cloud for signalling and direct WebRTC data channels for play. Some networks block direct connections. Try another network if joining fails. No dedicated match servers. Google profiles are optional and local. Leave the host tab open and foregrounded. Closing the host ends the room. A departing guest is replaced only if bot fill is enabled. In a friends-only match, play continues with the remaining opponents or ends in a draw if only one side remains. Use trusted invites only. Room codes are not authentication. Like other direct peer connections, players may learn one another's network addresses.

## Running locally

Serve this directory over HTTP, for example with `python3 -m http.server 8080`, then open [localhost](http://localhost:8080/). No build step is required. GitHub Pages serves the root of main. All gameplay assets are bundled. Solo play does not require the room service.

Game rules and collision are in arena.mjs and match.mjs. Room transport, prediction and interpolation live in rooms.mjs. The host sends up to 30 compact snapshots per second using packets.mjs. Above eight players, each guest gets precise movement data for their own character and compact poses and scores for other players. The final results include full stats for everyone. Movement uses an unordered WebRTC channel when available. Each input packet repeats up to eight recent commands, and the host processes each sequence number once. The reliable channel carries combat events, results and rematches. It also carries updates if the browser cannot open the movement channel. Reload on all devices to use the new transport. The renderer uses Three.js with a simplified Canvas fallback. Sound effects and music are synthesized with Web Audio. The title illustration was generated for this game. See NOTICE.txt for third-party licenses including Three.js, PeerJS, Barlow and Teko.

Run `node test.mjs` to check walkable routes on all four maps at each player count, match rules, combat, progression and touch layouts. Run `node network-test.mjs` to simulate duels and 16-player rooms with dropped, delayed and reordered packets, reliable fallback, simultaneous grenades, room limits and rematches.
