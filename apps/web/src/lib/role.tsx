'use client';
import { createContext, useContext } from 'react';

/** 'coach' or 'athlete', from profiles.is_coach; null while loading. */
export type Role = 'coach' | 'athlete' | null;
export const RoleContext = createContext<Role>(null);
export const useRole = () => useContext(RoleContext);
