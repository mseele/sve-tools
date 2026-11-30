import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import * as vuetifyComponents from 'vuetify/components'
import * as vuetifyDirectives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'
import EditAttributes from '../EditAttributes.vue'
import { updateEvent } from '@/api'
import { EventType, LifecycleStatus, PaymentMethod, type Event } from '@/types'

vi.mock('@/api', () => ({
  updateEvent: vi.fn()
}))

function makeEvent(overrides: Partial<Event> & Pick<Event, 'id' | 'name' | 'dates'>): Event {
  return {
    type: EventType.Fitness,
    status: LifecycleStatus.Published,
    sort_index: 0,
    short_description: 'Kurze Beschreibung',
    description: 'Beschreibung',
    image: '',
    light: false,
    duration_in_minutes: 60,
    max_subscribers: 10,
    max_waiting_list: 5,
    price_member: '10',
    price_non_member: '15',
    location: 'Sporthalle',
    booking_template: 'Hallo {{firstname}}',
    payment_account: 'DE00 0000 0000 0000 0000 00',
    external_operator: false,
    reminder_enabled: true,
    custom_fields: [],
    payment_method: PaymentMethod.BankTransfer,
    ...overrides
  }
}

async function mountEditAttributes(event: Event): Promise<VueWrapper> {
  const vuetify = createVuetify({
    components: vuetifyComponents,
    directives: vuetifyDirectives,
    icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
    theme: { defaultTheme: 'light' }
  })
  const wrapper = mount(EditAttributes, {
    props: { event, customFields: [] },
    global: { plugins: [createPinia(), vuetify] }
  })
  await flushPromises()
  return wrapper
}

function findReminderCheckbox(wrapper: VueWrapper) {
  return wrapper
    .findAllComponents({ name: 'VCheckbox' })
    .find((checkbox) => ((checkbox.props('label') ?? '') as string).includes('Erinnerungs-E-Mail'))
}

async function clickSave(wrapper: VueWrapper) {
  const save = wrapper.findAll('button').find((button) => button.text().includes('Speichern'))
  expect(save).toBeDefined()
  await save!.trigger('click')
  await flushPromises()
  await save!.trigger('click')
  await flushPromises()
}

beforeEach(() => {
  vi.mocked(updateEvent).mockReset()
})

describe('EditAttributes reminder toggle', () => {
  it('renders checked by default and stays out of the untouched save payload', async () => {
    const event = makeEvent({ id: 'e-1', name: 'Rückenfitness', dates: ['2026-12-05T18:00:00Z'] })
    vi.mocked(updateEvent).mockResolvedValue({ ...event })

    const wrapper = await mountEditAttributes(event)

    const reminder = findReminderCheckbox(wrapper)
    expect(reminder).toBeDefined()
    expect(reminder!.props('modelValue')).toBe(true)

    await clickSave(wrapper)

    expect(updateEvent).toHaveBeenCalledTimes(1)
    const payload = vi.mocked(updateEvent).mock.calls[0][1] as Record<string, unknown>
    expect(payload.id).toBe('e-1')
    expect(Object.keys(payload)).not.toContain('reminder_enabled')
  })

  it('sends reminder_enabled false when the checkbox is unchecked', async () => {
    const event = makeEvent({
      id: 'e-2',
      name: 'Aikido Herbstkurs',
      dates: ['2026-12-05T18:00:00Z']
    })
    vi.mocked(updateEvent).mockResolvedValue({ ...event })

    const wrapper = await mountEditAttributes(event)

    const reminder = findReminderCheckbox(wrapper)
    expect(reminder).toBeDefined()
    await reminder!.find('input[type="checkbox"]').setValue(false)

    await clickSave(wrapper)

    expect(updateEvent).toHaveBeenCalledTimes(1)
    const payload = vi.mocked(updateEvent).mock.calls[0][1] as Record<string, unknown>
    expect(payload.id).toBe('e-2')
    expect(payload).toEqual(expect.objectContaining({ reminder_enabled: false }))
  })

  it('defaults the checkbox to on when the event lacks reminder_enabled', async () => {
    const event = makeEvent({ id: 'e-3', name: 'Altes Event', dates: ['2026-12-05T18:00:00Z'] })
    delete (event as Partial<Event>).reminder_enabled

    const wrapper = await mountEditAttributes(event)

    const reminder = findReminderCheckbox(wrapper)
    expect(reminder).toBeDefined()
    expect(reminder!.props('modelValue')).toBe(true)
  })
})
