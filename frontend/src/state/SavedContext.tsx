import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { deleteSavedComparison, listSavedComparisons, mapSavedComparison, saveComparison as saveComparisonRequest } from '../api'
import type { ComparisonResult, SavedComparison } from '../types'
import { useAuth } from './AuthContext'

interface SavedState {
  saved: SavedComparison[]
  isLoading: boolean
  error: string | null
  saveComparison: (result: ComparisonResult) => Promise<void>
  removeComparison: (id: string) => Promise<void>
  isSaved: (query: string) => boolean
}

const SavedContext = createContext<SavedState | undefined>(undefined)

export function SavedProvider({ children }: { children: ReactNode }) {
  const { email, token } = useAuth()
  const [saved, setSaved] = useState<SavedComparison[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!email || !token) {
      setSaved([])
      setIsLoading(false)
      return
    }

    let active = true
    setIsLoading(true)
    setError(null)
    listSavedComparisons(token)
      .then((records) => {
        if (active) setSaved(records.map((record) => mapSavedComparison(record, email)))
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load saved comparisons.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [email, token])

  const persist = async (result: ComparisonResult) => {
    if (!token || !email) return
    const storeName = result.bestWayToPay.storeName ?? result.deals[0]?.sourceName
    const deal = result.deals.find((item) => item.sourceName === storeName) ?? result.deals[0]
    if (!deal || !storeName) return

    setError(null)
    try {
      const record = await saveComparisonRequest(token, {
        query: result.query,
        store_name: storeName,
        product_name: deal.productName ?? result.query,
        price: deal.price,
        effective_price: result.bestWayToPay.effectivePrice,
        card_name: result.bestWayToPay.cardName ?? null,
      })
      setSaved((current) => [mapSavedComparison(record, email), ...current])
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save this comparison.')
    }
  }

  const remove = async (id: string) => {
    if (!token) return
    setError(null)
    try {
      await deleteSavedComparison(token, Number(id))
      setSaved((current) => current.filter((item) => item.id !== id))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to remove this comparison.')
    }
  }

  const value = useMemo<SavedState>(
    () => ({
      saved,
      isLoading,
      error,
      saveComparison: persist,
      removeComparison: remove,
      isSaved: (query: string) => saved.some((item) => item.query === query),
    }),
    [saved, isLoading, error, email, token],
  )

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>
}

export function useSaved(): SavedState {
  const ctx = useContext(SavedContext)
  if (!ctx) throw new Error('useSaved must be used within SavedProvider')
  return ctx
}
