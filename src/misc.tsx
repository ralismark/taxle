import AsyncSelect from "react-select/async";

export const MyAsyncSelect: AsyncSelect = (props) => {
  return <AsyncSelect
    closeMenuOnSelect={true}
    maxMenuHeight={1/0}
    noOptionsMessage={q => q ? "Type to search" : "No options"}
    {...props}
    theme={(theme: any) => ((props.theme as any) ?? ((x: any) => x))({
      ...theme,
      colors: {
        ...theme.colors,
        primary25: "var(--button-tint)", // menu hovered
        primary: "var(--primary)", // menu selected

        neutral0: "var(--box-tint)", // background
        neutral10: "var(--button-tint)", // multi-select pill
        neutral20: "var(--stroke)",
        neutral80: "var(--body-fg)", // normal text
      }
    })}
  />
}

export function assertUnreachable(v: never): never {
  throw RangeError(`Failed unreachable assert: ${v}`)
}

export function* zip<T1, T2>(arr1: T1[], arr2: T2[]): Generator<[T1 | undefined, T2 | undefined]> {
  const limit = Math.max(arr1.length, arr2. length)
  for (let i = 0; i < limit; ++i) {
    yield [arr1[i], arr2[i]]
  }
}
