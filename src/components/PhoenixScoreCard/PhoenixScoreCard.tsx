import './PhoenixScoreCard.css';
import type { PhoenixScore, ScoreDeduction } from '../../types/analysis';

interface PhoenixScoreCardProps {
  score: PhoenixScore;
}

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ScoreRing({ value, color }: { value: number; color: string }) {
  const offset = CIRCUMFERENCE * (1 - value / 100);
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      {/* Background track */}
      <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="#2A2A3A" strokeWidth="12" />
      {/* Progress arc */}
      <circle
        cx="70" cy="70" r={RADIUS}
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      {/* Score number */}
      <text x="70" y="68" textAnchor="middle" dominantBaseline="middle"
        fill="#E2E8F0" fontSize="28" fontWeight="bold">{value}</text>
      {/* /100 label */}
      <text x="70" y="90" textAnchor="middle" fill="#94A3B8" fontSize="11">/100</text>
    </svg>
  );
}

export function PhoenixScoreCard({ score }: PhoenixScoreCardProps) {
  const ringColor = score.label === 'Healthy' ? '#7C3AED'
    : score.label === 'Needs Work' ? '#F97316' : '#EF4444';
  const labelColor = score.label === 'Healthy' ? '#10B981'
    : score.label === 'Needs Work' ? '#F97316' : '#EF4444';

  return (
    <div className="score-card">
      <div className="score-card-header">
        <h3>Phoenix Score</h3>
        <span className="rule-based-badge">Rule-Based Analysis</span>
      </div>
      <div className="score-card-body">
        <ScoreRing value={score.value} color={ringColor} />
        <span className="score-label-badge" style={{ color: labelColor }}>
          {score.label}
        </span>
      </div>
      <div className="score-deductions">
        <h4>Score Breakdown</h4>
        {score.deductions.length === 0 ? (
          <p className="no-deductions">✓ No deductions — great code!</p>
        ) : (
          <ul>
            {score.deductions.map((d: ScoreDeduction, i: number) => (
              <li key={i} className="deduction-item">
                <span className="deduction-points">−{d.points} pts</span>
                <span className="deduction-reason">{d.reason}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
