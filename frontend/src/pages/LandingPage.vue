<script setup lang="ts">
import { ref } from 'vue'
import LanguageSwitch from '@/components/LanguageSwitch.vue'
import LogoPlaceholder from '@/components/LogoPlaceholder.vue'
import { useI18n } from '@/i18n'

const menuOpen = ref(false)
const currentYear = new Date().getFullYear()
const { t } = useI18n()

const problems = [
  {
    number: '01',
    title: 'Manual inventory tracking',
    description: 'Move away from scattered notes and keep product information together.',
  },
  {
    number: '02',
    title: 'Hard-to-spot stock changes',
    description: 'See current quantities and record stock adjustments in one place.',
  },
  {
    number: '03',
    title: 'Disorganized sales records',
    description: 'Review completed and voided transactions in your sales history.',
  },
  {
    number: '04',
    title: 'Missed low-stock items',
    description: 'Review products at or below their configured stock threshold.',
  },
]

const features = [
  {
    number: '01',
    title: 'Product management',
    description: 'Keep product names, SKUs, prices, and stock details organized.',
  },
  {
    number: '02',
    title: 'Stock management',
    description: 'Adjust quantities and review the movement history for your products.',
  },
  {
    number: '03',
    title: 'Sales management',
    description: 'Record sales, calculate totals from product prices, and retain receipts.',
  },
  {
    number: '04',
    title: 'Low-stock alerts',
    description: 'Find active products whose quantities have reached their low-stock threshold.',
  },
  {
    number: '05',
    title: 'Sales reports',
    description: 'Filter sales by date and review totals for your business or your own sales.',
  },
  {
    number: '06',
    title: 'Team management',
    description: 'Owners can create cashier accounts and manage their access.',
  },
]

const steps = [
  {
    number: '01',
    title: 'Create your account',
    description: 'Set up your business and owner account using the existing registration flow.',
  },
  {
    number: '02',
    title: 'Add products and manage stock',
    description: 'Build your product list, set thresholds, and keep quantities up to date.',
  },
  {
    number: '03',
    title: 'Record sales and review activity',
    description: 'Create sales, review your history, and check low-stock products.',
  },
]

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <div id="top" class="landing-page">
    <header class="landing-header">
      <div class="landing-container landing-nav">
        <RouterLink class="landing-brand" to="/" :aria-label="t('Vendra home')" @click="closeMenu">
          <LogoPlaceholder />
          <span>Vendra</span>
        </RouterLink>

        <button
          class="menu-toggle"
          type="button"
          :aria-expanded="menuOpen"
          aria-controls="landing-navigation"
          :aria-label="t('Toggle navigation')"
          @click="menuOpen = !menuOpen"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav
          id="landing-navigation"
          class="landing-nav-links"
          :class="{ 'is-open': menuOpen }"
          :aria-label="t('Main navigation')"
        >
          <a href="#top" @click="closeMenu">{{ t('Home') }}</a>
          <a href="#features" @click="closeMenu">{{ t('Features') }}</a>
          <a href="#about" @click="closeMenu">{{ t('About') }}</a>
          <div class="landing-nav-actions">
            <LanguageSwitch />
            <RouterLink class="button button-quiet" to="/login" @click="closeMenu"
              >{{ t('Log in') }}</RouterLink
            >
            <RouterLink
              class="button button-primary button-small"
              to="/register"
              @click="closeMenu"
            >
              {{ t('Get Started') }}
            </RouterLink>
          </div>
        </nav>
      </div>
    </header>

    <div>
      <section class="hero-section">
        <div class="landing-container hero-grid">
          <div class="hero-copy">
            <span class="eyebrow"
              ><span class="eyebrow-dot"></span> {{ t('Inventory, sales, made simpler') }}</span
            >
            <h1>{{ t('Manage Your Store.') }}<br /><span>{{ t('Simplify Your Business.') }}</span></h1>
            <p class="hero-description">
              {{ t('Manage your products, track sales, and monitor your stock in one place.') }}
            </p>
            <p class="hero-note">{{ t('Simple Inventory & Sales Management') }}</p>
            <div class="hero-actions">
              <RouterLink class="button button-primary" to="/register">
                {{ t('Get Started Free') }} <span aria-hidden="true">→</span>
              </RouterLink>
              <a class="button button-secondary" href="#features">{{ t('Explore Features') }}</a>
            </div>
            <p class="hero-note">
              {{ t('Designed for mini marts, small shops, and independent retailers.') }}
            </p>
          </div>

          <div class="preview-wrap">
            <div class="preview-glow" aria-hidden="true"></div>
            <section class="preview-card" :aria-label="t('Illustrative Vendra feature overview')">
              <div class="preview-topbar">
                <div class="preview-brand">
                  <LogoPlaceholder />
                  <span>Vendra</span>
                </div>
                <span class="preview-label">{{ t('ILLUSTRATIVE OVERVIEW') }}</span>
              </div>
              <div class="preview-body">
                <div class="preview-heading">
                  <span class="preview-kicker">{{ t('YOUR STORE, AT A GLANCE') }}</span>
                  <h2>{{ t('Everyday tasks, together.') }}</h2>
                  <p>{{ t('This visual is an illustration, not a screenshot of the application.') }}</p>
                </div>
                <div class="preview-list">
                  <div class="preview-row">
                    <span class="preview-icon product-icon" aria-hidden="true">P</span>
                    <span><strong>{{ t('Products') }}</strong><small>{{ t('Product details and prices') }}</small></span>
                    <span class="preview-arrow" aria-hidden="true">↗</span>
                  </div>
                  <div class="preview-row">
                    <span class="preview-icon stock-icon" aria-hidden="true">S</span>
                    <span><strong>{{ t('Stock') }}</strong><small>{{ t('Quantities and movements') }}</small></span>
                    <span class="preview-arrow" aria-hidden="true">↗</span>
                  </div>
                  <div class="preview-row">
                    <span class="preview-icon sales-icon" aria-hidden="true">$</span>
                    <span><strong>{{ t('Sales') }}</strong><small>{{ t('Receipts and sales history') }}</small></span>
                    <span class="preview-arrow" aria-hidden="true">↗</span>
                  </div>
                  <div class="preview-row">
                    <span class="preview-icon alert-icon" aria-hidden="true">!</span>
                    <span
                      ><strong>{{ t('Stock alerts') }}</strong><small>{{ t('Products needing attention') }}</small></span
                    >
                    <span class="preview-arrow" aria-hidden="true">↗</span>
                  </div>
                </div>
              </div>
              <div class="preview-footer">
                <span class="status-dot" aria-hidden="true"></span>
                <span>{{ t('A clearer way to run the day') }}</span>
              </div>
            </section>
            <div class="floating-note">
              <span class="floating-note-mark" aria-hidden="true">✓</span>
              <span
                ><strong>{{ t('One simple workspace') }}</strong
                ><small>{{ t('For your everyday store tasks') }}</small></span
              >
            </div>
          </div>
        </div>
      </section>

      <section id="problems" class="problems-section section-pad">
        <div class="landing-container">
          <div class="section-heading centered-heading">
            <span class="eyebrow">{{ t('A better way to keep track') }}</span>
            <h2>{{ t('Less time juggling records.') }}<br /><span>{{ t('More confidence in your day.') }}</span></h2>
            <p>
              {{ t('Running a small shop involves many moving parts. Vendra brings essential inventory and sales tasks into one straightforward workflow.') }}
            </p>
          </div>
          <div class="problems-grid">
            <article v-for="problem in problems" :key="problem.number" class="problem-card">
              <span class="problem-number">{{ problem.number }}</span>
              <h3>{{ t(problem.title) }}</h3>
              <p>{{ t(problem.description) }}</p>
            </article>
          </div>
        </div>
      </section>

      <section id="features" class="features-section section-pad">
        <div class="landing-container">
          <div class="section-heading">
            <span class="eyebrow">{{ t('Built for small business') }}</span>
            <h2 id="features-heading">{{ t('The essentials to keep your store moving.') }}</h2>
            <p>
              {{ t('Practical tools for products, stock, sales, and the people who help you run your shop.') }}
            </p>
          </div>
          <div class="features-grid" aria-labelledby="features-heading">
            <article v-for="feature in features" :key="feature.number" class="feature-card">
              <span class="feature-number">{{ feature.number }}</span>
              <h3>{{ t(feature.title) }}</h3>
              <p>{{ t(feature.description) }}</p>
              <span class="feature-link" aria-hidden="true">↗</span>
            </article>
          </div>
        </div>
      </section>

      <section id="about" class="about-section section-pad">
        <div class="landing-container about-grid">
          <div class="about-mark" aria-hidden="true">
            <span class="about-mark-top"></span>
            <span class="about-mark-bottom"></span>
            <span class="about-mark-side"></span>
          </div>
          <div class="about-copy">
            <span class="eyebrow">{{ t('About Vendra') }}</span>
            <h2>{{ t('Made for the rhythm of a small business.') }}</h2>
            <p>
              {{ t('Vendra is a small business inventory and sales management system. It brings day-to-day product, stock, and sales tasks together, with role-based access for owners and cashiers.') }}
            </p>
            <RouterLink class="text-link" to="/register">
              {{ t('Get started with your business') }} <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>
      </section>

      <section id="how-it-works" class="steps-section section-pad">
        <div class="landing-container">
          <div class="section-heading centered-heading">
            <span class="eyebrow">{{ t('Simple to get started') }}</span>
            <h2>{{ t('Three steps to a clearer workflow.') }}</h2>
            <p>{{ t('Start with the basics and build a routine that works for your store.') }}</p>
          </div>
          <ol class="steps-grid">
            <li v-for="step in steps" :key="step.number" class="step-card">
              <span class="step-number">{{ step.number }}</span>
              <h3>{{ t(step.title) }}</h3>
              <p>{{ t(step.description) }}</p>
            </li>
          </ol>
        </div>
      </section>

      <section class="cta-section">
        <div class="landing-container cta-card">
          <div>
            <span class="cta-eyebrow">{{ t('Make store management simpler') }}</span>
            <h2>{{ t('Ready to simplify your store management?') }}</h2>
            <p>{{ t('Bring your products, stock, and sales into one practical workspace.') }}</p>
          </div>
          <div class="cta-actions">
            <RouterLink class="button button-light" to="/register">
              {{ t('Create Your Free Account') }} <span aria-hidden="true">→</span>
            </RouterLink>
            <p>{{ t('Already have an account?') }} <RouterLink to="/login">{{ t('Log in') }}</RouterLink></p>
          </div>
        </div>
      </section>
    </div>

    <footer class="landing-footer">
      <div class="landing-container footer-main">
        <div class="footer-brand-block">
          <RouterLink class="landing-brand footer-brand" to="/" :aria-label="t('Vendra home')">
            <LogoPlaceholder />
            <span>Vendra</span>
          </RouterLink>
          <p>{{ t('Small business inventory and sales management, made simple.') }}</p>
        </div>
        <div class="footer-links">
          <div>
            <h2>{{ t('Explore') }}</h2>
            <a href="#top">{{ t('Home') }}</a>
            <a href="#features">{{ t('Features') }}</a>
            <a href="#about">{{ t('About') }}</a>
          </div>
          <div>
            <h2>{{ t('Account') }}</h2>
            <RouterLink to="/login">{{ t('Log in') }}</RouterLink>
            <RouterLink to="/register">{{ t('Get started') }}</RouterLink>
          </div>
        </div>
      </div>
      <div class="landing-container footer-bottom">
        <span>© {{ currentYear }} Vendra</span>
        <span>{{ t('Inventory & sales management for small businesses.') }}</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.landing-page {
  --navy: #102344;
  --blue: #3867ed;
  --blue-dark: #2852d6;
  --muted: #64748b;
  --line: #e5ebf5;
  background: #fff;
  color: #172b4d;
}

.landing-container {
  width: min(1120px, calc(100% - 48px));
  margin: 0 auto;
}

.landing-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(255, 255, 255, 0.96);
  border-bottom: 1px solid rgba(226, 232, 240, 0.8);
  backdrop-filter: blur(14px);
}

.landing-nav {
  position: relative;
  display: flex;
  min-height: 76px;
  align-items: center;
  justify-content: space-between;
}

.landing-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--navy);
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -0.04em;
  text-decoration: none;
}

.brand-mark,
.preview-brand-mark {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: 11px;
  background: var(--blue);
  box-shadow: 0 6px 14px rgba(56, 103, 237, 0.24);
  color: #fff;
  font-size: 18px;
  font-weight: 800;
}

.landing-nav-links {
  display: flex;
  align-items: center;
  gap: 32px;
}

.landing-nav-links > a {
  color: #52627a;
  font-size: 14px;
  font-weight: 550;
  text-decoration: none;
  transition: color 0.18s ease;
}

.landing-nav-links > a:hover,
.footer-links a:hover {
  color: var(--blue);
}

.landing-nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: 6px;
}

.button {
  display: inline-flex;
  min-height: 48px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 21px;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.2;
  text-decoration: none;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.button:hover {
  transform: translateY(-1px);
}

.button:focus-visible,
.landing-nav a:focus-visible,
.landing-footer a:focus-visible,
.text-link:focus-visible,
.menu-toggle:focus-visible {
  outline: 3px solid rgba(56, 103, 237, 0.42);
  outline-offset: 3px;
}

.button-primary {
  background: var(--blue);
  box-shadow: 0 8px 18px rgba(56, 103, 237, 0.18);
  color: #fff;
}

.button-primary:hover {
  background: var(--blue-dark);
  box-shadow: 0 10px 22px rgba(56, 103, 237, 0.24);
  color: #fff;
}

.button-quiet {
  min-height: 42px;
  padding: 0 15px;
  color: #34445d;
}

.button-quiet:hover {
  background: #f3f6fc;
  color: var(--navy);
}

.button-small {
  min-height: 42px;
  padding: 0 17px;
}

.button-secondary {
  border-color: #d7dfed;
  background: #fff;
  color: #263a59;
}

.button-secondary:hover {
  border-color: #b6c7ec;
  background: #f8faff;
  color: var(--navy);
}

.button-light {
  background: #fff;
  color: var(--blue-dark);
}

.button-light:hover {
  background: #edf2ff;
  color: var(--blue-dark);
}

.menu-toggle {
  display: none;
  width: 42px;
  height: 42px;
  padding: 10px;
  border: 1px solid #dfe6f2;
  border-radius: 9px;
  background: #fff;
}

.menu-toggle span {
  display: block;
  width: 19px;
  height: 2px;
  margin: 4px auto;
  border-radius: 2px;
  background: var(--navy);
}

.hero-section {
  position: relative;
  padding: 86px 0 100px;
  background:
    radial-gradient(ellipse at 84% 38%, rgba(80, 129, 255, 0.11), transparent 38%),
    linear-gradient(180deg, #f8faff 0%, #fff 100%);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(420px, 1.05fr);
  align-items: center;
  gap: 64px;
}

.hero-copy {
  position: relative;
  z-index: 1;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--blue);
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.11em;
  line-height: 1.4;
  text-transform: uppercase;
}

.eyebrow-dot,
.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #3ab58a;
  box-shadow: 0 0 0 4px rgba(58, 181, 138, 0.12);
}

.hero-copy h1 {
  margin: 22px 0 19px;
  color: var(--navy);
  font-size: clamp(42px, 5vw, 61px);
  font-weight: 760;
  letter-spacing: -0.055em;
  line-height: 1.08;
}

.hero-copy h1 span,
.section-heading h2 span {
  color: var(--blue);
}

.hero-description {
  max-width: 535px;
  margin: 0;
  color: #5c6b82;
  font-size: 17px;
  line-height: 1.75;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}

.hero-note {
  margin: 20px 0 0;
  color: #7a8799;
  font-size: 12px;
}

.preview-wrap {
  position: relative;
  padding: 12px 8px 30px;
}

.preview-glow {
  position: absolute;
  top: 4%;
  right: 3%;
  width: 75%;
  height: 75%;
  border-radius: 50%;
  background: rgba(75, 120, 239, 0.15);
  filter: blur(52px);
}

.preview-card {
  position: relative;
  overflow: hidden;
  border: 1px solid #e4eaf5;
  border-radius: 19px;
  background: #fff;
  box-shadow:
    0 28px 75px rgba(30, 55, 96, 0.14),
    0 3px 12px rgba(30, 55, 96, 0.05);
  transform: rotate(1deg);
}

.preview-topbar {
  display: flex;
  min-height: 63px;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  border-bottom: 1px solid #edf1f7;
}

.preview-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #253957;
  font-size: 13px;
  font-weight: 750;
}

.preview-brand-mark {
  width: 27px;
  height: 27px;
  border-radius: 8px;
  font-size: 13px;
}

.preview-label,
.preview-kicker {
  color: #8895a8;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.1em;
}

.preview-body {
  padding: 25px 26px 20px;
}

.preview-heading h2 {
  margin: 8px 0 5px;
  color: var(--navy);
  font-size: 20px;
  font-weight: 720;
  letter-spacing: -0.035em;
}

.preview-heading p {
  margin: 0;
  color: #8995a8;
  font-size: 11px;
}

.preview-list {
  display: grid;
  gap: 9px;
  margin-top: 22px;
}

.preview-row {
  display: flex;
  min-height: 58px;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border: 1px solid #edf1f7;
  border-radius: 11px;
  background: #fff;
}

.preview-row > span:nth-child(2) {
  display: grid;
  flex: 1;
  gap: 3px;
}

.preview-row strong {
  color: #293d5d;
  font-size: 12px;
  font-weight: 700;
}

.preview-row small {
  color: #8a96a8;
  font-size: 10px;
}

.preview-icon {
  display: grid;
  width: 35px;
  height: 35px;
  flex: 0 0 35px;
  place-items: center;
  border-radius: 10px;
  background: #edf2ff;
  color: #426be2;
  font-size: 13px;
  font-weight: 750;
}

.stock-icon {
  background: #eaf8f3;
  color: #26936d;
}

.sales-icon {
  background: #fff4e8;
  color: #d88932;
}

.alert-icon {
  background: #fff0f1;
  color: #d95061;
}

.preview-arrow {
  color: #9aa8bb;
  font-size: 15px;
}

.preview-footer {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 26px;
  border-top: 1px solid #edf1f7;
  background: #fbfcfe;
  color: #738197;
  font-size: 10px;
}

.status-dot {
  width: 6px;
  height: 6px;
  box-shadow: none;
}

.floating-note {
  position: absolute;
  right: -14px;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px 17px;
  border: 1px solid #e8edf5;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(30, 55, 96, 0.12);
}

.floating-note-mark {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 9px;
  background: #e9f8f2;
  color: #22916a;
  font-weight: 800;
}

.floating-note > span:last-child {
  display: grid;
  gap: 3px;
}

.floating-note strong {
  color: #293d5d;
  font-size: 11px;
}

.floating-note small {
  color: #8a96a8;
  font-size: 9px;
}

.section-pad {
  padding: 92px 0;
}

.problems-section {
  border-top: 1px solid #f0f3f8;
  background: #fff;
}

.section-heading {
  max-width: 670px;
  margin-bottom: 38px;
}

.centered-heading {
  margin-right: auto;
  margin-left: auto;
  text-align: center;
}

.section-heading h2,
.about-copy h2,
.cta-card h2 {
  margin: 13px 0 12px;
  color: var(--navy);
  font-size: clamp(29px, 3.2vw, 40px);
  font-weight: 730;
  letter-spacing: -0.045em;
  line-height: 1.2;
}

.section-heading p,
.about-copy p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.75;
}

.problems-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 17px;
}

.problem-card {
  padding: 22px 19px 24px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: #fff;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.problem-card:hover,
.feature-card:hover {
  transform: translateY(-4px);
  border-color: #ccd9f4;
  box-shadow: 0 15px 34px rgba(29, 55, 98, 0.08);
}

.problem-number,
.feature-number {
  display: inline-grid;
  width: 37px;
  height: 37px;
  place-items: center;
  border-radius: 11px;
  background: #edf2ff;
  color: var(--blue);
  font-size: 11px;
  font-weight: 750;
}

.problem-card h3,
.feature-card h3,
.step-card h3 {
  margin: 17px 0 8px;
  color: #203553;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.problem-card p,
.feature-card p,
.step-card p {
  margin: 0;
  color: #718096;
  font-size: 13px;
  line-height: 1.7;
}

.features-section {
  background: #f7f9fd;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 17px;
}

.feature-card {
  position: relative;
  min-height: 205px;
  padding: 23px 22px;
  border: 1px solid #e6ebf4;
  border-radius: 14px;
  background: #fff;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.feature-card h3 {
  margin-top: 20px;
}

.feature-link {
  position: absolute;
  top: 25px;
  right: 23px;
  color: #9aa8bb;
  font-size: 16px;
  transition:
    color 0.18s ease,
    transform 0.18s ease;
}

.feature-card:hover .feature-link {
  transform: translate(2px, -2px);
  color: var(--blue);
}

.about-section {
  background: #fff;
}

.about-grid {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  align-items: center;
  gap: 80px;
}

.about-mark {
  position: relative;
  display: grid;
  width: min(100%, 340px);
  aspect-ratio: 1 / 0.76;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 24px;
  background: linear-gradient(145deg, #315cdb, #17346f);
  box-shadow: 0 24px 55px rgba(34, 73, 160, 0.2);
}

.about-mark::before,
.about-mark::after {
  position: absolute;
  content: '';
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 50%;
}

.about-mark::before {
  width: 260px;
  height: 260px;
  top: -98px;
  right: -69px;
}

.about-mark::after {
  width: 200px;
  height: 200px;
  bottom: -96px;
  left: -52px;
}

.about-mark-top,
.about-mark-bottom,
.about-mark-side {
  position: absolute;
  z-index: 1;
  display: block;
  border: 2px solid rgba(255, 255, 255, 0.78);
  border-radius: 13px;
  transform: rotate(-25deg);
}

.about-mark-top {
  top: 26%;
  left: 36%;
  width: 76px;
  height: 48px;
}

.about-mark-bottom {
  top: 43%;
  left: 36%;
  width: 76px;
  height: 48px;
  opacity: 0.65;
}

.about-mark-side {
  top: 34%;
  left: 47%;
  width: 49px;
  height: 72px;
  opacity: 0.82;
}

.about-copy {
  max-width: 570px;
}

.about-copy h2 {
  max-width: 500px;
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 22px;
  color: var(--blue);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}

.text-link:hover {
  color: var(--blue-dark);
}

.steps-section {
  background: #f7f9fd;
}

.steps-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: steps;
}

.step-card {
  position: relative;
  padding: 25px 24px 27px;
  border-top: 2px solid #dce5f6;
}

.step-number {
  display: inline-block;
  color: var(--blue);
  font-size: 12px;
  font-weight: 750;
  letter-spacing: 0.08em;
}

.step-card h3 {
  margin-top: 14px;
}

.cta-section {
  padding: 16px 0 88px;
  background: #f7f9fd;
}

.cta-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 35px;
  padding: 43px 48px;
  border-radius: 18px;
  background:
    radial-gradient(ellipse at 85% 20%, rgba(125, 160, 255, 0.42), transparent 40%),
    linear-gradient(110deg, #2449b5 0%, #3867ed 62%, #4774ee 100%);
  box-shadow: 0 20px 45px rgba(41, 82, 195, 0.2);
  color: #fff;
}

.cta-eyebrow {
  color: #cad7ff;
  font-size: 11px;
  font-weight: 750;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cta-card h2 {
  max-width: 560px;
  margin: 10px 0 8px;
  color: #fff;
  font-size: clamp(25px, 3vw, 34px);
}

.cta-card p {
  margin: 0;
  color: #dbe4ff;
  font-size: 13px;
  line-height: 1.6;
}

.cta-actions {
  display: grid;
  justify-items: center;
  flex: 0 0 auto;
  gap: 12px;
}

.cta-actions p {
  font-size: 11px;
}

.cta-actions p a {
  color: #fff;
  font-weight: 700;
  text-underline-offset: 3px;
}

.landing-footer {
  background: #fff;
}

.footer-main {
  display: flex;
  justify-content: space-between;
  gap: 40px;
  padding-top: 43px;
  padding-bottom: 36px;
}

.footer-brand {
  font-size: 17px;
}

.footer-brand .brand-mark {
  width: 32px;
  height: 32px;
  font-size: 16px;
}

.footer-brand-block p {
  max-width: 290px;
  margin: 14px 0 0;
  color: #718096;
  font-size: 12px;
  line-height: 1.7;
}

.footer-links {
  display: flex;
  gap: 75px;
  padding-right: 8%;
}

.footer-links > div {
  display: grid;
  align-content: start;
  gap: 10px;
}

.footer-links h2 {
  margin: 2px 0 4px;
  color: #283c5a;
  font-size: 12px;
  font-weight: 750;
}

.footer-links a {
  color: #718096;
  font-size: 12px;
  text-decoration: none;
  transition: color 0.18s ease;
}

.footer-bottom {
  display: flex;
  justify-content: space-between;
  gap: 20px;
  padding-top: 16px;
  padding-bottom: 18px;
  border-top: 1px solid #edf1f6;
  color: #8a96a8;
  font-size: 10px;
}

@media (max-width: 1000px) {
  .hero-grid {
    grid-template-columns: minmax(0, 0.9fr) minmax(360px, 1.1fr);
    gap: 34px;
  }

  .hero-copy h1 {
    font-size: clamp(40px, 5.5vw, 54px);
  }

  .problems-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .landing-container {
    width: min(100% - 36px, 600px);
  }

  .landing-nav {
    min-height: 66px;
  }

  .menu-toggle {
    display: block;
  }

  .landing-nav-links {
    position: absolute;
    top: calc(100% + 1px);
    right: -18px;
    left: -18px;
    display: none;
    align-items: stretch;
    gap: 0;
    padding: 12px 18px 19px;
    border-bottom: 1px solid var(--line);
    background: #fff;
    box-shadow: 0 15px 24px rgba(22, 43, 77, 0.08);
  }

  .landing-nav-links.is-open {
    display: flex;
    flex-direction: column;
  }

  .landing-nav-links > a {
    padding: 12px 3px;
  }

  .landing-nav-actions {
    justify-content: flex-start;
    margin: 9px 0 0;
    padding-top: 12px;
    border-top: 1px solid #edf1f6;
  }

  .landing-nav-actions .button-quiet {
    padding-left: 3px;
  }

  .hero-section {
    padding: 62px 0 76px;
  }

  .hero-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .hero-copy h1 {
    max-width: 600px;
    font-size: clamp(40px, 9vw, 56px);
  }

  .hero-description {
    font-size: 15px;
  }

  .preview-wrap {
    max-width: 560px;
    margin: 0 auto;
  }

  .section-pad {
    padding: 72px 0;
  }

  .features-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .about-grid {
    grid-template-columns: 1fr;
    gap: 38px;
  }

  .about-mark {
    max-width: 290px;
  }

  .cta-section {
    padding-bottom: 66px;
  }

  .cta-card {
    align-items: flex-start;
    flex-direction: column;
    padding: 35px 30px;
  }

  .cta-actions {
    justify-items: start;
  }
}

@media (max-width: 520px) {
  .landing-container {
    width: calc(100% - 32px);
  }

  .hero-section {
    padding-top: 48px;
  }

  .hero-copy h1 {
    font-size: clamp(36px, 10vw, 46px);
  }

  .hero-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .hero-actions .button {
    width: 100%;
  }

  .preview-wrap {
    padding-right: 0;
    padding-left: 0;
  }

  .preview-topbar {
    min-height: 55px;
    padding: 0 15px;
  }

  .preview-label {
    font-size: 7px;
  }

  .preview-body {
    padding: 19px 15px 16px;
  }

  .preview-footer {
    padding-right: 15px;
    padding-left: 15px;
  }

  .floating-note {
    right: -3px;
  }

  .problems-grid,
  .features-grid,
  .steps-grid {
    grid-template-columns: 1fr;
  }

  .problem-card {
    padding: 19px;
  }

  .feature-card {
    min-height: 0;
  }

  .centered-heading {
    text-align: left;
  }

  .steps-grid {
    gap: 8px;
  }

  .step-card {
    padding: 21px 16px 23px;
  }

  .cta-card {
    padding: 29px 22px;
  }

  .cta-actions,
  .cta-actions .button {
    width: 100%;
  }

  .footer-main,
  .footer-bottom {
    align-items: flex-start;
    flex-direction: column;
  }

  .footer-main {
    gap: 30px;
  }

  .footer-links {
    width: 100%;
    justify-content: flex-start;
    gap: 56px;
    padding: 0;
  }

  .footer-bottom {
    gap: 7px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
</style>
