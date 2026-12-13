import type { Topic } from "./types";
import { bst, fourier, fsm, logic, rc, sampling } from "./foundations";
import { antenna, battery, headphones, remote } from "./electrical";
import { drain, printer3d, smoke } from "./general";
import { hall, millikan, photoelectric, youngslit } from "./lab";
import { lti, numbers, opamp, sorting, thevenin } from "./core";
import { feedback, geomoptics, semis } from "./domains";
import { laplace, mosfet, pnjunction, rlc, tline } from "./batch1";
import { hash, modulation, motor, noise, pid } from "./batch2";
import { charger, franckhertz, gps, pendulum, touch } from "./batch3";
import { cpu, dp, filters, graphs, memory } from "./batch4";
import { cmos, fiber, firstorder, led, stability } from "./batch5";
import { errors, fridge, michelson, microwave, radar } from "./batch6";
import { camera, elevator, engine, pump, wifi } from "./batch7";
import { digitalcontrol, mic, polarization, rfid, statespace } from "./batch8";
import { finfet, interferometry, laser, modulators, photodetector } from "./batch9";
import { cavendish, compton, nanodevices, rutherford, sternGerlach, thomson } from "./batch10";

export { PLANNED } from "./planned";

/**
 * The order here is the suggested learning path: it alternates between the two
 * goals (foundations ↔ "how it works") and always puts a foundation before the
 * systems that lean on it.
 */
export const TOPICS: Topic[] = [
  rc,
  logic,
  drain,
  fourier,
  battery,
  sampling,
  smoke,
  fsm,
  remote,
  bst,
  antenna,
  headphones,
  printer3d,
  thevenin,
  opamp,
  lti,
  numbers,
  sorting,
  feedback,
  geomoptics,
  semis,
  pnjunction,
  mosfet,
  rlc,
  tline,
  laplace,
  filters,
  graphs,
  dp,
  cpu,
  memory,
  firstorder,
  stability,
  cmos,
  led,
  fiber,
  fridge,
  radar,
  microwave,
  errors,
  michelson,
  elevator,
  engine,
  pump,
  wifi,
  camera,
  rfid,
  mic,
  statespace,
  digitalcontrol,
  polarization,
  laser,
  interferometry,
  photodetector,
  modulators,
  finfet,
  nanodevices,
  thomson,
  cavendish,
  rutherford,
  sternGerlach,
  compton,
  modulation,
  noise,
  hash,
  pid,
  motor,
  charger,
  touch,
  gps,
  youngslit,
  photoelectric,
  millikan,
  hall,
  pendulum,
  franckhertz,
];

const byId = new Map(TOPICS.map((t) => [t.id, t]));
export const topicById = (id: string | undefined): Topic | undefined => (id ? byId.get(id) : undefined);

/** Topics that list `id` as a prerequisite — "where this foundation is used". */
export const usedBy = (id: string): Topic[] => TOPICS.filter((t) => t.prereqs.includes(id));
