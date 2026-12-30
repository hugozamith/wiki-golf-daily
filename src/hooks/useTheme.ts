import { useEffect, useState } from 'react'
import {
  applyTheme,
  getPreferredTheme,
  saveTheme,
  toggleTheme,
  type Theme,
} from '../lib/theme'

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => getPreferredTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const toggle = () => {
    setTheme((current) => {
      const next = toggleTheme(current)
      saveTheme(next)
      applyTheme(next)
      return next
    })
  }

  return { theme, toggle }
}
