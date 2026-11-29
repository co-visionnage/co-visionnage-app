import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SeriesHeader } from './index';

const { login, verify } = vi.hoisted(() => ({
  login: vi.fn(),
  verify: vi.fn(),
}));
vi.mock('@/shared/api/go/client', () => ({
  createClient: () => ({ auth: { login, verifyTwoFactor: verify } }),
}));
vi.mock('@/features/push-notifications', () => ({
  PushNotificationToggle: () => {},
}));
vi.mock('@/features/two-factor', () => ({ TwoFactorSettings: () => {} }));
vi.mock('@/shared/hooks', () => ({
  useAppSounds: () => ({ playClick: vi.fn() }),
  useUiPreferences: () => ({ preferences: { theme: 'brutal' } }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  login.mockResolvedValue({
    requiresTwoFactor: true,
    challengeToken: 'challenge',
  });
  verify.mockRejectedValue(new Error('Неверный код'));
});

async function openChallenge() {
  render(<SeriesHeader />);
  fireEvent.click(screen.getByRole('button', { name: 'ВХОД' }));
  fireEvent.change(screen.getByPlaceholderText('email@example.com'), {
    target: { value: 'viewer@example.com' },
  });
  fireEvent.change(screen.getByPlaceholderText('Пароль'), {
    target: { value: 'Password1!' },
  });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getAllByRole('button', { name: /^Войти$/ })[1]);
  return await screen.findByPlaceholderText('Код из приложения или резервный');
}

describe('authentication', () => {
  it('reveals and conceals the password without losing its value', () => {
    render(<SeriesHeader />);
    fireEvent.click(screen.getByRole('button', { name: 'ВХОД' }));
    const password = screen.getByPlaceholderText('Пароль');
    fireEvent.change(password, { target: { value: 'Password1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Показать пароль' }));
    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue('Password1!');
    fireEvent.click(screen.getByRole('button', { name: 'Скрыть пароль' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('submits only a complete code automatically and allows a corrected code after failure', async () => {
    const code = await openChallenge();
    fireEvent.change(code, { target: { value: '12345' } });
    expect(verify).not.toHaveBeenCalled();
    fireEvent.change(code, { target: { value: '123456' } });
    await screen.findByText('Неверный код');
    expect(verify).toHaveBeenCalledExactlyOnceWith('challenge', '123456');
    fireEvent.change(code, { target: { value: '654321' } });
    await waitFor(() => expect(verify).toHaveBeenCalledTimes(2));
  });

  it('accepts a pasted backup code without a confirmation click', async () => {
    const code = await openChallenge();
    fireEvent.change(code, { target: { value: 'abcde-fghjk' } });
    await waitFor(() =>
      expect(verify).toHaveBeenCalledExactlyOnceWith(
        'challenge',
        'abcde-fghjk',
      ),
    );
  });
});
