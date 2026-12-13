import type { Category, Stage, Track } from "./types";

/**
 * The learning stages, per domain. Stage 1 reviews the basics, stage 2 builds
 * directly on them, stage 3 combines several ideas. Covers ready topics and the
 * roadmap alike, so a planned topic already has its place when it is written.
 * Within a stage, the order here is the suggested order.
 */
export const CURRICULUM: Record<Category, Record<Stage, string[]>> = {
  circuits: {
    1: ["thevenin", "rc"],
    2: ["opamp", "rlc"],
    3: ["tline"],
  },
  signals: {
    1: ["fourier", "lti"],
    2: ["sampling", "laplace", "modulation"],
    3: ["filters", "noise"],
  },
  digital: {
    1: ["numbers", "logic"],
    2: ["fsm", "memory"],
    3: ["cpu"],
  },
  cs: {
    1: ["sorting", "hash"],
    2: ["bst", "graphs"],
    3: ["dp"],
  },
  general: {
    1: ["drain", "pump"],
    2: ["smoke", "fridge", "elevator"],
    3: ["printer3d", "engine"],
  },
  electrical: {
    1: ["battery", "led", "motor"],
    2: ["remote", "headphones", "mic", "touch", "charger"],
    3: ["antenna", "wifi", "gps", "radar", "rfid", "camera", "microwave"],
  },
  control: {
    1: ["feedback", "firstorder"],
    2: ["pid", "stability"],
    3: ["statespace", "digitalcontrol"],
  },
  optics: {
    1: ["geomoptics", "polarization"],
    2: ["fiber", "laser", "interferometry"],
    3: ["photodetector", "modulators"],
  },
  devices: {
    1: ["semis", "pnjunction"],
    2: ["mosfet", "cmos"],
    3: ["finfet", "nanodevices"],
  },
  physics: {
    1: ["errors", "pendulum", "youngslit"],
    2: ["photoelectric", "millikan", "hall", "thomson", "cavendish"],
    3: ["franckhertz", "rutherford", "sternGerlach", "michelson", "compton"],
  },
};

export const TRACK_CATEGORIES: [Track, Category[]][] = [
  ["foundations", ["circuits", "signals", "digital", "cs", "control", "optics", "devices"]],
  ["systems", ["general", "electrical"]],
  ["lab", ["physics"]],
];

const STAGE_OF = new Map<string, Stage>();
const ORDER_OF = new Map<string, number>();
let n = 0;
for (const cat of Object.values(CURRICULUM)) {
  for (const st of [1, 2, 3] as Stage[]) {
    for (const id of cat[st]) {
      STAGE_OF.set(id, st);
      ORDER_OF.set(id, n++);
    }
  }
}

export const stageOf = (id: string): Stage => STAGE_OF.get(id) ?? 2;
/** Position inside its domain's path (used to break ties between topics of the same stage). */
export const orderOf = (id: string): number => ORDER_OF.get(id) ?? 999;

const CATS = Object.keys(CURRICULUM) as Category[];

/**
 * Global suggested order: all of stage 1 before stage 2, and inside a stage the
 * domains take turns, so the path moves through every field at the same depth.
 */
export function pathRank(id: string, category: Category): number {
  const st = stageOf(id);
  const pos = CURRICULUM[category]?.[st]?.indexOf(id) ?? 9;
  return st * 1000 + Math.max(0, pos) * 10 + CATS.indexOf(category);
}
