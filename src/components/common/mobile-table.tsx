'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface MobileTableProps {
  data: Array<Record<string, React.ReactNode>>;
  columns: Array<{
    key: string;
    label: string;
    mobileLabel?: string;
    className?: string;
  }>;
  className?: string;
  onRowClick?: (row: Record<string, React.ReactNode>, index: number) => void;
}

/**
 * 모바일 친화적인 테이블 컴포넌트
 * 데스크탑에서는 일반 테이블로, 모바일에서는 카드 형태로 표시
 */
export function MobileTable({ data, columns, className, onRowClick }: MobileTableProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        데이터가 없습니다
      </div>
    );
  }

  return (
    <>
      {/* 데스크탑: 일반 테이블 */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'h-12 px-4 text-left align-middle font-medium text-muted-foreground',
                    column.className
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={cn(
                  'border-b transition-colors hover:bg-muted/50',
                  onRowClick && 'cursor-pointer'
                )}
                onClick={() => onRowClick?.(row, rowIndex)}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn('h-12 px-4 align-middle', column.className)}
                  >
                    {row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 모바일: 카드 형태 */}
      <div className="md:hidden space-y-3">
        {data.map((row, rowIndex) => (
          <Card
            key={rowIndex}
            className={cn(
              'transition-shadow hover:shadow-md',
              onRowClick && 'cursor-pointer'
            )}
            onClick={() => onRowClick?.(row, rowIndex)}
          >
            <CardContent className="p-4 space-y-3">
              {columns.map((column) => (
                <div key={column.key} className="flex flex-col gap-1">
                  <div className="text-xs font-medium text-muted-foreground">
                    {column.mobileLabel || column.label}
                  </div>
                  <div className={cn('text-sm', column.className)}>
                    {row[column.key]}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

