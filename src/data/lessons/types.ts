import type { L } from '@/sim/types';

export type DiagramId =
  | 'io-flow' | 'bus' | 'power-tree' | 'cycle' | 'sockets' | 'chipset' | 'regulator' | 'igpu-path' | 'memory-ladder' | 'ddr' | 'capacity' | 'channels' | 'timing' | 'platter'
  | 'storage-speed' | 'm2' | 'boot-flow' | 'interfaces' | 'pcie' | 'vram' | 'outputs' | 'connectors' | 'psu-load' | 'thermal-stack' | 'aio-loop' | 'airflow' | 'throttle' | 'assembly' | 'triage' | 'board-map';

export interface QuizOption { text: L; why: L }
export interface Quiz { q: L; options: QuizOption[]; answer: number }
export interface Lesson {
  id: string;
  title: L;
  intro: L;
  points: { h: L; b: L }[];
  /** 3D demonstration: part, how far it starts taken apart, and whether the outer layer is transparent. */
  model: { part: string; explode: number; see?: boolean };
  diagram: DiagramId;
  exercise: L;
  href: string;
  quiz: Quiz[];
}
export interface Course { id: string; title: L; about: L; lessons: Lesson[] }

type T = readonly [string, string];
type Q = readonly [q: T, answer: number, ...options: (readonly [text: T, why: T])[]];
const l = ([en, ms]: T): L => ({ en, ms });
export const lesson = (id: string, title: T, intro: T, points: (readonly [T, T])[], model: readonly [string, number, boolean?], diagram: DiagramId, exercise: T, href: string, quiz: Q[]): Lesson => ({
  id, title: l(title), intro: l(intro), points: points.map(([h, b]) => ({ h: l(h), b: l(b) })), model: { part: model[0], explode: model[1], see: model[2] }, diagram, exercise: l(exercise), href,
  quiz: quiz.map(([q, answer, ...options]) => ({ q: l(q), answer, options: options.map(([text, why]) => ({ text: l(text), why: l(why) })) })),
});
export const course = (id: string, title: T, about: T, lessons: Lesson[]): Course => ({ id, title: l(title), about: l(about), lessons });
