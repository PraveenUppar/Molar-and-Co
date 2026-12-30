// Everything about the clinic lives here. The website and the WhatsApp assistant
// both read this file, so a changed fee or timing is right in both places.

export const clinic = {
  name: 'Molar & Co',
  phone: '+91 63600 82757',
  /** The WhatsApp number patients message: country code first, digits only */
  whatsapp: '916360082757',
  address: 'First floor, 48, 11th Main Road, Jayanagar, Bengaluru 560011',
  landmark: 'A short walk from Jayanagar metro station',
  map: 'https://www.google.com/maps/search/?api=1&query=11th+Main+Road+Jayanagar+Bengaluru',
  parking: 'Free parking in the basement',
  facilities: 'Lift to our floor, digital X-ray, steam steriliser, drinking water, separate washroom',
  payment: 'UPI, cards and cash',
}

/** Opening times in minutes after midnight. Weekdays: 0 is Sunday. */
export const hours = { open: 10 * 60, close: 19 * 60, lunch: [13 * 60 + 30, 14 * 60 + 30], slot: 30, closedDays: [0], label: 'Monday to Saturday, 10 am to 7 pm. Lunch 1:30 to 2:30 pm. Closed on Sunday.' }

export type DentistId = 'ananya' | 'rohan' | 'meera'
export const dentists: { id: DentistId; name: string; role: string; about: string; degree: string; speaks: string; days: number[]; main: TreatmentId }[] = [
  { id: 'ananya', name: 'Dr. Ananya Hegde', role: 'General dentist, root canals', degree: 'BDS, MDS', speaks: 'Kannada, English, Hindi', days: [1, 2, 3, 4, 5, 6], about: 'Sees most first visits, children included.', main: 'checkup' },
  { id: 'rohan', name: 'Dr. Rohan Shenoy', role: 'Implants and tooth removal', degree: 'BDS, MDS', speaks: 'Kannada, English, Konkani', days: [2, 4, 6], about: 'Handles wisdom teeth and missing teeth.', main: 'implant' },
  { id: 'meera', name: 'Dr. Meera Nayak', role: 'Braces and aligners', degree: 'BDS, MDS', speaks: 'Kannada, English, Hindi', days: [1, 3, 5], about: 'Straightens teeth for teenagers and adults.', main: 'braces' },
]

export type TreatmentId = 'checkup' | 'cleaning' | 'filling' | 'rootcanal' | 'wisdom' | 'braces' | 'implant' | 'whitening'
/** `by` lists who does it, first choice first. Fees are in rupees. */
export const treatments: { id: TreatmentId; name: string; from: number; unit?: string; visits: string; what: string; by: DentistId[] }[] = [
  { id: 'checkup', name: 'Check-up', from: 300, visits: '1 visit, 20 minutes', what: 'We look at every tooth, X-ray only if we need to, and tell you what can wait.', by: ['ananya', 'rohan', 'meera'] },
  { id: 'cleaning', name: 'Cleaning', from: 800, visits: '1 visit, 30 minutes', what: 'Takes off the hard deposits that brushing leaves, and the tea stains too.', by: ['ananya'] },
  { id: 'filling', name: 'Filling', from: 1000, unit: 'a tooth', visits: '1 visit, 30 minutes', what: 'The decayed part comes out and a tooth-coloured filling goes in.', by: ['ananya'] },
  { id: 'rootcanal', name: 'Root canal', from: 4500, unit: 'a tooth', visits: '2 visits', what: 'The nerve is cleaned out and the tooth is sealed, under local anaesthetic. A cap is charged separately.', by: ['ananya'] },
  { id: 'wisdom', name: 'Wisdom tooth removal', from: 3500, unit: 'a tooth', visits: '1 visit, 45 minutes', what: 'Out it comes, under local anaesthetic. Keep the next day free.', by: ['rohan'] },
  { id: 'braces', name: 'Braces', from: 28000, visits: '12 to 18 months', what: 'Metal, ceramic or clear aligners, paid for in monthly parts.', by: ['meera'] },
  { id: 'implant', name: 'Implant', from: 25000, unit: 'a tooth', visits: '3 visits over 3 months', what: 'A titanium root with a new tooth on top, where one is missing.', by: ['rohan'] },
  { id: 'whitening', name: 'Whitening', from: 6000, visits: '1 visit, 1 hour', what: 'Takes natural teeth a few shades lighter. Caps and fillings stay as they are.', by: ['ananya'] },
]
export const treatment = (id: string) => treatments.find((t) => t.id === id)
export const dentist = (id: string) => dentists.find((d) => d.id === id)
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
export const fee = (t: (typeof treatments)[number]) => `${rupees(t.from)}${t.unit ? ' ' + t.unit : ''}`

export const faqs = [
  { q: 'Do I need an appointment?', a: 'It helps, because your slot is kept for you. Walk-ins are seen between appointments.' },
  { q: 'Is the first visit charged?', a: `A check-up is ${rupees(300)}. It is taken off the bill if you start treatment the same week.` },
  { q: 'Do you see children?', a: 'Yes, from their first tooth.' },
  { q: 'Can I change my appointment?', a: 'Yes, message us on WhatsApp. There is no charge.' },
]

export const makers = [
  { name: 'Praveen', phone: '+91 63600 82757' },
  { name: 'Abhay', phone: '+91 93530 15721' },
]
export const makersEmail = 'praveenupparworks@gmail.com'

/** Never rename a status without changing the database rows too. */
export type Status = 'requested' | 'confirmed' | 'declined' | 'cancelled'
export type Appointment = {
  id: number; chat: string | null; name: string; phone: string; treatment: TreatmentId; dentist: DentistId
  date: string; time: string; note: string; status: Status; source: 'website' | 'assistant'; rating: number | null; comment: string | null; created_at: number
}
