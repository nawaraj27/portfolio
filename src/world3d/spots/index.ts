import type { PlaceId } from '../map'
import { Spot } from '../Spot'
import type { World } from '../World'
import { Camp, Forest, Lake, Pitch, Post, Village } from './nature'
import { Agents, Campus, DataLab, Study, Workshop } from './learn'
import { Road } from '../games/road'
import { CareerLab, Extractor, Mandap, ModelCampus, Podium, Press, Studio } from './work'
class Empty extends Spot { build() {} }
const MAKE: Partial<Record<PlaceId, new (w: World, id: PlaceId) => Spot>> = { top: Village, pitch: Pitch, forest: Forest, lake: Lake, contact: Post, end: Camp, about: Study, agents: Agents, skills: Workshop, experience: DataLab, education: Campus, road: Road, careerai: CareerLab, 'skill-analyzer': Podium, 'invoice-extractor': Extractor, studio: Studio, wedding: Mandap, press: Press, college: ModelCampus }
export const makeSpot = (w: World, id: PlaceId) => new (MAKE[id] ?? Empty)(w, id)
