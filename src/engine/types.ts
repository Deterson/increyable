export type Action = 'extract' | 'shape' | 'sell' | 'cool'
export type Cell = Action | null
export type Track = Cell[]

export type UpgradeKey =
  | 'piste'
  | 'cell'
  | 'ext'
  | 'fac'
  | 'ven'
  | 'qual'
  | 'cool'
  | 'tempo'
  | 'edit'
  | 'accord'
  | 'fordism'
  | 'deleg'
  | 'agent'
  | 'sonde'
  | 'soin'
  | 'charte'
  | 'renon'

export type GiveKey = 'col' | 'heat' | 'pads' | 'rec' | 'num' | 'shop' | 'rep'

/** Clé achetable : une amélioration, ou l'enregistreur. */
export type BuyKey = UpgradeKey | 'rec'

export interface Agent {
  /** Efficacité réelle, de 1 au plancher. */
  e: number
  /** Vitesse de dérive propre à l'agent. */
  sp: number
  /** Trait fixe : écart entre l'efficacité annoncée et la vraie. */
  lie: number
  /** Secondes restantes pendant lesquelles la vraie efficacité est affichée. */
  kn: number
}

export interface Recording {
  /** Index de la piste enregistrée. */
  i: number
  /** Temps restants avant la fin ; null tant que le joueur n'a rien joué. */
  left: number | null
  c: Track
}

export interface Flags {
  /** Refroidir est débloquée. */
  cool: boolean
  /** Une piste a déjà été enregistrée. */
  looped: boolean
}

export interface GameState {
  /** Graine du joueur, tirée à sa première partie et gardée d'une partie à l'autre. */
  seed: number
  /** Nombre de parties terminées avant celle-ci. */
  replay: number
  /** État du générateur aléatoire, avancé par le moteur. */
  rng: number
  /** Secondes de jeu écoulées. */
  t: number
  step: number
  /** Temps écoulé dans le temps courant. */
  acc: number
  brut: number
  pieces: number
  cr: number
  total: number
  heat: number
  /** Secondes de surchauffe restantes. */
  jam: number
  /** Demande : multiplie le prix, baisse à chaque vente. */
  dem: number
  tracks: Track[]
  ups: Partial<Record<UpgradeKey, number>>
  /** Améliorations déjà proposées au joueur. */
  seen: Partial<Record<UpgradeKey, true>>
  act: 1 | 2 | 3
  agents: Agent[]
  att: number
  /** Autonomie choisie, de 0 à 100. */
  auto: number
  /** Gain de base copié par les agents. */
  bp: number
  /** Erreur courante sur les montants affichés, dans [-1, 1]. */
  nz: number
  nzT: number
  nzG: number
  gave: GiveKey[]
  loops: number
  /** Gains de la boucle en cours, sans les ventes à la main. */
  own: number
  hist: number[]
  rate: number
  flags: Flags
  rec: Recording | null
  /** Secondes pendant lesquelles les achats sont bloqués. */
  lock: number
  over: boolean
  jams: number
  hands: number
  /** Gains accumulés pendant le tick en cours. */
  inc: number
  /** Croissance propre de l'acte 3. */
  run: number
}

export type GameEvent =
  | { type: 'fire'; action: Action; out: number; mult: number; src: 'track' | 'hand'; track?: number }
  | { type: 'step' }
  | { type: 'jam' }
  | { type: 'unjam' }
  | { type: 'unlock'; action: Action }
  | { type: 'arm'; track: number }
  | { type: 'cancel' }
  | { type: 'recorded'; track: number }
  | { type: 'edit' }
  | { type: 'full' }
  | { type: 'noBase' }
  | { type: 'refused' }
  | { type: 'buy'; key: BuyKey }
  | { type: 'give'; key: GiveKey }
  | { type: 'check'; agent: number }
  | { type: 'fix'; agent: number; was: number }
  | { type: 'spread' }
  | { type: 'silence'; track: number }
  | { type: 'over' }

/** Retour d'une commande : si elle a eu lieu, et ce qu'elle a provoqué. */
export interface Result {
  ok: boolean
  events: GameEvent[]
}
