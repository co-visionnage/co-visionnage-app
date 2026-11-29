'use client';

import { useCallback } from 'react';

import { playAppSound } from '@/shared/lib/appSound';
import { useUiPreferences } from './useUiPreferences';

export const useAppSounds = () => {
  const { preferences } = useUiPreferences();
  const enabled = preferences.soundsEnabled;
  const playClick = useCallback(() => {
    if (enabled) playAppSound('click');
  }, [enabled]);
  const playSuccess = useCallback(() => {
    if (enabled) playAppSound('success');
  }, [enabled]);
  const playDelete = useCallback(() => {
    if (enabled) playAppSound('delete');
  }, [enabled]);
  return { playClick, playSuccess, playDelete };
};
