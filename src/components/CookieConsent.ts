// CookieConsent.ts — Logique RGPD (extrait de CookieConsent.astro pour éviter bug Windows + client:*)

interface ConsentData {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: number;
}

const CONSENT_KEY = 'kikienchrist_consent';
const CONSENT_COOKIE = 'kikienchrist_consent';
const defaultConsent: ConsentData = { necessary: true, analytics: false, marketing: false, timestamp: Date.now() };

// ===== UTILS =====
function getConsent(): ConsentData | null {
  try {
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored) return JSON.parse(stored);
  } catch { }
  try {
    const cookie = document.cookie.split('; ').find(c => c.startsWith(CONSENT_COOKIE + '='));
    if (cookie) return JSON.parse(decodeURIComponent(cookie.split('=')[1]));
  } catch { }
  return null;
}

function setConsent(data: ConsentData) {
  data.timestamp = Date.now();
  localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(data))}; max-age=31536000; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
}

function applyConsent(data: ConsentData) {
  // Placeholders pour activation/désactivation scripts tiers
  if (data.analytics) enableAnalytics(); else disableAnalytics();
  if (data.marketing) enableMarketing(); else disableMarketing();
  window.dispatchEvent(new CustomEvent('kikienchrist:consent', { detail: data }));
}

function enableAnalytics() { console.log('[CookieConsent] Analytics activé'); }
function disableAnalytics() { console.log('[CookieConsent] Analytics désactivé'); }
function enableMarketing() { console.log('[CookieConsent] Marketing activé'); }
function disableMarketing() { console.log('[CookieConsent] Marketing désactivé'); }

// ===== UI =====
function createBanner(): HTMLDivElement {
  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.className = 'bq-cookie-banner';
  banner.hidden = true;
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Gestion des cookies');
  banner.innerHTML = `
    <div class="bq-cookie-content">
      <div class="bq-cookie-main">
        <h3 class="bq-cookie-title">Nous respectons votre vie privée</h3>
        <p class="bq-cookie-text">Nous utilisons des cookies pour améliorer votre expérience. <a href="/fr/cookies" target="_blank" rel="noopener">En savoir plus</a></p>
      </div>
      <div class="bq-cookie-customize" hidden>
        <h4 class="bq-cookie-subtitle">Personnaliser vos choix</h4>
        <div class="bq-cookie-categories">
          <label class="bq-cookie-category">
            <input type="checkbox" name="analytics" checked disabled>
            <span class="bq-cookie-cat-label">Nécessaires</span>
            <span class="bq-cookie-cat-desc">Indispensables au fonctionnement du site</span>
          </label>
          <label class="bq-cookie-category">
            <input type="checkbox" name="analytics" id="cat-analytics">
            <span class="bq-cookie-cat-label">Analytiques</span>
            <span class="bq-cookie-cat-desc">Mesure d'audience (Google Analytics, etc.)</span>
          </label>
          <label class="bq-cookie-category">
            <input type="checkbox" name="marketing" id="cat-marketing">
            <span class="bq-cookie-cat-label">Marketing</span>
            <span class="bq-cookie-cat-desc">Publicité ciblée, réseaux sociaux</span>
          </label>
        </div>
      </div>
      <div class="bq-cookie-actions">
        <button type="button" class="bq-btn bq-btn-secondary bq-btn-sm" id="btn-customize">Personnaliser</button>
        <button type="button" class="bq-btn bq-btn-outline bq-btn-sm" id="btn-refuse">Tout refuser</button>
        <button type="button" class="bq-btn bq-btn-primary bq-btn-sm" id="btn-accept">Tout accepter</button>
      </div>
    </div>
  `;
  document.body.appendChild(banner);
  return banner;
}



// ===== INIT =====
export function initCookieConsent() {
  console.log('[CookieConsent] init() called');

  const banner = createBanner();

  const btnAccept = banner.querySelector('#bq-btn-accept') as HTMLButtonElement;
  const btnRefuse = banner.querySelector('#bq-btn-refuse') as HTMLButtonElement;
  const btnCustomize = banner.querySelector('#bq-btn-customize') as HTMLButtonElement;
  const catAnalytics = banner.querySelector('#bq-cat-analytics') as HTMLInputElement;
  const catMarketing = banner.querySelector('#bq-cat-marketing') as HTMLInputElement;
  const customizePanel = banner.querySelector('.bq-cookie-categories') as HTMLElement;

  function showBanner() {
    banner.hidden = false;
    document.body.style.paddingBottom = banner.offsetHeight + 'px';
  }

  function hideBanner() {
    banner.hidden = true;
    document.body.style.paddingBottom = '';
  }

  function showCustomize() {
    customizePanel.hidden = false;
    btnCustomize.hidden = true;
    btnAccept.hidden = true;
    btnRefuse.hidden = true;
    const btnSave = document.createElement('button');
    btnSave.className = 'bq-btn bq-btn-primary bq-btn-sm';
    btnSave.textContent = 'Enregistrer';
    btnSave.id = 'btn-save-custom';
    banner.querySelector('.bq-cookie-actions')?.appendChild(btnSave);
    btnSave.addEventListener('click', () => {
      const data: ConsentData = {
        ...defaultConsent,
        analytics: catAnalytics?.checked ?? false,
        marketing: catMarketing?.checked ?? false,
      };
      setConsent(data);
      applyConsent(data);
      hideBanner();
    });
  }

  // Événements
  btnAccept?.addEventListener('click', () => {
    const data: ConsentData = { ...defaultConsent, analytics: true, marketing: true };
    setConsent(data);
    applyConsent(data);
    hideBanner();
  });

  btnRefuse?.addEventListener('click', () => {
    const data: ConsentData = { ...defaultConsent, analytics: false, marketing: false };
    setConsent(data);
    applyConsent(data);
    hideBanner();
  });

  btnCustomize?.addEventListener('click', showCustomize);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !banner.hidden) {
      const current = getConsent();
      if (current) applyConsent(current);
      hideBanner();
    }
  });

  // FORCE BANNIÈRE TOUJOURS VISIBLE (debug)
  console.log('[CookieConsent] FORCE SHOW BANNER');
  showBanner();
  // const existing = getConsent();
  // if (existing) {
  //   applyConsent(existing);
  // } else {
  //   showBanner();
  // }
}

// Auto-init si importé directement
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCookieConsent);
  } else {
    initCookieConsent();
  }
}