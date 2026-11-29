import * as INat from './api'
import { Gamemode } from './gamemode'

export type Scoring = {
  root: INat.TaxonDetails
  guess: INat.TaxonDetails
  correct: INat.TaxonDetails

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

export function evaluate(
  root: INat.TaxonDetails,
  guess: INat.TaxonDetails,
  correct: INat.TaxonDetails,
): Scoring {
  const guessHierarchy = [...(guess.ancestors ?? []), guess].filter(t => t.rank_level <= root.rank_level)
  const correctHierarchy = [...(correct.ancestors ?? []), correct].filter(t => t.rank_level <= root.rank_level)

  const out: Scoring = {
    root,
    guess,
    correct,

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
  const lRank = Math.max(10, correct.rank_level)
  const tRank = out.matchingPrefix[out.matchingPrefix.length - 1]?.rank_level ?? hRank
  const t = lRank < hRank
    ? Math.min(1, Math.max(0, (hRank - tRank) / (hRank - lRank)))
    : 1
  out.score = Math.round(100 * Math.pow(t, 1.25) * (out.mismatched ? 0.5 : 1))

  return out
}

const theme = {
  matching: "🟢",
  intermediateGood: "🔹",
  intermediateBad: "🔸",
  more: "🔹",
  mismatch: "🔸",
}

export function scoringSummary(s: Scoring): string {
  let str = ""

  for (const t of s.matchingPrefix) {
    if (t.id === s.root.id) continue
    if (t.rank_level % 10 === 0) {
      str += theme.matching
    }
  }

  for (const t of s.correctSuffix) {
    if (t.rank_level % 10 === 0 || t.rank_level == s.correct.rank_level) {
      str += s.mismatched ? theme.mismatch : theme.more
    }
  }

  return str
}

export function sessionSummary(gm: Gamemode, scoring: Scoring[]): string {
  return `${gm.rootTaxon.preferred_common_name ?? gm.rootTaxon.name} @ ${gm.place?.display_name ?? "worldwide"}
${scoring.map(s => scoringSummary(s)).join("\n")}
${window.location}`
}

export function scoringMonograph(s: Scoring): string {
  const hRank = s.root.rank_level
  const lRank = Math.max(10, s.correct.rank_level)
  const tRank = s.matchingPrefix[s.matchingPrefix.length - 1]?.rank_level ?? hRank

  const rankDiff = tRank - lRank
  if (rankDiff <= 0) return "🟢"
  if (tRank >= hRank) return "⭕"
  if (rankDiff <= 10) return "🔵"
  if (rankDiff <= 20) return "🟣"
  if (rankDiff <= 30) return "🔴"
  if (rankDiff <= 40) return "🟠"
  if (rankDiff <= 50) return "🟡"
  if (rankDiff <= 70) return "⚪"
  return "⚫"
}
