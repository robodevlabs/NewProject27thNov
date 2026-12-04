import * as React from 'react';
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  type Edge,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { FamilyMemberNode } from './FamilyMemberNode';
import { GenerationHeaderNode } from './GenerationHeaderNode';
import {
  getTreeNodeDimensions,
  type AppTreeNode,
} from './tree-layout';

const NODE_TYPES = {
  familyMember: FamilyMemberNode,
  generationHeader: GenerationHeaderNode,
};

interface DesktopFlowCanvasProps {
  nodes: AppTreeNode[];
  edges: Edge[];
  focusNodeId: string | null;
  focusTrigger: number;
  fitTrigger: number;
  compact?: boolean;
  onReturnToRoot: () => void;
}

export function DesktopFlowCanvas({
  nodes,
  edges,
  focusNodeId,
  focusTrigger,
  fitTrigger,
  compact = false,
  onReturnToRoot,
}: DesktopFlowCanvasProps) {
  const { t } = useLanguage();
  const [rfInstance, setRfInstance] = React.useState<ReactFlowInstance<
    AppTreeNode,
    Edge
  > | null>(null);

  const nodesRef = React.useRef(nodes);
  nodesRef.current = nodes;

  const edgesRef = React.useRef(edges);
  edgesRef.current = edges;

  React.useEffect(() => {
    if (!rfInstance) return;
    const timer = window.setTimeout(() => {
      rfInstance.fitView({
        padding: compact ? 0.12 : 0.2,
        duration: 350,
        maxZoom: compact ? 1.0 : 0.95,
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [rfInstance, fitTrigger, compact]);

  React.useEffect(() => {
    if (!rfInstance || !focusNodeId) return;

    const timer = window.setTimeout(() => {
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;
      const target = currentNodes.find((n) => n.id === focusNodeId);
      if (!target) return;

      const childIds = currentEdges
        .filter((e) => e.source === focusNodeId)
        .map((e) => e.target)
        .filter((id) => currentNodes.some((n) => n.id === id));

      if (childIds.length > 0) {
        rfInstance.fitView({
          nodes: [{ id: focusNodeId }, ...childIds.map((id) => ({ id }))],
          padding: compact ? 0.16 : 0.28,
          duration: 420,
          maxZoom: compact ? 0.98 : 0.92,
          minZoom: compact ? 0.25 : 0.35,
        });
      } else {
        const { width, height } = getTreeNodeDimensions(compact);
        rfInstance.setCenter(
          target.position.x + width / 2,
          target.position.y + height / 2,
          { zoom: compact ? 0.95 : 0.9, duration: 400 }
        );
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [rfInstance, focusNodeId, focusTrigger, compact]);

  return (
    <div className="relative h-full w-full bg-brand-bg">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onInit={setRfInstance}
        fitView
        fitViewOptions={{ padding: compact ? 0.12 : 0.2, maxZoom: compact ? 1.0 : 0.95 }}
        minZoom={compact ? 0.15 : 0.2}
        maxZoom={1.5}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        panOnDrag
        zoomOnScroll
        zoomOnDoubleClick={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="#D8D0C2"
        />
      </ReactFlow>

      {/* Bottom-left Viewport Controls */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1 rounded-lg border border-brand-border bg-brand-surface/95 p-1 shadow-xs backdrop-blur-xs sm:bottom-4 sm:left-4">
        <button
          type="button"
          onClick={() => rfInstance?.zoomOut({ duration: 200 })}
          aria-label={t.tree.zoomOut}
          title={t.tree.zoomOut}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-brand-primary hover:bg-brand-bg sm:h-8 sm:w-8"
        >
          <ZoomOut className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => rfInstance?.zoomIn({ duration: 200 })}
          aria-label={t.tree.zoomIn}
          title={t.tree.zoomIn}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-brand-primary hover:bg-brand-bg sm:h-8 sm:w-8"
        >
          <ZoomIn className="h-5 w-5 sm:h-4 sm:w-4" aria-hidden="true" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-brand-border" aria-hidden="true" />
        <button
          type="button"
          onClick={() =>
            rfInstance?.fitView({
              padding: compact ? 0.12 : 0.2,
              duration: 350,
              maxZoom: compact ? 1.0 : 0.95,
            })
          }
          aria-label={t.tree.fitToScreen}
          title={t.tree.fitToScreen}
          className="inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-brand-primary hover:bg-brand-bg sm:h-8 sm:px-2.5 sm:text-xs"
        >
          <Maximize2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{t.tree.fitToScreen}</span>
        </button>
        <button
          type="button"
          onClick={onReturnToRoot}
          aria-label={t.tree.returnToRoot}
          title={t.tree.returnToRoot}
          className="inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-brand-muted hover:bg-brand-bg hover:text-brand-primary sm:h-8 sm:px-2.5 sm:text-xs"
        >
          <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">{t.tree.returnToRoot}</span>
        </button>
      </div>

      {/* Subtle Bottom-center Interaction Hint */}
      <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border border-brand-border bg-brand-surface/90 px-3.5 py-1 text-[11px] text-brand-muted xl:block">
        {t.tree.desktopHint}
      </div>
    </div>
  );
}
