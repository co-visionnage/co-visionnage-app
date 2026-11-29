'use client';

import { useEffect } from 'react';

import { useUiPreferences } from '@/shared/hooks';

export function ThemeApplier() {
  const { preferences } = useUiPreferences();

  useEffect(() => {
    document.documentElement.dataset.cursor = preferences.customCursorEnabled
      ? 'custom'
      : 'system';
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.classList.toggle(
      'dark',
      preferences.theme === 'dark',
    );
  }, [preferences.theme, preferences.customCursorEnabled]);

  return <></>;
}
