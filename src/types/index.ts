import type { EventSubscription } from '@/types/api'

export type { Event, EventCustomField, EventId, PartialEvent } from '@/types/api'
export { EventCustomFieldType, EventType, LifecycleStatus, PaymentMethod } from '@/types/api'

export type EventSubscriber = EventSubscription

export enum NewsTopic {
  General = 'General',
  Events = 'Events',
  Fitness = 'Fitness'
}

export interface UnpaidBooking {
  event_id: string
  event_name: string
  booking_id: string
  booking_date: string
  first_name: string
  last_name: string
  email: string
  price: string
  payment_id: string
  due_in_days: number
  payment_reminder_sent?: string
}

export interface EventEmail {
  event_id: string
  bookings: boolean
  waiting_list: boolean
  prebooking_event_id?: string
  subject: string
  body: string
  attachments?: EmailAttachment[]
}

export interface EmailAttachment {
  name: string
  mime_type: string
  data: string
}

export type FetchStatus = 'loading' | 'error' | 'ok'
