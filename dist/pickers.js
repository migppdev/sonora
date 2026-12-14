const svgIcon = (body) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24">' + body + '</svg>'
const instrumentArt = [
  '<rect x="2" y="4" width="20" height="16" rx="2" fill="#fff"/><path d="M7 5v15m5-15v15m5-15v15" stroke-width="1.5"/><path d="M6 5h2v8H6zm5 0h2v8h-2zm5 0h2v8h-2z" fill="currentColor"/>',
  '<path d="M12 8c-2-1-4 0-5 3-6 0-7 6-4 9s9 2 10-4c3-1 4-3 3-5Z" fill="#ffce71"/><path d="m12 10 8-8 2 2-8 8M5 16l2 2"/><circle cx="10" cy="13" r="1.6" fill="currentColor"/>',
  '<path d="M11 7q-4-1-4 3 1 3-3 3-4 3 0 7t7 0q0-4 3-4 4 0 3-4Z" fill="#f3a570"/><path d="M6 18 20 4m-3 0 3 3m-1-5 3 3M5 14l5 5m5 3 7-11" stroke-width="1.7"/>',
]
const levelArt = [0, 1, 2].map((level) =>
  [0, 1, 2]
    .map(
      (i) =>
        '<rect x="' +
        (2 + i * 7) +
        '" y="' +
        (14 - i * 5) +
        '" width="4.5" height="' +
        (6 + i * 5) +
        '" rx="1" stroke-width="1.6" fill="' +
        (i <= level ? 'currentColor' : 'none') +
        '"/>',
    )
    .join(''),
)
function makePicker(id, art) {
  const source = document.getElementById(id)
  const wrapper = source.parentElement
  const title = source.getAttribute('aria-label')
  const toggle = document.createElement('button')
  const list = document.createElement('div')
  toggle.className = 'picker-toggle'
  toggle.setAttribute('aria-haspopup', 'menu')
  toggle.setAttribute('aria-expanded', 'false')
  list.id = id + '-menu'
  list.className = 'picker-list'
  list.hidden = true
  list.setAttribute('role', 'menu')
  list.setAttribute('aria-label', title)
  toggle.setAttribute('aria-controls', list.id)
  function close(returnFocus = false) {
    list.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
    if (returnFocus) toggle.focus()
  }
  const items = Array.from(source.options, (option, index) => {
    const item = document.createElement('button')
    item.setAttribute('role', 'menuitemradio')
    item.tabIndex = -1
    item.onmousedown = (event) => event.preventDefault()
    item.innerHTML =
      svgIcon(art[index]) +
      '<span>' +
      option.textContent +
      '</span>' +
      svgIcon('<path d="m5 12 4 4L19 6" stroke-width="3"/>')
    item.onclick = () => {
      close(true)
      if (index === source.selectedIndex) return
      source.selectedIndex = index
      source.dispatchEvent(new Event('change', { bubbles: true }))
      refresh()
    }
    list.append(item)
    return item
  })
  function refresh() {
    const i = source.selectedIndex
    const name = source.options[i].textContent
    toggle.setAttribute('aria-label', title + ', ' + name)
    toggle.innerHTML =
      svgIcon(art[i]) +
      '<span>' +
      name +
      '</span>' +
      svgIcon('<path d="m5 9 7 7 7-7" stroke-width="2.6"/>')
    items.forEach((item, n) => item.setAttribute('aria-checked', n === i))
  }
  function open(index) {
    list.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    items[index].focus({ preventScroll: true })
  }
  toggle.onmousedown = (event) => {
    if (!list.hidden) event.preventDefault()
  }
  toggle.onclick = () => (list.hidden ? open(source.selectedIndex) : close())
  wrapper.addEventListener('keydown', (event) => {
    const index = items.indexOf(event.target)
    const last = items.length - 1
    const positions = {
      Home: 0,
      End: last,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index <= 0 ? last : index - 1,
    }
    if (event.key === 'Escape') {
      close(true)
      return
    }
    if (!Object.hasOwn(positions, event.key)) return
    event.preventDefault()
    open(positions[event.key])
  })
  wrapper.addEventListener('focusout', (event) => {
    if (!wrapper.contains(event.relatedTarget)) close()
  })
  document.addEventListener('pointerdown', (event) => {
    if (!wrapper.contains(event.target)) close()
  })
  source.addEventListener('change', refresh)
  source.hidden = true
  wrapper.append(toggle, list)
  refresh()
  return refresh
}
const refreshDifficulty = makePicker('difficulty', levelArt)
makePicker('instrument', instrumentArt)
