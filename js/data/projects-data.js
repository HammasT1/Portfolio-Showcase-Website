/* ==========================================================================
   Project data for the Work section and the case-study overlay.

   All seven projects are written from their real repos: README,
   pubspec.yaml and lib/ structure. Numbers in `metrics` (tests, Dart
   files, release tag) were counted from the repos in Dec 2026 / Jan 2027;
   refresh them if the repos change.

   Dino Flutter's repo is private, so `links.code` stays '#' and
   `links.private` shows a "Private repo" label plus a walkthrough offer.

   Fields
   - `image`: real screenshot in assets/projects/clean/, letterboxed.
   - `video` (optional): path WITHOUT extension; `<path>.webm` and
     `<path>.mp4` must both exist. Plays on card hover / in "In Action".
   - `metrics` (optional): "At a glance" tiles in the case study.
   - `diagram` (optional): architecture layers, top (UI) to bottom (data).
   - `challenge` (optional): { title, problem, solution, code? } for the
     "Key Engineering Challenge" section. `code` is shown as Dart.
   - `source` + `snippets` (optional): real code excerpts shown in "Code
     Highlights". `source.ref` pins a commit so the line links stay valid;
     update `start`/`end`/`code` together if you re-pin to a newer commit.
   - `links.apk` (optional): GitHub release page with the APK.
   - `gallery`: extra screens; the section is hidden while empty.
   ========================================================================== */

window.App = window.App || {};

App.projectsData = [
  {
    id: 'ben10-omnitrix-watch',
    index: '01',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Ben 10 — Omnitrix Watch',
    tagline: 'An interactive Omnitrix with a physics-based dial, hand-painted transform effects and a 3D intro.',
    tags: ['Flutter', 'CustomPainter', 'State Machine'],
    summary:
      'A fan-made, fully interactive Omnitrix. A rotatable 3D watch greets you, then a dial you can drag or flick carries momentum and snaps onto each alien. Slam the core and a transformation plays out with hand-drawn shockwaves, sparks and ring pulses, complete with sound, haptics and a timeout and recharge cycle like the show.',
    problem:
      'A toy watch only feels real if it behaves like a device: the dial has to feel physical, the transformation needs a real payoff, and the watch has to follow rules. You get 15 seconds as an alien with warning beeps near the end, then an 8-second red recharge during which the watch refuses to work. All of that timing had to coexist with heavy animation without the two tangling together.',
    approach:
      'The dial responds to drags and flicks, carries momentum and snaps cleanly onto each alien slot, with a click sound per step. Every alien has its own glow color that re-themes the whole UI while it is active, plus swipeable info cards with species, homeworld, powers and a stat breakdown. The transformation is a multi-stage effect (charge-up, flash, shockwave, sparks, bubbles, ring pulses), each drawn with its own CustomPainter. The intro shows an interactive 3D .glb model of the watch, and on desktop platforms without a WebView the app skips straight to the dial.',
    architecture:
      'The watch is driven by an explicit phase model (idle, transforming, transformed, recharging) that the screen consults before acting, so a tap at the wrong moment produces a refusal buzz instead of a broken state. Content is data-driven: the alien roster lives in one file and the dial builds itself from that list. Visual effects, sound and haptics are isolated in their own painters and a feedback service, which keeps the main screen focused on orchestration.',
    diagram: [
      { layer: 'Screens', items: ['IntroScreen (3D model)', 'OmnitrixScreen', 'TransformedView', 'AlienInfoSheet'] },
      { layer: 'Effects', items: ['ShockwavePainter', 'SparkPainter', 'BubblePainter', 'RingPulsePainter'] },
      { layer: 'Logic', items: ['WatchPhase state machine', 'EffectSeeds'] },
      { layer: 'Data & Services', items: ['aliens.dart roster', 'WatchFeedback (sound, haptics, mute)'] },
    ],
    challenge: {
      title: 'Adding aliens without touching UI code',
      problem:
        'With per-alien colors, artwork, powers and stats used across the dial, the info cards and the transformed view, adding or editing an alien could easily mean edits in several widgets.',
      solution:
        'Everything about an alien lives in a single model entry. The dial, theming and info cards all read from the roster list, so adding an alien is one entry plus its artwork, with no UI changes.',
      code: `Alien(
  name: 'XLR8',
  species: 'Kineceleran',
  homeworld: 'Kinet',
  powers: ['Super speed', 'Enhanced reflexes', 'Wall running', 'Cyclones'],
  color: Color(0xFF3BA8FF),
  stats: AlienStats(strength: 4, speed: 10, intelligence: 5, durability: 4),
  image: 'assets/images/1.png',
),`,
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/Ben10_watch_flutter', ref: '564da1b247251b4ec07f8f7dc61395aa93921ea9' },
    snippets: [
      {
        "title": "Flick physics",
        "file": "lib/screens/omnitrix_screen.dart",
        "start": 299,
        "end": 344,
        "caption": "Turns the finger's release velocity into angular velocity, projects where a flick would coast with a FrictionSimulation, then springs onto the nearest alien slot.",
        "code": "void _onPanEnd(DragEndDetails details, Size size) {\n  if (_phase != WatchPhase.idle) return;\n\n  // Angular velocity = (r x v) / |r|^2, using the last pointer position\n  // relative to the dial centre. Same sign convention as atan2 above.\n  final r = _lastDragPosition - size.center(Offset.zero);\n  final v = details.velocity.pixelsPerSecond;\n  final r2 = r.distanceSquared;\n  var omega = r2 < 1 ? 0.0 : ((r.dx * v.dy) - (r.dy * v.dx)) / r2;\n  if (omega.abs() < _minFlingVelocity) omega = 0;\n  omega = omega.clamp(-_maxFlingVelocity, _maxFlingVelocity);\n\n  _settleDial(velocity: omega);\n}\n\n/// A touch that never became a drag (a tap). Flutter reports this before\n/// the tap itself, so this is where we learn the dial was still moving.\nvoid _onPanCancel() {\n  if (_phase != WatchPhase.idle) return;\n  _touchCaughtSpin = _dialController.isAnimating;\n  _settleDial();\n}\n\n/// Springs the dial from its current angle to a slot, carrying [velocity].\nvoid _settleDial({double velocity = 0}) {\n  final coastTo = velocity == 0\n      ? _dialAngle\n      : FrictionSimulation(_dialDrag, _dialAngle, velocity).finalX;\n  final target = _nearestSlotAngle(coastTo);\n\n  // Already resting on a slot (e.g. a plain tap reports as a cancelled\n  // pan): don't start a zero-length spring that would block the core tap.\n  if (velocity == 0 && (target - _dialAngle).abs() < 1e-3) {\n    _dialController.stop();\n    return;\n  }\n\n  _springDialTo(target, velocity: velocity);\n}\n\nvoid _springDialTo(double target, {double velocity = 0}) {\n  _dialController.value = _dialAngle;\n  _dialController.animateWith(\n    SpringSimulation(_dialSpring, _dialAngle, target, velocity),\n  );\n}"
      },
      {
        "title": "Shockwave painter",
        "file": "lib/painters/shockwave_painter.dart",
        "start": 11,
        "end": 30,
        "caption": "One of the four hand-written transform effects: an eased, fading ring drawn twice, a blurred glow plus a sharp white core.",
        "code": "@override\nvoid paint(Canvas canvas, Size size) {\n  final center = size.center(Offset.zero);\n  final eased = Curves.easeOutCubic.transform(progress);\n  final radius = size.longestSide * 0.95 * eased;\n  final fade = (1 - progress).clamp(0.0, 1.0);\n\n  final glow = Paint()\n    ..style = PaintingStyle.stroke\n    ..strokeWidth = 34 * fade + 6\n    ..color = color.withValues(alpha: 0.35 * fade)\n    ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 18);\n  canvas.drawCircle(center, radius, glow);\n\n  final core = Paint()\n    ..style = PaintingStyle.stroke\n    ..strokeWidth = 8 * fade + 1.5\n    ..color = Colors.white.withValues(alpha: 0.85 * fade);\n  canvas.drawCircle(center, radius, core);\n}"
      }
    ],
    metrics: [
      { label: 'Automated tests', value: '18' },
      { label: 'Dart files', value: '15' },
      { label: 'Latest release', value: 'v1.0.0' },
      { label: 'CI/CD', value: 'APKs built on tag' },
    ],
    stack: ['Flutter', 'Dart', 'CustomPainter', 'AnimationController', 'model_viewer_plus', 'audioplayers', 'GitHub Actions'],
    results: [
      { label: 'Platforms', value: 'Android · iOS · Web · Desktop' },
      { label: 'Custom effects', value: '4 hand-written painters' },
      { label: 'Distribution', value: 'Per-ABI APKs on Releases' },
    ],
    links: {
      code: 'https://github.com/HammasT1/Ben10_watch_flutter',
      apk: 'https://github.com/HammasT1/Ben10_watch_flutter/releases/latest',
    },
    image: 'assets/projects/clean/ben10-watch.png',
    gallery: [],
    imageSeed: 1,
  },
  {
    id: 'starbucks-card-animation',
    index: '02',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Starbucks Card Animation',
    tagline: 'A motion-first rewards app: a 3D card deck, Hero menu, checkout and live order tracking.',
    tags: ['Flutter', 'Matrix4', 'Hero Animations'],
    summary:
      'A coffee rewards app reimagined with motion at its core. Swipe through a deck of 3D-tilting gift cards whose colors bleed into the background, browse 8 drinks, customize one in a Hero-animated detail page, then go through a 3-step checkout with an animated order tracker. Every effect uses Flutter\'s built-in animation APIs, with no third-party animation packages.',
    problem:
      'Rewards apps are usually static lists of balances. The goal was to make the card itself the experience (tilting, shimmering, glowing) and carry that feel across a complete ordering flow, while keeping a screen with many simultaneous animations smooth.',
    approach:
      'Six themed cards tilt in 3D with depth scaling as you swipe, while the background gradient morphs to each card\'s palette under floating particles, a pulsing glow and a shimmer sweep. Cards flip to reveal a QR pay code in a pay sheet. The menu grid staggers in, and Hero cup images fly into the drink detail page, which has an animated size selector, drink customization with live nutrition and a live price. Around that sit search, favorites, a fly-to-cart animation, a cart that merges items by drink and size, a 3-step checkout, an order tracker, haptics and an animated light/dark toggle.',
    architecture:
      'State is kept deliberately light: global ValueNotifiers for theme, cart, wallet and orders, consumed with ValueListenableBuilder and AnimatedBuilder, with no external state library. An IndexedStack shell keeps every tab alive, so animations and scroll positions survive tab switches. The code is split into feature folders (screens, widgets, models, data, state, theme, utils), and theming uses Material 3 ColorScheme.fromSeed for both modes.',
    diagram: [
      { layer: 'Shell', items: ['MainShell (IndexedStack)', 'Floating nav bar'] },
      { layer: 'Screens', items: ['Cards', 'Menu', 'Drink Detail', 'Cart', 'Checkout', 'Order Status'] },
      { layer: 'State', items: ['Theme', 'Cart', 'Wallet', 'Orders (ValueNotifiers)'] },
      { layer: 'Data', items: ['Cards', 'Drinks', 'Pricing'] },
    ],
    challenge: {
      title: 'Seven animations on one screen without wasted rebuilds',
      problem:
        'The card screen runs seven animations at once: cup sway, vertical bob, pulsing glow, drifting particles, background color morph, a springy pop-in and a shimmer sweep. Rebuilding the tree separately for each would waste frames.',
      solution:
        'All seven AnimationControllers are merged into a single AnimatedBuilder, so each frame rebuilds once. The 3D tilt is not another controller at all: it is computed every frame from the PageController offset, so it tracks the finger exactly.',
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/starbucks_card_animation', ref: '94dfe3474d30ad193a8ec0e298d114b870bf1968' },
    snippets: [
      {
        "title": "One rebuild per frame",
        "file": "lib/src/screens/cards_screen.dart",
        "start": 153,
        "end": 167,
        "caption": "Every animation controller and state notifier the card screen depends on is merged into a single Listenable, so all the simultaneous animations cost one rebuild per frame.",
        "code": "body: AnimatedBuilder(\n  animation: Listenable.merge([\n    _bgCtrl,\n    _logoCtrl,\n    _bobCtrl,\n    _glowCtrl,\n    _particleCtrl,\n    _entryCtrl,\n    _shimmerCtrl,\n    _isDark,\n    _balances,\n    _stars,\n    _transactions,\n    _flipCtrl,\n  ]),"
      },
      {
        "title": "3D tilt + flip",
        "file": "lib/src/screens/cards_screen.dart",
        "start": 420,
        "end": 434,
        "caption": "Tilt and depth scale come from the live PageController offset, and the tap-to-flip angle is added on top of the same perspective matrix.",
        "code": "Widget _buildCard(int idx) {\n  final card = _cards[idx];\n  final delta = idx - _pageOffset;\n  final tilt = delta * 0.07;\n  final scale = (1.0 - delta.abs() * 0.07).clamp(0.84, 1.0);\n  final cupTilt = sin(_logoAngle.value + idx * 0.7) * 0.08;\n  final cupScale = 0.96 + _glowAlpha.value * 0.08;\n  final flipAngle = idx == _current\n      ? Curves.easeInOutCubic.transform(_flipCtrl.value) * pi\n      : 0.0;\n  final showBack = flipAngle > pi / 2;\n  final matrix = Matrix4.identity()\n    ..setEntry(3, 2, 0.001)\n    ..rotateY(tilt + flipAngle);\n  matrix.multiply(Matrix4.diagonal3Values(scale, scale, 1.0));"
      }
    ],
    metrics: [
      { label: 'Automated tests', value: '23' },
      { label: 'Dart files', value: '45' },
      { label: 'Latest release', value: 'v1.1.0' },
      { label: 'CI/CD', value: 'APK build on push' },
    ],
    stack: ['Flutter', 'Dart', 'AnimationController', 'Matrix4', 'Hero', 'ValueNotifier', 'qr_flutter', 'GitHub Actions'],
    results: [
      { label: 'Card screen', value: '7 coordinated controllers' },
      { label: 'Animation packages', value: 'None' },
      { label: 'Flow', value: 'Browse → customize → checkout → track' },
    ],
    links: {
      code: 'https://github.com/HammasT1/starbucks_card_animation',
      apk: 'https://github.com/HammasT1/starbucks_card_animation/releases/latest',
    },
    image: 'assets/projects/clean/starbucks-card-animation.png',
    video: 'assets/projects/videos/starbucks-card-animation',
    gallery: [],
    imageSeed: 2,
  },
  {
    id: 'dino-flutter',
    index: '03',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Dino Flutter',
    tagline: 'An endless runner rebuilt in Flutter with a hand-rolled game loop and no game engine.',
    tags: ['Flutter', 'Dart', 'Game Loop'],
    summary:
      'A lightweight endless runner inspired by the classic offline dinosaur game. Jump over randomized obstacles while the world speeds up, clouds drift in parallax and day turns to night. It runs on a custom game loop built on Flutter\'s AnimationController instead of a game engine.',
    problem:
      'An endless runner needs real-time physics, collision detection, obstacle spawning and a live score, which is a different discipline from app UI animation. The goal was to prove Flutter alone can carry an actual game without reaching for an engine like Flame.',
    approach:
      'Jumps use velocity and gravity with frame-based position updates, while the run accelerates over time. Cactus formations are randomized so every run is different, parallax clouds and scrolling ground tiles sell the motion, and a color transform drives the day/night cycle as the run progresses. An in-game settings panel exposes gravity, acceleration, jump velocity, run speed and timing, turning the game into its own physics playground.',
    architecture:
      'Each frame flows one way: the AnimationController ticks, the world updates, physics and collisions resolve, sprite positions update, then Flutter rebuilds. Every on-screen entity (dino, cacti, pterodactyls, clouds, ground) extends a shared GameObject base, and all tunable values live in one constants file, which is what makes live tuning possible.',
    diagram: [
      { layer: 'Game loop', items: ['AnimationController tick'] },
      { layer: 'World update', items: ['Physics (velocity, gravity)', 'Collision checks', 'Day/night cycle'] },
      { layer: 'Entities', items: ['Dino', 'Cactus', 'Ptera', 'Cloud', 'Ground', '(GameObject base)'] },
      { layer: 'Config', items: ['constants.dart tunables', 'In-game settings panel'] },
    ],
    challenge: {
      title: 'A real-time game loop without a game engine',
      problem:
        'Without an engine there is no built-in tick, physics step or entity system, and naive widget rebuilds can make movement jittery.',
      solution:
        'An AnimationController acts as the clock. Movement is computed from elapsed time rather than per-frame steps, so speed stays consistent, and every entity shares one GameObject interface so the loop can update and draw them uniformly.',
    },
    metrics: [
      { label: 'Dart files', value: '9' },
      { label: 'Game engine', value: 'None' },
      { label: 'Platforms', value: '4' },
      { label: 'CI/CD', value: 'APK build workflow' },
    ],
    stack: ['Flutter', 'Dart', 'AnimationController game loop', 'Sprite animation', 'GitHub Actions'],
    results: [
      { label: 'Platforms', value: 'Android · iOS · Web · Windows' },
      { label: 'Engine', value: 'None, hand-rolled loop' },
      { label: 'Live tuning', value: 'In-game physics panel' },
    ],
    links: {
      // The repo is private. Once it's public, set `code` to its URL and
      // remove `private` (which shows "Private repo" + a walkthrough offer).
      code: '#',
      private: true,
    },
    image: 'assets/projects/clean/dino-flutter.png',
    video: 'assets/projects/videos/dino-flutter',
    gallery: [],
    imageSeed: 3,
  },
  {
    id: 'neon-maze-chase',
    index: '04',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Pac-Man: Neon Maze Chase',
    tagline: 'A neon Pac-Man-style arcade game: endless levels, power mode, a saved top 10 and original audio.',
    tags: ['Flutter', 'Game AI', 'CustomPainter'],
    summary:
      'A maze-chase arcade game in the spirit of Pac-Man, restyled in neon. Steer with an on-screen joystick, clear every dot and dodge three enemies that get faster and smarter each level. Big dots start power mode and turn the chase around. Scores go into an offline top 10, and all music and sound effects are generated from scratch by a script in the repo.',
    problem:
      'A maze game needs enemies that feel like they are hunting you without being unbeatable, a difficulty curve that keeps going level after level, and game state (lives, power timers, the leaderboard) that never gets into a broken state. All of it had to run on plain Flutter without a game engine.',
    approach:
      'The maze is a 28×29 grid of walls, dots and power dots. Enemies move on a timer and pick the valid move that gets closest to the player, with a small chance of a random move so they stay beatable. In power mode the same logic runs in reverse and they flee. Each level shortens the move interval, the random-move chance and the power duration down to set limits. The player and enemies are drawn with CustomPainters, and a settings screen toggles music, sound effects and vibration separately.',
    architecture:
      'Four focused files: main.dart holds the start screen, the game loop and drawing; leaderboard.dart saves and ranks scores with shared_preferences; game_feedback.dart plays sounds and haptics behind an interface, so tests can swap in a fake; settings.dart stores the player\'s toggles. Periodic Timers drive enemy moves, the power countdown and the mouth animation, and all of them pause with the game.',
    diagram: [
      { layer: 'Screens', items: ['Start screen', 'Game board', 'Top 10', 'Settings'] },
      { layer: 'Game loop', items: ['Enemy move timer', 'Power countdown', 'Collision checks', 'Difficulty curve'] },
      { layer: 'Drawing & input', items: ['PacmanPainter', 'GhostPainter', 'flutter_joystick'] },
      { layer: 'Services', items: ['Leaderboard (shared_preferences)', 'GameFeedback (audio, haptics)', 'GameSettings'] },
    ],
    challenge: {
      title: 'Enemies that hunt, then run, with the same logic',
      problem:
        'Enemies need to chase convincingly, flee when the player is powered up, never get stuck in dead ends, and get harder each level, without writing a separate AI for each mode.',
      solution:
        'Every enemy scores its valid moves by straight-line distance to the player and takes the closest one; in power mode it takes the farthest instead, so one comparison flips the behaviour. Enemies never reverse while chasing, which stops them jittering in place, but turn around at dead ends. A level-based chance of a random move keeps them beatable.',
    },
    metrics: [
      { label: 'Automated tests', value: '26' },
      { label: 'Dart files', value: '4' },
      { label: 'Latest release', value: 'v1.1.0' },
      { label: 'CI/CD', value: 'APK on every tag' },
    ],
    stack: ['Flutter', 'Dart', 'CustomPainter', 'Timer game loop', 'flutter_joystick', 'shared_preferences', 'audioplayers', 'Python (sound generation)', 'GitHub Actions'],
    results: [
      { label: 'Levels', value: 'Endless, faster each level' },
      { label: 'Audio', value: 'Generated from scratch' },
      { label: 'Scores', value: 'Offline top 10' },
    ],
    links: {
      code: 'https://github.com/HammasT1/Pacman_Flutter',
      apk: 'https://github.com/HammasT1/Pacman_Flutter/releases/latest',
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/Pacman_Flutter', ref: 'a73ae4d3dd737ad78e6834af5b0f40f5042678bb' },
    snippets: [
      {
        "title": "Chase or flee, one loop",
        "file": "lib/main.dart",
        "start": 415,
        "end": 431,
        "caption": "Each enemy scores its valid moves by distance to the player. Power mode flips one comparison, so the same loop that hunts you makes them run, and a level-based chance of a random move keeps them from feeling robotic.",
        "code": "Offset newDirection;\nif (Random().nextDouble() < enemyRandomMoveChance(level)) {\n  newDirection = validMoves[Random().nextInt(validMoves.length)];\n} else {\n  Offset bestDirection = validMoves[0];\n  double bestDistance = isPowered ? -1 : double.infinity;\n  for (var dir in validMoves) {\n    int newRow = currentRow + dir.dy.toInt();\n    int newCol = currentCol + dir.dx.toInt();\n    double distance = sqrt(pow(playerRow - newRow, 2) + pow(playerCol - newCol, 2));\n    if (isPowered ? distance > bestDistance : distance < bestDistance) {\n      bestDistance = distance;\n      bestDirection = dir;\n    }\n  }\n  newDirection = bestDirection;\n}"
      },
      {
        "title": "Difficulty curve",
        "file": "lib/main.dart",
        "start": 244,
        "end": 251,
        "caption": "Three pure functions define how each level gets harder, each clamped to a playable limit. Because they're pure, the tests check the curve directly.",
        "code": "/// Delay between enemy moves. Lower is faster, down to a playable minimum.\nint enemyMoveInterval(int level) => max(140, 350 - (level - 1) * 30);\n\n/// Chance that an enemy moves randomly instead of chasing the player.\ndouble enemyRandomMoveChance(int level) => max(0.05, 0.2 - (level - 1) * 0.03);\n\n/// How long power mode lasts. It gets shorter each level, down to a minimum.\nint powerDuration(int level) => max(4000, 8000 - (level - 1) * 500);"
      },
      {
        "title": "Crash-proof top 10",
        "file": "lib/leaderboard.dart",
        "start": 41,
        "end": 57,
        "caption": "A new score is inserted at its rank and trimmed to ten. Nothing is awaited between reading and writing, so two saves can't overwrite each other, and a damaged entry is skipped on load instead of breaking the list.",
        "code": "static Future<int?> add(ScoreEntry entry) async {\n  if (entry.score <= 0) return null;\n  final prefs = await SharedPreferences.getInstance();\n\n  // Nothing is awaited between reading and updating the list, so two saves\n  // cannot overwrite each other.\n  final entries = _read(prefs);\n  final position = entries.where((other) => other.score >= entry.score).length;\n  if (position >= maxEntries) return null;\n  entries.insert(position, entry);\n  final saved = await prefs.setStringList(\n    storageKey,\n    entries.take(maxEntries).map((e) => e.encode()).toList(),\n  );\n  if (!saved) throw StateError('The score could not be saved.');\n  return position + 1;\n}"
      }
    ],
    image: 'assets/projects/clean/neon-maze-chase.png',
    video: 'assets/projects/videos/neon-maze-chase',
    gallery: [],
    imageSeed: 4,
  },
  {
    id: 'nike-shop',
    index: '05',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Nike Shop',
    tagline: 'A complete shoe store: animated carousel, fly-to-cart, checkout, order tracking and PDF receipts.',
    tags: ['Flutter', 'Riverpod', 'E-Commerce'],
    summary:
      'An animation-rich shoe store covering the whole shopping journey. Swipe through color-shifting shoe cards, search and filter, pick a size and colorway, save favorites, check out, then track orders and print or save a PDF receipt. Cart, favorites and orders persist across restarts.',
    problem:
      'Most e-commerce demos stop at a product page. The goal was a full, realistic flow (variants, validation, cart, checkout, order history and receipts) that still feels playful, and that holds up against real-world issues such as stale or corrupted saved data.',
    approach:
      'The shop carousel cross-fades the page to each shoe\'s tint with a breathing accent glow and focus scaling. Tapping a shoe spins it 360° before a Hero transition into the detail page, where sizes 6–12 (with out-of-stock sizes struck through) and three colorways are required before adding. Adding a shoe sends it flying along a curve into the cart icon. Checkout counts the total up, morphs the button into a processing state, then confirms with a self-drawing checkmark and confetti in the colors of the shoes you bought. Orders move from Placed to Shipped to Delivered, and any order can produce a PDF receipt with photos.',
    architecture:
      'Feature-first layering: data (static catalog), domain (Shoe, CartItem and Order models plus formatters), application (Riverpod NotifierProviders for cart, wishlist, orders, filters and the PDF builder) and presentation (screens and widgets). Screens read and update state only through providers instead of passing lists and callbacks around, and providers that need persistence load their saved value from shared_preferences at startup.',
    diagram: [
      { layer: 'Presentation', items: ['Shop', 'Shoe Detail', 'Cart', 'Checkout', 'Orders', 'Favorites'] },
      { layer: 'Application', items: ['cartProvider', 'wishlistProvider', 'ordersProvider', 'shopFilterProvider', 'receipt_pdf'] },
      { layer: 'Domain', items: ['Shoe', 'CartItem', 'Order', 'Formatters'] },
      { layer: 'Data', items: ['kShoes catalog', 'SharedPreferences'] },
    ],
    challenge: {
      title: 'Persistent state that never crashes the app',
      problem:
        'Cart, favorites and orders are saved on the device, so a schema change or corrupted save, or an order referencing a shoe that no longer exists, could crash the app on launch.',
      solution:
        'Each provider validates what it loads: corrupt or outdated saved data is ignored instead of throwing, and saved items that reference a removed shoe id are dropped. Unit tests cover the cart, wishlist, orders and filtering, and widget tests cover search, add to cart and the checkout flow.',
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/Nike_app_Flutter', ref: '65ce7e451036a2db0effc6313d0cb521fb15f900' },
    snippets: [
      {
        "title": "Crash-proof cart loading",
        "file": "lib/features/shop/application/cart_provider.dart",
        "start": 12,
        "end": 49,
        "caption": "Saved carts are validated item by item on load: unknown shoes, removed sizes, bad quantities and corrupt JSON are dropped instead of crashing the app.",
        "code": "/// Decodes a stored cart, silently dropping anything that is no longer valid\n/// (unknown shoe, size that no longer exists, bad quantity, corrupt JSON).\nList<CartItem> decodeCartItems(Object? raw) {\n  if (raw is! List) return const [];\n  final items = <CartItem>[];\n  for (final entry in raw) {\n    if (entry is! Map) continue;\n    final shoe = shoeById('${entry['shoeId']}');\n    final size = entry['size'];\n    final colorway = entry['colorway'];\n    final quantity = entry['quantity'];\n    if (shoe == null ||\n        size is! int ||\n        colorway is! String ||\n        quantity is! int ||\n        quantity < 1 ||\n        !shoe.sizes.contains(size) ||\n        !shoe.colorways.any((c) => c.name == colorway)) {\n      continue;\n    }\n    items.add(\n      CartItem(shoe: shoe, size: size, colorway: colorway, quantity: quantity),\n    );\n  }\n  return items;\n}\n\nclass CartNotifier extends Notifier<List<CartItem>> {\n  @override\n  List<CartItem> build() {\n    final stored = ref.read(sharedPreferencesProvider).getString(_cartKey);\n    if (stored == null) return const [];\n    try {\n      return decodeCartItems(jsonDecode(stored));\n    } on FormatException {\n      return const [];\n    }\n  }"
      },
      {
        "title": "Simulated order status",
        "file": "lib/features/shop/domain/models/order.dart",
        "start": 29,
        "end": 38,
        "caption": "With no backend, order status is derived from the order's age, which keeps the tracker deterministic and easy to test.",
        "code": "/// There is no backend, so the status is simulated from the order's age.\nOrderStatus statusAt(DateTime now) {\n  final age = now.difference(placedAt);\n  if (age < kShippedAfter) return OrderStatus.placed;\n  if (age < kDeliveredAfter) return OrderStatus.shipped;\n  return OrderStatus.delivered;\n}\n\nstatic const kShippedAfter = Duration(minutes: 1);\nstatic const kDeliveredAfter = Duration(minutes: 3);"
      }
    ],
    metrics: [
      { label: 'Automated tests', value: '27' },
      { label: 'Dart files', value: '28' },
      { label: 'Latest release', value: 'v1.0.0' },
      { label: 'CI/CD', value: 'Analyze + test + APK' },
    ],
    stack: ['Flutter', 'Dart', 'Riverpod', 'shared_preferences', 'pdf', 'printing', 'GitHub Actions'],
    results: [
      { label: 'Architecture', value: 'Feature-first, 4 layers' },
      { label: 'Persistence', value: 'Cart, favorites, orders' },
      { label: 'Extras', value: 'PDF receipts, order tracking' },
    ],
    links: {
      code: 'https://github.com/HammasT1/Nike_app_Flutter',
      apk: 'https://github.com/HammasT1/Nike_app_Flutter/releases/latest',
    },
    image: 'assets/projects/clean/nike-flutter.png',
    video: 'assets/projects/videos/nike-shop',
    gallery: [],
    imageSeed: 5,
  },
  {
    id: 'pour',
    index: '06',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Pour',
    tagline: 'A tactile pouring game with hold-to-pour, foam and overflow, ice, and daily aim challenges.',
    tags: ['Flutter', 'Riverpod', 'CustomPainter'],
    summary:
      'Swipe through bottles, pick a cup size, then tap or hold to pour. The cup fills and foams, the whole screen washes in the drink\'s color and bubbles rise like a cold-drink ad. Add ice and a straw, try not to overflow, then test your aim in Practice and Daily challenge modes.',
    problem:
      'Fill animations usually feel like a progress bar with a cup drawn around it. The goal was a pour that behaves physically (volume, foam, overflow, displacement from ice) and is consistent enough to build a skill-based game on top of.',
    approach:
      'Holding the bottle pours continuously, with the stream thickening the longer you hold, and releasing inside a band near the brim earns a PERFECT POUR. Each drink has its own fizziness, so pouring hard builds a foam head that slowly settles, and liquid plus foam past the rim overflows into drips and a puddle. Ice cubes fall, bounce, stack and then float, taking up volume so the liquid line rises. Challenge mode hides the ml readout and asks you to lock in at a target line, and Daily targets are seeded from the date so everyone gets the same five each day.',
    architecture:
      'A single Riverpod StateNotifier is the source of truth for the cup (drink, size, fill, foam, ice, straw), and widgets can only change it through the notifier\'s methods. A separate provider owns challenge modes, scoring and streaks, saved with shared_preferences. PourScreen is the only widget that owns animation controllers and orchestrates a pour; every other widget is a pure function of state. All geometry and timing constants live in one tunables file.',
    diagram: [
      { layer: 'Orchestration', items: ['PourScreen (owns tilt controller)'] },
      { layer: 'Widgets (read-only)', items: ['BottleCarousel', 'CupWithLiquid', 'LiquidStream', 'SpillOverlay', 'IceAndStraw'] },
      { layer: 'State', items: ['pourStateProvider', 'challengeProvider'] },
      { layer: 'Rendering & Config', items: ['LiquidSurfacePainter', 'CupTrapezoidClipper', 'tunables.dart'] },
    ],
    challenge: {
      title: 'Fill math that stays honest across cup sizes',
      problem:
        'If every pour added a fixed percentage, a large cup would fill as fast as a small one and the challenge modes would be meaningless.',
      solution:
        'Each pour adds a fixed volume (90 units), and the fill delta is computed against the current cup\'s capacity (150 / 250 / 400). The same pour fills Small by 60%, Medium by 36% and Large by 22.5%, with no faking in the renderer. Switching size always starts empty, and the size selector is locked mid-pour.',
      code: `delta = kPourVolumeUnits / capacityUnits(selectedCupSize)
fillLevel = clamp(fillLevel + delta, 0.0, 1.0)`,
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/pour_flutter', ref: '0081333ada2f364c515873af4b7198fa27170985' },
    snippets: [
      {
        "title": "Sine-wave liquid",
        "file": "lib/animations/liquid_surface_painter.dart",
        "start": 34,
        "end": 59,
        "caption": "The liquid's surface is a sine wave whose amplitude grows with the fill level, closed into a path and shaded with a vertical gradient.",
        "code": "@override\nvoid paint(Canvas canvas, Size size) {\n  final fraction = fillFraction.clamp(0.0, 1.0);\n  if (fraction <= 0.001) return;\n\n  final waveAmplitude = 2.5 + 2.5 * fraction;\n  final baseY = size.height * (1 - fraction);\n\n  double waveAt(double x) =>\n      baseY + math.sin((x / _waveLength) + wavePhase) * waveAmplitude;\n\n  final body = Path()..moveTo(0, size.height + 4);\n  body.lineTo(0, waveAt(0));\n  for (double x = 0; x <= size.width; x += _step) {\n    body.lineTo(x, waveAt(x));\n  }\n  body.lineTo(size.width, size.height + 4);\n  body.close();\n\n  final bodyPaint = Paint()\n    ..shader = LinearGradient(\n      begin: Alignment.topCenter,\n      end: Alignment.bottomCenter,\n      colors: [liquidColor.withValues(alpha: 0.9), liquidColor],\n    ).createShader(Rect.fromLTWH(0, baseY, size.width, size.height - baseY + 4));\n  canvas.drawPath(body, bodyPaint);"
      },
      {
        "title": "Fill math & ice displacement",
        "file": "lib/providers/pour_state_provider.dart",
        "start": 99,
        "end": 130,
        "caption": "Each pour adds a fixed volume relative to the current cup's capacity, and every ice cube lowers the maximum fill, so a cube dropped into a full cup reports a spill.",
        "code": "/// Adds a fixed pour volume, expressed as a fraction of the *current*\n/// cup size's capacity - so the same tap fills a bigger cup by a\n/// proportionally smaller amount.\nvoid applyPourFill() {\n  final capacity = kCupSizes[state.selectedCupSize]!.capacityUnits;\n  final delta = kPourVolumeUnits / capacity;\n  final next = (state.fillLevel + delta).clamp(0.0, PourState.maxFillFor(state.iceCubes));\n  state = state.copyWith(fillLevel: next);\n}\n\n/// Continuous hold-to-pour: adds [fraction] of the current cup's\n/// capacity (already scaled by frame time by the caller) and returns\n/// the new fill level.\ndouble addFillFraction(double fraction) {\n  if (fraction <= 0) return state.fillLevel;\n  final next = (state.fillLevel + fraction).clamp(0.0, PourState.maxFillFor(state.iceCubes));\n  state = state.copyWith(fillLevel: next);\n  return next;\n}\n\n/// Drops one cube in (up to the size's max). Returns true if the cube\n/// pushed liquid over the rim - the excess is lost, so the caller can\n/// play the spill.\nbool addIce() {\n  final max = kCupSizes[state.selectedCupSize]!.maxIceCubes;\n  if (state.isPouring || state.iceCubes >= max) return false;\n  final cubes = state.iceCubes + 1;\n  final maxFill = PourState.maxFillFor(cubes);\n  final spilled = state.fillLevel > maxFill + 1e-9;\n  state = state.copyWith(iceCubes: cubes, fillLevel: spilled ? maxFill : state.fillLevel);\n  return spilled;\n}"
      }
    ],
    metrics: [
      { label: 'Automated tests', value: '31' },
      { label: 'Dart files', value: '28' },
      { label: 'Latest release', value: 'v1.2.0' },
      { label: 'CI/CD', value: 'Release APK workflow' },
    ],
    stack: ['Flutter', 'Dart', 'Riverpod', 'CustomPainter', 'CustomClipper', 'flutter_animate', 'animations', 'shared_preferences'],
    results: [
      { label: 'Game modes', value: 'Free · Practice · Daily' },
      { label: 'Physics', value: 'Foam, overflow, ice displacement' },
      { label: 'Tests', value: 'Pour, foam, ice, challenges' },
    ],
    links: {
      code: 'https://github.com/HammasT1/pour_flutter',
      apk: 'https://github.com/HammasT1/pour_flutter/releases/latest',
    },
    image: 'assets/projects/clean/pour_flutter.png',
    video: 'assets/projects/videos/pour',
    gallery: [],
    imageSeed: 6,
  },
  {
    id: 'walletfx',
    index: '07',
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'WalletFX',
    tagline: 'Credit cards that feel good to touch: a springy wallet stack, 3D flip, touch tilt and saved themes.',
    tags: ['Flutter', 'Matrix4', 'Gestures'],
    summary:
      'A motion showcase built around credit cards. Cards sit in a stack that fans out under your finger, and opening one flies it forward with a Hero transition. The card flips in 3D, tilts toward your touch, catches a sweep of light and can be restyled from a library of gradient themes, with your saved looks remembered between launches.',
    problem:
      'Card UIs are usually flat images. The goal was a card that feels like a physical object you can handle, with every gesture (drag, tap, long-press) producing a precise, tuned response and no animation package doing the work.',
    approach:
      'Dragging the wallet fans the cards out with a spring simulation, and tapping one sends it into the detail screen as a Hero. There the card flips with real perspective and a slight overshoot, leans toward your finger, reveals masked digits with a staggered per-digit flip, and shows or hides the CVV on the back. Five gradient themes, each paired with a card network logo, cross-fade along with a matching ambient glow, and a "Save this look" row animates items in and out. Long-press copies the card number, with light haptics throughout.',
    architecture:
      'A ChangeNotifier wallet controller holds the cards, each card\'s theme and the saved looks, and persists them with shared_preferences. Screens listen with ListenableBuilder, with no external state library. The card widget is driven by three explicit AnimationControllers merged into one AnimatedBuilder, while smaller interactions use implicit animated widgets. The card surface and chip are drawn with a CustomPainter.',
    diagram: [
      { layer: 'Screens', items: ['WalletScreen', 'CardDetailScreen'] },
      { layer: 'Widgets', items: ['WalletCardStack', 'CreditCardWidget', 'GradientSwatchPicker', 'AmbientGlow'] },
      { layer: 'State', items: ['WalletController (ChangeNotifier)'] },
      { layer: 'Persistence & Drawing', items: ['shared_preferences', 'CardPainter'] },
    ],
    challenge: {
      title: 'A 3D flip that still follows your finger',
      problem:
        'The card has to flip front to back and tilt under touch at the same time, and both faces must stay consistent with each other at every angle.',
      solution:
        'Both faces share one base Matrix4 with a perspective entry and the current touch tilt. The front adds the flip rotation and the back adds the same rotation plus π, so it is always the exact mirror, and whichever face points away is hidden.',
      code: `final baseMatrix = Matrix4.identity()
  ..setEntry(3, 2, 0.0015)      // perspective
  ..rotateX(_tiltOffset.dy)     // touch tilt
  ..rotateY(_tiltOffset.dx);
final frontMatrix = baseMatrix.clone()..rotateY(flipValue);
final backMatrix  = baseMatrix.clone()..rotateY(flipValue + math.pi);`,
    },
    // Real excerpts, pinned to a commit so the GitHub line links stay valid.
    source: { repo: 'https://github.com/HammasT1/WalletFX', ref: '6749793f4bd6332dec96464162459b73b13dea80' },
    snippets: [
      {
        "title": "Spring-settled wallet",
        "file": "lib/widgets/wallet_card_stack.dart",
        "start": 83,
        "end": 110,
        "caption": "On release, a fast fling decides the direction, otherwise the nearer state wins, and a SpringSimulation carries the finger's velocity into the settle.",
        "code": "void _onDragEnd(DragEndDetails details) {\n  if (_dragRange <= 0) {\n    return;\n  }\n  final velocity = details.primaryVelocity ?? 0;\n  final bool fanOut;\n  if (velocity.abs() > 400) {\n    fanOut = velocity > 0;\n  } else {\n    fanOut = _fan.value > 0.5;\n  }\n  _settle(fanOut, velocity / _dragRange);\n}\n\nvoid _settle(bool fanOut, [double velocity = 0]) {\n  if (fanOut != _isFanned) {\n    _isFanned = fanOut;\n    HapticFeedback.selectionClick();\n  }\n  _fan.animateWith(\n    SpringSimulation(\n      const SpringDescription(mass: 1, stiffness: 240, damping: 21),\n      _fan.value,\n      fanOut ? 1 : 0,\n      velocity,\n    ),\n  );\n}"
      },
      {
        "title": "Touch tilt",
        "file": "lib/widgets/credit_card_widget.dart",
        "start": 114,
        "end": 124,
        "caption": "The touch point relative to the card's centre maps to small, clamped X/Y rotations that feed the card's perspective matrix.",
        "code": "void _onPanUpdate(Offset localPosition, Size size) {\n  setState(() {\n    final x = (localPosition.dx - size.width / 2) / size.width;\n    final y = (localPosition.dy - size.height / 2) / size.height;\n    _tiltOffset = Offset(\n      x.clamp(-0.5, 0.5) * 0.22,\n      y.clamp(-0.5, 0.5) * 0.28,\n    );\n  });\n  _updateFoil();\n}"
      }
    ],
    metrics: [
      { label: 'Automated tests', value: '9' },
      { label: 'Dart files', value: '17' },
      { label: 'Latest release', value: 'v1.1.0' },
      { label: 'CI/CD', value: 'APK on every tag' },
    ],
    stack: ['Flutter', 'Dart', 'Matrix4', 'SpringSimulation', 'AnimatedList', 'CustomPainter', 'shared_preferences', 'flutter_svg'],
    results: [
      { label: 'Animations', value: '14, all hand-tuned' },
      { label: 'Themes', value: '5 gradients + saved looks' },
      { label: 'Gestures', value: 'Drag, tap, long-press, tilt' },
    ],
    links: {
      code: 'https://github.com/HammasT1/WalletFX',
      apk: 'https://github.com/HammasT1/WalletFX/releases/latest',
    },
    image: 'assets/projects/clean/walletfx-flutter.png',
    video: 'assets/projects/videos/walletfx',
    gallery: [],
    imageSeed: 8,
  },
];
