'use client';

import type { CSSProperties } from 'react';

import { Toaster as Sonner } from 'sonner';

import { useUiPreferences } from '@/shared/hooks';

type ToasterProperties = React.ComponentProps<typeof Sonner>;

export const Toaster = ({ ...properties }: ToasterProperties) => {
  const { preferences } = useUiPreferences();
  return (
    <Sonner
      className='toaster group'
      style={
        {
          '--normal-bg': 'var(--card)',
          '--normal-text': 'var(--card-foreground)',
          '--normal-border': 'var(--border)',
        } as CSSProperties
      }
      theme={preferences.theme === 'dark' ? 'dark' : 'light'}
      toastOptions={{
        classNames: {
          toast:
            '!w-full sm:!w-[550px] !flex !items-start !p-5 !rounded-none !border-4 !opacity-100 !max-w-none !shadow-[6px_6px_0px_0px_rgba(0,0,0,0.6)]',
          content: '!min-w-0 !flex-1 !w-full !block',
          title:
            '!text-xl !font-black !leading-tight !m-0 !uppercase !tracking-tight',
          description:
            '!text-base !font-bold !mt-2 !leading-tight !text-inherit',
          icon: '!mt-1 !mr-3 !shrink-0',
          actionButton:
            '!bg-primary !text-primary-foreground !border-2 !border-border !rounded-none !font-black !px-4 !py-2',
          cancelButton:
            '!bg-secondary !text-secondary-foreground !border-2 !border-border !rounded-none !font-black !px-4 !py-2',
        },
      }}
      {...properties}
    />
  );
};
