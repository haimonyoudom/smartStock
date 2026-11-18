import type { User } from '../types'

export const users: User[] = [
  { id: 'u1', businessId: 'demo', business: { id: 'demo', name: 'Demo Shop', businessType: 'Retail' }, name: 'Dom', email: 'dom@smartstock.test', role: 'OWNER', active: true },
  { id: 'u2', businessId: 'demo', business: { id: 'demo', name: 'Demo Shop', businessType: 'Retail' }, name: 'Sok', email: 'sok@smartstock.test', role: 'CASHIER', active: true },
]
