# CLAUDE.md — Chess Playbook

This document defines the architecture, content taxonomy, UI/UX standards, data modeling, and engineering guidelines for **Chess Playbook**, an uncompromising, high-craft interactive chess learning web application.

All AI assistants and contributors must follow the conventions and quality gates specified here.

do not commit and push yourself

---

## 1. Project Overview & Vision

### Core Concept

**An uncompromising, deeply structured, and interactive chess study platform covering Openings, Tactics, and Endgames.**

Rather than static articles or bare PGN dumps, Chess Playbook teaches _why_ moves are played, _what_ tactical/positional motifs are active, and _how_ to execute them on an interactive board—with zero tolerance for illegal moves, broken positions, or clunky mobile UX.

### Three Content Pillars

1. **Openings**: White and Black repertoires, main lines and critical sidelines, strategic plans, typical pawn structures, and common opening traps.
2. **Tactics**: Five structured categories (**Attacking**, **Breaking Defense**, **Coordination & Dynamic Motifs**, **Defensive**, **Checkmate Patterns**), pairing conceptual breakdowns with interactive drills.
3. **Endgames**: Essential theoretical mates (e.g., K+R vs K, K+B+N vs K) and must-know practical endgames across Pawn, Rook, Minor Piece, and Queen endings.

### Non-Negotiable Quality Standards

- **100% Legal & Verified Chess Data**: Every FEN, SAN move sequence, variation branch, and puzzle solution must be programmatically validated against `chess.js` in automated tests (legality, resulting FEN accuracy, and checkmate/stalemate assertions where applicable).
- **Rich Visual Annotations**: Every key position should include board arrows (attack vectors, plans, pins, X-rays) and square highlights (weaknesses, key squares, mating nets).
- **Desktop & Mobile Excellence**: Mobile is a first-class citizen, not an afterthought. The board, move navigation, commentary, and drills must feel effortless and native-grade on smartphones as well as widescreen desktops.

---

## 2. Tech Stack & Architecture

### Phase 1: Frontend-Only Architecture (Current)

Start without a backend. All lessons, opening trees, tactical puzzles, and endgame studies live as strongly-typed TypeScript/JSON data modules, powered by client-side chess logic.

- **Directory**: `frontend/`
- **Build Tool**: Vite
- **Language**: TypeScript (`strict: true` enforced)
- **UI Framework**: React (component-driven SPA)
- **Styling**: Tailwind CSS
- **Chess Engine / Rules**: `chess.js` (move validation, legal move generation, FEN/PGN parsing, checkmate/stalemate/draw detection)
- **Board Rendering**: Custom SVG/DOM-based interactive board (preferred for full control over custom arrows, square highlights, animations, touch-action handling, and responsive sizing)
- **Client Persistence**: `localStorage` (completed drills, lesson progress, bookmarks, board theme, sound/highlight preferences)

### Phase 2: Backend Expansion (Optional / Future)

Introduce a backend only if/when user accounts, cloud progress sync, spaced-repetition scheduling (SRS), custom PGN uploads, or server-side engine analysis are needed.

- **Directory**: `backend/`
- **Framework**: Django + Django REST Framework (DRF)
- **Database**: PostgreSQL (SQLite for local dev)
- **Migration Boundary**: Keep frontend data models (`PlaybookLesson`, `TacticPuzzle`, etc.) cleanly separated behind a data repository/adapter layer so static imports can be swapped for REST API calls without rewriting UI components.

---

## 3. Recommended Directory Structure

```text
chess-playbook/
├── CLAUDE.md                    # This file
├── LICENSE
├── frontend/                    # Vite + React + TypeScript + Tailwind CSS
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── styles/              # Tailwind entry, CSS variables, board themes
│       ├── types/               # TypeScript definitions (chess, lesson, drill, ui)
│       ├── lib/                 # chess.js wrappers, move-tree helpers, validators
│       ├── hooks/               # Board state, keyboard/touch shortcuts, drill runner, storage
│       ├── components/
│       │   ├── board/           # Interactive ChessBoard, SVG arrow/highlight overlay, coords
│       │   ├── lesson/          # Move tree viewer, commentary panel, branch selector
│       │   ├── drill/           # Interactive quiz/drill mode, hints, feedback
│       │   ├── layout/          # App shell, responsive nav, search/filter, mobile bottom bar
│       │   └── ui/              # Shared primitives (badges, cards, tabs, bottom sheets)
│       ├── data/
│       │   ├── openings/        # White & Black opening repertoires
│       │   ├── tactics/         # 5-category tactical motifs & puzzles
│       │   ├── endgames/        # Endgame theory & practical drills
│       │   └── glossary.ts      # Chess terminology glossary
│       ├── pages/               # Home, Openings, Tactics, Endgames, LessonDetail
│       └── __tests__/           # Content integrity tests (FEN/SAN/mate validation) + UI tests
└── backend/                     # (Future) Django + DRF project
```

---

## 4. Comprehensive Content Taxonomy

Every topic should include: **core concept**, **annotated move tree (main line + key variations)**, **strategic takeaways / common mistakes**, and **interactive drill exercises**.

### 4.1 Openings

#### Opening Principles & Traps

- **Core Principles**: Center control (`e4`, `d4`, `e5`, `d5`), rapid piece development (knights before bishops, avoid moving the same piece twice, avoid premature queen sorties), king safety & early castling, connecting rooks.
- **Classic Traps**:
  - **Beginner & Foundational**: Fool's Mate, Scholar's Mate defense, Légal's Trap, Fried Liver / Traxler Counterattack.
  - **Club & Online Favorites**: Fishing Pole Trap, Noah's Ark Trap, Stafford Gambit traps, **Englund Gambit Trap** (`1.d4 e5` — queen-fork trap and White's clean refutation), **Tennison Gambit (ICBM Gambit)** (`1.Nf3 d5 2.e4`), **Blackburne Shilling Gambit** (`1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4`).
  - **Classic Positional & Tactical Traps**: **Elephant Trap** (QGD `Nxd5` blunder), **Lasker Trap** (Albin Countergambit knight underpromotion `7...fxg1=N+`), **Kieninger Trap** (Budapest Gambit smothered mate), **Siberian Trap** (Smith-Morra Gambit), **Halosar Trap** (Blackmar-Diemer Gambit).

#### White Repertoire

1. **1. e4 (King's Pawn Openings)**
   - **Italian Game** (`1.e4 e5 2.Nf3 Nc6 3.Bc4`): Giuoco Piano / Giuoco Pianissimo, Evans Gambit (`4.b4`), Two Knights Defense (Knight Attack / Fried Liver, Polerio Defense).
   - **Ruy Lopez / Spanish Opening** (`1.e4 e5 2.Nf3 Nc6 3.Bb5`): Morphy Defense (`3...a6`), Closed Spanish, Open Spanish, Berlin Defense, Marshall Attack overview.
   - **Scotch Game** (`1.e4 e5 2.Nf3 Nc6 3.d4`): Classical (`3...exd4 4.Nxd4 Bc5`), Schmidt (`4...Nf6`), Scotch Gambit.
   - **Four Knights Game** (`1.e4 e5 2.Nf3 Nc6 3.Nc3 Nf6`): Scotch Four Knights (`4.d4`) & Belgrade Gambit (`4.d4 exd4 5.Nd5`).
   - **Ponziani Opening** (`1.e4 e5 2.Nf3 Nc6 3.c3`), **Bishop's Opening** (`1.e4 e5 2.Bc4`), and **Danish Gambit** (`1.e4 e5 2.d4 exd4 3.c3`).
   - **Vienna Game** (`1.e4 e5 2.Nc3`) & Vienna Gambit (`2...Nf6 3.f4`).
   - **King's Gambit** (`1.e4 e5 2.f4`): Accepted (`2...exf4`), Falkbeer Countergambit (`2...d5`).
   - **Anti-Sicilians & Open Sicilian**: Open Sicilian ideas, Alapin (`2.c3`), Smith-Morra Gambit (`2.d4 cxd4 3.c3`), Closed Sicilian, Grand Prix Attack, **Rossolimo (`3.Bb5`) & Moscow (`3.Bb5+`) Sicilian**.
2. **1. d4 (Queen's Pawn Openings)**
   - **Queen's Gambit** (`1.d4 d5 2.c4`): Queen's Gambit Declined (`2...e6` — Exchange Variation, Orthodox), Queen's Gambit Accepted (`2...dxc4`), Slav setups.
   - **London System** (`1.d4` & `2.Bf4`): Standard pyramid setup, plans against `...c5` and King's Indian setups.
   - **Jobava London** (`1.d4 d5 2.Nc3 Nf6 3.Bf4`): Aggressive `Nb5`/`e3`/`g4` attacking system.
   - **Catalan Opening** (`1.d4 Nf6 2.c4 e6 3.g3`): Fianchetto pressure on the `h1-a8` diagonal.
   - **Trompowsky Attack** (`1.d4 Nf6 2.Bg5`).
   - **Colle System & Colle-Zukertort** (`1.d4 d5 2.Nf3 Nf6 3.e3` with `Bd3`, `c3`/`b3`), **Torre Attack** (`1.d4 Nf6 2.Nf3 e6 3.Bg5`), and **Blackmar-Diemer Gambit** (`1.d4 d5 2.e4 dxe4 3.Nc3`).
3. **Flank & Universal Openings (`1.c4` / `1.Nf3` / `1.f4` / `1.b3`)**
   - **English Opening** (`1.c4`): Reversed Sicilian (`1...e5`), Symmetrical (`1...c5`).
   - **Réti Opening** (`1.Nf3 d5 2.c4`).
   - **King's Indian Attack (KIA)** (`1.Nf3`, `g3`, `Bg2`, `d3`, `Nbd2`, `e4`): Universal setup against French, Sicilian, and Caro-Kann structures.
   - **Bird's Opening** (`1.f4`) & **Nimzo-Larsen Attack** (`1.b3`).

#### Black Repertoire

1. **Against 1. e4**
   - **1...e5**: Petrov's Defense (`2.Nf3 Nf6`), **Philidor Defense** (`2.Nf3 d6`, Hanham & Antoshin setups), solid `1...e5` defense principles.
   - **Sicilian Defense** (`1.e4 c5`): Prefer dedicated standalone lessons for major systems rather than over-bundling: Najdorf (`5...a6`), Dragon (`5...g6`), **Accelerated Dragon & Maróczy Bind** (`2...Nc6 3.d4 cxd4 4.Nxd4 g6`), **Sveshnikov** (`5...e5`), **Kalashnikov** (`4...e5`), **Taimanov / Kan** (`2...e6`), Classical / Scheveningen.
   - **French Defense** (`1.e4 e6 2.d4 d5`): Advance (`3.e5`), Exchange (`3.exd5`), Winawer (`3.Nc3 Bb4`), Tarrasch (`3.Nd2`).
   - **Caro-Kann Defense** (`1.e4 c6 2.d4 d5`): Classical (`3.Nc3 dxe4 4.Nxe4 Bf5`), Advance (`3.e5 Bf5`), Fantasy / Exchange.
   - **Scandinavian Defense** (`1.e4 d5`): `2...Qxd5` and `2...Nf6`.
   - **Pirc / Modern Defense** (`1...d6` / `1...g6`), **Alekhine's Defense** (`1...Nf6`), and **Owen's Defense** (`1...b6`).
2. **Against 1. d4**
   - **King's Indian Defense** (`1.d4 Nf6 2.c4 g6`): Mar del Plata, Sämisch counterplay, kingside pawn storm (`...f5`).
   - **Nimzo-Indian Defense** (`1.d4 Nf6 2.c4 e6 3.Nc3 Bb4`).
   - **Queen's Indian Defense** (`3.Nf3 b6`) & **Bogo-Indian Defense** (`3.Nf3 Bb4+`).
   - **Grünfeld Defense** (`1.d4 Nf6 2.c4 g6 3.Nc3 d5`).
   - **Slav & Semi-Slav Defense** (`1.d4 d5 2.c4 c6`), **Ragozin Defense** (`1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 Bb4`), and **Tarrasch Defense** (`3...c5`).
   - **Benoni / Benko Gambit** & **Dutch Defense** (`1.d4 f5` — Leningrad, Stonewall).
   - **Aggressive Gambits vs 1.d4**: **Budapest Gambit** (`1.d4 Nf6 2.c4 e5`) and **Albin Countergambit** (`1.d4 d5 2.c4 e5`).
   - **Anti-London Counterplay**: How to beat the London System (`...c5`, `...Qb6`, `...Bd6` breaks and `...Nf6`/`...g6` setups).

---

### 4.2 Tactics (5 Core Categories)

#### Category 1: Attacking Tactics

- **Fork**: Knight fork (including Royal Fork), pawn fork, queen/bishop/rook forks.
- **Skewer**: Attacking a high-value piece (K/Q) to win the piece behind it.
- **Discovered Attack**: Moving a blocking piece to unleash a masked slider.
- **Discovered Check**: Uncovering check while the moving piece captures or threatens another target.
- **Double Check**: Simultaneous check from two pieces (forcing a king move).
- **X-Ray Attack**: Attacking or defending through another piece along a rank, file, or diagonal.

#### Category 2: Breaking Defense

- **Pin**: Absolute Pin (pinned to King) vs. Relative Pin (pinned to Queen/high-value piece), and _PP on the PP_ (Put Pressure on the Pinned Piece).
- **Deflection**: Luring a defender away from a critical square or piece.
- **Decoy**: Sacrificing to force an enemy piece (often the King) onto a vulnerable square.
- **Overloading**: Exploiting a single defender tasked with guarding two targets simultaneously.
- **Removal of the Guard**: Capturing or chasing away the key defender.
- **Interference**: Interposing a piece to sever communication between two defending pieces.
- **Clearance**: Vacating a square or line so a stronger piece can occupy or traverse it.
- **Self-Blocking / Blocking**: Forcing an enemy piece onto a square that blocks its own king's escape or another defender's line.

#### Category 3: Coordination & Dynamic Motifs

- **Zwischenzug (In-Between Move)**: Inserting an unexpected forcing move (often a check) before recapturing.
- **Quiet Move**: Playing a calm, non-checking, non-capturing move that creates an unstoppable mating or material threat.
- **Battery**: Aligning Q+B (diagonal) or R+R / Q+R (file/rank) for concentrated firepower.
- **Windmill**: Repeating discovered checks and regular checks to sweep material off the board.
- **King Hunt**: Driving an exposed enemy king across the board with consecutive forcing checks and sacrifices to checkmate.
- **Promotion Tactics**: Sacrifices enabling pawn promotion, and **underpromotion** (e.g., promoting to a knight for a fork or to avoid stalemate).
- **Sacrifices**: Greek Gift Sacrifice (`Bxh7+` / `Bxh2+`), **Double Bishop Sacrifice** (Lasker-style `Bxh7+` & `Bxg7`), **f7/f2 & Sicilian e6/d5 Sacrifices**, Exchange Sacrifice, Positional/Clearance Sacrifice.
- **Trapping**: Cutting off all escape squares of an enemy bishop, knight, rook, or queen.

#### Category 4: Defensive Tactics

- **Perpetual Check**: Saving a lost position by forcing infinite checks.
- **Stalemate Trap**: Eliminating all legal moves (often via desperado sacrifices) to force a draw.
- **Counter-Attack**: Answering a threat with a stronger counter-threat (mate or queen attack).
- **Desperado**: A doomed piece maximizing damage before being captured.
- **Fortress**: Constructing an unbreakable defensive setup despite material deficit.
- **Unpinning & Interposition**: Breaking pins tactically or blocking checks cleanly.

#### Category 5: Checkmate Patterns

- **Ladder Mate (Lawnmower Mate)** (Two Rooks or Queen + Rook alternating ranks/files)
- **Back Rank Mate** (and creating _Luft_ to prevent it)
- **Smothered Mate** (including _Philidor's Legacy_)
- **Arabian Mate** (Rook + Knight in the corner)
- **Anastasia's Mate** (Knight + Rook along the edge file)
- **Boden's Mate** (Two crisscrossing bishops)
- **Damiano's Mate** (Queen + supporting pawn/bishop)
- **Lolli's Mate** (Queen + pawn infiltrating `f6`/`f3`)
- **Greco's Mate** (Bishop + Queen/Rook on the `h`-file)
- **Opera Mate** (Rook + Bishop, named after Morphy's Opera Game)
- **Epaulette Mate** (King flanked on both sides by its own pieces)
- **Swallow's Tail / Dovetail Mate** (Queen front-check with two diagonal escape squares blocked)
- **Hook Mate** (Rook + Knight + Pawn)
- **Morphy's Mate** & **Pillsbury's Mate** (Bishop + Rook corner attacks)
- **Légal's Mate** (Queen sacrifice leading to minor-piece mate)
- **Blind Swine Mate** (Two rooks coordinating on the 7th rank against a cornered king)
- **Vukovic Mate** (Rook + Knight supported by the attacking King on the edge)
- **Kill Box Mate** (Queen + Rook forming an inescapable 3×3 mating box)
- **Balestra Mate** (Bishop delivering check while Queen cuts off escape squares)
- **Suffocation Mate** (Knight + Bishop mating a king boxed in by its own pieces)
- **Corner Mate** (Rook/Queen + Knight trapping the king in the corner)
- **Anderssen's Mate** (Rook along the 8th rank supported by a pawn/bishop on the 7th)
- **Blackburne's Mate** (Two bishops + knight mating a castled king)
- **Max Lange's Mate** (Queen + Bishop diagonal-and-file mating net)
- **Réti's Mate** (Bishop + Rook mating a king hemmed in by its own pieces on the diagonal)

---

### 4.3 Endgames

1. **Basic Checkmates**
   - `K + 2R vs K`: **Ladder (Lawnmower) Mate** — alternating checks rank by rank to drive the king to the edge.
   - `K + Q vs K`: Shrinking the box without causing stalemate.
   - `K + R vs K`: Cutting off the king by rank/file, opposition, and driving to the edge.
   - `K + 2B vs K`: Sweeping diagonals to force the king into a corner.
   - `K + B + N vs K`: Driving the king to the bishop-colored corner via the **W-Maneuver**.
2. **Pawn Endgames**
   - **Rule of the Square**: Instant calculation of whether a king can catch a passed pawn.
   - **Opposition**: Direct, distant, and diagonal opposition.
   - **Key Squares**: Occupying critical squares ahead of the pawn (and rook-pawn draw exceptions).
   - **Rook Pawn Stalemate Draw**: Why a defending king reaching the corner against an `a`- or `h`-pawn forces a draw.
   - **Outflanking**: Using opposition to bypass the defending king.
   - **Outside Passed Pawn**: Using a distant passed pawn as a decoy to win the opponent's pawns on the opposite wing.
   - **Protected Passed Pawn**: Creating a permanent king-tie that allows the attacking king to roam freely.
   - **Zugzwang & Triangulation**: Losing a tempo to hand the move to the opponent.
   - **Corresponding Squares & Trebuchet**: Mutual zugzwang positions where the side to move loses immediately.
   - **Pawn Breakthrough**: 3-vs-3 pawn sacrifices to create an unstoppable passer.
3. **Rook Endgames** _(highest practical priority)_
   - **Lucena Position**: Winning `K+R+P vs K+R` by **Building a Bridge**.
   - **Philidor Position**: Drawing `K+R vs K+R+P` via 3rd-rank defense and back-rank checks.
   - **Tarrasch's Rule**: Rooks belong _behind_ passed pawns (both yours and your opponent's).
   - **Vancura Position**: Lateral checks against a rook pawn.
   - **Short-side / Long-side Defense**: King on the short side, rook checking from the long side.
   - **Cutting Off the King**: Using the rook along a file or rank to keep the defending king away from the pawn.
   - **Pigs on the 7th**: Dominating the 7th rank with one or two rooks to harvest pawns and trap the enemy king.
   - **Rook vs. Passed Pawn**: Stopping advanced pawns and coordinating king + rook to win or draw.
   - **Passive vs. Active Rook**: Why sacrificing a pawn for rook activity outperforms passive defense.
4. **Minor Piece Endgames**
   - **Same-Colored vs. Opposite-Colored Bishops**: Why opposite-colored bishops often draw even two pawns down.
   - **Wrong-Colored Rook Pawn**: Why `K + B + a/h-pawn vs K` is a theoretical draw when the bishop does not control the promotion square.
   - **Good vs. Bad Bishop**: Pawn color placement and mobility.
   - **Bishop vs. Knight**: Open two-wing positions (B) vs. closed/single-wing positions (N).
   - **Knight vs. Rook Pawn**: The knight's structural difficulty stopping an edge pawn and defending corner squares.
   - **Rook vs. Minor Piece**: Practical fortress and corner techniques in `K+R vs K+B` and `K+R vs K+N`.
5. **Queen Endgames**
   - **K + Q vs K + 7th-Rank Pawn**: Winning technique against center/knight pawns vs. stalemate draws against **bishop pawns** and **rook pawns**.
   - **Perpetual Check & Cross-Checks in Q+P vs Q**: Escaping checks, centralizing the queen, and forcing queen trades to promote.
   - **Queen vs. Rook (`K+Q vs K+R`)**: Separating the rook from the king and winning via Philidor's position / zugzwang.

---

## 5. Interactive UI / UX & Mobile-First Quality Guidelines

The UI must feel like a polished, modern chess studio—fast, distraction-free, and equally effortless on a 375px mobile screen and a 1440px desktop monitor.

### 5.1 Interactive Board Requirements (`ChessBoard`)

- **Dual Input**: Support both **drag-and-drop** and **tap-to-select + tap-to-move**.
- **Move Affordances**: Show legal destination dots on empty squares and capture rings on occupied enemy squares. Highlight the last move (`from` and `to`) and check state (radial red glow on the checked king).
- **SVG Annotation Layer**: Crisp, scalable arrows (`green`, `red`, `blue`, `yellow`) and translucent square highlights rendered above squares and below dragged pieces.
- **Board Flip**: Instant orientation toggle (`w` / `b`), defaulting to the lesson's `perspective`.
- **Keyboard Navigation (Desktop)**: `←` / `→` step backward/forward, `↑` / `↓` jump to start/end, `f` flip board, `h` show hint in drill mode.

### 5.2 Mobile-First UX Standards (Non-Negotiable)

Mobile layouts must never feel cramped, require horizontal scrolling, or fight with browser scroll gestures:

1. **Scroll-Safe Touch Interaction**:
   - Apply `touch-action: none` to the interactive board container so dragging pieces on mobile never triggers accidental page scrolling or pull-to-refresh.
   - Keep tap-to-move fully responsive so users playing one-handed with a thumb never need to drag.
2. **Viewport-Fit Mobile Layout**:
   - **Top Zone**: Compact header (lesson title + mode toggle: _Study_ / _Drill_) + full-width square board (`w-full max-w-[min(100vw,520px)] aspect-square`) with zero horizontal overflow.
   - **Control Strip Directly Below Board**: Thumb-friendly navigation bar (`|<<`, `<`, `>`, `>>|`, `Flip`, `Hint`) with minimum `44x44px` touch targets and clear active/disabled states.
   - **Bottom Zone (Tabbed / Scrollable Panel)**: Cleanly switch between **Commentary & Key Ideas**, **Move Tree / Variations**, and **Drills** without pushing the board off-screen.
3. **Zero Layout Shift (CLS)**:
   - Reserve consistent height for move commentary and status banners so stepping through moves does not cause the board or buttons to jump.
4. **Readable Typography & Move Chips**:
   - Use crisp, legible algebraic notation chips (`1. e4`, `1... c5`) with adequate padding for tapping specific moves in the variation tree on touchscreens.
   - Support collapsible sections for _Key Ideas_ and _Common Mistakes_ on mobile so users can focus on the board.

### 5.3 Desktop Layout

- Two-column studio layout: Left column holds the square board (`max-h-[calc(100vh-6rem)] aspect-square`) and board controls; Right column holds the move tree, step commentary, key ideas, and drill panel.
- Persistent sidebar or top navigation with instant search/filter by category, ECO code, difficulty, and tags.

### 5.4 Visual Design & Themes

- Clean dark-mode-first aesthetic (slate/zinc surfaces, high-contrast typography, subtle borders) with selectable board themes (e.g., _Tournament Slate_, _Classic Wood_, _Emerald_).
- Consistent terminology: Display English chess terms cleanly (with optional glossary tooltips if needed).

---

## 6. Data Modeling & TypeScript Conventions

All content must be strongly typed and JSON-serializable so it works seamlessly as static data now and maps 1:1 to Django REST API responses later.

```typescript
export type Side = "w" | "b";
export type Difficulty = "beginner" | "intermediate" | "advanced" | "master";
export type CategoryType = "opening" | "tactics" | "endgame";

export interface BoardArrow {
  from: string; // e.g., 'e2'
  to: string; // e.g., 'e4'
  color: "green" | "red" | "blue" | "yellow";
}

export interface SquareHighlight {
  square: string; // e.g., 'f7'
  color: "green" | "red" | "blue" | "yellow";
  label?: string;
}

export interface MoveNode {
  id: string;
  san: string; // e.g., "Nf3", "Bxf7+"
  fen: string; // Resulting FEN after this move (verified in tests)
  comment?: string; // Explanation of why this move is played
  annotation?: "!" | "!!" | "?" | "??" | "!?" | "?!";
  arrows?: BoardArrow[];
  highlights?: SquareHighlight[];
  variations?: MoveNode[]; // Alternative lines branching from this move
  next?: MoveNode; // Mainline continuation
}

export interface DrillExercise {
  id: string;
  title: string;
  prompt: string; // e.g., "White to move: Win material with a knight fork."
  initialFen: string;
  playerSide: Side;
  solutionLine: {
    san: string;
    opponentReplySan?: string; // Auto-played opponent response after correct move
    hint?: string;
    explanation?: string;
  }[];
  arrowsOnHint?: BoardArrow[];
}

export interface PlaybookLesson {
  id: string; // Unique URL slug (e.g., "italian-game")
  category: CategoryType;
  subCategory: string; // e.g., "white-e4", "attacking", "rook-endgame"
  title: string; // Display title
  ecoCode?: string; // Opening ECO code (e.g., "C50")
  difficulty: Difficulty;
  perspective: Side; // Default board orientation
  summary: string;
  keyIdeas: string[];
  commonMistakes?: string[];
  initialFen: string;
  mainLine: MoveNode[];
  drills: DrillExercise[];
  relatedIds?: string[];
  tags: string[];
}
```

---

## 7. Quality Assurance & Automated Testing (Mandatory)

In a chess application, an illegal move, mismatched FEN, or broken mate puzzle destroys user trust.

### Content Integrity Test Suite

Maintain `frontend/src/__tests__/contentIntegrity.test.ts` (Vitest) to validate **every** registered lesson and drill:

1. **Valid FENs**: Every `initialFen` and `MoveNode.fen` must load cleanly in `chess.js`.
2. **Legal Moves**: Every `MoveNode.san` and `DrillExercise.solutionLine` move (`san` and `opponentReplySan`) must be a legal move from the preceding position.
3. **FEN Consistency**: Every `MoveNode.fen` must match the actual board state produced by applying `san` to the previous FEN.
4. **Endgame / Checkmate Assertions**: Lessons tagged as checkmate patterns or basic checkmates must reach `chess.isCheckmate() === true` at the terminal mainline position (or drill solution end).
5. **Unique IDs**: All `PlaybookLesson.id` and `DrillExercise.id` values must be globally unique.

### Engineering Standards

- Enforce TypeScript `strict: true`; avoid `any`.
- Keep chess logic (`chess.js` state transitions, tree traversal) decoupled from React UI components.
- Never duplicate logic—extract shared board helpers, move-tree utilities, and UI primitives.

---

## 8. Development Workflow & Commands

```bash
# Start dev server
cd frontend && npm run dev

# Type-check & production build
cd frontend && npm run build

# Run unit & content integrity tests
cd frontend && npm test
```

### Checklist Before Adding New Chess Content

1. Place data in the appropriate domain module (`src/data/openings/`, `tactics/`, or `endgames/`).
2. Set accurate `difficulty`, `perspective` (`w` or `b`), `ecoCode` (for openings), and searchable `tags`.
3. Include `arrows` and `highlights` on critical turning points, plus clear explanations of _why_ the move works.
4. Include at least one interactive `DrillExercise` per lesson.
5. Run `npm test` and confirm 100% of FENs, SAN sequences, and checkmate assertions pass.

---

## 9. Future Backend Guidelines (Django + DRF)

When backend features become necessary, scaffold `backend/` without breaking frontend static types:

- **Planned Capabilities**: User authentication, cloud progress sync, SRS (Spaced Repetition) puzzle scheduling, PGN import/export, and optional Stockfish analysis endpoints.
- **API Contract**: Expose `/api/v1/lessons/`, `/api/v1/drills/`, and `/api/v1/progress/` returning JSON payloads aligned with `frontend/src/types/`.
