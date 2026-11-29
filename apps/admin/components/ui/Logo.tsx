import React from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = "", size = 36 }) => {
  const r = size * 0.5;
  const leafSize = size * 0.52;
  const offset = (size - leafSize) / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="Logo Food Rescue"
    >
      {/* Light green circle background */}
      <circle cx={r} cy={r} r={r} fill="#DCFCE7" />

      {/* Leaf icon (Lucide-style outline), centred */}
      <g transform={`translate(${offset}, ${offset})`}>
        <path
          d={`M${leafSize * 0.5} ${leafSize * 0.04}
              C${leafSize * 0.5} ${leafSize * 0.04}
                ${leafSize * 0.96} ${leafSize * 0.04}
                ${leafSize * 0.96} ${leafSize * 0.5}
              C${leafSize * 0.96} ${leafSize * 0.9}
                ${leafSize * 0.6} ${leafSize * 0.96}
                ${leafSize * 0.5} ${leafSize * 0.96}
              C${leafSize * 0.5} ${leafSize * 0.96}
                ${leafSize * 0.04} ${leafSize * 0.9}
                ${leafSize * 0.04} ${leafSize * 0.5}
              C${leafSize * 0.04} ${leafSize * 0.1}
                ${leafSize * 0.5} ${leafSize * 0.04}
                ${leafSize * 0.5} ${leafSize * 0.04}Z`}
          fill="none"
          stroke="#15803D"
          strokeWidth={leafSize * 0.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1={leafSize * 0.5}
          y1={leafSize * 0.96}
          x2={leafSize * 0.5}
          y2={leafSize * 0.04}
          stroke="#15803D"
          strokeWidth={leafSize * 0.1}
          strokeLinecap="round"
        />
        <line
          x1={leafSize * 0.5}
          y1={leafSize * 0.5}
          x2={leafSize * 0.2}
          y2={leafSize * 0.25}
          stroke="#15803D"
          strokeWidth={leafSize * 0.08}
          strokeLinecap="round"
        />
        <line
          x1={leafSize * 0.5}
          y1={leafSize * 0.68}
          x2={leafSize * 0.78}
          y2={leafSize * 0.44}
          stroke="#15803D"
          strokeWidth={leafSize * 0.08}
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

