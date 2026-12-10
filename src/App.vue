<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight, Check, ChevronDown, Flame, Instagram, Menu, Moon, Plus, Sprout, Sun, Waves, Wind, X } from 'lucide-vue-next'

type Treatment = {
  id: string
  name: string
  category: string
  description: string
  duration: string
  durationMinutes: number
  price: string
  priceCents: number
  image: string
  note?: string
}

type Package = {
  id: string
  number: string
  name: string
  description: string
  duration: string
  durationMinutes: number
  price: string
  priceCents: number
  image: string
  tone: string
}

type BookingStatus = 'idle' | 'checking' | 'confirmed' | 'expired' | 'payment_failed' | 'payment_received_conflict'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const DEPOSIT_PERCENT = Number.parseInt(import.meta.env.VITE_DEPOSIT_PERCENT || '30', 10)

const menuOpen = ref(false)
const isDark = ref(true)
type ElementName = 'water' | 'earth' | 'air' | 'fire'
const element = ref<ElementName>('water')
const elementPortalOpen = ref(false)
const elementalThemes: Array<{ id: ElementName; name: string; mood: string; symbol: string }> = [
  { id: 'water', name: 'Water', mood: 'Deep currents · clarity · renewal', symbol: '≈' },
  { id: 'earth', name: 'Earth', mood: 'Rooted calm · moss · stillness', symbol: '❧' },
  { id: 'air', name: 'Air', mood: 'Mist · breath · quiet space', symbol: '⌁' },
  { id: 'fire', name: 'Fire', mood: 'Warmth · ember · restoration', symbol: '✳' },
]
const activeElement = computed(() => elementalThemes.find((palette) => palette.id === element.value) || elementalThemes[0])
const activeFilter = ref('All')
const selectedTreatment = ref('botanical-facial')
const paymentOption = ref<'deposit' | 'full'>('deposit')
const guestName = ref('')
const guestEmail = ref('')
const preferredDate = ref('')
const preferredTime = ref('10:00')
const guestNote = ref('')
const privacyAccepted = ref(false)
const isSubmitting = ref(false)
const formError = ref('')
const bookingStatus = ref<BookingStatus>('idle')
const bookingStatusMessage = ref('')
const activeReview = ref(0)
const activeBookingId = ref('')
const activeAccessToken = ref('')

const filters = ['All', 'Facials', 'Massage', 'Body', 'Beauty']

const treatments: Treatment[] = [
  {
    id: 'botanical-facial',
    name: 'The Botanical Facial',
    category: 'Facials',
    description: 'A skin-first facial with a deep cleanse, gentle exfoliation and a nourishing mask chosen for your skin.',
    duration: '60 MIN',
    durationMinutes: 60,
    price: 'FROM R750',
    priceCents: 75000,
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85',
    note: 'SIGNATURE TREATMENT',
  },
  {
    id: 'deep-tissue-massage',
    name: 'Deep Tissue Massage',
    category: 'Massage',
    description: 'Slow, focused pressure to ease stubborn tension and help you properly switch off.',
    duration: '60 MIN',
    durationMinutes: 60,
    price: 'FROM R850',
    priceCents: 85000,
    image: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=1000&q=85',
  },
  {
    id: 'aromatherapy-escape',
    name: 'Aromatherapy Escape',
    category: 'Massage',
    description: 'A flowing full-body massage with aromatic oils and a pace that invites you to exhale.',
    duration: '75 MIN',
    durationMinutes: 75,
    price: 'FROM R950',
    priceCents: 95000,
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1000&q=85',
    note: 'MOST LOVED',
  },
  {
    id: 'salt-sage-body-polish',
    name: 'Salt & Sage Body Polish',
    category: 'Body',
    description: 'A full-body exfoliation to buff away dullness, followed by a rich, comforting body moisturiser.',
    duration: '50 MIN',
    durationMinutes: 50,
    price: 'FROM R680',
    priceCents: 68000,
    image: 'https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1000&q=85',
  },
  {
    id: 'restore-foot-ritual',
    name: 'Restore Foot Ritual',
    category: 'Beauty',
    description: 'A warm soak, exfoliation, nourishing care and a polished finish for wonderfully lighter feet.',
    duration: '45 MIN',
    durationMinutes: 45,
    price: 'FROM R520',
    priceCents: 52000,
    image: 'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=1000&q=85',
  },
  {
    id: 'clear-mind-facial',
    name: 'The Clear Mind Facial',
    category: 'Facials',
    description: 'A calming, hydration-focused facial that leaves skin comfortable, fresh and replenished.',
    duration: '45 MIN',
    durationMinutes: 45,
    price: 'FROM R620',
    priceCents: 62000,
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=85',
  },
]

const filteredTreatments = computed(() =>
  activeFilter.value === 'All'
    ? treatments
    : treatments.filter((treatment) => treatment.category === activeFilter.value),
)

const packages: Package[] = [
  {
    id: 'half-day-hideaway',
    number: '01',
    name: 'The Half-Day Hideaway',
    description: 'A little of everything you need: a signature facial, a relaxing massage and time to linger.',
    duration: '3 HOURS',
    durationMinutes: 180,
    price: 'FROM R1 850',
    priceCents: 185000,
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=85',
    tone: 'sand',
  },
  {
    id: 'full-reset',
    number: '02',
    name: 'The Full Reset',
    description: 'Our unhurried escape: body polish, full-body massage and a replenishing facial.',
    duration: '4 HOURS',
    durationMinutes: 240,
    price: 'FROM R2 450',
    priceCents: 245000,
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=85',
    tone: 'sage',
  },
  {
    id: 'together-unplugged',
    number: '03',
    name: 'Together, Unplugged',
    description: 'A shared spa moment for two, with side-by-side treatments and time to reconnect.',
    duration: '2 HOURS',
    durationMinutes: 120,
    price: 'FROM R2 100 / TWO',
    priceCents: 210000,
    image: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=900&q=85',
    tone: 'clay',
  },
]

const allBookingOptions = computed(() => [
  ...treatments.map((item) => ({
    id: item.id,
    name: item.name,
    durationMinutes: item.durationMinutes,
    priceCents: item.priceCents,
  })),
  ...packages.map((item) => ({
    id: item.id,
    name: item.name,
    durationMinutes: item.durationMinutes,
    priceCents: item.priceCents,
  })),
])

const selectedItem = computed(() =>
  allBookingOptions.value.find((item) => item.id === selectedTreatment.value) || allBookingOptions.value[0],
)

const amountDueCents = computed(() => {
  if (!selectedItem.value) return 0
  return paymentOption.value === 'full'
    ? selectedItem.value.priceCents
    : Math.ceil((selectedItem.value.priceCents * DEPOSIT_PERCENT) / 100)
})

const availableTimes = computed(() => {
  const duration = selectedItem.value?.durationMinutes || 60
  const latestStart = 18 * 60 - duration
  const times: string[] = []
  for (let minute = 9 * 60; minute <= latestStart; minute += 30) {
    const hours = Math.floor(minute / 60).toString().padStart(2, '0')
    const minutes = (minute % 60).toString().padStart(2, '0')
    times.push(`${hours}:${minutes}`)
  }
  return times
})

const reviews = [
  {
    quote: 'The kind of place where your shoulders drop the moment you walk in. I left feeling lighter in every way.',
    name: 'CLIENT NOTE 01',
    detail: 'MASSAGE EXPERIENCE',
  },
  {
    quote: 'Thoughtful from start to finish. The treatment felt personal, never rushed, and my skin was glowing afterwards.',
    name: 'CLIENT NOTE 02',
    detail: 'FACIAL EXPERIENCE',
  },
  {
    quote: 'A proper pause from the noise. Beautiful atmosphere, kind people and the most relaxing afternoon.',
    name: 'CLIENT NOTE 03',
    detail: 'SPA DAY EXPERIENCE',
  },
]

function formatZar(cents: number) {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

function updateAvailableTime() {
  if (!availableTimes.value.includes(preferredTime.value)) {
    preferredTime.value = availableTimes.value.includes('10:00')
      ? '10:00'
      : (availableTimes.value[0] || '09:00')
  }
}

function chooseTreatment(id: string) {
  selectedTreatment.value = id
  formError.value = ''
  bookingStatus.value = 'idle'
  updateAvailableTime()
  document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' })
}

function changeReview(direction: number) {
  activeReview.value = (activeReview.value + direction + reviews.length) % reviews.length
}

function toggleTheme() {
  isDark.value = !isDark.value
  localStorage.setItem('soma-theme-v2', isDark.value ? 'dark' : 'light')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark.value ? '#06171d' : '#e9e7dc')
}

function closeMenu() {
  menuOpen.value = false
  elementPortalOpen.value = false
}

function setElement(nextElement: ElementName) {
  element.value = nextElement
  elementPortalOpen.value = false
  localStorage.setItem('soma-element', nextElement)
}

async function startCheckout() {
  formError.value = ''
  bookingStatus.value = 'idle'

  if (!API_BASE_URL) {
    formError.value = 'Online booking is not connected yet. The spa API URL must be configured in the Render environment settings.'
    return
  }

  if (!selectedItem.value) {
    formError.value = 'Please choose a treatment or spa package.'
    return
  }

  if (!availableTimes.value.includes(preferredTime.value)) {
    formError.value = 'Please choose a time that fits the selected treatment.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: guestName.value,
        customerEmail: guestEmail.value,
        guestNote: guestNote.value,
        privacyAccepted: privacyAccepted.value,
        serviceId: selectedTreatment.value,
        paymentOption: paymentOption.value,
        bookingDate: preferredDate.value,
        bookingTime: preferredTime.value,
      }),
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'We could not start your booking. Please try again.')

    activeBookingId.value = data.bookingId
    activeAccessToken.value = data.accessToken
    sessionStorage.setItem(`soma-booking-token:${data.bookingId}`, data.accessToken)
    window.location.assign(data.redirectUrl)
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'Something went wrong. Please try again.'
    isSubmitting.value = false
  }
}

async function readBookingStatus(bookingId: string, accessToken: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/bookings/${encodeURIComponent(bookingId)}/status?token=${encodeURIComponent(accessToken)}`,
    { headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` } },
  )
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || 'We could not retrieve this booking.')
  return data
}

async function handlePaymentReturn() {
  const params = new URLSearchParams(window.location.search)
  const bookingId = params.get('booking')
  const paymentReturn = params.get('payment')
  if (!bookingId || !paymentReturn) return

  activeBookingId.value = bookingId
  activeAccessToken.value = sessionStorage.getItem(`soma-booking-token:${bookingId}`) || ''

  if (!activeAccessToken.value) {
    bookingStatus.value = 'checking'
    bookingStatusMessage.value = 'Your payment return was received, but this browser session no longer has the private booking access token. Please contact the spa with your payment receipt.'
    return
  }

  if (paymentReturn === 'cancelled' || paymentReturn === 'failed') {
    try {
      await fetch(`${API_BASE_URL}/api/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: activeAccessToken.value }),
      })
    } catch {
      // The booking hold also expires automatically if the customer leaves checkout.
    }
    bookingStatus.value = 'payment_failed'
    bookingStatusMessage.value = paymentReturn === 'cancelled'
      ? 'The payment was cancelled. Your appointment has not been confirmed.'
      : 'The payment did not complete. Your appointment has not been confirmed.'
    return
  }

  bookingStatus.value = 'checking'
  bookingStatusMessage.value = 'Checking the payment with Yoco. Please keep this page open for a moment.'

  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const data = await readBookingStatus(bookingId, activeAccessToken.value)
      if (data.status === 'confirmed') {
        bookingStatus.value = 'confirmed'
        bookingStatusMessage.value = `Your ${data.serviceName} booking for ${data.bookingDate} at ${data.bookingTime} is confirmed. Payment received: ${formatZar(data.amountPaidCents)}.`
        sessionStorage.removeItem(`soma-booking-token:${bookingId}`)
        return
      }
      if (data.status === 'expired') {
        bookingStatus.value = 'expired'
        bookingStatusMessage.value = 'This checkout has expired. No appointment has been confirmed. Please submit a new booking request.'
        return
      }
      if (data.status === 'payment_failed') {
        bookingStatus.value = 'payment_failed'
        bookingStatusMessage.value = 'Yoco did not complete the payment. No appointment has been confirmed.'
        return
      }
      if (data.status === 'payment_received_conflict') {
        bookingStatus.value = 'payment_received_conflict'
        bookingStatusMessage.value = 'Yoco received your payment, but this appointment time needs personal attention from the spa. Please contact the spa before travelling.'
        return
      }
    } catch {
      // A short retry handles webhook delivery or a temporary network interruption.
    }
    await new Promise((resolve) => window.setTimeout(resolve, 3000))
  }

  bookingStatusMessage.value = 'Your payment is still being verified. The booking is not confirmed until the payment status changes to confirmed. Please refresh this page in a moment or contact the spa with your payment receipt.'
}

onMounted(() => {
  const savedTheme = localStorage.getItem('soma-theme-v2')
  isDark.value = savedTheme ? savedTheme === 'dark' : true

  const savedElement = localStorage.getItem('soma-element')
  if (elementalThemes.some((palette) => palette.id === savedElement)) {
    element.value = savedElement as ElementName
  }

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark.value ? '#06171d' : '#e9e7dc')

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${(index % 4) * 95}ms`)
      revealObserver.observe(item)
    })
  } else {
    document.querySelectorAll('[data-reveal]').forEach((item) => item.classList.add('is-visible'))
  }

  void handlePaymentReturn()
})

</script>

<template>
  <div class="site-shell" :class="{ 'theme-light': !isDark }" :data-element="element">
    <div class="grain-layer" aria-hidden="true"></div>
    <div class="ambient ambient-one" aria-hidden="true"></div>
    <div class="ambient ambient-two" aria-hidden="true"></div>

    <svg class="flow-field" viewBox="0 0 1600 1250" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="soma-flow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--accent)" stop-opacity=".02"/>
          <stop offset=".48" stop-color="var(--accent)" stop-opacity=".7"/>
          <stop offset="1" stop-color="var(--accent-secondary)" stop-opacity=".04"/>
        </linearGradient>
      </defs>
      <path class="flow-line flow-a" d="M-80 195 C260 20 390 390 740 230 S1180 30 1670 210" />
      <path class="flow-line flow-b" d="M-90 330 C240 150 430 520 800 350 S1230 155 1680 340" />
      <path class="flow-line flow-c" d="M-70 510 C310 310 455 710 850 525 S1270 350 1680 520" />
      <path class="flow-line flow-d" d="M-70 705 C290 520 530 920 900 720 S1300 540 1680 715" />
      <path class="flow-line flow-e" d="M-80 920 C250 740 490 1080 870 930 S1290 770 1680 940" />
    </svg>

    <div class="announcement-bar">
      <span>SKIN / BODY / STILLNESS</span><i></i><span>A SPACE TO RETURN TO YOURSELF</span><i></i><span>CAPE TOWN · SŌMA BEAUTY SPA</span>
    </div>

    <header class="site-header">
      <a class="brand-lockup" href="#top" aria-label="SŌMA Beauty Spa home" @click="closeMenu">
        <span class="brand-mark">SŌMA<span>°</span></span>
        <span class="brand-caption">THE ART OF FEELING WELL</span>
      </a>

      <button class="mobile-menu-button" type="button" :aria-expanded="menuOpen" aria-label="Toggle navigation" @click="menuOpen = !menuOpen">
        <X v-if="menuOpen" :size="21" />
        <Menu v-else :size="21" />
      </button>

      <nav class="main-nav" :class="{ 'nav-open': menuOpen }" aria-label="Main navigation">
        <a href="#philosophy" @click="closeMenu">PHILOSOPHY</a>
        <a href="#rituals" @click="closeMenu">RITUALS</a>
        <a href="#spa-days" @click="closeMenu">SPA DAYS</a>
        <a href="#book" @click="closeMenu">VISIT SŌMA</a>

        <div class="element-portal" :class="{ 'portal-open': elementPortalOpen }">
          <button class="portal-trigger" type="button" :aria-expanded="elementPortalOpen" aria-label="Choose the atmosphere" @click.stop="elementPortalOpen = !elementPortalOpen">
            <span class="portal-orb">{{ activeElement.symbol }}</span>
            <span class="portal-trigger-copy"><small>ATMOSPHERE</small>{{ activeElement.name }}</span>
            <ChevronDown :size="13" />
          </button>
          <div v-if="elementPortalOpen" class="portal-menu">
            <p>CHOOSE YOUR ELEMENT</p>
            <button v-for="palette in elementalThemes" :key="palette.id" type="button" :class="{ 'is-selected': element === palette.id }" @click="setElement(palette.id)">
              <span class="portal-swatch" :class="'swatch-' + palette.id">{{ palette.symbol }}</span>
              <span><strong>{{ palette.name }}</strong><small>{{ palette.mood }}</small></span>
              <span v-if="element === palette.id" class="portal-check">✓</span>
            </button>
          </div>
        </div>

        <button class="theme-toggle" type="button" :aria-label="isDark ? 'Switch to day mode' : 'Switch to night mode'" :aria-pressed="isDark" @click="toggleTheme">
          <Sun v-if="isDark" :size="14" /><Moon v-else :size="14" /><span>{{ isDark ? 'DAY' : 'NIGHT' }}</span>
        </button>

        <a class="nav-book-link" href="#book" @click="closeMenu">BOOK A RITUAL <ArrowUpRight :size="15" /></a>
      </nav>
    </header>

    <main id="top">
      <section class="hero-section">
        <div class="hero-background">
          <img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2200&q=90" alt="" />
          <div class="hero-background-wash"></div>
          <div class="hero-horizon-glow"></div>
        </div>

        <div class="bird-flock bird-flock-a" aria-hidden="true">
          <svg viewBox="0 0 330 100">
            <path d="M4 43 C22 18 43 18 63 43 C83 20 103 19 123 39" />
            <path d="M118 27 C134 5 153 7 171 27 C190 6 211 7 229 28" />
            <path d="M225 57 C241 35 260 36 278 56 C296 38 314 40 328 55" />
          </svg>
        </div>
        <div class="bird-flock bird-flock-b" aria-hidden="true">
          <svg viewBox="0 0 330 100">
            <path d="M4 43 C22 18 43 18 63 43 C83 20 103 19 123 39" />
            <path d="M118 27 C134 5 153 7 171 27 C190 6 211 7 229 28" />
            <path d="M225 57 C241 35 260 36 278 56 C296 38 314 40 328 55" />
          </svg>
        </div>

        <div class="hero-content section-wrap">
          <div class="hero-copy" data-reveal>
            <p class="eyebrow"><span class="eyebrow-pulse"></span> A MORE NATURAL STATE OF BEING <span class="eyebrow-slash">/</span> 01</p>
            <h1>Return to<br /><em>your rhythm.</em></h1>
            <p class="hero-intro">Where the outside world softens, and you find your way back to yourself. Thoughtful beauty rituals, restorative touch and space to simply be.</p>
            <div class="hero-actions">
              <a href="#rituals" class="button-primary">EXPLORE THE RITUALS <span><ArrowUpRight :size="17" /></span></a>
              <a href="#philosophy" class="text-link">THE SŌMA APPROACH <ArrowUpRight :size="14" /></a>
            </div>
            <div class="hero-footnote"><span>✳</span><span>TAKE A BREATH.<br /><em>YOU'RE HERE.</em></span><i></i><span>SKIN · BODY · MIND</span></div>
          </div>

          <div class="hero-art" data-reveal>
            <div class="hero-art-halo"></div>
            <div class="hero-art-ring hero-ring-one"></div>
            <div class="hero-art-ring hero-ring-two"></div>
            <div class="hero-landscape-card">
              <img src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1400&q=90" alt="A quiet spa retreat surrounded by natural light" />
              <div class="landscape-card-overlay"></div>
              <span class="landscape-card-label">A PLACE TO UNWIND</span>
              <span class="landscape-card-number">NO. 01 — THE RESET</span>
            </div>
            <div class="hero-pearl"><span>✳</span><small>MOVE<br />SLOWLY</small></div>
            <div class="hero-art-caption"><span>THE ART OF FEELING WELL</span><span>SCROLL TO EXPLORE ↓</span></div>
          </div>
        </div>

        <div class="hero-edge-note"><span>34° / 03' / 00" S</span><span>CAPE TOWN · SOUTH AFRICA</span></div>
      </section>

      <section id="philosophy" class="philosophy-section section-wrap">
        <div class="section-heading-row" data-reveal>
          <div class="section-index"><span>01</span><i></i><span>THE SŌMA PHILOSOPHY</span></div>
          <span class="section-aside">A LITTLE LESS NOISE. A LITTLE MORE YOU.</span>
        </div>
        <div class="philosophy-grid">
          <div class="philosophy-statement" data-reveal>
            <p class="section-kicker">WELLNESS IS NOT A DESTINATION.</p>
            <h2>It is a feeling<br />you <em>come home</em><br />to.</h2>
            <span class="statement-orbit" aria-hidden="true">✳</span>
          </div>
          <div class="philosophy-copy" data-reveal>
            <p class="philosophy-lead">The natural world has its own way of reminding us how to slow down.</p>
            <p>At SŌMA, we bring that feeling into every treatment. Considered care for your skin, restorative bodywork and small, meaningful rituals — each one an invitation to pause, reconnect and leave feeling more like yourself.</p>
            <p>Nothing rushed. Nothing overdone. Just thoughtful experiences shaped around what you need today.</p>
            <a href="#book" class="under-link">MAKE TIME FOR YOURSELF <ArrowUpRight :size="15" /></a>
            <div class="philosophy-signature"><span>SŌMA</span><i></i><small>THE ART OF FEELING WELL</small></div>
          </div>
        </div>
      </section>

      <section id="rituals" class="ritual-menu-section">
        <div class="section-wrap">
          <div class="section-heading-row" data-reveal>
            <div class="section-index"><span>02</span><i></i><span>THE RITUAL MENU</span></div>
            <span class="section-aside">CARE THAT MEETS YOU WHERE YOU ARE.</span>
          </div>
          <div class="ritual-menu-heading" data-reveal>
            <div><p class="section-kicker">A MOMENT FOR EVERY MOOD</p><h2>Find your kind<br />of <em>restoration.</em></h2></div>
            <p>From skin-loving facials to slow, restorative bodywork. Choose what feels right for you today.</p>
          </div>
          <div class="filter-row" aria-label="Filter spa treatments" data-reveal>
            <button v-for="filter in filters" :key="filter" type="button" class="filter-button" :class="{ 'filter-active': activeFilter === filter }" :aria-pressed="activeFilter === filter" @click="activeFilter = filter">{{ filter }}</button>
          </div>

          <div class="service-grid">
            <article v-for="(treatment, index) in filteredTreatments" :key="treatment.id" class="service-card" data-reveal>
              <div class="service-visual">
                <img :src="treatment.image" :alt="treatment.name + ' spa treatment'" loading="lazy" />
                <div class="service-visual-shade"></div>
                <span class="service-index">0{{ index + 1 }}</span>
                <span v-if="treatment.note" class="service-tag">{{ treatment.note }}</span>
                <button class="service-choose" type="button" :aria-label="'Choose ' + treatment.name" @click="chooseTreatment(treatment.id)"><Plus :size="17" /></button>
              </div>
              <div class="service-content">
                <div class="service-meta"><span>{{ treatment.category }}</span><span>{{ treatment.duration }}</span></div>
                <div class="service-title-row"><h3>{{ treatment.name }}</h3><span>{{ treatment.price }}</span></div>
                <p>{{ treatment.description }}</p>
                <button class="service-link" type="button" @click="chooseTreatment(treatment.id)">CHOOSE THIS RITUAL <ArrowUpRight :size="14" /></button>
              </div>
            </article>
          </div>
          <p class="menu-note"><span>✳</span> SAMPLE MENU AND PRICING — FINAL TREATMENTS ARE CONFIRMED DURING CONSULTATION.</p>
        </div>
      </section>

      <section class="feature-section">
        <div class="feature-landscape">
          <img src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2200&q=90" alt="Warm morning light drifting across a green landscape" loading="lazy" />
          <div class="feature-landscape-wash"></div>
          <div class="feature-contour-art" aria-hidden="true">
            <svg viewBox="0 0 900 700"><path d="M-40 420 C100 130 310 120 390 310 S650 650 940 230"/><path d="M-30 470 C120 190 300 190 420 360 S680 700 960 280"/><path d="M-20 520 C140 250 330 250 450 410 S720 750 980 330"/><path d="M-10 570 C160 310 360 310 480 460 S760 800 1000 380"/></svg>
          </div>
          <div class="feature-copy section-wrap" data-reveal>
            <p class="section-kicker">03 / THE SŌMA EXPERIENCE</p>
            <h2>Let the world<br /><em>fall away.</em></h2>
            <p>Soft light. Thoughtful details. Time that belongs to you. We believe feeling well is not something you chase — it is something you make room for.</p>
            <a href="#spa-days" class="button-quiet">DISCOVER SPA DAYS <ArrowUpRight :size="15" /></a>
          </div>
          <span class="feature-caption">A MOMENT OUTSIDE THE EVERYDAY / SŌMA</span>
        </div>
      </section>

      <section id="spa-days" class="spa-days-section section-wrap">
        <div class="section-heading-row" data-reveal>
          <div class="section-index"><span>04</span><i></i><span>SPA DAYS & EXPERIENCES</span></div>
          <span class="section-aside">WHEN ONE HOUR ISN'T QUITE ENOUGH.</span>
        </div>
        <div class="spa-days-heading" data-reveal>
          <div><p class="section-kicker">STAY A LITTLE LONGER</p><h2>Time to <em>unfold.</em></h2></div>
          <p>For the days when you need more than a moment. Thoughtful combinations, longer escapes and time to simply be.</p>
        </div>
        <div class="package-grid">
          <article v-for="pack in packages" :key="pack.id" class="package-card" :class="'package-' + pack.tone" data-reveal>
            <div class="package-image"><img :src="pack.image" :alt="pack.name + ' spa day experience'" loading="lazy" /><span>{{ pack.number }}</span><div class="package-image-wash"></div></div>
            <div class="package-content">
              <div class="package-meta"><span>{{ pack.duration }}</span><span>{{ pack.price }}</span></div>
              <h3>{{ pack.name }}</h3>
              <p>{{ pack.description }}</p>
              <button type="button" @click="chooseTreatment(pack.id)">EXPLORE THIS ESCAPE <ArrowUpRight :size="14" /></button>
            </div>
          </article>
        </div>
        <p class="package-note">PACKAGE NAMES, INCLUSIONS AND PRICES ARE PLACEHOLDERS TO BE PERSONALISED FOR THE SPA.</p>
      </section>

      <section class="ritual-journey-section">
        <div class="section-wrap">
          <div class="section-heading-row" data-reveal>
            <div class="section-index"><span>05</span><i></i><span>YOUR TIME AT SŌMA</span></div>
            <span class="section-aside">A GENTLER KIND OF GETTING AWAY.</span>
          </div>
          <div class="journey-heading" data-reveal><p class="section-kicker">THREE LITTLE MOMENTS</p><h2>Arrive. <em>Unwind.</em> Return.</h2></div>
          <div class="journey-list">
            <article class="journey-step" data-reveal><span class="journey-number">01</span><div><small>ARRIVE</small><h3>Leave the day at the door.</h3><p>Come in, settle down and let us know what you need from your time with us.</p></div><span class="journey-symbol">↘</span></article>
            <article class="journey-step" data-reveal><span class="journey-number">02</span><div><small>RECEIVE</small><h3>Let care find its rhythm.</h3><p>Your therapist guides you through a considered experience at a pace that feels right.</p></div><span class="journey-symbol">✳</span></article>
            <article class="journey-step" data-reveal><span class="journey-number">03</span><div><small>RESTORE</small><h3>Take the quiet with you.</h3><p>Ease back into the day with a little more space, softness and energy.</p></div><span class="journey-symbol">♡</span></article>
          </div>
        </div>
      </section>

      <section id="guest-notes" class="guest-notes-section">
        <div class="section-wrap">
          <div class="section-heading-row" data-reveal>
            <div class="section-index"><span>06</span><i></i><span>GUEST NOTES</span></div>
            <span class="section-aside">THE FEELING STAYS WITH YOU.</span>
          </div>
          <div class="guest-notes-grid">
            <div class="guest-notes-heading" data-reveal><span class="quote-mark">“</span><p class="section-kicker">A FEW WORDS FROM THE QUIET</p><h2>How it feels<br />to <em>exhale.</em></h2><p>Little reminders of what happens when we give ourselves time.</p></div>
            <div class="review-panel" data-reveal>
              <div class="review-stars" aria-label="Five decorative stars">★★★★★</div>
              <blockquote>“{{ reviews[activeReview].quote }}”</blockquote>
              <div class="review-footer">
                <div><strong>{{ reviews[activeReview].name }}</strong><small>{{ reviews[activeReview].detail }}</small></div>
                <div class="review-controls"><button type="button" aria-label="Previous review" @click="changeReview(-1)">←</button><span>0{{ activeReview + 1 }} / 0{{ reviews.length }}</span><button type="button" aria-label="Next review" @click="changeReview(1)">→</button></div>
              </div>
              <p class="review-demo-note">PLACEHOLDER TESTIMONIALS — REPLACE WITH VERIFIED GUEST REVIEWS BEFORE LAUNCH.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="book" class="booking-section section-wrap">
        <div class="booking-intro" data-reveal>
          <div class="section-heading-row"><div class="section-index"><span>07</span><i></i><span>YOUR TIME, YOUR WAY</span></div></div>
          <p class="section-kicker">A LITTLE SPACE JUST FOR YOU</p>
          <h2>Your next pause<br /><em>starts here.</em></h2>
          <p>Tell us what you're looking for and when you'd like to visit. We'll use your enquiry to start planning your SŌMA experience.</p>
          <div class="booking-note"><span>✳</span><div>GOOD THINGS<br /><em>GROW SLOWLY.</em></div></div>
          <div class="booking-location">CAPE TOWN / SOUTH AFRICA</div>
        </div>

        <div class="booking-form-side" data-reveal>
          <form class="booking-form" @submit.prevent="startCheckout">
            <div class="form-heading"><span>PLAN YOUR SŌMA VISIT</span><span>BOOKING / PAYMENT</span></div>
            <label class="field-label" for="guest-name">YOUR NAME</label>
            <input id="guest-name" v-model="guestName" type="text" placeholder="How should we address you?" autocomplete="name" minlength="2" maxlength="100" required />
            <label class="field-label" for="guest-email">YOUR EMAIL</label>
            <input id="guest-email" v-model="guestEmail" type="email" placeholder="Where can we reach you?" autocomplete="email" maxlength="254" required />
            <label class="field-label" for="treatment-choice">CHOOSE YOUR RITUAL</label>
            <select id="treatment-choice" v-model="selectedTreatment" required @change="updateAvailableTime(); formError = ''">
              <optgroup label="Treatments"><option v-for="treatment in treatments" :key="treatment.id" :value="treatment.id">{{ treatment.name }} — {{ treatment.price }}</option></optgroup>
              <optgroup label="Spa packages"><option v-for="pack in packages" :key="pack.id" :value="pack.id">{{ pack.name }} — {{ pack.price }}</option></optgroup>
            </select>
            <div class="form-split">
              <div><label class="field-label" for="booking-date">PREFERRED DATE</label><input id="booking-date" v-model="preferredDate" type="date" required :min="new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })" /></div>
              <div><label class="field-label" for="booking-time">PREFERRED TIME</label><select id="booking-time" v-model="preferredTime" required><option v-for="time in availableTimes" :key="time" :value="time">{{ time }}</option></select></div>
            </div>
            <label class="field-label">HOW WOULD YOU LIKE TO PAY?</label>
            <div class="payment-options">
              <label class="payment-option" :class="{ 'payment-option-active': paymentOption === 'deposit' }"><input v-model="paymentOption" type="radio" name="payment-option" value="deposit" /><span><strong>Pay a deposit</strong><small>{{ DEPOSIT_PERCENT }}% now · balance at the spa</small></span></label>
              <label class="payment-option" :class="{ 'payment-option-active': paymentOption === 'full' }"><input v-model="paymentOption" type="radio" name="payment-option" value="full" /><span><strong>Pay in full</strong><small>Settle the treatment before arrival</small></span></label>
            </div>
            <div class="payment-summary">
              <div><span>Selected experience</span><strong>{{ selectedItem?.name }}</strong></div>
              <div><span>Full treatment price</span><strong>{{ formatZar(selectedItem?.priceCents || 0) }}</strong></div>
              <div><span>{{ paymentOption === 'full' ? 'Pay today' : 'Deposit due today' }}</span><strong class="payment-total">{{ formatZar(amountDueCents) }}</strong></div>
              <small v-if="paymentOption === 'deposit'">Remaining {{ formatZar((selectedItem?.priceCents || 0) - amountDueCents) }} is payable at the spa. Deposit percentage is a sample policy and can be changed before launch.</small>
            </div>
            <label class="field-label" for="guest-note">ANYTHING ELSE WE SHOULD KNOW? (OPTIONAL)</label>
            <textarea id="guest-note" v-model="guestNote" rows="3" maxlength="500" placeholder="A treatment preference, special occasion or question..."></textarea>
            <label class="privacy-consent"><input v-model="privacyAccepted" type="checkbox" required /><span>I understand that my contact details and booking preferences will be used to arrange this spa visit.</span></label>
            <button class="button-primary booking-submit" type="submit" :disabled="isSubmitting">{{ isSubmitting ? 'CONNECTING TO YOCO…' : 'CONTINUE TO SECURE PAYMENT' }} <span><ArrowUpRight :size="17" /></span></button>
            <p class="form-disclaimer">Your appointment is only confirmed after Yoco verifies your payment. Card details are entered on Yoco's secure hosted checkout.</p>
            <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
          </form>

          <div v-if="bookingStatus !== 'idle'" class="booking-status-panel" :class="'booking-status-' + bookingStatus" role="status">
            <span class="booking-status-icon"><Check v-if="bookingStatus === 'confirmed'" :size="21" /><span v-else-if="bookingStatus === 'checking'" class="status-spinner"></span><X v-else :size="21" /></span>
            <div><strong>{{ bookingStatus === 'confirmed' ? 'Your spa visit is confirmed.' : bookingStatus === 'checking' ? 'Verifying your payment…' : bookingStatus === 'payment_received_conflict' ? 'Payment received — follow-up needed.' : 'Booking not confirmed.' }}</strong><p>{{ bookingStatusMessage }}</p><small v-if="activeBookingId">Booking reference: {{ activeBookingId }}</small></div>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-top section-wrap">
        <div class="footer-brand"><span class="footer-wordmark">SŌMA<span>°</span></span><p>THE ART OF FEELING WELL.<br />SKIN / BODY / STILLNESS.</p></div>
        <div class="footer-statement"><span>TAKE THE QUIET WITH YOU.</span><h2>Come back to<br /><em>what matters.</em></h2></div>
        <div class="footer-links"><span>FIND YOUR WAY</span><a href="#philosophy">PHILOSOPHY ↗</a><a href="#rituals">RITUALS ↗</a><a href="#spa-days">SPA DAYS ↗</a><a href="#book">BOOK A MOMENT ↗</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">INSTAGRAM ↗</a></div>
      </div>
      <div class="footer-bottom section-wrap"><span>© {{ new Date().getFullYear() }} SŌMA BEAUTY SPA</span><span>MADE FOR THE MOMENTS THAT MATTER.</span><a href="#top">BACK TO THE SURFACE ↑</a></div>
    </footer>

    <a class="instagram-float" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram :size="18" /></a>
  </div>
</template>