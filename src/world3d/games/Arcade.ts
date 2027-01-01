import type { World } from '../World'
export class Arcade { now: string | null = null; constructor(public w: World) {} open(_?: string) {} close() {} update(_: number) {} }
