import * as React from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import { cn } from '@/lib/utils/cn';
import type { GenerationHeaderData } from './tree-layout';

export type GenerationHeaderNodeType = Node<GenerationHeaderData, 'generationHeader'>;

export const GenerationHeaderNode = React.memo(function GenerationHeaderNode({
  data,
}: NodeProps<GenerationHeaderNodeType>) {
  const { language } = useLanguage();
  const compact = data.compact ?? false;

  return (
    <div
      className={cn(
        'pointer-events-none flex flex-col items-center select-none',
        compact ? 'w-[128px]' : 'w-[176px]'
      )}
    >
      <span
        className={cn(
          'rounded-full border border-brand-border bg-brand-surface font-semibold tracking-wide text-brand-primary shadow-2xs',
          compact ? 'px-2.5 py-0.5 text-[10px]' : 'px-3.5 py-1 text-xs'
        )}
      >
        {formatGenerationHeader(data.generationNo, language)}
      </span>
    </div>
  );
});
