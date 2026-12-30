import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { RippleEdge, RippleNode } from '../../types/project';

interface RippleMapCanvasProps {
  nodes: RippleNode[];
  edges: RippleEdge[];
}

interface LayoutNode extends RippleNode {
  x: number;
  y: number;
}

const GROUP_COLUMNS: Record<RippleNode['group'], number> = {
  trigger: 0,
  design: 1,
  engineering: 1,
  integration: 1,
  timeline: 2,
};

const GROUP_LABELS: Record<RippleNode['group'], string> = {
  trigger: 'Source trigger',
  design: 'Design impact',
  engineering: 'Engineering',
  integration: 'Integration',
  timeline: 'Timeline',
};

export default function RippleMapCanvas({ nodes, edges }: RippleMapCanvasProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(nodes[0]?.id ?? null);

  const layoutNodes = useMemo<LayoutNode[]>(() => {
    const columns: RippleNode[][] = [[], [], []];
    for (const node of nodes) {
      const col = GROUP_COLUMNS[node.group] ?? 1;
      columns[col].push(node);
    }

    const colX = [115, 410, 705];
    const height = 340;
    const result: LayoutNode[] = [];

    columns.forEach((colNodes, colIdx) => {
      const step = height / (colNodes.length + 1);
      colNodes.forEach((node, i) => {
        result.push({
          ...node,
          x: colX[colIdx],
          y: Math.round(step * (i + 1)),
        });
      });
    });

    return result;
  }, [nodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, LayoutNode>();
    for (const n of layoutNodes) map.set(n.id, n);
    return map;
  }, [layoutNodes]);

  const impactedSet = useMemo(() => {
    if (!selectedId) return new Set<string>();
    const visited = new Set<string>([selectedId]);
    const queue = [selectedId];
    while (queue.length) {
      const curr = queue.shift()!;
      for (const edge of edges) {
        if (edge.from === curr && !visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    return visited;
  }, [selectedId, edges]);

  const selectedNode = selectedId ? nodeMap.get(selectedId) : undefined;

  const severityStroke = (sev: RippleNode['severity']) => {
    if (sev === 'high') return 'var(--status-missing)';
    if (sev === 'medium') return 'var(--status-unclear)';
    return 'var(--status-confirmed)';
  };

  const nodeHalfW = 92;
  const nodeW = 184;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#111111] border border-[#E4E4DF] dark:border-[#242424] overflow-x-auto">
        <svg
          viewBox="0 0 820 340"
          className="w-full min-w-[660px] h-[340px] block"
          role="img"
          aria-label="Interactive ripple dependency map"
        >
          {/* Subtle architectural grid lines */}
          {[115, 410, 705].map((cx) => (
            <line
              key={cx}
              x1={cx}
              y1={28}
              x2={cx}
              y2={316}
              stroke="var(--border-subtle)"
              strokeDasharray="3 5"
              strokeWidth="1"
            />
          ))}

          {/* Column titles */}
          <text
            x="115"
            y="22"
            textAnchor="middle"
            fill="var(--ink-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            TRIGGERS
          </text>
          <text
            x="410"
            y="22"
            textAnchor="middle"
            fill="var(--ink-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            DOWNSTREAM WORK
          </text>
          <text
            x="705"
            y="22"
            textAnchor="middle"
            fill="var(--ink-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            DELIVERY IMPACT
          </text>

          {/* Animated connecting edges */}
          {edges.map((edge, idx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const active =
              selectedId !== null && impactedSet.has(from.id) && impactedSet.has(to.id);
            const midX = (from.x + to.x) / 2;
            const d = `M ${from.x + nodeHalfW} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - nodeHalfW} ${to.y}`;

            return (
              <g key={`${edge.from}-${edge.to}`}>
                <motion.path
                  d={d}
                  fill="none"
                  stroke={active ? severityStroke(from.severity) : 'var(--border-strong)'}
                  strokeWidth={active ? 2.1 : 1.25}
                  initial={prefersReducedMotion ? { pathLength: 1, opacity: active ? 0.95 : 0.6 } : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: active ? 0.95 : 0.6 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          pathLength: { duration: 0.6, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] },
                          opacity: { duration: 0.25 },
                        }
                  }
                />
              </g>
            );
          })}

          {/* Interactive nodes with ripple rings */}
          {layoutNodes.map((node, idx) => {
            const isSelected = node.id === selectedId;
            const isImpacted = impactedSet.has(node.id);
            const ringColor = severityStroke(node.severity);

            return (
              <motion.g
                key={node.id}
                initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: isImpacted || !selectedId ? 1 : 0.48, scale: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.3, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }
                }
                className="cursor-pointer"
                onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                role="button"
                tabIndex={0}
                aria-label={`${node.label}, ${node.severity} severity`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId((prev) => (prev === node.id ? null : node.id));
                  }
                }}
              >
                {isSelected && (
                  <rect
                    x={node.x - nodeHalfW - 6}
                    y={node.y - 29}
                    width={nodeW + 12}
                    height={58}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={1.25}
                    className="ripple-pulse"
                  />
                )}
                <rect
                  x={node.x - nodeHalfW}
                  y={node.y - 23}
                  width={nodeW}
                  height={46}
                  fill="var(--bg-surface)"
                  stroke={isSelected ? ringColor : isImpacted ? 'var(--ink-primary)' : 'var(--border-strong)'}
                  strokeWidth={isSelected ? 1.8 : 1.1}
                />
                <circle cx={node.x - nodeHalfW + 15} cy={node.y} r={3.2} fill={ringColor} />
                <text
                  x={node.x - nodeHalfW + 27}
                  y={node.y + 4}
                  fill="var(--ink-primary)"
                  fontSize="11.5"
                  fontWeight={isSelected ? 600 : 500}
                  fontFamily="var(--font-sans)"
                >
                  {node.label.length > 22 ? `${node.label.slice(0, 21)}…` : node.label}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      {selectedNode ? (
        <motion.div
          key={selectedNode.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="bg-[#F3F3EF] dark:bg-[#171717] border border-[#E4E4DF] dark:border-[#242424] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6E6E68] dark:text-[#767671]">
              {GROUP_LABELS[selectedNode.group]} · {selectedNode.severity} impact
            </p>
            <p className="mt-1 text-[14px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
              {selectedNode.label}
            </p>
            <p className="mt-1 text-[13px] text-[#52524D] dark:text-[#A1A19C]">
              {selectedNode.detail}
            </p>
          </div>
          <p className="font-mono text-[12px] text-[#52524D] dark:text-[#A1A19C] whitespace-nowrap shrink-0">
            {impactedSet.size - 1} downstream {impactedSet.size - 1 === 1 ? 'node' : 'nodes'}
          </p>
        </motion.div>
      ) : (
        <p className="text-[12.5px] text-[#6E6E68] dark:text-[#767671]">
          Select any node above to trace downstream ripple effects across scope and timeline.
        </p>
      )}
    </div>
  );
}
