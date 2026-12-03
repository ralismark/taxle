import './Game.css'
import * as INat from '../api'
import { Gamemode, pickObservation } from '../gamemode'
import { Phase, PhaseLoading, PhasePlaying, PhaseReducer, PhaseResults, phaseTrans } from '../phase'
import { ShowObservation } from './ShowObservation'
import { TaxonLabel } from './TaxonLabel'
import { assertUnreachable, MyAsyncSelect, zip } from '../misc'
import { useEffect, useMemo, useRef, useState } from 'react'
import { sessionSummary } from '../scoring'
import Select from 'react-select/base'
import { SelectInstance } from 'react-select'

function TaxonSelect(props: {
  rootTaxon: INat.Taxon,
  default: INat.Taxon[],
  submit: (taxon: INat.Taxon) => void,
}) {
  const [value, setValue] = useState("")

  const [options, setOptions] = useState<INat.Taxon[] | undefined>(props.default)
  useEffect(() => {
    if (value === "") {
      setOptions(props.default)
    } else {
      setOptions(undefined)
      const aborter = new AbortController()
      INat.taxa_autocomplete.fetch({ q: value }, { signal: aborter.signal })
        .then(ts => {
          setOptions(ts.filter(t => props.rootTaxon.id === INat.TAXON_LIFE.id || t.ancestor_ids.includes(props.rootTaxon.id)))
        })
        .catch(e => {
          if (e instanceof DOMException && e.name === "AbortError") return
          throw e
        })
      return () => aborter.abort()
    }
  }, [value, props.default])

  return <>
    <input
      className="TaxonSelect__input"
      value={value}
      onChange={e => setValue(e.target.value)}
      placeholder="What is this?"
    />

    <div className="TaxonSelect__options">
      {!options ? "loading..." : options.map(t => (
        <div
          key={t.id}
          className="Taxon"
          role="button"
          onClick={() => props.submit(t)}
        >
          <TaxonLabel taxon={t} />
        </div>
      ))}
    </div>
  </>
}

function TaxlePlaying(props: { phase: PhaseReducer<PhasePlaying> }) {
  const [phase, step] = props.phase

  const [guessTaxonId, setGuessTaxonId] = useState(phase.gm.rootTaxon.id)

  // use guessTaxon for display, guessTaxonP for gameplay, to avoid misinput
  const guessTaxonP = useMemo(() => INat.taxa_details.fetch(guessTaxonId), [guessTaxonId])
  const [guessTaxon, setGuessTaxon] = useState<INat.TaxonDetails | undefined>(undefined)
  useEffect(() => {
    let aborted = false
    guessTaxonP.then(t => {
      if (!aborted) setGuessTaxon(t)
    })
    return () => {aborted = true}
  }, [guessTaxonP])

  if (!guessTaxon) return "loading..."

  function submit() {
    guessTaxonP.then(t => step.submit(t))
  }

  return <>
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
        onClick={submit}
      >
        Submit (shift-enter)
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
        blurInputOnSelect={false}
        menuShouldScrollIntoView={false}

        getOptionValue={t => t?.id.toString() ?? ""}
        formatOptionLabel={t => t && <TaxonLabel taxon={t} />}

        ref={ref => {
          if (!ref) return
          ref.inputRef?.focus({
            preventScroll: true,
          })
        }}
        menuIsOpen={true}
        components={{
          IndicatorSeparator: () => null,
          DropdownIndicator: () => null,
        }}
        onKeyDown={e => {
          if (e.key === "Enter" && (e.ctrlKey || e.shiftKey)) {
            submit()
            e.preventDefault()
            return false
          }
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
  const score = phase.scores[phase.scores.length - 1]

  return <>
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
        autoFocus={true}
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
        {sessionSummary(phase.gm, phase.scores)}
      </pre>
      <button
        className="reset"
        onClick={() => navigator.clipboard.writeText(sessionSummary(phase.gm, phase.scores))}
      >
        Copy
      </button>
    </div>
  </>
}

export function Taxle(props: { gamemode: Gamemode }) {
  const [phase, setPhase] = useState<Phase>((): PhaseLoading => ({
    type: "PhaseLoading",
    p: (async () => {
      const obs = await pickObservation(props.gamemode)
      setPhase({
        type: "PhasePlaying",
        gm: props.gamemode,
        obs,
        correct: await INat.taxa_details.fetch(obs.taxon!.id),
        scores: [],
      } satisfies PhasePlaying)
    })()
  }))

  if (phase.type === "PhaseLoading") {
    return "loading..."
  }

  return <>
    {/* hoisted up to keep it the same between phases */}
    <ShowObservation observation={phase.obs} />

    { phase.type === "PhasePlaying" ? <TaxlePlaying phase={[phase, phaseTrans(phase, setPhase)]} />
    : phase.type === "PhaseResults" ? <TaxleResults phase={[phase, phaseTrans(phase, setPhase)]} />
    : assertUnreachable(phase)}
  </>
}
