import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WatchDatePicker } from './WatchDatePicker';

describe('watch date picker', () => {
  it('uses local calendar dates, supports leap days and preserves the chosen time', () => {
    const onChange = vi.fn();
    render(<WatchDatePicker value='2028-02-28T21:30' onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '29 февраля 2028 г.' }));
    expect(onChange).toHaveBeenLastCalledWith('2028-02-29T21:30');
    fireEvent.click(screen.getByRole('button', { name: 'Следующий месяц' }));
    fireEvent.click(screen.getByRole('button', { name: '1 марта 2028 г.' }));
    expect(onChange).toHaveBeenLastCalledWith('2028-03-01T21:30');
  });

  it('updates time without changing the selected day', () => {
    const onChange = vi.fn();
    render(<WatchDatePicker value='2028-12-31T20:00' onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Время просмотра'), {
      target: { value: '23:45' },
    });
    expect(onChange).toHaveBeenLastCalledWith('2028-12-31T23:45');
  });
});
