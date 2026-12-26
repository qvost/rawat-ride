export const clips = {
  'test-ride': 'Sir, hello sir!', start: 'Check it out!', pickup: 'Pickup ta babal!', boost: 'Overtake garchhu',
  taxi: 'Agadi taxi!', brake: 'Brake lagdaina', condition: 'Bike ko haalat!', hold: 'Samatera basa!',
  para: 'Ke ho para, oi!', near: 'Oho, oho, oho!', oi: 'Oi, oi, oi!', hit: 'Ke bhayo feri?',
  surprise: 'Aamama, oi!', shame: 'Beijjat hera!', impossible: 'Hunna yaar!', why: 'Kina namilnu?',
  'kakra-original': 'Kakra khoi?', delivery: 'Milyo, milyo!', caught: 'Aba bhete!', almost: 'Thorai baki chha!',
  finally: 'Finally puge!', finish: 'Rawat Pharmacy', love: 'Maya chha, gang!', bye: 'Bye, tata gang!',
  push: 'Pelnu parchha yaar!', somehow: 'Jaso taso hane!', neutral: 'Neutral ma pugdaina!', speed: 'Katro daudako!',
  wait: 'Pakh na, pakh!', ears: 'Kaan chha ki yesko?', turn: 'Ghumauna lako ho!', sorry: 'Sorry yaar!',
} as const
export type VoiceId = keyof typeof clips
export const boards = [
  {name: 'Test ride', ids: ['test-ride','start','pickup','boost','taxi','brake','condition','hold']},
  {name: 'Reactions', ids: ['para','near','oi','hit','surprise','shame','impossible','why']},
  {name: 'Gang', ids: ['kakra-original','delivery','caught','almost','finally','finish','love','bye']},
  {name: 'Race', ids: ['push','somehow','neutral','speed','wait','ears','turn','sorry']},
] satisfies {name: string, ids: VoiceId[]}[]

// The first choice introduces each situation. Other lines fit the same action.
export const reactions = {
  start: ['test-ride', 'start'],
  taxi: ['taxi', 'wait', 'oi', 'brake'],
  near: ['near', 'para', 'oi', 'surprise', 'somehow', 'sorry'],
  clear: ['somehow', 'surprise', 'near', 'delivery'],
  flip: ['turn', 'hold', 'surprise', 'why', 'somehow'],
  packed: ['delivery', 'why', 'start'],
  ready: ['push', 'hold', 'start'],
  boost: ['pickup', 'boost', 'speed', 'hold', 'push'],
  kakra: ['kakra-original', 'pickup', 'hold', 'surprise', 'speed', 'boost'],
  neutral: ['neutral', 'push', 'hold', 'speed'],
  maya: ['love', 'hold', 'delivery'],
  express: ['speed', 'boost', 'pickup', 'push'],
  smash: ['caught', 'ears', 'para', 'sorry', 'oi'],
  save: ['surprise', 'somehow', 'near', 'sorry'],
  hit: ['hit', 'sorry', 'para', 'shame', 'brake', 'ears'],
  lastHeart: ['brake', 'condition', 'impossible', 'hit', 'shame'],
  delivery: ['finish', 'delivery', 'somehow', 'finally'],
  almost: ['almost', 'push', 'delivery'],
  miss: ['impossible', 'shame', 'why', 'wait', 'neutral'],
  win: ['finally', 'love', 'finish', 'delivery'],
  timeout: ['neutral', 'impossible', 'shame', 'bye'],
  end: ['bye', 'condition', 'sorry', 'love', 'shame'],
} satisfies Record<string, [VoiceId, VoiceId, ...VoiceId[]]>
export type Reaction = keyof typeof reactions

export class Dialogue {
  private used = new Map<Reaction, VoiceId[]>()
  private recent: VoiceId[] = []

  pick(cue: Reaction): VoiceId {
    const pool: VoiceId[] = reactions[cue]
    const used = this.used.get(cue)
    const choices = pool.filter(id => id !== this.recent.at(-1))
    const unused = choices.filter(id => !used?.includes(id))
    const candidates = unused.length ? unused : choices.filter(id => choices.length === 1 || id !== used?.at(-1))
    const fresh = candidates.filter(id => !this.recent.includes(id))
    if (!used && fresh.includes(pool[0])) return pool[0]
    // If the whole group played recently, take the oldest eligible line.
    return fresh.length ? pickLine(fresh) : this.recent.find(id => candidates.includes(id))!
  }

  // Only rotate once a clip starts. A cancelled fetch should not spend a line.
  heard(id: VoiceId, cue?: Reaction) {
    this.recent = [...this.recent.filter(previous => previous !== id), id].slice(-5)
    if (!cue) return
    const used = this.used.get(cue) ?? []
    this.used.set(cue, used.includes(id) ? [id] : [...used, id])
  }
}

export function pickLine(ids: readonly VoiceId[], last?: VoiceId): VoiceId {
  const pool = ids.length > 1 ? ids.filter(id => id !== last) : ids
  return pool[Math.floor(Math.random() * pool.length)]
}
