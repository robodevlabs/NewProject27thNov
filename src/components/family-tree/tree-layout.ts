import type { Edge, Node } from '@xyflow/react';
import {
  getDemoChildren,
  getDemoMemberById,
  ROOT_ANCESTOR_ID,
  type FamilyMember,
} from '@/data/demo-family';

export const TREE_NODE_WIDTH = 176;
export const TREE_NODE_HEIGHT = 248;
const COL_GAP = 76;
const V_GAP = 28;
const HEADER_Y = -62;

export interface FamilyNodeData extends Record<string, unknown> {
  member: FamilyMember;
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

export type AppTreeNode = Node<FamilyNodeData, 'familyMember'> | Node<GenerationHeaderData, 'generationHeader'>;

interface SubtreeLayout {
  member: FamilyMember;
  children: SubtreeLayout[];
  height: number;
}

function getVisibleChildren(
  member: FamilyMember,
  activeBranchFilter: number | 'all'
): FamilyMember[] {
  const children = getDemoChildren(member.id);
  if (member.id === ROOT_ANCESTOR_ID && activeBranchFilter !== 'all') {
    return children.filter((child) => child.branchIndex === activeBranchFilter);
  }
  return children;
}

function measureSubtree(
  member: FamilyMember,
  expandedIds: Set<string>,
  activeBranchFilter: number | 'all'
): SubtreeLayout {
  const visibleChildren = expandedIds.has(member.id)
    ? getVisibleChildren(member, activeBranchFilter)
    : [];

  if (visibleChildren.length === 0) {
    return {
      member,
      children: [],
      height: TREE_NODE_HEIGHT,
    };
  }

  const childLayouts = visibleChildren.map((child) =>
    measureSubtree(child, expandedIds, activeBranchFilter)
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

/**
 * Builds a left-to-right horizontal generation layout where each generation
 * occupies a dedicated column with a generation header above it.
 */
export function buildTreeGraph(params: {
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
    expandedIds,
    selectedId,
    ancestryIds,
    matchedIds,
    activeBranchFilter,
    activeGenFilter,
    onToggleExpand,
    onOpenProfile,
  } = params;

  const root = getDemoMemberById(ROOT_ANCESTOR_ID);
  if (!root) {
    return { nodes: [], edges: [] };
  }

  const rootLayout = measureSubtree(root, expandedIds, activeBranchFilter);
  const memberNodes: Node<FamilyNodeData, 'familyMember'>[] = [];
  const edges: Edge[] = [];
  const visibleGenerations = new Set<number>();

  function assignPositions(subtree: SubtreeLayout, topY: number, depth: number) {
    const { member, children, height } = subtree;
    const x = depth * (TREE_NODE_WIDTH + COL_GAP);
    const y = topY + height / 2 - TREE_NODE_HEIGHT / 2;

    visibleGenerations.add(member.generationNo);

    const rawChildren = getVisibleChildren(member, activeBranchFilter);
    const isRoot = member.id === ROOT_ANCESTOR_ID;
    const isDimmed =
      activeGenFilter !== 'all' && member.generationNo !== activeGenFilter;

    memberNodes.push({
      id: member.id,
      type: 'familyMember',
      position: { x, y },
      data: {
        member,
        childCount: rawChildren.length,
        isExpanded: expandedIds.has(member.id),
        isSelected: selectedId === member.id,
        isInAncestry: ancestryIds.has(member.id),
        isMatched: matchedIds.has(member.id),
        isDimmed,
        isRoot,
        onToggleExpand,
        onOpenProfile,
      },
      draggable: false,
      selectable: true,
    });

    if (children.length === 0) return;

    const childrenTotalHeight =
      children.reduce((sum, c) => sum + c.height, 0) + V_GAP * (children.length - 1);
    let childTopY = topY + (height - childrenTotalHeight) / 2;

    for (const child of children) {
      const childInAncestry =
        ancestryIds.has(member.id) && ancestryIds.has(child.member.id);

      edges.push({
        id: `${member.id}->${child.member.id}`,
        source: member.id,
        target: child.member.id,
        type: 'smoothstep',
        style: {
          stroke: childInAncestry ? '#B28B50' : '#D5CEC0',
          strokeWidth: childInAncestry ? 2.2 : 1.5,
        },
      });

      assignPositions(child, childTopY, depth + 1);
      childTopY += child.height + V_GAP;
    }
  }

  assignPositions(rootLayout, 0, 0);

  const headerNodes: Node<GenerationHeaderData, 'generationHeader'>[] = Array.from(
    visibleGenerations
  )
    .sort((a, b) => a - b)
    .map((genNo) => ({
      id: `gen-header-${genNo}`,
      type: 'generationHeader',
      position: {
        x: (genNo - root.generationNo) * (TREE_NODE_WIDTH + COL_GAP),
        y: HEADER_Y,
      },
      data: { generationNo: genNo },
      draggable: false,
      selectable: false,
      focusable: false,
    }));

  return {
    nodes: [...headerNodes, ...memberNodes],
    edges,
  };
}
