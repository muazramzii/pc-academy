import { fundamentals, processor } from './basics';
import { assemblyExtra, basicsExtra, firmware, planning, troubleExtra } from './foundations';
import { graphics, powerCooling } from './graphics-power';
import { memory, storage } from './memory-storage';
import { assembly, troubleshooting } from './practice';
import type { Course, Lesson } from './types';

export { OBJECTIVES, paths, type LearningPath, type PathId } from './paths';
export type { Course, DiagramId, Lesson, Quiz } from './types';
const more = (c: Course, extra: Lesson[]): Course => ({ ...c, lessons: [...c.lessons, ...extra] });
export const courses = [more(fundamentals, basicsExtra), processor, memory, storage, graphics, powerCooling, more(assembly, assemblyExtra), firmware, planning, more(troubleshooting, troubleExtra)];
export const lessons = courses.flatMap((c) => c.lessons);
export const getLesson = (id: string) => lessons.find((l) => l.id === id);
export const courseOf = (id: string) => courses.find((c) => c.lessons.some((l) => l.id === id));
