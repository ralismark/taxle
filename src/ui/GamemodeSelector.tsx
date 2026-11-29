import * as INat from '../api'
import { Gamemode } from '../gamemode'
import { MyAsyncSelect } from '../misc'
import { TaxonLabel } from './TaxonLabel'

export function GamemodeSelector(props: {
    gamemode: Gamemode;
    setGamemode: (gm: Gamemode) => void;
}) {
    return <>
        <label>
            in area

            <MyAsyncSelect
                value={props.gamemode.place}
                onChange={p => props.setGamemode({ ...props.gamemode, place: p })}

                isClearable={true}
                placeholder="Worldwide"
                noOptionsMessage={q => q ? "Type to search" : "No options"}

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
                onChange={o => props.setGamemode({ ...props.gamemode, rootTaxon: o ?? INat.TAXON_LIFE })}

                isClearable={true}
                defaultValue={INat.TAXON_LIFE}

                cacheOptions
                defaultOptions
                loadOptions={async (q: string): Promise<INat.Taxon[]> => {
                    if (!q) return [INat.TAXON_LIFE, ...await INat.taxa_iconic.fetch({})];
                    return await INat.taxa_autocomplete.fetch({ q, });
                }}

                getOptionValue={taxon => taxon.id.toString()}
                formatOptionLabel={taxon => <TaxonLabel taxon={taxon} />} />
        </label>
    </>;
}

