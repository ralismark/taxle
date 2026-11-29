import './Game.css'
import * as INat from '../api'
import { Gamemode } from '../gamemode'
import { Phase, PhaseLoading, PhasePlaying, PhaseReducer, PhaseResults } from '../phase'
import { ShowObservation } from './ShowObservation'
import { TaxonLabel } from './TaxonLabel'
import { assertUnreachable, MyAsyncSelect, zip } from '../misc'
import { useState } from 'react'
import { sessionSummary } from '../scoring'

function TaxlePlaying(props: { phase: PhaseReducer<PhasePlaying> }) {
  const [phase, step] = props.phase

  const [guessTaxonId, setGuessTaxonId] = useState(phase.gm.rootTaxon.id)
  const guessTaxon = INat.taxa_details.use(guessTaxonId, [guessTaxonId])

  if (!guessTaxon) return "loading..."

  return <>
    <ShowObservation observation={phase.obs} />

    <div className="TaxlePlaying">
      {guessTaxon.ancestors?.filter(t => t.rank_level <= phase.gm.rootTaxon.rank_level).map(taxon =>
        <div
          key={taxon.id}
          className="Taxon"
          role="button"
          onClick={() => setGuessTaxonId(taxon.id!)}
        >
          <TaxonLabel taxon={taxon} />
        </div>
      )}
      <div
        className="Taxon"
      >
        <TaxonLabel
          taxon={guessTaxon}
        />
      </div>

      <hr />

      <button
        onClick={() => step.submit(guessTaxon)}
      >
        Submit
      </button>

      <MyAsyncSelect
        value={null}
        onChange={t => t && setGuessTaxonId(t.id)}

        cacheOptions
        defaultOptions={guessTaxon.children ?? []}
        loadOptions={async (q: string): Promise<INat.Taxon[]> => {
          return (await INat.taxa_autocomplete.fetch({ q }))
            .filter(t => {
              return phase.gm.rootTaxon.id === INat.TAXON_LIFE.id || t.ancestor_ids.includes(phase.gm.rootTaxon.id)
            })
        }}

        placeholder="What is this?"
        noOptionsMessage={q => q ? "No options" : "Type to search"}
        blurInputOnSelect={false}
        menuShouldScrollIntoView={false}

        getOptionValue={t => t?.id.toString() ?? ""}
        formatOptionLabel={t => t && <TaxonLabel taxon={t} />}

        menuIsOpen={true}
        components={{
          IndicatorSeparator: () => null,
          DropdownIndicator: () => null,
        }}
        styles={{
          menu: (base: any) => ({
            ...base,
            position: "static"
          })
        }}
      />
    </div>
  </>
}

function TaxleResults(props: { phase: PhaseReducer<PhaseResults> }) {
  const [phase, step] = props.phase

  const observationUrl = `https://www.inaturalist.org/observations/${phase.obs.id}`
  const score = phase.thisScore()

  return <>
    <ShowObservation observation={phase.obs} />

    <div className="TaxleResults">
      <div className="Taxle__answersheet">
        {score.matchingPrefix.map(t => (
          <div
            key={t.id}
            className="Taxon Taxon--match"
          >
            <TaxonLabel taxon={t} />
          </div>
        ))}
        {Array.from(zip(score.guessSuffix, score.correctSuffix)).flatMap(([g, c]) => [
          g && <div
            key={g.id}
              className={`Taxon Taxon--${score.mismatched ? "badguess" : "extraguess"}`}
          >
            <TaxonLabel taxon={g} />
          </div>,

          c && <div
            key={c.id}
              className="Taxon Taxon--expected"
          >
            <TaxonLabel taxon={c} />
          </div>,
        ])}
      </div>

      <hr />

      <button
        className="reset"
        onClick={step.reset}
      >
        Play again
      </button>

      <p>
        <a href={observationUrl}>{observationUrl}</a>
      </p>
      <p>
        <strong>Score: {score.score}</strong>
      </p>
      <pre>
        {sessionSummary(phase.gm, phase.scoring)}
      </pre>
      <button
        className="reset"
        onClick={() => navigator.clipboard.writeText(sessionSummary(phase.gm, phase.scoring))}
      >
        Copy
      </button>
    </div>
  </>
}

export function Taxle(props: { gamemode: Gamemode }) {
  const [phase, setPhase] = useState<Phase>((): Phase => (
    new PhaseLoading(PhasePlaying.create(props.gamemode).then(t => setPhase(t)))
  ))

  if (phase instanceof PhaseLoading) {
    return "loading..."
  } else if (phase instanceof PhasePlaying) {
    return <TaxlePlaying phase={[phase, phase.buildTransitions(setPhase)]} />
  } else if (phase instanceof PhaseResults) {
    return <TaxleResults phase={[phase, phase.buildTransitions(setPhase)]} />
  } else assertUnreachable(phase)
}
