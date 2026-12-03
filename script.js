// Auritan.de — Lore, Avesmaps-Weltatlas, Balurea-Depesche & Rechts-Modals
// Offizielle Welten-Enzyklopädie von BAALPHEMOR GAMING (baalphemor-gaming.de)

const WAITLIST_API_URL = 'https://www.band-portal.de/api/waitlist'

document.addEventListener('DOMContentLoaded', () => {

  // ========================================================
  // 1. HISTORISCHE LEADS SYNCHRONISIEREN & DEPESCHE-FORMULAR
  // ========================================================
  async function syncHistoricalLeads() {
    try {
      const raw = localStorage.getItem('auritan_newsletter_leads')
      if (!raw) return
      const leads = JSON.parse(raw)
      if (!Array.isArray(leads)) return
      let modified = false
      for (const entry of leads) {
        if (entry.forwardedAt) continue
        const interests = Array.isArray(entry.interests) ? entry.interests : []
        const res = await fetch(WAITLIST_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: entry.name || '',
            email: entry.email,
            source: entry.source || 'auritan.de',
            interests,
            games: entry.games || [],
            note: entry.note || '',
            website: '',
            isHistoricalSync: true,
            originalTimestamp: entry.timestamp,
          }),
        })
        if (res.ok) {
          entry.forwardedAt = new Date().toISOString()
          modified = true
        }
      }
      if (modified) {
        localStorage.setItem('auritan_newsletter_leads', JSON.stringify(leads))
      }
    } catch (err) {
      console.warn('Historische Leads konnten nicht synchronisiert werden:', err)
    }
  }

  syncHistoricalLeads()

  const signupForm = document.getElementById('signup-form')
  const emailInput = document.getElementById('email-input')
  const nameInput = document.getElementById('name-input')
  const introNoteInput = document.getElementById('intro-note-input')
  const hpWebsite = document.getElementById('hp-website')
  const optNewsletter = document.getElementById('opt-newsletter')
  const optTester = document.getElementById('opt-tester')
  const feedback = document.getElementById('lead-feedback')

  if (signupForm && emailInput && feedback) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault()
      const email = emailInput.value.trim()
      if (!email) return

      const name = nameInput ? nameInput.value.trim() : ''
      const introNote = introNoteInput ? introNoteInput.value.trim() : ''
      const website = hpWebsite ? hpWebsite.value.trim() : ''

      const wantsNewsletter = optNewsletter ? optNewsletter.checked : true
      const wantsTester = optTester ? optTester.checked : true

      const interests = []
      if (wantsNewsletter) interests.push('Newsletter (Balurea-Depesche)')
      if (wantsTester) interests.push('Interesse als Tester (Frühe Alpha ab 2027)')

      const submitBtn = signupForm.querySelector('button[type="submit"]')
      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : ''
      if (submitBtn) {
        submitBtn.disabled = true
        submitBtn.innerHTML = 'Wird eingetragen...'
      }

      let apiSuccess = false
      try {
        const res = await fetch(WAITLIST_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            source: 'auritan.de',
            interests,
            games: [],
            note: introNote,
            website,
          }),
        })
        apiSuccess = res.ok
      } catch (err) {
        console.warn('Warteschlange-API nicht erreichbar:', err)
      }

      try {
        const raw = localStorage.getItem('auritan_newsletter_leads')
        const leads = raw ? JSON.parse(raw) : []
        leads.push({
          name,
          email,
          interests,
          note: introNote,
          wantsNewsletter,
          wantsTester,
          timestamp: new Date().toISOString(),
          source: 'auritan.de',
          forwardedAt: apiSuccess ? new Date().toISOString() : null,
        })
        localStorage.setItem('auritan_newsletter_leads', JSON.stringify(leads))
      } catch (err) {
        console.warn('LocalStorage nicht beschreibbar:', err)
      }

      const optionsListText = interests.length > 0 ? interests.join(' & ') : 'Allgemeines Interesse'
      const relayHint = apiSuccess
        ? ' Deine Eintragung wurde sicher an unser Team übermittelt.'
        : ' Dein Eintrag ist lokal gesichert — wir synchronisieren ihn, sobald die Verbindung steht.'

      feedback.innerHTML = `📜 <strong>Eintragung erfolgreich:</strong> Deine Adresse (<em>${email}</em>) ist vorgemerkt für: <strong>${optionsListText}</strong>.${relayHint}<br>Neue Chronik-Kapitel erscheinen laufend; mit einer frühen Alpha des Spiels Auritan ist ab <strong>2027</strong> zu rechnen.`
      feedback.className = 'lead-feedback is-success'
      feedback.style.display = 'block'
      emailInput.value = ''
      if (nameInput) nameInput.value = ''
      if (introNoteInput) introNoteInput.value = ''
      if (hpWebsite) hpWebsite.value = ''

      if (submitBtn) {
        submitBtn.disabled = false
        submitBtn.innerHTML = originalBtnHtml
      }
    })
  }

  // ========================================================
  // 2. INTERAKTIVER AVESMAPS-WELTATLAS (data-map-src) & SCHAUPLÄTZE
  // ========================================================
  const mapButtons = Array.from(document.querySelectorAll('.atlas-switch-btn[data-map-src]'))
  const atlasImg = document.getElementById('atlas-map-img')
  const atlasTitle = document.getElementById('atlas-map-title')
  const atlasScale = document.getElementById('atlas-map-scale')
  const atlasCaption = document.getElementById('atlas-map-caption')
  const atlasCanvasWrap = document.getElementById('atlas-canvas-wrap')
  const atlasZoomBtn = document.getElementById('atlas-zoom-btn')

  const zoomModalImg = document.getElementById('modal-map-zoom-img')
  const zoomModalTitle = document.getElementById('modal-map-zoom-title')
  const zoomModalCaption = document.getElementById('modal-map-zoom-caption')

  function activateMapButton(targetBtn, shouldScrollToAtlas = false) {
    if (!targetBtn || !atlasImg) return

    const nextSrc = targetBtn.getAttribute('data-map-src')
    const nextAlt = targetBtn.getAttribute('data-map-alt') || ''
    const nextTitle = targetBtn.getAttribute('data-map-title') || ''
    const nextScale = targetBtn.getAttribute('data-map-scale') || ''
    const nextCaption = targetBtn.getAttribute('data-map-caption') || ''

    mapButtons.forEach((btn) => {
      const active = btn === targetBtn
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
    })

    if (atlasImg.getAttribute('src') !== nextSrc) {
      atlasImg.classList.add('is-switching')
      setTimeout(() => {
        atlasImg.setAttribute('src', nextSrc)
        atlasImg.setAttribute('alt', nextAlt)
        if (atlasTitle) atlasTitle.textContent = nextTitle
        if (atlasScale) atlasScale.textContent = nextScale
        if (atlasCaption) atlasCaption.textContent = nextCaption
        atlasImg.classList.remove('is-switching')
      }, 130)
    } else {
      if (atlasTitle) atlasTitle.textContent = nextTitle
      if (atlasScale) atlasScale.textContent = nextScale
      if (atlasCaption) atlasCaption.textContent = nextCaption
    }

    if (shouldScrollToAtlas) {
      const atlasSection = document.getElementById('atlas')
      if (atlasSection) {
        atlasSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  mapButtons.forEach((btn) => {
    btn.addEventListener('click', () => activateMapButton(btn, false))
  })

  // Klickbare Schauplatz- & Regionen-Karten
  const regionCards = Array.from(document.querySelectorAll('[data-region-card]'))
  function selectRegionCard(card, scrollMapIntoView = false) {
    if (!card) return
    regionCards.forEach((c) => {
      const selected = c === card
      c.classList.toggle('is-selected', selected)
      c.setAttribute('aria-expanded', selected ? 'true' : 'false')
    })
    const targetMapKey = card.getAttribute('data-target-map')
    if (targetMapKey) {
      const matchingBtn = mapButtons.find((b) => b.getAttribute('data-map-key') === targetMapKey)
      if (matchingBtn) {
        activateMapButton(matchingBtn, scrollMapIntoView)
      }
    }
  }

  regionCards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return
      const clickedFocusBtn = Boolean(e.target.closest('[data-focus-map]'))
      selectRegionCard(card, clickedFocusBtn)
    })

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('a, button')) return
        e.preventDefault()
        selectRegionCard(card, false)
      }
    })
  })

  // ========================================================
  // 3. MOBILE MENU DRAWER
  // ========================================================
  const mobileBtn = document.getElementById('mobile-menu-btn')
  const mobileDrawer = document.getElementById('mobile-drawer')

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      mobileDrawer.classList.toggle('is-open')
    })

    mobileDrawer.querySelectorAll('.mobile-link').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('is-open')
      })
    })
  }

  // ========================================================
  // 4. MODALS (IMPRESSUM, DATENSCHUTZ, DISCLAIMER, ARCHIV & KARTE)
  // ========================================================
  function openModal(modalId) {
    const modal = document.getElementById(modalId)
    if (!modal) return
    modal.classList.add('is-open')
    document.body.style.overflow = 'hidden'
  }

  function closeModal(modal) {
    if (!modal) return
    modal.classList.remove('is-open')
    if (!document.querySelector('.modal-overlay.is-open')) {
      document.body.style.overflow = ''
    }
  }

  function openMapLightbox() {
    if (!atlasImg || !zoomModalImg) return
    zoomModalImg.setAttribute('src', atlasImg.getAttribute('src') || 'assets/kappland_avesmaps_lore.jpg')
    zoomModalImg.setAttribute('alt', atlasImg.getAttribute('alt') || 'Weltatlas Balurea')
    if (zoomModalTitle && atlasTitle) zoomModalTitle.textContent = atlasTitle.textContent
    if (zoomModalCaption && atlasCaption) zoomModalCaption.textContent = atlasCaption.textContent
    openModal('modal-map-zoom')
  }

  if (atlasZoomBtn) {
    atlasZoomBtn.addEventListener('click', openMapLightbox)
  }

  if (atlasCanvasWrap) {
    atlasCanvasWrap.addEventListener('click', openMapLightbox)
    atlasCanvasWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        openMapLightbox()
      }
    })
  }

  document.querySelectorAll('.modal-trigger').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault()
      const targetId = trigger.getAttribute('data-modal')
      if (targetId) openModal(targetId)
    })
  })

  document.querySelectorAll('.open-privacy-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault()
      openModal('modal-datenschutz')
    })
  })

  const wikiTeaserBtn = document.getElementById('wiki-teaser-btn')
  if (wikiTeaserBtn) {
    wikiTeaserBtn.addEventListener('click', (e) => {
      e.preventDefault()
      openModal('modal-wiki-notice')
    })
  }

  document.querySelectorAll('.modal-overlay').forEach((modal) => {
    const closeBtn = modal.querySelector('.modal-close')
    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeModal(modal))
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(modal)
      }
    })

    const actionBtn = modal.querySelector('.modal-action-btn')
    if (actionBtn) {
      actionBtn.addEventListener('click', () => {
        closeModal(modal)
      })
    }
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.is-open').forEach((modal) => {
        closeModal(modal)
      })
    }
  })

  // ========================================================
  // 5. DSGVO COOKIE-CONSENT BANNER
  // ========================================================
  const cookieBanner = document.getElementById('cookie-banner')
  const btnAcceptNecessary = document.getElementById('cookie-necessary-btn')
  const btnAcceptAll = document.getElementById('cookie-accept-all-btn')
  const btnOpenCookieSettings = document.getElementById('open-cookie-settings-btn')

  function getStoredConsent() {
    try {
      const stored = localStorage.getItem('auritan_cookie_consent')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  }

  function saveConsent(level) {
    try {
      const consentData = {
        level,
        timestamp: new Date().toISOString(),
        version: '1.2'
      }
      localStorage.setItem('auritan_cookie_consent', JSON.stringify(consentData))
    } catch (e) {
      console.warn('Cookie Consent Fehler:', e)
    }
    if (cookieBanner) {
      cookieBanner.style.display = 'none'
    }
  }

  const existingConsent = getStoredConsent()
  if (!existingConsent && cookieBanner) {
    setTimeout(() => {
      cookieBanner.style.display = 'block'
    }, 600)
  }

  if (btnAcceptNecessary) {
    btnAcceptNecessary.addEventListener('click', () => saveConsent('necessary'))
  }

  if (btnAcceptAll) {
    btnAcceptAll.addEventListener('click', () => saveConsent('all'))
  }

  if (btnOpenCookieSettings && cookieBanner) {
    btnOpenCookieSettings.addEventListener('click', (e) => {
      e.preventDefault()
      cookieBanner.style.display = 'block'
      cookieBanner.scrollIntoView({ behavior: 'smooth' })
    })
  }

})
