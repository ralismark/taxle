import * as INat from './api'
import { Gamemode, pickObservation } from "./gamemode"
import { assertUnreachable } from './misc'
import { Scoring, evaluate } from "./scoring"

// ----------------------------------------------------------------------------

export type PhaseLoading = {
  type: "PhaseLoading"

  readonly p: Promise<void>
}

export function phaseLoadingTrans(_p: PhaseLoading, _setPhase: (p: Phase) => void) {
  return {}
}

// ----------------------------------------------------------------------------

export type PhasePlaying = {
  type: "PhasePlaying"

  readonly gm: Gamemode
  readonly obs: INat.Observation
  readonly correct: INat.TaxonDetails
  readonly scores: Scoring[]
}

export function phasePlayingTrans(p: PhasePlaying, setPhase: (p: Phase) => void) {
  return {
    submit: (guess: INat.TaxonDetails) => setPhase({
      type: "PhaseResults",
      gm: p.gm,
      obs: p.obs,
      correct: p.correct,
      guess: guess,
      scores: [...p.scores, evaluate(p.gm.rootTaxon, guess, p.correct)],
    } satisfies PhaseResults)
  }
}

// ----------------------------------------------------------------------------

export type PhaseResults = {
  type: "PhaseResults"

  readonly gm: Gamemode
  readonly obs: INat.Observation
  readonly correct: INat.TaxonDetails
  readonly guess: INat.TaxonDetails
  readonly scores: Scoring[]
}

export function phaseResultsTrans(p: PhaseResults, setPhase: (p: Phase) => void) {
  return {
    reset: () => {
      const prom = (async () => {
        const obs = await pickObservation(p.gm)
        setPhase({
          type: "PhasePlaying",
          gm: p.gm,
          obs,
          correct: await INat.taxa_details.fetch(obs.taxon!.id),
          scores: p.scores,
        } satisfies PhasePlaying)
      })()

      setPhase({
        type: "PhaseLoading",
        p: prom,
      } satisfies PhaseLoading)
    },
  }
}

// ----------------------------------------------------------------------------

export type Phase =
  | PhaseLoading
  | PhasePlaying
  | PhaseResults

export type PhaseTrans<T extends Phase>
  = T extends PhaseLoading ? ReturnType<typeof phaseLoadingTrans>
  : T extends PhasePlaying ? ReturnType<typeof phasePlayingTrans>
  : T extends PhaseResults ? ReturnType<typeof phaseResultsTrans>
  : never

export function phaseTrans<T extends Phase>(p: T, setPhase: (p: Phase) => void): PhaseTrans<T> {
  // these are correctly typed, we just need as any to make typescript happy
  if (p.type === "PhaseLoading") return phaseLoadingTrans(p, setPhase) as any
  if (p.type === "PhasePlaying") return phasePlayingTrans(p, setPhase) as any
  if (p.type === "PhaseResults") return phaseResultsTrans(p, setPhase) as any
  assertUnreachable(p)
}

export type PhaseReducer<T extends Phase> = [T, PhaseTrans<T>]
