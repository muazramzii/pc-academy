import { fundamentals, processor } from './basics';
import { graphics, powerCooling } from './graphics-power';
import { memory, storage } from './memory-storage';
import { assembly, troubleshooting } from './practice';

export type { Course, DiagramId, Lesson, Quiz } from './types';
export const courses = [fundamentals, processor, memory, storage, graphics, powerCooling, assembly, troubleshooting];
export const lessons = courses.flatMap((c) => c.lessons);
export const getLesson = (id: string) => lessons.find((l) => l.id === id);
export const courseOf = (id: string) => courses.find((c) => c.lessons.some((l) => l.id === id));
