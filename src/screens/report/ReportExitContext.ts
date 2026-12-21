import { createContext } from 'react';

export type ReportExitRequest = (leave: () => void) => void;

export const ReportExitContext = createContext<((request: ReportExitRequest) => () => void) | null>(null);
