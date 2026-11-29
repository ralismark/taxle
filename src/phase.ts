import * as INat from './api'
import { Gamemode } from "./gamemode"
import { Scoring, evaluate } from "./scoring"

export type Phase =
  | PhaseLoading
  | PhasePlaying
  | PhaseResults

export class PhaseLoading {
  constructor(
    readonly p: Promise<void>,
  ) {}

  buildTransitions(_setPhase: (p: Phase) => void) {
    return {}
  }
}

export class PhasePlaying {
  private constructor(
    readonly gm: Gamemode,
    readonly obs: INat.Observation,
    readonly correct: INat.TaxonDetails,
    readonly scores: Scoring[],
  ) {}

  static async create(gm: Gamemode, scores: Scoring[] = []): Promise<PhasePlaying> {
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
      await INat.taxa_details.fetch(search[0].taxon!.id),
      scores,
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

  readonly scoring: Scoring[]

  constructor(phase: PhasePlaying, guess: INat.TaxonDetails) {
    this.gm = phase.gm
    this.obs = phase.obs
    this.correct = phase.correct
    this.guess = guess
    this.scoring = [...phase.scores, evaluate(this.gm.rootTaxon, this.guess, this.correct)]
  }

  thisScore(): Scoring {
    return this.scoring[this.scoring.length - 1]!
  }

  buildTransitions(setPhase: (p: Phase) => void) {
    return {
      reset: () => {
        const prom = PhasePlaying.create(this.gm, this.scoring).then(setPhase)
        setPhase(new PhaseLoading(prom))
      },
    }
  }
}

export type PhaseReducer<T = Phase>
  = T extends PhaseLoading ? [T, ReturnType<T["buildTransitions"]>]
  : T extends PhasePlaying ? [T, ReturnType<T["buildTransitions"]>]
  : T extends PhaseResults ? [T, ReturnType<T["buildTransitions"]>]
  : never
