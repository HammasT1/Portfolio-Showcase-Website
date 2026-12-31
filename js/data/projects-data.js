/* ==========================================================================
   Project data for the Work section and the case-study overlay.

   Six projects (Ben 10, Starbucks, Dino, Nike Shop, Pour, WalletFX) are
   written from their real repos: README, pubspec.yaml and lib/ structure.
   Numbers in `metrics` (tests, Dart files, release tag) were counted
   from the repos in Dec 2026; refresh them if the repos change.

   PSL Cricket Companion and Tetrix have no public repo yet, so they're
   still drafted from screenshots alone (see their PLACEHOLDER notes).

   Dino Flutter's repo is private, so `links.code` stays '#' until it's
   made public (a private link would 404 for visitors).

   Fields
   - `image`: real screenshot in assets/projects/clean/, letterboxed.
   - `video` (optional): path WITHOUT extension; `<path>.webm` and
     `<path>.mp4` must both exist. Plays on card hover / in "In Action".
   - `metrics` (optional): "At a glance" tiles in the case study.
   - `diagram` (optional): architecture layers, top (UI) to bottom (data).
   - `challenge` (optional): { title, problem, solution, code? } for the
     "Key Engineering Challenge" section. `code` is shown as Dart.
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
      code: `final delta = idx - _pageOffset;
final matrix = Matrix4.identity()
  ..setEntry(3, 2, 0.001)   // perspective
  ..rotateY(delta * 0.07);  // tilt away from the centre card`,
    },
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
      // The repo is private: set this to https://github.com/HammasT1/dino-flutter once it's public.
      code: '#',
    },
    image: 'assets/projects/clean/dino-flutter.png',
    video: 'assets/projects/videos/dino-flutter',
    gallery: [],
    imageSeed: 3,
  },
  {
    id: 'psl-cricket-companion',
    index: '04',
    // PLACEHOLDER: confirm actual build year/duration
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'PSL Cricket Companion',
    tagline: 'A Pakistan Super League companion app — fixtures, live-soon match cards, and standings.',
    tags: ['Flutter', 'Dart', 'UI Design'],
    summary:
      'A PSL (Pakistan Super League) companion app UI — a home feed built around the next match, a scrollable upcoming-fixtures list, and bottom navigation into Teams and Standings.',
    // PLACEHOLDER: written from the screenshot alone — confirm whether fixture/standings data is live (API-backed) or local/mock, and correct this paragraph accordingly.
    problem:
      'A sports companion app lives or dies on how fast you can answer "what\'s next" — the goal was a home screen that leads with the next match and countdown-style framing, rather than burying it in a generic list.',
    approach:
      'The home feed is anchored by a "Next Match" card (teams, format, date/time, venue, a LIVE SOON badge) above a scrollable list of upcoming fixtures in the same team-vs-team format, with bottom navigation handing off to dedicated Teams and Standings sections.',
    architecture:
      'A tab-based shell (Home / Teams / Standings / Settings) with the home tab built around a hero fixture card plus a scrollable fixture list.',
    stack: ['Flutter', 'Dart', 'Bottom Navigation'],
    results: [
      { label: 'Home Focus', value: 'Next-match hero card' },
      { label: 'Fixtures', value: 'Scrollable upcoming list' },
      { label: 'Navigation', value: '4-tab bottom nav' },
    ],
    links: {
      // PLACEHOLDER: repo link to be provided
      code: '#',
    },
    image: 'assets/projects/clean/PSL-flutter.png',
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
    id: 'tetrix',
    index: '07',
    // PLACEHOLDER: confirm actual build year/duration
    year: '2026',
    duration: 'Personal Project',
    role: 'Solo Developer',
    title: 'Tetrix',
    tagline: 'A Tetris clone built from scratch in Flutter, with full on-screen touch controls.',
    tags: ['Flutter', 'Dart', 'Game Loop'],
    summary:
      'A Tetris-style falling-block game rebuilt in Flutter — points, lines-cleared, level, and a next-piece preview on a classic handheld-style HUD, played entirely with on-screen touch controls.',
    // PLACEHOLDER: written from the screenshot alone — confirm the actual game-loop/input implementation and correct this paragraph accordingly.
    problem:
      'Same challenge as this portfolio\'s other game rebuild (Dino Flutter): a falling-block game needs a real, continuously-ticking game loop — piece gravity, line-clear detection, level-based speed-up — which is a different discipline from UI animation work.',
    approach:
      'The board tracks points, lines cleared ("Cleans"), and level on a persistent HUD, with a next-piece preview so upcoming pieces are never a surprise. Touch controls are fully on-screen: a directional pad for movement/rotation and a dedicated drop button, alongside sound and pause/resume/reset controls.',
    architecture:
      'A hand-rolled falling-block game loop — a grid-based board, a piece-spawning/rotation system, and level-driven speed scaling — with input handled entirely through on-screen touch controls rather than gestures.',
    stack: ['Flutter', 'Dart', 'Custom Game Loop', 'Touch Controls'],
    results: [
      { label: 'HUD', value: 'Points, Cleans, Level' },
      { label: 'Preview', value: 'Next-piece indicator' },
      { label: 'Input', value: 'Full on-screen controls' },
    ],
    links: {
      // PLACEHOLDER: repo link to be provided
      code: '#',
    },
    image: 'assets/projects/clean/tetris-flutter.png',
    gallery: [],
    imageSeed: 7,
  },
  {
    id: 'walletfx',
    index: '08',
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
