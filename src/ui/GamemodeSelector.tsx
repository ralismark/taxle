import { useEffect, useRef, useState } from 'react';
import * as INat from '../api'
import { ADVANCED_GAMEMODE_OPTIONS, DEFAULT_GAMEMODE, Gamemode, gamemodeUsesAdvancedOptions } from '../gamemode'
import { MyAsyncSelect } from '../misc'
import { TaxonLabel } from './TaxonLabel'

export function GamemodeSelector(props: {
  gamemode: Gamemode;
  setGamemode: (gm: Gamemode) => void;
}) {

  const [initiallyAdvanced, _] = useState(() => gamemodeUsesAdvancedOptions(props.gamemode))
  const clearAdvanced = () => {
    const gm: Gamemode = { ...props.gamemode }
    for (const k of ADVANCED_GAMEMODE_OPTIONS) {
      gm[k] = DEFAULT_GAMEMODE[k] as any
    }
    props.setGamemode(gm)
  }

  return <>
    <label>
      in area

      <MyAsyncSelect
        value={props.gamemode.place}
        onChange={p => props.setGamemode({ ...props.gamemode, place: p })}

        isClearable={true}

        placeholder="Worldwide"

        cacheOptions
        loadOptions={async (q: string): Promise<INat.Place[]> => {
          return await INat.places_search.fetch({ q });
        }}

        getOptionValue={p => p.id.toString()}
        formatOptionLabel={p => p.display_name} />
    </label>

    <label>
      under taxon

      <MyAsyncSelect
        value={props.gamemode.rootTaxon}
        onChange={o => props.setGamemode({ ...props.gamemode, rootTaxon: o ?? DEFAULT_GAMEMODE.rootTaxon})}

        isClearable={true}

        cacheOptions
        defaultOptions
        loadOptions={async (q: string): Promise<INat.Taxon[]> => {
          if (!q) return [INat.TAXON_LIFE, ...await INat.taxa_iconic.fetch({})];
          return await INat.taxa_autocomplete.fetch({ q, });
        }}

        getOptionValue={taxon => taxon.id.toString()}
        formatOptionLabel={taxon => <TaxonLabel taxon={taxon} />} />
    </label>

    <details
      open={initiallyAdvanced}
      onToggle={e => {
        // HACK e.target is of the wrong type
        if (!(e.target as any).open) clearAdvanced()
      }}
    >
      <summary>Advanced options</summary>

      <label>
        without taxons

        <MyAsyncSelect
          isMulti
          value={props.gamemode.withoutTaxons}
          onChange={o => props.setGamemode({ ...props.gamemode, withoutTaxons: o as INat.Taxon[] })}

          isClearable={true}

          cacheOptions
          loadOptions={async (q: string): Promise<INat.Taxon[]> => {
            return (await INat.taxa_autocomplete.fetch({ q }))
              .filter(t => {
                return props.gamemode.rootTaxon.id === INat.TAXON_LIFE.id || t.ancestor_ids.includes(props.gamemode.rootTaxon.id)
              });
          }}

          getOptionValue={taxon => taxon.id.toString()}
          formatOptionLabel={taxon => <TaxonLabel taxon={taxon} />} />
      </label>

      <label>
        <input
          type="checkbox"
          checked={props.gamemode.captive}
          onChange={e => props.setGamemode({ ...props.gamemode, captive: e.target.checked })}
        />

        {" "} include captive / cultivated?
      </label>
    </details>
  </>
}

