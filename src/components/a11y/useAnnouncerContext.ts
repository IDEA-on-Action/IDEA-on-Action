import { createContext } from 'react';
import type { AnnouncerContextType } from './announcer.types';

export const AnnouncerContext = createContext<AnnouncerContextType | null>(null);
