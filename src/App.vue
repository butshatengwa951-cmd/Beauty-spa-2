<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowUpRight, Check, Instagram, Menu, Plus, X } from 'lucide-vue-next'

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

function closeMenu() {
  menuOpen.value = false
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
  <div class="site-shell">
    <div class="page-grain" aria-hidden="true"></div>
    <header class="site-header">
      <a class="brand" href="#top" aria-label="SŌMA Beauty Spa home" @click="closeMenu">
        <span class="brand-symbol" aria-hidden="true">✺</span>
        <span class="brand-name">SŌMA</span>
        <span class="brand-sub">BEAUTY SPA</span>
      </a>
      <button class="menu-toggle" type="button" :aria-expanded="menuOpen" aria-label="Toggle navigation" @click="menuOpen = !menuOpen">
        <X v-if="menuOpen" :size="20" /><Menu v-else :size="20" />
      </button>
      <nav class="main-nav" :class="{ 'nav-open': menuOpen }" aria-label="Main navigation">
        <a href="#about" @click="closeMenu">About us</a>
        <a href="#rituals" @click="closeMenu">Services</a>
        <a href="#experience" @click="closeMenu">The experience</a>
        <a href="#packages" @click="closeMenu">Spa days</a>
        <a href="#book" class="nav-book" @click="closeMenu">Book a visit <ArrowUpRight :size="14" /></a>
      </nav>
    </header>

    <main id="top">
      <section class="hero">
        <div class="hero-image">
          <img src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2400&q=90" alt="" fetchpriority="high" />
          <div class="hero-shade"></div>
        </div>
        <div class="hero-copy">
          <span class="eyebrow"><i></i> A SANCTUARY FOR THE SENSES <i></i></span>
          <h1>Find your way<br />back to <em>you.</em></h1>
          <p>Slow down. Breathe deeply. Let the everyday fall away.</p>
          <a href="#rituals" class="hero-cta">DISCOVER SŌMA <span><ArrowUpRight :size="16" /></span></a>
        </div>
        <div class="hero-side-note">CAPE TOWN <span>·</span> A MOMENT APART</div>
        <a href="#about" class="scroll-cue"><span></span> SCROLL TO EXPLORE</a>
        <div class="hero-bottom-rule"><span>SKIN</span><i></i><span>BODY</span><i></i><span>STILLNESS</span></div>
      </section>

      <section id="about" class="intro-section section-wrap">
        <div class="intro-image-wrap" data-reveal>
          <div class="image-outline"></div>
          <img src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=88" alt="A tranquil spa space prepared for a restorative treatment" loading="lazy" />
          <span class="image-index">01 / THE SŌMA SANCTUARY</span>
        </div>
        <div class="intro-copy" data-reveal>
          <span class="script-ghost">A softer pace</span>
          <p class="eyebrow">01 — A LITTLE ABOUT US</p>
          <h2>Wellness,<br />without the <em>rush.</em></h2>
          <p class="intro-lead">A place to pause, reconnect and feel entirely present.</p>
          <p>At SŌMA, every detail is an invitation to slow down. From considered skincare to restorative body rituals, we create space for the kind of care that stays with you long after you leave.</p>
          <a class="outline-link" href="#experience">THE SŌMA APPROACH <ArrowUpRight :size="15" /></a>
        </div>
      </section>

      <section class="interlude">
        <div class="interlude-image">
          <img src="https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1600&q=88" alt="A quiet spa ritual with natural textures and soft light" loading="lazy" />
        </div>
        <div class="interlude-copy" data-reveal>
          <span class="script-ghost">The art of pause</span>
          <p class="eyebrow">A MOMENT THAT BELONGS TO YOU</p>
          <h2>Come away<br />feeling <em>renewed.</em></h2>
          <p>Thoughtful touch, calming spaces and rituals shaped around you. This is your time to let go of the noise and settle into stillness.</p>
          <a class="outline-link" href="#book">MAKE TIME FOR YOU <ArrowUpRight :size="15" /></a>
        </div>
      </section>

      <section id="rituals" class="rituals-section">
        <div class="section-wrap">
          <div class="section-heading" data-reveal>
            <div><p class="eyebrow">02 — THE RITUAL MENU</p><h2>Care for every<br /><em>kind of you.</em></h2></div>
            <p>From skin-loving facials to restorative bodywork, discover a ritual that meets you exactly where you are.</p>
          </div>
          <div class="filter-row" aria-label="Filter spa treatments">
            <button v-for="filter in filters" :key="filter" type="button" :class="{ active: activeFilter === filter }" :aria-pressed="activeFilter === filter" @click="activeFilter = filter">{{ filter }}</button>
          </div>
          <div class="ritual-grid">
            <article v-for="(treatment, index) in filteredTreatments" :key="treatment.id" class="ritual-card" data-reveal>
              <button class="ritual-image" type="button" :aria-label="'Choose ' + treatment.name" @click="chooseTreatment(treatment.id)">
                <img :src="treatment.image" :alt="treatment.name" loading="lazy" />
                <span class="ritual-number">0{{ index + 1 }}</span>
                <span v-if="treatment.note" class="ritual-tag">{{ treatment.note }}</span>
                <span class="ritual-arrow"><ArrowUpRight :size="18" /></span>
              </button>
              <div class="ritual-meta"><span>{{ treatment.category }}</span><span>{{ treatment.duration }}</span></div>
              <div class="ritual-title"><h3>{{ treatment.name }}</h3><span>{{ treatment.price }}</span></div>
              <p>{{ treatment.description }}</p>
              <button class="text-action" type="button" @click="chooseTreatment(treatment.id)">CHOOSE THIS RITUAL <span>↗</span></button>
            </article>
          </div>
          <p class="menu-disclaimer">TREATMENT MENU AND PRICING ARE SAMPLE DETAILS TO BE CONFIRMED BEFORE LAUNCH.</p>
        </div>
      </section>

      <section id="experience" class="experience-section">
        <div class="experience-backdrop">
          <img src="https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=2200&q=88" alt="" loading="lazy" />
          <div></div>
        </div>
        <div class="experience-content" data-reveal>
          <p class="eyebrow">03 — THE SŌMA EXPERIENCE</p>
          <span class="script-ghost">A world of calm</span>
          <h2>Leave the world<br />at the <em>door.</em></h2>
          <p>Warm hands. Quiet moments. A slower rhythm. Our approach is simple: thoughtful care, genuine connection and room to simply be.</p>
          <a href="#packages" class="light-link">EXPLORE SPA EXPERIENCES <ArrowUpRight :size="15" /></a>
        </div>
        <span class="experience-caption">A QUIETER KIND OF LUXURY / SŌMA BEAUTY SPA</span>
      </section>

      <section id="packages" class="packages-section section-wrap">
        <div class="section-heading" data-reveal>
          <div><p class="eyebrow">04 — TIME TO UNWIND</p><h2>Stay a little<br /><em>longer.</em></h2></div>
          <p>For when one treatment isn't quite enough. Make an afternoon of it with a considered spa escape.</p>
        </div>
        <div class="package-grid">
          <article v-for="pack in packages" :key="pack.id" class="package-card" data-reveal>
            <div class="package-photo"><img :src="pack.image" :alt="pack.name" loading="lazy" /><span>{{ pack.number }}</span></div>
            <div class="package-info">
              <div class="package-meta"><span>{{ pack.duration }}</span><span>{{ pack.price }}</span></div>
              <h3>{{ pack.name }}</h3><p>{{ pack.description }}</p>
              <button class="text-action" type="button" @click="chooseTreatment(pack.id)">DISCOVER THIS ESCAPE <span>↗</span></button>
            </div>
          </article>
        </div>
        <p class="menu-disclaimer">SPA PACKAGE NAMES, INCLUSIONS AND PRICES ARE PLACEHOLDERS.</p>
      </section>

      <section class="promise-section">
        <div class="promise-leaf" aria-hidden="true">✳</div>
        <p class="eyebrow">THE SŌMA PROMISE</p>
        <h2>Come as you are.<br /><em>Leave a little lighter.</em></h2>
        <p>Care that feels considered. Space that feels like yours.</p>
      </section>

      <section id="guest-notes" class="guest-section section-wrap">
        <div class="guest-heading"><p class="eyebrow">05 — GUEST NOTES</p><h2>Words that<br /><em>stay with us.</em></h2></div>
        <div class="guest-quote">
          <span class="quote-mark">“</span>
          <blockquote>{{ reviews[activeReview].quote }}</blockquote>
          <div class="quote-footer"><div><strong>{{ reviews[activeReview].name }}</strong><span>{{ reviews[activeReview].detail }}</span></div><div class="quote-controls"><button type="button" aria-label="Previous review" @click="changeReview(-1)">←</button><span>0{{ activeReview + 1 }} / 0{{ reviews.length }}</span><button type="button" aria-label="Next review" @click="changeReview(1)">→</button></div></div>
          <p class="review-note">PLACEHOLDER TESTIMONIALS — REPLACE WITH VERIFIED GUEST REVIEWS BEFORE LAUNCH.</p>
        </div>
      </section>

      <section id="book" class="booking-section">
        <div class="booking-image">
          <img src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1500&q=88" alt="A peaceful spa treatment room" loading="lazy" />
          <div></div><span>YOUR TIME STARTS HERE</span>
        </div>
        <div class="booking-content">
          <p class="eyebrow">06 — RESERVE YOUR MOMENT</p>
          <span class="script-ghost">Your time</span>
          <h2>A little space<br />just for <em>you.</em></h2>
          <p>Choose your ritual and preferred time. We'll take care of the rest.</p>
          <form class="booking-form" @submit.prevent="startCheckout">
            <label for="guest-name">YOUR NAME</label><input id="guest-name" v-model="guestName" type="text" placeholder="Your full name" autocomplete="name" minlength="2" maxlength="100" required />
            <label for="guest-email">EMAIL ADDRESS</label><input id="guest-email" v-model="guestEmail" type="email" placeholder="you@example.com" autocomplete="email" maxlength="254" required />
            <label for="treatment-choice">CHOOSE YOUR RITUAL</label>
            <select id="treatment-choice" v-model="selectedTreatment" required @change="updateAvailableTime(); formError = ''">
              <optgroup label="Treatments"><option v-for="treatment in treatments" :key="treatment.id" :value="treatment.id">{{ treatment.name }} — {{ treatment.price }}</option></optgroup>
              <optgroup label="Spa packages"><option v-for="pack in packages" :key="pack.id" :value="pack.id">{{ pack.name }} — {{ pack.price }}</option></optgroup>
            </select>
            <div class="form-row">
              <div><label for="booking-date">PREFERRED DATE</label><input id="booking-date" v-model="preferredDate" type="date" required :min="new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })" /></div>
              <div><label for="booking-time">PREFERRED TIME</label><select id="booking-time" v-model="preferredTime" required><option v-for="time in availableTimes" :key="time" :value="time">{{ time }}</option></select></div>
            </div>
            <label>PAYMENT PREFERENCE</label>
            <div class="payment-options">
              <label :class="{ selected: paymentOption === 'deposit' }"><input v-model="paymentOption" type="radio" name="payment-option" value="deposit" /><span><strong>Deposit</strong><small>{{ DEPOSIT_PERCENT }}% today</small></span></label>
              <label :class="{ selected: paymentOption === 'full' }"><input v-model="paymentOption" type="radio" name="payment-option" value="full" /><span><strong>Full payment</strong><small>Pay in full today</small></span></label>
            </div>
            <div class="payment-summary"><div><span>{{ selectedItem?.name }}</span><strong>{{ formatZar(amountDueCents) }}</strong></div><small>{{ paymentOption === 'full' ? 'Full payment due today.' : 'Deposit due today. Remaining balance payable at the spa.' }}</small></div>
            <label for="guest-note">ANYTHING ELSE? (OPTIONAL)</label><textarea id="guest-note" v-model="guestNote" rows="3" maxlength="500" placeholder="Let us know about preferences or special requests..."></textarea>
            <label class="privacy-check"><input v-model="privacyAccepted" type="checkbox" required /><span>I agree to have my details used to arrange this spa visit.</span></label>
            <button class="submit-button" type="submit" :disabled="isSubmitting">{{ isSubmitting ? 'CONNECTING TO YOCO…' : 'CONTINUE TO SECURE PAYMENT' }} <ArrowUpRight :size="17" /></button>
            <p class="form-disclaimer">Your appointment is confirmed only after payment verification. Card details are entered on Yoco's secure hosted checkout.</p>
            <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
          </form>
          <div v-if="bookingStatus !== 'idle'" class="booking-status" :class="'status-' + bookingStatus" role="status">
            <strong>{{ bookingStatus === 'confirmed' ? 'Your visit is confirmed.' : bookingStatus === 'checking' ? 'Verifying your payment…' : bookingStatus === 'payment_received_conflict' ? 'Payment received — follow-up needed.' : 'Booking not confirmed.' }}</strong>
            <p>{{ bookingStatusMessage }}</p><small v-if="activeBookingId">Booking reference: {{ activeBookingId }}</small>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="footer-main section-wrap">
        <div class="footer-brand"><span class="footer-symbol">✺</span><strong>SŌMA</strong><small>BEAUTY SPA</small><p>THE ART OF FEELING WELL.<br />CAPE TOWN, SOUTH AFRICA.</p></div>
        <div class="footer-note"><span>TAKE THE QUIET WITH YOU.</span><h2>Return to<br /><em>yourself.</em></h2></div>
        <div class="footer-links"><span>EXPLORE</span><a href="#about">ABOUT US ↗</a><a href="#rituals">SERVICES ↗</a><a href="#packages">SPA DAYS ↗</a><a href="#book">BOOK A VISIT ↗</a><a href="https://www.instagram.com/" target="_blank" rel="noreferrer">INSTAGRAM ↗</a></div>
      </div>
      <div class="footer-bottom section-wrap"><span>© {{ new Date().getFullYear() }} SŌMA BEAUTY SPA</span><span>MADE FOR THE MOMENTS THAT MATTER.</span><a href="#top">BACK TO TOP ↑</a></div>
    </footer>
    <a class="instagram-link" href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram :size="18" /></a>
  </div>
</template>