import * as React from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { formatGenerationHeader, useLanguage } from '@/hooks/use-language';
import type { GenerationHeaderData } from './tree-layout';

export type GenerationHeaderNodeType = Node<GenerationHeaderData, 'generationHeader'>;

export const GenerationHeaderNode = React.memo(function GenerationHeaderNode({
  data,
}: NodeProps<GenerationHeaderNodeType>) {
  const { language } = useLanguage();

  return (
    <div className="pointer-events-none flex w-[176px] flex-col items-center select-none">
      <span className="rounded-full border border-brand-border bg-brand-surface px-3.5 py-1 text-xs font-semibold tracking-wide text-brand-primary shadow-2xs">
        {formatGenerationHeader(data.generationNo, language)}
      </span>
    </div>
  );
});
