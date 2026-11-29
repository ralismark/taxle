import * as INat from './api'
import { Gamemode } from "./gamemode"
import { Scoring, evaluate } from "./scoring"
import { assertUnreachable } from "./misc"
import { useState, useEffect } from "react"

export type Phase =
  | null // loading
  | PhasePlaying
  | PhaseResults

export class PhasePlaying {
  private constructor(
    readonly gm: Gamemode,
    readonly obs: INat.Observation,
    readonly correct: INat.TaxonDetails,
  ) {}

  static async create(gm: Gamemode): Promise<PhasePlaying> {
    const q: INat.ObservationSearchParams = {
      quality_grade: ["research"],
      place_id: gm.place ? [gm.place.id] : undefined,
      taxon_id: [gm.rootTaxon.id],
      order_by: "random",
      photos: true,
    }

    const preSearch = await INat.observation_search.fetch({...q, per_page: 0})
    const search = await INat.observation_search.fetch({
      ...q,
      per_page: 1,
      page: Math.floor(Math.random() * Math.min(10_000, preSearch?._total_results ?? 1)),
    })

    if (search.length < 1) throw Error("No matching observations!")

    return new PhasePlaying(
      gm,
      search[0],
      await INat.taxa_details.fetch(search[0].taxon!.id)
    )
  }

  buildTransitions(setPhase: (p: Phase) => void) {
    return {
      submit: (guess: INat.TaxonDetails) => setPhase(new PhaseResults(
        this,
        guess,
      )),
    }
  }
}

export class PhaseResults {
  readonly gm: Gamemode
  readonly obs: INat.Observation
  readonly correct: INat.TaxonDetails

  readonly guess: INat.TaxonDetails

  readonly scoring: Scoring

  constructor(gs: PhasePlaying, guess: INat.TaxonDetails) {
    this.gm = gs.gm
    this.obs = gs.obs
    this.correct = gs.correct
    this.guess = guess
    this.scoring = evaluate(this.gm.rootTaxon, this.guess, this.correct)
  }

  buildTransitions(setPhase: (p: Phase) => void) {
    return {
      reset: async () => {
        setPhase(null)
        setPhase(await PhasePlaying.create(this.gm))
      }
    }
  }
}

export type PhaseReducer<T = Phase>
  = T extends PhasePlaying ? [T, ReturnType<PhasePlaying["buildTransitions"]>]
  : T extends PhaseResults ? [T, ReturnType<PhaseResults["buildTransitions"]>]
  : T extends null ? [null, {}]
  : never

export function usePhaseReducer(gm: Gamemode): PhaseReducer<Phase> {
  const [phase, setPhase] = useState<Phase>(null)
  useEffect(() => {
    PhasePlaying.create(gm).then(setPhase)
  }, [])

  if (phase === null) {
    return [phase, {}]
  } else if (phase instanceof PhasePlaying) {
    return [phase, phase.buildTransitions(setPhase)]
  } else if (phase instanceof PhaseResults) {
    return [phase, phase.buildTransitions(setPhase)]
  } else assertUnreachable(phase)
}
