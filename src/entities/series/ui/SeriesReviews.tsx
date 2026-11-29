import type { Series } from '@/shared/types';

export function SeriesReviews({ series }: { series: Series }) {
  const reviews =
    series.reviews ??
    (series.comment
      ? [
          {
            userId: 'self',
            authorName: 'Ваш отзыв',
            comment: series.comment,
            rating: series.rating,
          },
        ]
      : []);
  if (reviews.length === 0) return;
  return (
    <div className='grid gap-3'>
      {reviews.map((review) => (
        <div
          key={review.userId}
          className='border-border bg-muted text-foreground rounded-lg border p-3'
        >
          <p className='mb-1 text-sm font-semibold'>
            {review.authorName}
            {review.rating ? ` · ★ ${review.rating}/5` : ''}
          </p>
          {review.comment ? (
            <p className='text-sm leading-relaxed wrap-break-word whitespace-pre-wrap'>
              {review.comment}
            </p>
          ) : undefined}
        </div>
      ))}
    </div>
  );
}
