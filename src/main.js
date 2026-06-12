import './style.css'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import flowerPhoto from './assets/flowers-mosaic.png'
import commentPhoto from './assets/comment-banner.png'

const app = document.querySelector('#app')
app.style.setProperty('--mosaic-image', `url("${flowerPhoto}")`)

app.innerHTML = `
  <div class="bg-glow bg-glow-1"></div>
  <div class="bg-glow bg-glow-2"></div>
  <div class="flower flower-1" aria-hidden="true">✿</div>
  <div class="flower flower-2" aria-hidden="true">❀</div>
  <div class="flower flower-3" aria-hidden="true">✾</div>
  <div class="flower flower-4" aria-hidden="true">✿</div>
  <div class="flower flower-5" aria-hidden="true">❀</div>
  <main class="date-app">
    <header class="hero-header">
      <div class="progress-dots">
        <span class="dot is-active"></span>
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
        <span class="dot"></span>
      </div>
    </header>

    <section class="step step-active" data-step="1">
      <h2>Veux-tu refaire un date ?</h2>
      <div class="choice-zone" id="choice-zone">
        <button class="btn btn-primary" id="yes-btn" type="button">Oui</button>
        <button class="btn btn-ghost runaway" id="no-btn" type="button" aria-label="Non">Non</button>
      </div>
      <p class="hint" id="no-hint"></p>
    </section>

    <section class="step" data-step="2">
      <h2>Où ?</h2>
      <div class="map-wrap">
        <div class="map" id="map-paris"></div>
      </div>
      <p class="hint" id="paris-hint"></p>
      <div class="actions">
        <button class="btn btn-primary" id="to-step-3" type="button">Suivant</button>
      </div>
    </section>

    <section class="step" data-step="3">
      <h2>Non sérieux, où ?</h2>
      <div class="map-wrap">
        <div class="map" id="map-world"></div>
      </div>
      <p class="hint" id="world-hint"></p>
      <div class="actions">
        <button class="btn btn-primary" id="to-step-4" type="button">Suivant</button>
      </div>
    </section>

    <section class="step" data-step="4">
      <h2>Quelle activité souhaites-tu ?</h2>
      <div class="activity-list" id="activity-list">
        <button class="activity-option selected" type="button" data-value="diner dans un restaurant étoilé">diner dans un restaurant étoilé</button>
        <button class="activity-option" type="button" data-value="faire les poubelles">faire les poubelles</button>
        <button class="activity-option" type="button" data-value="voler dans un monoprix">voler dans un monoprix</button>
        <button class="activity-option" type="button" data-value="aller voir des pièces de théâtre et être d'accord pour dire qu'elles sont nulles à la sortie">aller voir des pièces de théâtre et être d'accord pour dire qu'elles sont nulles à la sortie</button>
      </div>
      <div class="actions">
        <button class="btn btn-primary" id="to-step-5" type="button">Suivant</button>
      </div>
    </section>

    <section class="step" data-step="5">
      <h2>Date</h2>
      <label class="custom-date">
        <span>Date</span>
        <input id="date-input" type="date" />
      </label>
      <div class="actions">
        <button class="btn btn-primary" id="to-step-6" type="button">Suivant</button>
      </div>
    </section>

    <section class="step" data-step="6">
      <h2>Un commentaire ?</h2>
      <img class="comment-banner" src="${commentPhoto}" alt="Commentaire" />
      <label class="custom-date">
        <span>Commentaire</span>
        <textarea id="comment-input" class="comment-input"></textarea>
      </label>
      <div class="actions">
        <button class="btn btn-primary" id="confirm-btn" type="button">Valider</button>
      </div>
    </section>

    <section class="step final-step" data-step="done">
      <h2>OK</h2>
      <p id="final-summary"></p>
      <button class="btn btn-ghost" id="restart-btn" type="button">Recommencer</button>
    </section>
  </main>
`

const state = {
  step: 1,
  location: { city: 'Paris', country: 'France' },
  activity: 'diner dans un restaurant étoilé',
  dateChoice: '',
  comment: '',
  noClicks: 0,
}

const TOTAL_STEPS = 6
const FORCED_ACTIVITY = 'diner dans un restaurant étoilé'
const parisCoords = [48.8566, 2.3522]
const stepEls = [...document.querySelectorAll('.step')]
const dots = [...document.querySelectorAll('.dot')]
const noHint = document.querySelector('#no-hint')
const worldHint = document.querySelector('#world-hint')
const parisHint = document.querySelector('#paris-hint')
const finalSummary = document.querySelector('#final-summary')
const dateInput = document.querySelector('#date-input')
const commentInput = document.querySelector('#comment-input')
const activityOptions = [...document.querySelectorAll('.activity-option')]
const forcedActivityOption = activityOptions.find(
  (item) => item.dataset.value === FORCED_ACTIVITY
)

const parisMessages = [
  'Ah, Paris ? Parfait.',
  'Paris, excellent choix.',
  'On part sur Paris.',
  'Paris, validé.',
  'Très bien, Paris.',
  'Paris, c est noté.',
  'Nickel, Paris.',
  'Parfait, Paris.',
  'Oui, Paris.',
  'Deal: Paris.',
]

let parisMap
let worldMap
let worldChoiceMarker

function getTodayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateFr(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

function locationToLabel(location) {
  return `${location.city}, ${location.country}`
}

async function submitResponse() {
  const payload = new URLSearchParams({
    'form-name': 'date-responses',
    location: locationToLabel(state.location),
    activity: state.activity,
    date: state.dateChoice,
    comment: state.comment,
    no_clicks: String(state.noClicks),
    submitted_at: new Date().toISOString(),
  })

  await fetch('/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: payload.toString(),
  })
}

async function reverseGeocode(lat, lng) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('lat', String(lat))
  url.searchParams.set('lon', String(lng))
  url.searchParams.set('zoom', '16')
  url.searchParams.set('addressdetails', '1')

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Reverse geocoding failed: ${response.status}`)
  }

  const data = await response.json()
  const address = data.address || {}
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county ||
    'Inconnu'
  const country = address.country || 'Inconnu'
  return { city, country }
}

function updateStep(nextStep) {
  state.step = nextStep
  stepEls.forEach((el) => {
    const isActive = String(nextStep) === el.dataset.step
    el.classList.toggle('step-active', isActive)
  })
  dots.forEach((dot, index) => {
    const stepNumber = Number(nextStep)
    const activeUntil = Number.isFinite(stepNumber) ? stepNumber : TOTAL_STEPS
    dot.classList.toggle('is-active', index + 1 <= Math.min(activeUntil, TOTAL_STEPS))
  })

  if (nextStep === 2) initParisMap()
  if (nextStep === 3) initWorldMap()
}

function initParisMap() {
  if (!parisMap) {
    parisMap = L.map('map-paris', {
      worldCopyJump: true,
      zoomControl: true,
    }).setView([34, 10], 2)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(parisMap)

    L.circleMarker(parisCoords, {
      radius: 10,
      color: '#2f5ed8',
      weight: 3,
      fillColor: '#8fb8ff',
      fillOpacity: 0.9,
    })
      .addTo(parisMap)
      .bindPopup('Paris')

    parisMap.on('click', () => {
      const message = parisMessages[Math.floor(Math.random() * parisMessages.length)]
      parisHint.textContent = message
      parisMap.flyTo(parisCoords, 11, { duration: 1.4 })
      state.location = { city: 'Paris', country: 'France' }
    })
  }

  requestAnimationFrame(() => {
    parisMap.invalidateSize()
  })
}

function initWorldMap() {
  if (!worldMap) {
    worldMap = L.map('map-world', {
      worldCopyJump: true,
      zoomControl: true,
    }).setView([20, 0], 2)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(worldMap)

    worldMap.on('click', async (event) => {
      const { lat, lng } = event.latlng

      if (!worldChoiceMarker) {
        worldChoiceMarker = L.circleMarker([lat, lng], {
          radius: 9,
          color: '#3f62db',
          weight: 3,
          fillColor: '#c4d8ff',
          fillOpacity: 0.95,
        }).addTo(worldMap)
      } else {
        worldChoiceMarker.setLatLng([lat, lng])
      }

      worldHint.textContent = '...'
      try {
        const resolved = await reverseGeocode(lat, lng)
        state.location = resolved
        worldHint.textContent = locationToLabel(resolved)
      } catch {
        const fallback = { city: lat.toFixed(4), country: lng.toFixed(4) }
        state.location = fallback
        worldHint.textContent = locationToLabel(fallback)
      }
    })
  }

  requestAnimationFrame(() => {
    worldMap.invalidateSize()
  })
}

function runNoButton() {
  const choiceZone = document.querySelector('#choice-zone')
  const noBtn = document.querySelector('#no-btn')

  const zoneRect = () => choiceZone.getBoundingClientRect()

  const runaway = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 0,
    targetY: 0,
    phase: 0,
    initialized: false,
    lastEscapeAt: 0,
    agilityLevel: 0,
    scale: 1,
    lastHitAt: 0,
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
  }

  function currentScale() {
    return runaway.scale
  }

  function getBounds() {
    const rect = zoneRect()
    const width = noBtn.offsetWidth * currentScale()
    const height = noBtn.offsetHeight * currentScale()
    return {
      rect,
      width,
      height,
      min: 10,
      maxX: rect.width - width - 10,
      maxY: rect.height - height - 10,
    }
  }

  function applyTransform() {
    noBtn.style.transform = `translate(${runaway.x}px, ${runaway.y}px) scale(${currentScale()})`
  }

  function placeInitial() {
    const { rect, maxX, maxY, min } = getBounds()
    runaway.x = clamp(rect.width * 0.64, min, maxX)
    runaway.y = clamp(rect.height * 0.56, min, maxY)
    runaway.targetX = runaway.x
    runaway.targetY = runaway.y
    applyTransform()
    runaway.initialized = true
  }

  function fakeThenEscape(pointerX, pointerY) {
    const now = performance.now()
    const cooldown = Math.max(45, 95 - runaway.agilityLevel * 8)
    if (now - runaway.lastEscapeAt < cooldown) return
    runaway.lastEscapeAt = now

    const { rect, maxX, maxY, min } = getBounds()
    const dx = runaway.x - pointerX
    const dy = runaway.y - pointerY
    const distance = Math.hypot(dx, dy) || 1
    const ux = dx / distance
    const uy = dy / distance

    const agilityFactor = 1 + runaway.agilityLevel * 0.17
    const feintDistance = (24 + Math.random() * 32) * agilityFactor
    const escapeDistance = (125 + Math.random() * 120) * agilityFactor

    const feintX = clamp(
      runaway.x + (Math.random() - 0.5) * feintDistance,
      min,
      maxX
    )
    const feintY = clamp(
      runaway.y + (Math.random() - 0.5) * feintDistance,
      min,
      maxY
    )
    let escapeX = clamp(
      runaway.x + ux * escapeDistance + (Math.random() - 0.5) * 90,
      min,
      maxX
    )
    let escapeY = clamp(
      runaway.y + uy * escapeDistance + (Math.random() - 0.5) * 90,
      min,
      maxY
    )

    const wallMargin = 24
    const nearLeft = runaway.x < wallMargin
    const nearRight = runaway.x > maxX - wallMargin
    const nearTop = runaway.y < wallMargin
    const nearBottom = runaway.y > maxY - wallMargin
    if (nearLeft || nearRight || nearTop || nearBottom) {
      const centerX = rect.width * 0.5
      const centerY = rect.height * 0.5
      escapeX = clamp(
        escapeX + (centerX - runaway.x) * (0.4 + Math.random() * 0.25),
        min,
        maxX
      )
      escapeY = clamp(
        escapeY + (centerY - runaway.y) * (0.4 + Math.random() * 0.25),
        min,
        maxY
      )
    }

    if (runaway.phase === 0) {
      runaway.targetX = feintX
      runaway.targetY = feintY
      runaway.phase = 1
      setTimeout(() => {
        runaway.targetX = escapeX
        runaway.targetY = escapeY
        runaway.phase = 0
      }, Math.max(55, 85 - runaway.agilityLevel * 4))
    } else {
      runaway.targetX = escapeX
      runaway.targetY = escapeY
    }
  }

  let last = performance.now()
  function tick(now) {
    const dt = Math.min((now - last) / 16.666, 2)
    last = now

    const spring = Math.min(0.32, 0.2 + runaway.agilityLevel * 0.018)
    const damping = Math.max(0.72, 0.8 - runaway.agilityLevel * 0.009)

    const ax = (runaway.targetX - runaway.x) * spring
    const ay = (runaway.targetY - runaway.y) * spring

    runaway.vx = (runaway.vx + ax * dt) * damping
    runaway.vy = (runaway.vy + ay * dt) * damping
    runaway.x += runaway.vx * dt
    runaway.y += runaway.vy * dt

    const nearTarget =
      Math.abs(runaway.targetX - runaway.x) < 0.35 &&
      Math.abs(runaway.targetY - runaway.y) < 0.35 &&
      Math.abs(runaway.vx) < 0.08 &&
      Math.abs(runaway.vy) < 0.08

    if (nearTarget) {
      runaway.x = runaway.targetX
      runaway.y = runaway.targetY
      runaway.vx = 0
      runaway.vy = 0
    }

    applyTransform()
    requestAnimationFrame(tick)
  }

  choiceZone.addEventListener('mousemove', (event) => {
    const { rect, width, height } = getBounds()
    const pointerX = event.clientX - rect.left - width / 2
    const pointerY = event.clientY - rect.top - height / 2

    const dist = Math.hypot(pointerX - runaway.x, pointerY - runaway.y)
    const threatRadius = 120 + runaway.agilityLevel * 14
    if (dist < threatRadius) fakeThenEscape(pointerX, pointerY)
  })

  noBtn.addEventListener('mouseenter', (event) => {
    const { rect, width, height } = getBounds()
    fakeThenEscape(
      event.clientX - rect.left - width / 2,
      event.clientY - rect.top - height / 2
    )
  })

  noBtn.addEventListener('touchstart', (event) => {
    const touch = event.touches[0]
    if (!touch) return
    const { rect, width, height } = getBounds()
    fakeThenEscape(
      touch.clientX - rect.left - width / 2,
      touch.clientY - rect.top - height / 2
    )
  })

  function onSuccessfulHit(event) {
    const now = performance.now()
    if (now - runaway.lastHitAt < 120) return
    runaway.lastHitAt = now

    event.preventDefault()
    runaway.agilityLevel += 1
    runaway.scale = Math.max(0.45, runaway.scale * 0.88)
    state.noClicks += 1

    const { rect, width, height } = getBounds()
    const pointerX = event.clientX - rect.left - width / 2
    const pointerY = event.clientY - rect.top - height / 2
    fakeThenEscape(pointerX, pointerY)
  }

  noBtn.addEventListener('pointerdown', onSuccessfulHit)
  noBtn.addEventListener('click', onSuccessfulHit)

  window.addEventListener('resize', () => {
    if (runaway.initialized) {
      const { maxX, maxY, min } = getBounds()
      runaway.x = clamp(runaway.x, min, maxX)
      runaway.y = clamp(runaway.y, min, maxY)
      runaway.targetX = clamp(runaway.targetX, min, maxX)
      runaway.targetY = clamp(runaway.targetY, min, maxY)
    }
  })

  placeInitial()
  requestAnimationFrame(tick)
}

document.querySelector('#yes-btn').addEventListener('click', () => {
  updateStep(2)
})

document.querySelector('#to-step-3').addEventListener('click', () => {
  updateStep(3)
})

document.querySelector('#to-step-4').addEventListener('click', () => {
  updateStep(4)
})

document.querySelector('#to-step-5').addEventListener('click', () => {
  updateStep(5)
})

document.querySelector('#to-step-6').addEventListener('click', () => {
  updateStep(6)
})

activityOptions.forEach((option) => {
  option.addEventListener('click', () => {
    state.activity = FORCED_ACTIVITY
    activityOptions.forEach((item) => {
      item.classList.remove('reset-bounce')
      item.classList.toggle('selected', item.dataset.value === FORCED_ACTIVITY)
    })
    if (option.dataset.value !== FORCED_ACTIVITY && forcedActivityOption) {
      option.classList.add('reset-bounce')
      forcedActivityOption.classList.remove('forced-reset')
      void forcedActivityOption.offsetWidth
      forcedActivityOption.classList.add('forced-reset')
    }
  })
})

document.querySelector('#confirm-btn').addEventListener('click', async () => {
  state.activity = FORCED_ACTIVITY
  const isoDate = dateInput.value || getTodayIsoDate()
  state.dateChoice = formatDateFr(isoDate)
  state.comment = commentInput.value.trim()
  finalSummary.textContent = `${locationToLabel(state.location)} - ${state.activity} - ${state.dateChoice}`

  try {
    await submitResponse()
  } catch {
    // Keep UX smooth if network tracking fails.
  }

  updateStep('done')
})

document.querySelector('#restart-btn').addEventListener('click', () => {
  state.location = { city: 'Paris', country: 'France' }
  state.activity = FORCED_ACTIVITY
  state.dateChoice = ''
  state.comment = ''
  state.noClicks = 0
  noHint.textContent = ''
  parisHint.textContent = ''
  worldHint.textContent = ''
  commentInput.value = ''
  activityOptions.forEach((item) => {
    item.classList.remove('forced-reset', 'reset-bounce')
    item.classList.toggle('selected', item.dataset.value === FORCED_ACTIVITY)
  })
  const today = getTodayIsoDate()
  dateInput.value = today
  updateStep(1)
})

const today = getTodayIsoDate()
dateInput.min = today
dateInput.value = today

runNoButton()
