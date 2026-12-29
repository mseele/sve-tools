// Generated from sve-backend's committed openapi.json by scripts/generateApiTypes.ts.
// Do not edit by hand. Regeneration is manual because CI cannot reach the
// sibling sve-backend checkout:
//
//   bun run generate:types
//
// Run from a checkout where sve-backend sits next to this repository, or pass
// the spec path explicitly: bun scripts/generateApiTypes.ts <path/to/openapi.json>

export interface Appointment {
  description?: string | null
  end_date?: string | null
  end_date_time?: string | null
  id?: string | null
  link?: string | null
  sort_index: number
  start_date?: string | null
  start_date_time?: string | null
  title?: string | null
}

export type BinaryResponse = string

export interface BookingResponse {
  counter: Array<EventCounter>
  message: string
  requires_iban?: boolean
  success: boolean
}

export interface ContactMessage {
  email: string
  message: string
  name: string
  phone?: string | null
  to: string
  token?: string | null
  type: MessageType
}

export interface Email {
  attachments?: Array<EmailAttachment> | null
  bcc?: string | null
  content: string
  html_content?: string | null
  subject: string
  to: string
  type: MessageType
}

export interface EmailAttachment {
  data: string
  mime_type: string
  name: string
}

export interface EmailsBody {
  emails?: Array<Email> | null
  event?: EventEmail | null
}

export interface Event {
  alt_booking_button_text?: string | null
  alt_email_address?: string | null
  booking_template: string
  closed?: string | null
  cost_per_date?: string | null
  created: string
  custom_date?: string | null
  custom_fields: Array<EventCustomField>
  dates: Array<string>
  description: string
  duration_in_minutes: number
  external_operator: boolean
  id: EventId
  image: string
  light: boolean
  location: string
  manager_recipients?: Array<string> | null
  max_subscribers: number
  max_waiting_list: number
  name: string
  payment_account?: string | null
  payment_method: PaymentMethod
  price_member: string
  price_non_member: string
  reminder_enabled: boolean
  short_description: string
  sort_index: number
  status: LifecycleStatus
  subscribers?: Array<EventSubscription> | null
  type: EventType
}

export interface EventBooking {
  city: string
  comments?: string | null
  custom_values: Array<string>
  email: string
  event_id: EventId
  first_name: string
  iban?: string | null
  last_name: string
  member?: boolean | null
  phone?: string | null
  street: string
  token?: string | null
  updates?: boolean | null
}

export interface EventCounter {
  id: EventId
  max_subscribers: number
  max_waiting_list: number
  subscribers: number
  waiting_list: number
}

export interface EventCustomField {
  id: number
  max_value?: number | null
  min_value?: number | null
  name: string
  price_relevant: boolean
  type: EventCustomFieldType
}

export enum EventCustomFieldType {
  Text = 'Text',
  Number = 'Number'
}

export interface EventEmail {
  attachments?: Array<EmailAttachment> | null
  body: string
  bookings: boolean
  event_id: EventId
  prebooking_event_id?: EventId | null
  subject: string
  waiting_list: boolean
}

export type EventId = string

export interface EventSubscription {
  city: string
  comment?: string | null
  created: string
  custom_values: Array<string>
  email: string
  enrolled: boolean
  first_name: string
  iban?: string | null
  id: number
  last_name: string
  member: boolean
  payment_confirmed_at?: string | null
  payment_id: string
  phone?: string | null
  sepa_exported_at?: string | null
  street: string
}

export enum EventType {
  Fitness = 'Fitness',
  Events = 'Events'
}

export interface IbanPayload {
  iban: string
}

export enum LifecycleStatus {
  Draft = 'Draft',
  Review = 'Review',
  Published = 'Published',
  Running = 'Running',
  Finished = 'Finished',
  Closed = 'Closed',
  Archived = 'Archived'
}

export interface MembershipApplication {
  account_owner: string
  birthday: string
  city: string
  email: string
  family_members?: Array<MembershipFamilyMember> | null
  first_name: string
  gender: string
  iban: string
  last_name: string
  membership_type: MembershipType
  newsletter: boolean
  phone: string
  salutation: string
  street: string
  token?: string | null
  zipcode: string
}

export interface MembershipFamilyMember {
  birthday: string
  first_name: string
  last_name: string
}

export enum MembershipType {
  Fitness = 'Fitness',
  Family = 'Family',
  AdultActive = 'AdultActive',
  AdultSuporting = 'AdultSuporting',
  AdultPremium = 'AdultPremium',
  Youth = 'Youth',
  Free = 'Free'
}

export enum MessageType {
  General = 'General',
  Events = 'Events',
  Fitness = 'Fitness',
  Kunstrasen = 'Kunstrasen',
  Mitglieder = 'Mitglieder'
}

export interface NewsSubscription {
  email: string
  token?: string | null
  types: Array<NewsTopic>
}

export enum NewsTopic {
  General = 'General',
  Events = 'Events',
  Fitness = 'Fitness'
}

export interface PartialEvent {
  alt_booking_button_text?: string | null
  alt_email_address?: string | null
  booking_template?: string | null
  closed?: string | null
  cost_per_date?: string | null
  custom_date?: string | null
  custom_fields?: Array<EventCustomField> | null
  dates?: Array<string> | null
  description?: string | null
  duration_in_minutes?: number | null
  external_operator?: boolean | null
  id?: EventId | null
  image?: string | null
  light?: boolean | null
  location?: string | null
  manager_recipients?: Array<string> | null
  max_subscribers?: number | null
  max_waiting_list?: number | null
  name?: string | null
  payment_account?: string | null
  payment_method?: PaymentMethod | null
  price_member?: string | null
  price_non_member?: string | null
  reminder_enabled?: boolean | null
  short_description?: string | null
  sort_index?: number | null
  status?: LifecycleStatus | null
  type?: EventType | null
}

export enum PaymentMethod {
  BankTransfer = 'BankTransfer',
  SepaDirectDebit = 'SepaDirectDebit'
}

export interface SessionExchangeRequest {
  google_token: string
}

export interface SessionExchangeResponse {
  token: string
}

export interface UnpaidEventBooking {
  booking_date: string
  booking_id: number
  due_in_days?: number | null
  email: string
  event_id: EventId
  event_name: string
  first_name: string
  last_name: string
  payment_id: string
  payment_reminder_sent?: string | null
  price: string
}

export interface VerifyPaymentInput {
  csv: string
  start_date?: string | null
}

export interface VerifyPaymentResult {
  title: string
  values: Array<string>
}
