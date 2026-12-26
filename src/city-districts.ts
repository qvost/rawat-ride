// Each column holds a left and right frontage, in 24 m increments. Numbered
// plots are shop mixes from the original street. Keep vistas open before landmarks.
export const plots = [
  // Pharmacy and neighbourhood shops
  [1, 'pagoda'], [3, 2], ['grove', 6], ['wheels', 'grove'],
  ['stupa', 'market'], ['court', 7], [9, 3], [11, 'grove'],
  [2, 'market'], ['market', 1], [6, 9], ['grove', 'arcade'],
  [3, 'court'], ['arcade', 'tower'], [1, 'grove'], ['market', 2],
  [6, 7], [11, 9], ['grove', 'market'], ['court', 3],
  [7, 'arcade'], ['market', 'grove'], ['farm', 6], ['grove', 'terrace'],
  // Riverbank, cable bridge and fields
  ['farm', 'bank'], ['terrace', 'river'], ['grove', 'ghat'], ['terrace', 'river'],
  ['farm', 'bank'], ['abutment', 'anchor'], ['span', 'pylon'], ['pylon', 'span'],
  ['anchor', 'abutment'], ['bank', 'grove'], ['river', 'farm'], ['ghat', 'terrace'],
  ['river', 'market'], ['bank', 'farm'], ['ghat', 'pagoda'], ['river', 'grove'],
  ['bank', 'terrace'], ['river', 'farm'], ['ghat', 'terrace'], ['river', 'grove'],
  ['bank', 'farm'], ['grove', 7], ['terrace', 'market'], ['market', 'grove'],
  // Commercial chowk
  [6, 'market'], ['market', 'court'], ['glass', 'clock'], ['arcade', 2],
  [3, 'glass'], ['market', 9], [1, 'market'], ['glass', 'tower'],
  ['arcade', 11], [7, 'market'], ['grove', 'glass'], ['clock', 6],
  ['market', 'arcade'], [3, 'market'], [9, 2], ['glass', 'grove'],
  [1, 'arcade'], ['grove', 'market'], ['market', 'glass'], ['clock', 3],
  [2, 7], ['glass', 'arcade'], ['market', 1], ['grove', 'court'],
  // Palace square, woodcarvers and temple grounds
  ['arcade', 9], ['court', 'market'], ['grove', 'arcade'], ['court', 'grove'],
  ['pagoda', 'palace'], ['arcade', 'court'], ['palace', 3], ['grove', 'market'],
  ['court', 'wheels'], ['market', 'stupa'], ['arcade', 'grove'], ['palace', 'court'],
  [11, 'market'], ['grove', 'palace'], ['tower', 'arcade'], ['court', 'grove'],
  ['market', 'pagoda'], ['arcade', 'palace'], ['palace', 'court'], ['grove', 7],
  [9, 'arcade'], ['market', 6], [2, 'grove'], [3, 11],
] as const

export type Plot = typeof plots[number][number]
