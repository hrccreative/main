import { GOAL_COLORS, STATUS_COLOR, STATUS_LABEL, type Goal, type PostStatus } from '../lib/types';

export function GoalPill({ goal }: { goal: Goal }) {
  const c = GOAL_COLORS[goal] || '#52525b';
  return (
    <span className="pill" style={{ background: c + '14', color: c }}>
      <span className="dot" style={{ background: c }} />
      {goal}
    </span>
  );
}

export function StatusPill({ status }: { status: PostStatus }) {
  const c = STATUS_COLOR[status];
  return (
    <span className="pill" style={{ background: c + '14', color: c }}>
      <span className="dot" style={{ background: c }} />
      {STATUS_LABEL[status]}
    </span>
  );
}
