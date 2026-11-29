/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';

import Link from 'next/link';

import { DeleteAccountButton } from '@/features/account-deletion';
import {
  ActiveSessions,
  ChangePasswordForm,
  NotificationPreferences,
} from '@/features/account-settings';
import { TwoFactorSettings } from '@/features/two-factor';
import { getCurrentUser } from '@/shared/api/go/session';
import { AuthPageLayout } from '@/shared/ui/AuthPageLayout';

export const metadata: Metadata = {
  title: 'Настройки аккаунта | Наши Сериалы',
  robots: { index: false },
};

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthPageLayout title='Настройки аккаунта'>
        <p className='mb-6 text-lg font-bold'>
          Войдите, чтобы открыть настройки аккаунта.
        </p>
        <Link
          className='block w-full border-4 border-black bg-lime-500 p-4 text-center text-xl font-black uppercase shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]'
          href='/'
        >
          На главную
        </Link>
      </AuthPageLayout>
    );
  }

  return (
    <main className='brutal-font min-h-screen bg-blue-500 p-4'>
      <div className='mx-auto flex max-w-2xl flex-col gap-6'>
        <Link
          className='inline-flex w-fit items-center gap-2 border-2 border-black bg-white px-4 py-2 font-black text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-100'
          href='/'
        >
          ← Ко всем сериалам
        </Link>

        <h1 className='text-4xl font-black tracking-tighter text-black uppercase'>
          Аккаунт · {user.displayName ?? user.email}
        </h1>

        <ChangePasswordForm />
        <TwoFactorSettings />
        <ActiveSessions />
        <NotificationPreferences />
        <details className='border-4 border-black bg-white p-5 text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'>
          <summary className='cursor-pointer font-black uppercase'>
            Данные и управление аккаунтом
          </summary>
          <div className='mt-5 grid gap-6'>
            <section>
              <h2 className='font-black'>Копия ваших данных</h2>
              <p className='mt-1 text-sm text-gray-500'>
                Сериалы, оценки и история просмотров в удобном формате.
              </p>
              <div className='mt-3 flex gap-3'>
                <a
                  download
                  className='border-2 border-black bg-lime-300 px-4 py-2 font-black'
                  href='/api/v1/export/data?format=json'
                >
                  Скачать JSON
                </a>
                <a
                  download
                  className='border-2 border-black bg-cyan-300 px-4 py-2 font-black'
                  href='/api/v1/export/data?format=csv'
                >
                  Скачать CSV
                </a>
              </div>
            </section>
            <DeleteAccountButton />
          </div>
        </details>
      </div>
    </main>
  );
}
