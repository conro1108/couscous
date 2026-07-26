const fs = require('fs')
const file = 'src/modes/cooking/Cooking.tsx'
let content = fs.readFileSync(file, 'utf8')

// update gauge removals
content = content.replace(/text={`\$\{ui.water.toFixed\(2\)\} : 1`}\n\s*zone=\{\{ from: idealFrac - tolFrac \* 0\.3, to: idealFrac \+ tolFrac \* 0\.3 \}\}/, `text=""`)
content = content.replace(/text=\{hydrationText\(ui\)\}\n\s*zone=\{\{ from: 0\.92, to: 1 \}\}/, `text=""`)
content = content.replace(/text=\{ui\.mush > 0\.02 \? 'water left over' : ui\.covered \? 'trapped' : 'escaping'\}/, `text=""`)
content = content.replace(/text=\{`\$\{ui.fluffLeft.toFixed\(1\)\}s`\}/, `text=""`)

// update loop logic
content = content.replace(/if \(pouringRef.current && s.phase === 'pour'\) \{/, `if (pouringRef.current && (s.phase === 'pour' || s.phase === 'pour2')) {`)
content = content.replace(/s\.phase === 'steep' \? dt \* TIME_SCALE : dt/, `(s.phase === 'steep' || s.phase === 'steep2') ? dt * TIME_SCALE : dt`)
content = content.replace(/if \(stateRef.current.phase === 'fluff' && stateRef.current.fluffLeft <= 0\) \{/, `if ((stateRef.current.phase === 'fluff' || stateRef.current.phase === 'fluff2') && stateRef.current.fluffLeft <= 0) {`)

// update lidOn action
content = content.replace(
`  const lidOn = () => {
    const s = stateRef.current
    if (s.phase !== 'pour') return
    stateRef.current = { ...s, phase: 'steep', covered: true }
    navigator.vibrate?.(12)
    sync()
  }`,
`  const lidOn = () => {
    const s = stateRef.current
    if (s.phase === 'pour') {
      stateRef.current = { ...s, phase: s.dishId === 'saffron' ? 'bloom' : 'steep', covered: s.dishId !== 'saffron' }
      navigator.vibrate?.(12)
      sync()
    } else if (s.phase === 'bloom') {
      stateRef.current = { ...s, phase: 'steep', covered: true }
      navigator.vibrate?.(12)
      sync()
    } else if (s.phase === 'pour2') {
      stateRef.current = { ...s, phase: 'steep2', covered: true }
      navigator.vibrate?.(12)
      sync()
    }
  }`
)

// update toggleLid action
content = content.replace(
`  const toggleLid = () => {
    const s = stateRef.current
    if (s.phase !== 'steep') return
    stateRef.current = { ...s, covered: !s.covered }
    sync()
  }`,
`  const toggleLid = () => {
    const s = stateRef.current
    if (s.phase !== 'steep' && s.phase !== 'steep2') return
    stateRef.current = { ...s, covered: !s.covered }
    sync()
  }`
)

// update startFluff action
content = content.replace(
`  const startFluff = () => {
    const s = stateRef.current
    if (s.phase !== 'steep') return
    const field = fieldRef.current!
    const d = dish(s.dishId)
    // A batch that never got enough water is drier and clings less; one that sat
    // in spare water clings much more.
    // Fix the swollen bed in place before anyone puts a fork in it.
    bakeSwell(field, swellOf(s))
    assignClumps(field, d.clumpiness * (0.5 + 0.5 * s.hydration), s.mush, 11)
    stateRef.current = { ...s, phase: 'fluff', covered: false }
    navigator.vibrate?.(16)
    sync()
  }`,
`  const startFluff = () => {
    const s = stateRef.current
    if (s.phase !== 'steep' && s.phase !== 'steep2') return
    const field = fieldRef.current!
    const d = dish(s.dishId)
    bakeSwell(field, swellOf(s))
    assignClumps(field, d.clumpiness * (0.5 + 0.5 * s.hydration), s.mush, 11)
    stateRef.current = { ...s, phase: s.phase === 'steep2' ? 'fluff2' : 'fluff', covered: false }
    navigator.vibrate?.(16)
    sync()
  }`
)

// update serve action to handle coarse middle phase
content = content.replace(
`  const serve = () => {
    const s = stateRef.current
    if (s.phase !== 'fluff') return
    const { separated, overworked } = fluffMetrics(fieldRef.current!)
    const result = evaluate(s, separated, overworked)
    stateRef.current = { ...s, phase: 'done', result }
    forkRef.current = null`,
`  const serve = () => {
    const s = stateRef.current
    if (s.phase !== 'fluff' && s.phase !== 'fluff2') return
    
    if (s.dishId === 'coarse' && s.phase === 'fluff') {
      stateRef.current = { ...s, phase: 'pour2', fluffLeft: FLUFF_SECONDS, secondRound: true }
      sync()
      return
    }

    const { separated, overworked } = fluffMetrics(fieldRef.current!)
    const result = evaluate(s, separated, overworked)
    stateRef.current = { ...s, phase: 'done', result }
    forkRef.current = null`
)

// update pointer events
content = content.replace(/if \(stateRef.current.phase !== 'fluff'\) return/g, `if (stateRef.current.phase !== 'fluff' && stateRef.current.phase !== 'fluff2') return`)
content = content.replace(/className={\`cook-canvas \$\{ui.phase === 'fluff' \? 'combing' : ''\}\`}/, "className={`cook-canvas ${ui.phase === 'fluff' || ui.phase === 'fluff2' ? 'combing' : ''}`}")

// update UI panels
// Find `{ui.phase === 'pour' && (`
let pourBlock = `{ui.phase === 'pour' && (`
let replacementPourBlock = `{ui.phase === 'butter' && (
            <>
              <p className="cook-hint">Rub the butter in until every grain is coated.</p>
              <Gauge label="butter" value={ui.butterLevel} text="" />
              <button
                className="btn btn-primary"
                onPointerDown={() => {
                   let b = stateRef.current.butterLevel + 0.1
                   if (b >= 1) {
                     stateRef.current = { ...stateRef.current, butterLevel: 1, phase: 'pour' }
                   } else {
                     stateRef.current = { ...stateRef.current, butterLevel: b }
                   }
                   sync()
                }}
              >
                Rub Butter
              </button>
            </>
          )}
          {ui.phase === 'bloom' && (
            <>
              <p className="cook-hint">Wait for the saffron to bloom and colour the water.</p>
              <Gauge label="bloom" value={ui.bloomLevel} text="" />
              <button
                className="btn btn-primary btn-hold"
                onPointerDown={(e) => {
                  let b = stateRef.current.bloomLevel + 0.1
                  if (b >= 1) {
                    stateRef.current = { ...stateRef.current, bloomLevel: 1 }
                  } else {
                    stateRef.current = { ...stateRef.current, bloomLevel: b }
                  }
                  sync()
                }}
              >
                Stir / Bloom
              </button>
              <button className="btn" disabled={ui.bloomLevel < 0.9} onClick={lidOn}>
                Lid on, heat off
              </button>
            </>
          )}
          {(ui.phase === 'pour' || ui.phase === 'pour2') && (`
content = content.replace(pourBlock, replacementPourBlock)

// handle steep
content = content.replace(/\{ui.phase === 'steep' && \(/, `{(ui.phase === 'steep' || ui.phase === 'steep2') && (`)

// handle fluff
content = content.replace(/\{ui.phase === 'fluff' && \(/, `{(ui.phase === 'fluff' || ui.phase === 'fluff2') && (`)

// replace look
content = content.replace(
`    phase: s.phase,
    pouring: f.pouring && s.phase === 'pour',`,
`    phase: s.phase === 'pour2' ? 'pour' : s.phase === 'steep2' ? 'steep' : s.phase === 'fluff2' ? 'fluff' : s.phase as Look['phase'],
    pouring: f.pouring && (s.phase === 'pour' || s.phase === 'pour2'),`
)

fs.writeFileSync(file, content, 'utf8')
