# RiftRush

[Play on GitHub Pages](https://parvgotnerfed-dev.github.io/riftrush/)

An original first-person arena shooter for desktop and touch browsers. Choose **Play vs bots** for Solo or Teams, or **Multiplayer** for private rooms. Choose a loadout in either setup. Career is under your callsign. Sound, controls and fullscreen are under Settings.

- Solo supports Deathmatch and Arsenal. Teams supports Team Clash and Control.
- Bot difficulties are Easy, Normal (default), Hard and Elite. Lower levels react more slowly and pause longer between bursts. Hard and Elite can dash and throw grenades.
- In **Loadout**, select Weapon 1 or Weapon 2 and pick a gun. Selecting the other slot's gun swaps the two. The USP .45 is always in slot 3. All three magazines refill on respawn. Weapon names are for gameplay, with stylized models and arena-balanced stats.

 Your callsign, settings, career and earned cosmetic unlocks stay on the current device.

## Playing

- Move with WASD, jump with Space and dash with Shift. Low crates are climbable by jumping. Aim with the mouse, hold left click to shoot and right click to zoom. Click the arena to capture the pointer if needed.
- R reloads, Q throws a frag, 1, 2 and 3 select weapons. X or the wheel cycles through them. E uses a medkit, F drinks a boost. Tab shows standings and Esc opens the menu. With no mouse capture, drag while shooting or use arrow keys to turn and Z to fire.
- Touch controls support simultaneous movement, aim, firing and actions. Drag on the arena or the large fire button to aim. The top-right bar shows ammo. Tap the gun name to switch, the circular arrow to reload or the grenade to throw. Scope, medkit, dash and boost are together on the right. The up arrow jumps. Landscape is recommended. Fullscreen and haptic feedback depend on browser support.
- 100 HP per life. A medkit heals 65 after 1.5 seconds. A boost grants 9 seconds of faster movement and recovery. Firing interrupts either action. Green pickups heal 48 and return after 10 seconds. Health also recovers slowly after 6.5 seconds out of danger.
- Use cover. A cyan ring signals brief protection after spawning. Firing ends protection. Radar reveals nearby opponents and recent shots.
- Three compact maps and the 96 m × 96 m Colossus. Deathmatch is free-for-all, Team Clash rewards squad eliminations, Control scores uncontested time on a rotating objective and Arsenal advances your weapon on each elimination. In Arsenal, throwables and manual weapon changes are disabled.
- The host starts and rematches. Each room accepts up to eight people. Bot fill defaults to Off. When enabled, it sets a minimum total including humans. Friends joining above that total replace bot slots or enlarge the roster. Seats alternate teams in join order.
- Private rooms use PeerJS Cloud for signalling and direct WebRTC data channels for play. Some networks block direct connections. Try another network if joining fails. No dedicated match servers or accounts. Leave the host tab open and foregrounded. Closing the host ends the room. A departing guest is replaced only if bot fill is enabled. In a friends-only match, play continues with the remaining opponents or ends in a draw if only one side remains. Use trusted invites only. Room codes are not authentication. Like other direct peer connections, players may learn one another's network addresses.

## Running locally

Serve this directory over HTTP, for example with `python3 -m http.server 8080`, then open [localhost](http://localhost:8080/). No build step is required. GitHub Pages serves the root of main. All runtime assets are bundled. Solo play does not require the room service.

Game rules and collision are in arena.mjs and match.mjs. Room transport, prediction and interpolation live in rooms.mjs. The renderer uses Three.js with a simplified Canvas fallback. Sound effects and music are synthesized with Web Audio. The title illustration was generated for this game. See NOTICE.txt for third-party licenses including Three.js, PeerJS, Barlow and Teko.
