'use client';

import type { ComponentProps } from 'react';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/shared/lib/utils';

export function PasswordInput({
  className,
  ...properties
}: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className='relative'>
      <input
        {...properties}
        className={cn(className, 'w-full pr-16')}
        type={visible ? 'text' : 'password'}
      />
      <button
        aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        aria-pressed={visible}
        className='absolute top-1/2 right-2 -translate-y-1/2 border-2 border-black bg-lime-300 p-2 text-black transition-colors hover:bg-lime-400 focus-visible:outline-2 focus-visible:outline-offset-2'
        type='button'
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
}
