// Shared hook: set the document title per page.
import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title
  }, [title])
}
