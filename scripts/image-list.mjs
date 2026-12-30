// Every picture on the site and the largest width the page shows it at.
export const images = [
  ...['checkup', 'cleaning', 'filling', 'rootcanal', 'wisdom', 'braces', 'implant', 'whitening'].map((id) => ({ name: `object-${id}`, w: 900 })),
  ...['ananya', 'rohan', 'meera'].map((id) => ({ name: `person-${id}`, w: 1300 })),
  { name: 'space-reception', w: 1920 },
  { name: 'space-room', w: 1500 },
]
