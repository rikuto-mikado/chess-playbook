import type { CategoryType, SubCategoryInfo } from "../types";

export const CATEGORY_META: Record<CategoryType, { title: string; blurb: string; accent: string }> = {
  opening: {
    title: "Openings",
    blurb: "White and Black repertoires, principles, plans, pawn structures and the traps every player must know.",
    accent: "emerald",
  },
  tactics: {
    title: "Tactics",
    blurb: "Five structured families of tactical motifs — attacking, breaking defense, coordination, defense and mating patterns.",
    accent: "amber",
  },
  endgame: {
    title: "Endgames",
    blurb: "Theoretical mates and the practical pawn, rook, minor-piece and queen endings that decide games.",
    accent: "sky",
  },
};

export const SUBCATEGORIES: SubCategoryInfo[] = [
  { id: "principles", category: "opening", title: "Opening Principles", description: "Center, development, king safety." },
  { id: "traps", category: "opening", title: "Classic Traps", description: "Short, punishing sequences to know from both sides." },
  { id: "white-e4", category: "opening", title: "White · 1.e4", description: "Italian, Spanish, Scotch, Four Knights, Ponziani, Danish and more — plus anti-Sicilians." },
  { id: "white-d4", category: "opening", title: "White · 1.d4", description: "Queen's Gambit, London, Jobava, Colle, Torre, Catalan, Trompowsky, Blackmar-Diemer." },
  { id: "white-flank", category: "opening", title: "White · Flank", description: "English, Réti, King's Indian Attack, Bird and Nimzo-Larsen." },
  { id: "black-vs-e4", category: "opening", title: "Black vs 1.e4", description: "Sicilian systems, French, Caro-Kann, Petrov, Philidor, Owen and more." },
  { id: "black-vs-d4", category: "opening", title: "Black vs 1.d4", description: "Indian defences, Slav, Ragozin, Tarrasch, Benoni, Dutch, Budapest, Albin and anti-London plans." },

  { id: "attacking", category: "tactics", title: "Attacking Tactics", description: "Forks, skewers, discoveries, X-rays." },
  { id: "breaking-defense", category: "tactics", title: "Breaking Defense", description: "Pins, deflection, decoy, overloading, interference, clearance, self-blocking." },
  { id: "coordination", category: "tactics", title: "Coordination & Dynamics", description: "Zwischenzug, quiet moves, batteries, windmills, king hunts, promotion, sacrifices, trapping." },
  { id: "defensive", category: "tactics", title: "Defensive Tactics", description: "Perpetual, stalemate tricks, counter-attack, desperado, fortress." },
  { id: "checkmate-patterns", category: "tactics", title: "Checkmate Patterns", description: "Named mating nets every player must recognise — from back-rank and smothered mates to the ladder, Anderssen's and Réti's mates." },

  { id: "basic-checkmates", category: "endgame", title: "Basic Checkmates", description: "K+Q, K+R, K+2R (ladder), K+2B, K+B+N vs K." },
  { id: "pawn-endgames", category: "endgame", title: "Pawn Endgames", description: "Square, opposition, key squares, outflanking, rook-pawn draws, outside & protected passers, corresponding squares & trebuchet, triangulation, breakthroughs." },
  { id: "rook-endgames", category: "endgame", title: "Rook Endgames", description: "Lucena, Philidor, Tarrasch's rule, Vancura, short-side defense, cutting off the king, pigs on the 7th, rook vs passed pawn, active vs passive rooks." },
  { id: "minor-piece-endgames", category: "endgame", title: "Minor Piece Endgames", description: "Opposite & same-colored bishops, wrong-colored rook pawn, good vs bad bishop, B vs N, knight vs rook pawn, rook vs minor piece." },
  { id: "queen-endgames", category: "endgame", title: "Queen Endgames", description: "Queen vs 7th-rank pawn, Q+P vs Q perpetuals & cross-checks, queen vs rook." },
];

export function subCategoriesOf(category: CategoryType): SubCategoryInfo[] {
  return SUBCATEGORIES.filter((s) => s.category === category);
}

export function subCategoryTitle(id: string): string {
  return SUBCATEGORIES.find((s) => s.id === id)?.title ?? id;
}
