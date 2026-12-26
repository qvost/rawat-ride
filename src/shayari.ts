// Keep one verse ready. Only an active ride frame can start it, never a fetch callback.
export class Shayari<Clip> {
  private remaining: number
  private unused: string[] = []
  private previous?: string
  private next?: {url: string; clip?: Clip}

  constructor(
    private readonly urls: readonly string[],
    private readonly load: (url: string) => Promise<Clip>,
    private readonly random = Math.random,
  ) {
    this.remaining = this.interval()
  }

  private interval() {
    return 60 + this.random() * 60
  }

  advance(seconds: number, canSpeak: boolean): Clip | undefined {
    this.remaining -= seconds
    if (this.remaining > 5 || !this.urls.length) return
    if (!this.next) {
      if (!this.unused.length) this.unused = [...this.urls]
      const choices = this.unused.filter(url => url !== this.previous)
      const url = choices[Math.floor(this.random() * choices.length)] ?? this.unused[0]
      this.unused.splice(this.unused.indexOf(url), 1)
      const next: {url: string; clip?: Clip} = {url}
      this.next = next
      void this.load(url).then(clip => { next.clip = clip }, () => {
        this.next = undefined
        this.remaining = 10
      })
    }
    if (this.remaining > 0 || !canSpeak || this.next.clip === undefined) return
    const {url, clip} = this.next
    this.previous = url
    this.next = undefined
    this.remaining = this.interval()
    return clip
  }
}
