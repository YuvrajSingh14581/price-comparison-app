import type { BestWayToPay, ComparisonResult, Deal, SavedComparison, SourceKind } from './types'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

export interface ApiDeal {
  store_name: string
  product_name: string
  price: number
  original_price: number | null
  currency: string
  product_url: string
  availability: string
  is_cheapest: boolean
}

export interface DealSearchResponse {
  query: string
  deals: ApiDeal[]
  cheapest_deal: ApiDeal | null
  best_payment: {
    store_name: string
    card_name: string
    original_price: number
    reward_rate: number
    savings: number
    effective_price: number
    currency: string
  } | null
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: { id: number; email: string }
}

export interface SavedComparisonRecord {
  id: number
  query: string
  store_name: string
  product_name: string
  price: number
  effective_price: number | null
  card_name: string | null
  created_at: string
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  if (response.status === 204) return undefined as T

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = body?.detail
    const message = typeof detail === 'string'
      ? detail
      : Array.isArray(detail)
        ? detail.map((issue: { msg?: string }) => issue.msg).filter(Boolean).join('. ')
        : `Request failed (${response.status})`
    throw new Error(message)
  }

  return body as T
}

export function authenticate(mode: 'login' | 'register', email: string, password: string) {
  return request<AuthResponse>(`/auth/${mode}`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function getCurrentUser(token: string) {
  return request<{ id: number; email: string }>('/auth/me', {}, token)
}

function logoForStore(storeName: string): string {
  const logos: Record<string, string> = {
    Amazon: '📦',
    Flipkart: '🛍️',
    Blinkit: '⚡',
    Zepto: '🛵',
  }
  return logos[storeName] ?? '🏷️'
}

export function mapDealSearch(response: DealSearchResponse): ComparisonResult {
  const deals: Deal[] = response.deals.map((deal, index) => ({
    id: `${deal.store_name}-${index}`,
    sourceName: deal.store_name,
    kind: 'offer' as SourceKind,
    originalPrice: deal.original_price ?? deal.price,
    price: deal.price,
    logoEmoji: logoForStore(deal.store_name),
    productName: deal.product_name,
    currency: deal.currency,
    productUrl: deal.product_url,
    availability: deal.availability,
  }))

  const cheapest = response.cheapest_deal
    ? deals.find((deal) => deal.sourceName === response.cheapest_deal?.store_name)
    : [...deals].sort((left, right) => left.price - right.price)[0]

  let bestWayToPay: BestWayToPay
  if (response.best_payment) {
    const payment = response.best_payment
    bestWayToPay = {
      type: 'card',
      label: `Pay at ${payment.store_name} with ${payment.card_name}`,
      effectivePrice: payment.effective_price,
      detail: `${payment.reward_rate}% back · saves ₹${payment.savings.toLocaleString('en-IN')}`,
      storeName: payment.store_name,
      cardName: payment.card_name,
    }
  } else if (cheapest) {
    bestWayToPay = {
      type: 'source',
      label: `Pay directly at ${cheapest.sourceName}`,
      effectivePrice: cheapest.price,
      detail: 'Lowest listed price',
      storeName: cheapest.sourceName,
      cardName: null,
    }
  } else {
    bestWayToPay = {
      type: 'source',
      label: 'No payment recommendation',
      effectivePrice: 0,
      detail: 'No deals were found for this search.',
    }
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    query: response.query,
    deals,
    cheapestDealId: cheapest?.id ?? '',
    bestWayToPay,
    createdAt: new Date().toISOString(),
  }
}

export function searchDeals(query: string) {
  return request<DealSearchResponse>(`/deals/search?q=${encodeURIComponent(query)}`)
}

export function listSavedComparisons(token: string) {
  return request<SavedComparisonRecord[]>('/comparisons/', {}, token)
}

export function saveComparison(token: string, data: {
  query: string
  store_name: string
  product_name: string
  price: number
  effective_price: number | null
  card_name: string | null
}) {
  return request<SavedComparisonRecord>('/comparisons/', {
    method: 'POST',
    body: JSON.stringify(data),
  }, token)
}

export function deleteSavedComparison(token: string, id: number) {
  return request<void>(`/comparisons/${id}`, { method: 'DELETE' }, token)
}

export function mapSavedComparison(record: SavedComparisonRecord, ownerEmail: string): SavedComparison {
  const price = Number(record.price)
  const effectivePrice = Number(record.effective_price ?? record.price)
  const deal: Deal = {
    id: String(record.id),
    sourceName: record.store_name,
    kind: 'offer',
    originalPrice: price,
    price,
    logoEmoji: logoForStore(record.store_name),
    productName: record.product_name,
  }

  return {
    id: String(record.id),
    query: record.query,
    deals: [deal],
    cheapestDealId: deal.id,
    bestWayToPay: {
      type: record.card_name ? 'card' : 'source',
      label: record.card_name
        ? `Pay at ${record.store_name} with ${record.card_name}`
        : `Pay directly at ${record.store_name}`,
      effectivePrice,
      detail: record.card_name ? `Recommended card: ${record.card_name}` : 'Saved lowest listed price',
      storeName: record.store_name,
      cardName: record.card_name,
    },
    createdAt: record.created_at,
    savedAt: record.created_at,
    ownerEmail,
  }
}