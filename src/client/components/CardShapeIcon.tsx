import type { CardShape } from '../../shared/types';

type CardShapeIconProps = {
  shape: CardShape;
  variant?: 'card' | 'solid';
  size?: number;
  className?: string;
};

export const CardShapeIcon = ({
  shape,
  variant = 'card',
  size = 24,
  className = '',
}: CardShapeIconProps) => {
  const fill = variant === 'card' ? '#FFFFFF' : '#141619';
  const stroke = '#141619';
  const strokeWidth = variant === 'card' ? 5.2 : 0;

  if (shape === 'square') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        shapeRendering="geometricPrecision"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          rx="7"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (shape === 'circle') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        shapeRendering="geometricPrecision"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="32"
          cy="32"
          r="22"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 10L55 51H9L32 10Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
