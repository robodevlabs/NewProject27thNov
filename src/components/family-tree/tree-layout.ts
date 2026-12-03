import type { Edge, Node } from '@xyflow/react';
import type { PublicPerson } from '@/types/genealogy';

export const TREE_NODE_WIDTH = 176;
export const TREE_NODE_HEIGHT = 248;
const COL_GAP = 76;
const V_GAP = 28;
const HEADER_Y = -62;

export interface FamilyNodeData extends Record<string, unknown> {
  member: PublicPerson;
  childCount: number;
  isExpanded: boolean;
  isSelected: boolean;
  isInAncestry: boolean;
  isMatched: boolean;
  isDimmed: boolean;
  isRoot: boolean;
  onToggleExpand: (id: string) => void;
  onOpenProfile: (id: string) => void;
}

export interface GenerationHeaderData extends Record<string, unknown> {
  generationNo: number;
}

export type AppTreeNode =
  | Node<FamilyNodeData, 'familyMember'>
  | Node<GenerationHeaderData, 'generationHeader'>;

interface SubtreeLayout {
  member: PublicPerson;
  children: SubtreeLayout[];
  height: number;
}

function getVisibleChildren(
  member: PublicPerson,
  rootId: string,
  childrenMap: Map<string, PublicPerson[]>,
  activeBranchFilter: number | 'all'
): PublicPerson[] {
  const children = childrenMap.get(member.id) ?? [];
  if (member.id === rootId && activeBranchFilter !== 'all') {
    return children.filter(
      (child) => (child.sibling_order ?? child.branch_index) === activeBranchFilter
    );
  }
  return children;
}

function measureSubtree(
  member: PublicPerson,
  rootId: string,
  childrenMap: Map<string, PublicPerson[]>,
  expandedIds: Set<string>,
  activeBranchFilter: number | 'all'
): SubtreeLayout {
  const visibleChildren = expandedIds.has(member.id)
    ? getVisibleChildren(member, rootId, childrenMap, activeBranchFilter)
    : [];

  if (visibleChildren.length === 0) {
    return {
      member,
      children: [],
      height: TREE_NODE_HEIGHT,
    };
  }

  const childLayouts = visibleChildren.map((child) =>
    measureSubtree(child, rootId, childrenMap, expandedIds, activeBranchFilter)
  );

  const childrenTotalHeight =
    childLayouts.reduce((sum, child) => sum + child.height, 0) +
    V_GAP * (childLayouts.length - 1);

  return {
    member,
    children: childLayouts,
    height: Math.max(TREE_NODE_HEIGHT, childrenTotalHeight),
  };
}

export interface TreeGraphResult {
  nodes: AppTreeNode[];
  edges: Edge[];
}

export function buildTreeGraph(params: {
  root: PublicPerson | null;
  childrenMap: Map<string, PublicPerson[]>;
  expandedIds: Set<string>;
  selectedId: string | null;
  ancestryIds: Set<string>;
  matchedIds: Set<string>;
  activeBranchFilter: number | 'all';
  activeGenFilter: number | 'all';
  onToggleExpand: (id: string) => void;
  onOpenProfile: (id: string) => void;
}): TreeGraphResult {
  const {
    root,
    childrenMap,
    expandedIds,
    selectedId,
    ancestryIds,
    matchedIds,
    activeBranchFilter,
    activeGenFilter,
    onToggleExpand,
    onOpenProfile,
  } = params;

  if (!root) {
    return { nodes: [], edges: [] };
  }

  const rootLayout = measureSubtree(
    root,
    root.id,
    childrenMap,
    expandedIds,
    activeBranchFilter
  );
  const memberNodes: Node<FamilyNodeData, 'familyMember'>[] = [];
  const edges: Edge[] = [];
  const columnXByGen = new Map<number, number>();
  const baseGen = root.generation_number;

  function placeNode(layout: SubtreeLayout, topY: number) {
    const { member, children, height } = layout;
    const x = (member.generation_number - baseGen) * (TREE_NODE_WIDTH + COL_GAP);
    const y = topY + (height - TREE_NODE_HEIGHT) / 2;

    if (!columnXByGen.has(member.generation_number)) {
      columnXByGen.set(member.generation_number, x);
    }

    const totalChildren = getVisibleChildren(
      member,
      root!.id,
      childrenMap,
      activeBranchFilter
    ).length;

    const isInAncestry = ancestryIds.has(member.id);
    const isMatched = matchedIds.has(member.id);
    const isDimmed =
      (activeGenFilter !== 'all' && member.generation_number !== activeGenFilter) ||
      (matchedIds.size > 0 && !isMatched && !isInAncestry && member.id !== selectedId);

    memberNodes.push({
      id: member.id,
      type: 'familyMember',
      position: { x, y },
      data: {
        member,
        childCount: totalChildren,
        isExpanded: expandedIds.has(member.id),
        isSelected: selectedId === member.id,
        isInAncestry,
        isMatched,
        isDimmed,
        isRoot: member.id === root!.id,
        onToggleExpand,
        onOpenProfile,
      },
    });

    if (children.length > 0) {
      const childrenTotalHeight =
        children.reduce((sum, child) => sum + child.height, 0) +
        V_GAP * (children.length - 1);
      let cursorY = topY + (height - childrenTotalHeight) / 2;

      for (const child of children) {
        const isHighlightedEdge =
          ancestryIds.has(member.id) && ancestryIds.has(child.member.id);

        edges.push({
          id: `${member.id}->${child.member.id}`,
          source: member.id,
          target: child.member.id,
          type: 'smoothstep',
          animated: false,
          style: {
            stroke: isHighlightedEdge ? '#B28B50' : '#D2C9B8',
            strokeWidth: isHighlightedEdge ? 2.2 : 1.35,
          },
        });

        placeNode(child, cursorY);
        cursorY += child.height + V_GAP;
      }
    }
  }

  placeNode(rootLayout, 0);

  const headerNodes: Node<GenerationHeaderData, 'generationHeader'>[] = Array.from(
    columnXByGen.entries()
  )
    .sort((a, b) => a[0] - b[0])
    .map(([gen, x]) => ({
      id: `gen-header-${gen}`,
      type: 'generationHeader',
      position: { x, y: HEADER_Y },
      selectable: false,
      draggable: false,
      focusable: false,
      data: { generationNo: gen },
    }));

  return {
    nodes: [...headerNodes, ...memberNodes],
    edges,
  };
}
