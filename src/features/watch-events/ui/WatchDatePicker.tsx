'use client';

import { ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import { useState } from 'react';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function WatchDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const date = value ? new Date(value) : new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const today = dateKey(new Date());
  const [selected = '', time = '20:00'] = value.split('T');
  const offset = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const chooseDay = (key: string) => onChange(`${key}T${time}`);
  return (
    <div className='border-2 border-black bg-white p-3 text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]'>
      <div className='mb-3 flex items-center justify-between gap-2'>
        <button
          aria-label='Предыдущий месяц'
          className='border-2 border-black bg-cyan-300 p-1'
          type='button'
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live='polite' className='font-black uppercase'>
          {month.toLocaleDateString('ru-RU', {
            month: 'long',
            year: 'numeric',
          })}
        </span>
        <button
          aria-label='Следующий месяц'
          className='border-2 border-black bg-cyan-300 p-1'
          type='button'
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className='mb-3 flex flex-wrap gap-2'>
        {[
          ['Сегодня', 0],
          ['Завтра', 1],
          ['Через неделю', 7],
        ].map(([label, offset]) => (
          <button
            key={label}
            className='border-2 border-black px-2 py-1 text-xs font-black hover:bg-lime-300'
            type='button'
            onClick={() => {
              const date = new Date();
              date.setDate(date.getDate() + Number(offset));
              setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
              chooseDay(dateKey(date));
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className='grid grid-cols-7 gap-1'>
        {['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'].map((day) => (
          <span
            key={day}
            className='py-1 text-center text-xs font-black text-gray-500'
          >
            {day}
          </span>
        ))}
        {Array.from({ length: offset }, (_, index) => (
          <span key={`empty-${index}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const key = dateKey(
            new Date(month.getFullYear(), month.getMonth(), index + 1),
          );
          return (
            <button
              key={key}
              aria-current={key === today ? 'date' : undefined}
              aria-label={new Date(`${key}T12:00`).toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
              aria-pressed={selected === key}
              className={`h-9 border-2 font-black transition-colors disabled:opacity-25 ${selected === key ? 'border-black bg-lime-300 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : key === today ? 'border-black bg-cyan-100' : 'border-transparent hover:border-black hover:bg-yellow-100'}`}
              disabled={key < today}
              type='button'
              onClick={() => chooseDay(key)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <label className='mt-4 flex items-center justify-between gap-3 border-t-2 border-black pt-3 text-sm font-black'>
        <span className='flex items-center gap-2'>
          <Clock3 size={18} />
          Начало сеанса
        </span>
        <input
          aria-label='Время просмотра'
          className='border-2 border-black bg-white p-2 font-mono'
          type='time'
          value={time}
          onChange={(event) => {
            if (event.target.value)
              onChange(`${selected || today}T${event.target.value}`);
          }}
        />
      </label>
      <p className='mt-2 text-xs font-bold text-gray-500'>
        Время на вашем устройстве.{' '}
        {selected
          ? `Выбрано: ${new Date(value).toLocaleDateString('ru-RU')}`
          : 'Выберите день просмотра.'}
      </p>
    </div>
  );
}
