<script setup lang="ts">
import {
  cancelBooking,
  exportEventBookings,
  exportEventParticipantList,
  exportSepaXml,
  markEventBookingAsPayed
} from '@/api'
import { useNotifyStore } from '@/stores/notify'
import { LifecycleStatus, PaymentMethod, type Event, type EventSubscriber } from '@/types'
import { formatPrice } from '@/utils'
import {
  mdiBankTransfer,
  mdiCash,
  mdiCheck,
  mdiClose,
  mdiDelete,
  mdiFilePdfBox,
  mdiMicrosoftExcel
} from '@mdi/js'
import { computed, ref } from 'vue'

const props = defineProps<{
  status: LifecycleStatus
  events: Event[]
}>()

const emit = defineEmits<{
  refresh: []
}>()

const notify = useNotifyStore()

function getHeaders(event: Event) {
  const base: { title: string; key: string; sortable?: boolean }[] = [
    { title: '', key: 'enrolled' },
    { title: 'Name', key: 'first_name' },
    { title: 'Email', key: 'email' },
    { title: 'Mgl.', key: 'member' }
  ]
  if (event.payment_method === PaymentMethod.SepaDirectDebit) {
    base.push({ title: 'SEPA exportiert', key: 'sepa_exported_at' })
  } else {
    base.push({ title: 'Zahlung bestätigt', key: 'payment_confirmed_at' })
  }
  base.push({ title: '', key: 'actions', sortable: false })
  return base
}
const cancelBookingDialog = ref(false)
const cancelBookingId = ref<string>()
const cancelBookingLoading = ref(false)

const filteredEvents = computed(() => props.events.filter((e) => e.status == props.status))

function titleText() {
  switch (props.status) {
    case LifecycleStatus.Draft:
      return 'Entwurf - Unsichtbar'
    case LifecycleStatus.Review:
      return 'Überprüfung - Beta'
    case LifecycleStatus.Published:
      return 'Sichtbar'
    case LifecycleStatus.Running:
      return 'Laufend - Unsichtbar'
    case LifecycleStatus.Finished:
      return 'Fertiggestellt - Unsichtbar'
    case LifecycleStatus.Closed:
      return 'Abgeschlossen - Unsichtbar'
  }
  return '-'
}

function subscriberClasses(subscriber: EventSubscriber) {
  return subscriber.enrolled ? '' : 'grey--text'
}

function price(event: Event, member: boolean) {
  return formatPrice(member ? event.price_member : event.price_non_member)
}

function freeBookings(event: Event, enrolled: boolean) {
  return Math.max(
    (enrolled ? event.max_subscribers : event.max_waiting_list) -
      (event.subscribers || []).filter((s) => s.enrolled == enrolled).length,
    0
  )
}

function finacialResult(event: Event) {
  if (event.cost_per_date != undefined) {
    let date_count = 0
    if (event.custom_date != undefined) {
      date_count = 1
    } else {
      date_count = event.dates.length
    }
    const event_cost = date_count * Number(event.cost_per_date)

    const income = (event.subscribers || [])
      .filter((s) => s.enrolled)
      .map((s) => Number(s.member ? event.price_member : event.price_non_member))
      .reduce((sum, curr) => sum + curr, 0)

    return -event_cost + income
  }
  return undefined
}

async function markPayed(subscriber: EventSubscriber) {
  try {
    await markEventBookingAsPayed(String(subscriber.id))
  } catch (error) {
    if (error !== null) {
      console.error(error)
      notify.showError('Als Bezahlt markieren is fehlgeschlagen. Details siehe Console')
    }
  }
  refresh()
}

function showMarkPayed(event: Event, subscriber: EventSubscriber) {
  if (event.payment_method === PaymentMethod.SepaDirectDebit) {
    return !subscriber.sepa_exported_at
  }
  return !subscriber.payment_confirmed_at
}

function displayCancelBookingDialog(subscriber: EventSubscriber) {
  cancelBookingId.value = String(subscriber.id)
  cancelBookingLoading.value = false
  cancelBookingDialog.value = true
}

async function confirmCancelBooking() {
  if (cancelBookingId.value === undefined) {
    notify.showError('Es ist keine Buchung korrekt ausgewählt.')
    return
  }

  cancelBookingLoading.value = true
  try {
    await cancelBooking(cancelBookingId.value)
  } catch (error) {
    if (error !== null) {
      console.error(error)
      notify.showError('Die Stornierung is fehlgeschlagen. Details siehe Console')
    }
  }
  cancelBookingDialog.value = false
  cancelBookingLoading.value = false
  refresh()
}

function refresh() {
  emit('refresh')
}

async function downloadParticipantList(event: Event) {
  try {
    await exportEventParticipantList(event)
  } catch (error) {
    if (error !== null) {
      console.error(error)
      notify.showError('Download der Teilnehmerliste fehlgeschlagen. Details sie Console')
    }
  }
}

async function downloadBookings(event: Event) {
  try {
    await exportEventBookings(event)
  } catch (error) {
    if (error !== null) {
      console.error(error)
      notify.showError('Download der Buchungen fehlgeschlagen. Details sie Console')
    }
  }
}

async function exportSepa(event: Event) {
  try {
    await exportSepaXml(event)
  } catch (error) {
    if (error !== null) {
      console.error(error)
      notify.showError('SEPA-XML Export fehlgeschlagen. Details siehe Console')
    }
  }
}
</script>

<template>
  <v-row v-if="filteredEvents.length > 0">
    <v-col cols="12" class="d-flex text-h6 pb-0">
      <EventListItem :status="status" :text="titleText()" />
    </v-col>
    <v-col cols="12" v-for="(event, index) of filteredEvents" :key="index">
      <v-data-table-virtual
        density="compact"
        :headers="getHeaders(event)"
        :items="event.subscribers ?? []"
        item-key="id"
        class="elevation-1"
        :item-class="subscriberClasses"
      >
        <template v-slot:top>
          <div class="d-flex align-center justify-space-between">
            <div class="d-flex align-center">
              <h3 class="px-2 py-1">{{ event.name }}</h3>
              <div>
                {{ freeBookings(event, true) }} freie Plätze /
                {{ freeBookings(event, false) }} freie Wartelistplätze
              </div>
            </div>
            <div class="d-flex align-center">
              <div
                v-if="finacialResult(event) != undefined"
                :class="['subtitle-2', finacialResult(event)! < 0 ? 'text-red' : 'text-green']"
              >
                {{ formatPrice(finacialResult(event)!.toString()) }}
              </div>
              <div v-else class="subtitle-2 text-grey">Preis pro Einheit fehlt</div>
              <v-tooltip left>
                <template v-slot:activator="{ props }">
                  <v-btn icon variant="text" @click="downloadParticipantList(event)" v-bind="props">
                    <v-icon color="error">{{ mdiFilePdfBox }}</v-icon>
                  </v-btn>
                </template>
                <span>Teilnehmerliste herunterladen</span>
              </v-tooltip>
              <v-tooltip left>
                <template v-slot:activator="{ props }">
                  <v-btn icon variant="text" @click="downloadBookings(event)" v-bind="props">
                    <v-icon color="success">{{ mdiMicrosoftExcel }}</v-icon>
                  </v-btn>
                </template>
                <span>Buchungsliste herunterladen</span>
              </v-tooltip>
              <v-tooltip left>
                <template v-slot:activator="{ props }">
                  <v-btn
                    v-if="event.payment_method === PaymentMethod.SepaDirectDebit"
                    icon
                    variant="text"
                    @click="exportSepa(event)"
                    v-bind="props"
                  >
                    <v-icon color="blue-darken-2">{{ mdiBankTransfer }}</v-icon>
                  </v-btn>
                </template>
                <span>SEPA-XML exportieren</span>
              </v-tooltip>
            </div>
          </div>
          <v-divider class="mb-1"></v-divider>
          <v-dialog v-model="cancelBookingDialog" max-width="400px">
            <v-card>
              <v-card-title class="text-h5">Buchung stornieren</v-card-title>
              <v-card-text> Soll die Buchung wirklich storniert werden? </v-card-text>
              <v-card-actions>
                <v-spacer></v-spacer>
                <v-btn color="red" variant="text" @click="cancelBookingDialog = false"
                  >Abbrechen</v-btn
                >
                <v-btn
                  color="primary"
                  variant="text"
                  @click="confirmCancelBooking"
                  :loading="cancelBookingLoading"
                >
                  Stornieren
                </v-btn>
              </v-card-actions>
            </v-card>
          </v-dialog>
        </template>
        <template v-slot:no-data>Bisher noch keine Buchungen</template>
        <template v-slot:item="{ item }">
          <tr :class="{ 'comment-row': item.comment }">
            <td>
              <v-tooltip bottom>
                <template v-slot:activator="{ props }">
                  <div class="d-flex align-center" v-bind="props">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16pt" height="21.333">
                      <path
                        d="M15.625 10a5.625 5.625 0 11-11.25 0 5.625 5.625 0 0111.25 0z"
                        :fill="item.enrolled ? 'green' : 'red'"
                      />
                    </svg>
                  </div>
                </template>
                <span>{{ item.enrolled ? 'Gebucht' : 'Warteliste' }}</span>
              </v-tooltip>
            </td>
            <td>{{ `${item.first_name} ${item.last_name}` }}</td>
            <td>{{ item.email }}</td>
            <td>
              <v-icon v-if="item.member">{{ mdiCheck }}</v-icon>
            </td>
            <template v-if="event.payment_method === PaymentMethod.SepaDirectDebit">
              <td>
                <v-icon v-if="item.sepa_exported_at" color="green">{{ mdiCheck }}</v-icon>
              </td>
            </template>
            <template v-else>
              <td>
                <v-tooltip bottom>
                  <template v-slot:activator="{ props }">
                    <div class="d-flex align-center text-no-wrap" v-bind="props">
                      <v-icon :color="item.payment_confirmed_at ? 'green' : 'red'">{{
                        item.payment_confirmed_at ? mdiCheck : mdiClose
                      }}</v-icon>
                      <div>{{ item.payment_id }}</div>
                    </div>
                  </template>
                  <span>{{ price(event, item.member) }}</span>
                </v-tooltip>
              </td>
            </template>
            <td>
              <div class="d-flex align-center justify-end">
                <template v-if="showMarkPayed(event, item)">
                  <v-tooltip bottom>
                    <template v-slot:activator="{ props }">
                      <v-icon size="xs" class="mr-2" @click="markPayed(item)" v-bind="props">{{
                        mdiCash
                      }}</v-icon>
                    </template>
                    <span>Als Bezahlt markieren</span>
                  </v-tooltip>
                </template>
                <v-tooltip bottom>
                  <template v-slot:activator="{ props }">
                    <v-icon size="xs" @click="displayCancelBookingDialog(item)" v-bind="props">{{
                      mdiDelete
                    }}</v-icon>
                  </template>
                  <span>Buchung stornieren</span>
                </v-tooltip>
              </div>
            </td>
          </tr>
          <tr v-if="item.comment">
            <td :colspan="getHeaders(event).length" class="text-caption text-pre-wrap">
              {{ item.comment }}
            </td>
          </tr>
        </template>
      </v-data-table-virtual>
    </v-col>
  </v-row>
</template>

<style scoped>
tr.comment-row > td {
  border-bottom: none !important;
}
</style>
