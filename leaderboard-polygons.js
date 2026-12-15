(() => {
  const root = document.getElementById('lb-polygons')
  if (!root) return
  const { agents, axes, colors, select } = window.HeraBoard

  root.innerHTML = `
    <div class="spoke-banner">
      <label for="lb-axis">Compare a capability</label>
      <select class="capability-picker" id="lb-axis"></select>
      <div class="spoke-pills" role="group" aria-label="Compare a capability"></div>
    </div>
    <div class="radar-switches" role="group" aria-label="Show an agent’s polygon"></div>
    <div class="radar-grid"></div>`
  const picker = root.querySelector('.capability-picker')
  const pills = root.querySelector('.spoke-pills')
  const switches = root.querySelector('.radar-switches')
  const grid = root.querySelector('.radar-grid')

  function button(parent, className, text) {
    const node = document.createElement('button')
    node.type = 'button'
    node.className = className
    node.textContent = text
    parent.append(node)
    return node
  }

  function draw(parent, tag, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
    parent.append(node)
    return node
  }

  // The outer ring has radius 100, so a percentage is also the vertex radius.
  function point(index, percent) {
    const angle = index * 2 * Math.PI / axes.length - Math.PI / 2
    return [percent * Math.cos(angle), percent * Math.sin(angle)]
  }

  function axisButton(parent, className, index) {
    const node = button(parent, className, axes[index])
    node.dataset.axis = index
    node.addEventListener('click', () => setAxis(index))
    node.addEventListener('keydown', event => {
      const delta = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key]
      if (!delta) return
      event.preventDefault()
      const next = (index + delta + axes.length) % axes.length
      setAxis(next)
      parent.querySelector(`[data-axis="${next}"]`).focus()
    })
    return node
  }

  axes.forEach((axis, i) => {
    picker.add(new Option(axis, i))
    axisButton(pills, 'spoke-chip', i)
  })
  picker.addEventListener('change', () => setAxis(picker.selectedIndex))

  let current = agents.findIndex(a => a.capabilities)
  // The trajectory-only bundle has no per-checkpoint verdicts. Keep the
  // original indices so cross-highlighting is independent of data availability.
  const cards = []
  agents.forEach((agent, i) => {
    if (!agent.capabilities) return
    const toggle = button(switches, 'radar-switch', agent.name)
    toggle.style.setProperty('--agent-color', colors[i])
    toggle.dataset.agentIdx = i
    toggle.addEventListener('click', () => select(i))

    const card = document.createElement('div')
    card.className = 'radar-card'
    card.dataset.agentIdx = i
    card.style.setProperty('--agent-color', colors[i])
    grid.append(card)
    const header = button(card, 'radar-agent', agent.name)
    header.addEventListener('click', () => select(i))

    const plot = document.createElement('div')
    plot.className = 'radar-plot'
    plot.setAttribute('role', 'group')
    plot.setAttribute('aria-label', `${agent.name} capabilities. Use arrow keys to change axis.`)
    card.append(plot)
    const svg = draw(plot, 'svg', { viewBox: '-100 -100 200 200', 'aria-hidden': true })
    for (const radius of [25, 50, 75, 100]) {
      draw(svg, 'polygon', {
        class: 'radar-ring', points: axes.map((_, n) => point(n, radius)).join(' ')
      })
    }
    const spokes = axes.map((_, n) => {
      const [x2, y2] = point(n, 100)
      return draw(svg, 'line', { x2, y2, class: 'radar-spoke' })
    })
    const vertices = agent.capabilities.map(([pct], n) => point(n, pct))
    draw(svg, 'polygon', { class: 'radar-shape', points: vertices.join(' ') })
    const marker = draw(svg, 'circle', { r: 4, class: 'radar-marker' })
    axes.forEach((_, n) => {
      const [x1, y1] = point(n, 25)
      const [x2, y2] = point(n, 100)
      draw(svg, 'line', { class: 'radar-target', x1, y1, x2, y2 })
        .addEventListener('click', () => setAxis(n))
      const [pct, passed, evaluated] = agent.capabilities[n]
      const label = axisButton(plot, 'radar-label', n)
      label.setAttribute('aria-description', `${pct.toFixed(1)}%, ${passed} of ${evaluated} passed`)
    })

    const readout = document.createElement('div')
    readout.className = 'radar-readout'
    readout.id = 'lb-radar-value-' + i
    header.setAttribute('aria-describedby', readout.id)
    toggle.setAttribute('aria-describedby', readout.id)
    readout.innerHTML = '<span class="radar-big-num"></span> <span class="radar-sub-count"></span>'
    card.append(readout)
    cards.push({ i, card, header, toggle, spokes, vertices, marker, readout })
  })

  function setAxis(index) {
    picker.selectedIndex = index
    root.querySelectorAll('[data-axis]').forEach(node => {
      const active = Number(node.dataset.axis) === index
      node.setAttribute('aria-pressed', active)
      // Use a single tab stop for each plot's nine labels.
      if (node.classList.contains('radar-label')) node.tabIndex = active ? 0 : -1
    })
    cards.forEach(({ i, spokes, vertices, marker, readout }) => {
      spokes.forEach((line, n) => line.classList.toggle('is-active', n === index))
      const [x, y] = vertices[index]
      marker.setAttribute('cx', x)
      marker.setAttribute('cy', y)
      const [pct, passed, evaluated] = agents[i].capabilities[index]
      readout.firstElementChild.textContent = `${pct.toFixed(1)}%`
      readout.lastElementChild.textContent = `${passed}/${evaluated} passed · ${axes[index]}`
    })
  }

  function markAgent(index) {
    if (index !== null && agents[index].capabilities) current = index
    cards.forEach(({ i, card, header, toggle }) => {
      card.classList.toggle('is-current', current === i)
      card.classList.toggle('is-selected', index === i)
      header.setAttribute('aria-pressed', index === i)
      toggle.setAttribute('aria-pressed', current === i)
    })
  }

  setAxis(axes.indexOf('Recovery'))
  markAgent(null)
  document.addEventListener('hera:agent', event => markAgent(event.detail))
})()
