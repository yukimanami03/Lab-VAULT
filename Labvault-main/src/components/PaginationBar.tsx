import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { paginationBarStyles as s } from '../styles/PaginationBar.styles';

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  variant?: 'default' | 'danger';
}

export function PaginationBar({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'records',
  variant = 'default',
}: PaginationBarProps) {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const isDanger = variant === 'danger';

  const getVisiblePages = (): number[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
    return Array.from({ length: 5 }, (_, i) => start + i);
  };

  const visiblePages = getVisiblePages();

  return (
    <div className={s.container(isDanger)}>
      <p className={s.summary(isDanger)}>
        Showing <span className={s.summaryCount}>{startItem}–{endItem}</span> of{' '}
        <span className={s.summaryCount}>{totalItems}</span> {itemLabel}
      </p>

      <div className={s.controls}>
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className={s.navButton(isDanger)}
        >
          <ChevronLeft className={s.navIcon} />
          <span>Previous</span>
        </button>

        <div className={s.pageListDesktop}>
          {visiblePages.map((page) => {
            const active = page === safePage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                aria-current={active ? 'page' : undefined}
                className={s.pageButton(active, isDanger)}
              >
                {page}
              </button>
            );
          })}
        </div>

        <span className={s.pageIndicatorMobile(isDanger)}>
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className={s.navButton(isDanger)}
        >
          <span>Next</span>
          <ChevronRight className={s.navIcon} />
        </button>
      </div>
    </div>
  );
}
