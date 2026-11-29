import * as INat from './api'

export type Scoring = {
  // Taxons matching between guess and correct
  matchingPrefix: INat.Taxon[]

  // Subsequent taxons in correct
  correctSuffix: INat.Taxon[]

  // Subsequent bad guessed
  guessSuffix: INat.Taxon[]

  // If observation was not a child of guess
  mismatched: boolean,

  score: number,
}

export const EMPTY_SCORING: Scoring = {
  matchingPrefix: [],
  correctSuffix: [],
  guessSuffix: [],
  mismatched: false,
  score: 0,
}

export function evaluate(
  root: INat.TaxonDetails,
  guess: INat.TaxonDetails,
  correct: INat.TaxonDetails,
): Scoring {
  const guessHierarchy = [...(guess.ancestors ?? []), guess].filter(t => t.rank_level <= root.rank_level)
  const correctHierarchy = [...(correct.ancestors ?? []), correct].filter(t => t.rank_level <= root.rank_level)

  const out: Scoring = {
    matchingPrefix: [],
    correctSuffix: [],
    guessSuffix: [],
    mismatched: false,
    score: 0,
  }

  for (let i = 0; i < guessHierarchy.length || i < correctHierarchy.length; ++i) {
    const g: INat.Taxon | undefined = guessHierarchy[i]
    const c: INat.Taxon | undefined = correctHierarchy[i]

    if (!out.mismatched && g?.id === c?.id) {
      out.matchingPrefix.push(g)
    } else {
      if (g && c && g?.id !== c?.id) out.mismatched = true

      if (g) out.guessSuffix.push(g)
      if (c) out.correctSuffix.push(c)
    }
  }

  // score calculation
  const hRank = root.rank_level
  const lRank = Math.max(10, guess.rank_level)
  const tRank = out.matchingPrefix[out.matchingPrefix.length - 1]?.rank_level ?? hRank
  const t = lRank < hRank
    ? Math.min(1, Math.max(0, (hRank - tRank) / (hRank - lRank)))
    : 1
  out.score = Math.round(100 * Math.pow(t, 1.25) * (out.mismatched ? 0.5 : 1))

  return out
}
