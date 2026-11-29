'use client';

import {
  Clapperboard,
  Clock,
  Crown,
  Film,
  Flame,
  LockKeyhole,
  Orbit,
  Popcorn,
  Rocket,
  Trophy,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { createClient } from '@/shared/api/go/client';
import { useAppSounds } from '@/shared/hooks';
import { FamilyAchievements } from '@/shared/types';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/lib';

const BADGES = {
  'first-watch': { Icon: Clapperboard, color: 'bg-cyan-300' },
  'watched-10': { Icon: Popcorn, color: 'bg-yellow-300' },
  'watched-25': { Icon: Film, color: 'bg-pink-300' },
  'watched-50': { Icon: Crown, color: 'bg-purple-300' },
  'hours-10': { Icon: Clock, color: 'bg-cyan-300' },
  'hours-50': { Icon: Rocket, color: 'bg-orange-300' },
  'hours-100': { Icon: Orbit, color: 'bg-purple-300' },
  'streak-4-weeks': { Icon: Zap, color: 'bg-lime-300' },
  'streak-12-weeks': { Icon: Flame, color: 'bg-orange-300' },
};

function AchievementBadge({ id, unlocked }: { id: string; unlocked: boolean }) {
  const { Icon, color } = BADGES[id as keyof typeof BADGES] ?? {
    Icon: Trophy,
    color: 'bg-yellow-300',
  };
  return (
    <div
      className={`relative flex h-16 w-16 shrink-0 -rotate-6 items-center justify-center border-4 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] ${unlocked ? color : 'bg-gray-200'}`}
    >
      <Icon aria-hidden className='h-9 w-9 text-black' strokeWidth={2.5} />
      {!unlocked && (
        <LockKeyhole
          aria-label='Пока закрыто'
          className='absolute -right-2 -bottom-2 h-6 w-6 border-2 border-black bg-white p-0.5'
        />
      )}
    </div>
  );
}

interface AchievementsDialogProperties {
  familyId: string;
}

export const AchievementsDialog = ({
  familyId,
}: AchievementsDialogProperties) => {
  const client = useMemo(() => createClient(), []);
  const { playClick } = useAppSounds();
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<FamilyAchievements>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { achievements } = await client.getFamilyAchievements(familyId);
      setData(achievements);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Не удалось загрузить данные',
      );
    } finally {
      setIsLoading(false);
    }
  }, [client, familyId]);

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches data from the server when it is needed, not derived from render state
      void load();
    }
  }, [isOpen, load]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          className='border-4 border-black bg-white px-4 py-3 font-black text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
          onClick={() => playClick()}
        >
          <Trophy className='mr-2 h-4 w-4' />
          АЧИВКИ
        </Button>
      </DialogTrigger>
      <DialogContent className='max-w-lg border-4 border-black bg-yellow-300 [&>button]:top-4 [&>button]:right-4 [&>button]:rounded-none [&>button]:border-2 [&>button]:border-black [&>button]:bg-white [&>button]:opacity-100 [&>button]:hover:bg-red-500'>
        <DialogHeader>
          <DialogTitle className='brutal-font text-2xl font-black text-black uppercase'>
            Достижения
          </DialogTitle>
        </DialogHeader>

        {error ? (
          <div className='grid gap-3'>
            <p
              className='border-2 border-red-600 bg-white p-3 font-bold text-red-700'
              role='alert'
            >
              {error}
            </p>
            <Button onClick={() => void load()}>Попробовать снова</Button>
          </div>
        ) : isLoading || !data ? (
          <p className='font-black'>Считаем...</p>
        ) : (
          <div className='grid gap-4'>
            {data.currentStreakWeeks > 0 ? (
              <div className='flex items-center gap-3 border-4 border-black bg-orange-300 p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'>
                <Flame className='h-8 w-8 shrink-0' />
                <p className='font-black text-black'>
                  Серия из {data.currentStreakWeeks}{' '}
                  {data.currentStreakWeeks === 1 ? 'недели' : 'недель'} подряд с
                  активностью!
                </p>
              </div>
            ) : undefined}

            <div className='grid max-h-96 gap-2 overflow-y-auto'>
              {data.achievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className={`flex items-center gap-4 border-2 border-black p-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${
                    achievement.unlocked ? 'bg-lime-300' : 'bg-white opacity-70'
                  }`}
                >
                  <AchievementBadge
                    id={achievement.id}
                    unlocked={achievement.unlocked}
                  />
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center justify-between gap-2'>
                      <p className='font-black text-black'>
                        {achievement.title}
                      </p>
                      <span className='text-xs font-bold text-gray-600'>
                        {Math.min(achievement.progress, achievement.target)}/
                        {achievement.target}
                      </span>
                    </div>
                    <p className='text-xs font-bold text-gray-600'>
                      {achievement.description}
                    </p>
                    <div
                      aria-label={achievement.title}
                      aria-valuemax={achievement.target}
                      aria-valuemin={0}
                      aria-valuenow={Math.min(
                        achievement.progress,
                        achievement.target,
                      )}
                      className='mt-3 h-2 overflow-hidden border border-black bg-white'
                      role='progressbar'
                    >
                      <div
                        className='h-full bg-purple-500'
                        style={{
                          width: `${Math.min(100, (achievement.progress / achievement.target) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
