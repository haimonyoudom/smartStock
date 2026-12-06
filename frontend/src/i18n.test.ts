import { beforeEach, describe, expect, it } from 'vitest'
import { setLocale, useI18n } from './i18n'

describe('locale switching', () => {
  beforeEach(() => {
    localStorage.clear()
    setLocale('en')
  })

  it('updates translations, document language, and saved preference', () => {
    const { t } = useI18n()

    setLocale('kh')

    expect(t('Products')).toBe('ផលិតផល')
    expect(localStorage.getItem('vendra-locale')).toBe('kh')
    expect(document.documentElement.lang).toBe('km')

    setLocale('en')

    expect(t('Products')).toBe('Products')
    expect(document.documentElement.lang).toBe('en')
  })
})
