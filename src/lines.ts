export const clips = {
  'test-ride': 'Sir, hello sir!', start: 'Check it out!', pickup: 'Pickup ta babal!', boost: 'Overtake garchhu',
  taxi: 'Agadi taxi!', brake: 'Brake lagdaina', condition: 'Bike ko haalat!', hold: 'Samatera basa!',
  para: 'Ke ho para, oi!', near: 'Oho, oho, oho!', oi: 'Oi, oi, oi!', hit: 'Ke bhayo feri?',
  surprise: 'Aamama, oi!', shame: 'Beijjat hera!', impossible: 'Hunna yaar!', why: 'Kina namilnu?',
  'kakra-original': 'Kakra khoi?', delivery: 'Milyo, milyo!', caught: 'Aba bhete!', almost: 'Thorai baki chha!',
  finally: 'Finally puge!', finish: 'Rawat Pharmacy', love: 'Maya chha, gang!', bye: 'Bye, tata gang!',
} as const
export type VoiceId = keyof typeof clips
export const boards = [
  {name: 'Test ride', ids: ['test-ride','start','pickup','boost','taxi','brake','condition','hold']},
  {name: 'Reactions', ids: ['para','near','oi','hit','surprise','shame','impossible','why']},
  {name: 'Gang', ids: ['kakra-original','delivery','caught','almost','finally','finish','love','bye']},
] satisfies {name: string, ids: VoiceId[]}[]

export function pickLine(ids: readonly VoiceId[], last?: VoiceId): VoiceId {
  const pool = ids.length > 1 ? ids.filter(id => id !== last) : ids
  return pool[Math.floor(Math.random() * pool.length)]
}
