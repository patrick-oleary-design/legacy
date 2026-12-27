import { useEffect, useState } from 'react'
import { Example, type Legacy } from './safe/legacy'
import { Walk } from './lenses/Walk'
import { Viewer } from './lenses/Viewer'
import type { Memory } from './doc/types'
export function App() {
  const [l, set] = useState<Legacy | null>(null), [o, open] = useState<{ list: Memory[]; m: Memory } | null>(null)
  useEffect(() => { void Example.open().then(set) }, [])
  if (!l) return null
  return <><header className="top"><button className="top__who">{l.person.name}</button></header><Walk l={l} open={(list, m) => open({ list, m })} add={() => {}} go={() => {}} by={() => {}} still={!!o} />{o && <Viewer l={l} {...o} turn={(m) => open({ ...o, m })} close={() => open(null)} after={() => {}} edit={() => {}} />}</>
}
