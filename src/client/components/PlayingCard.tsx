import type { CSSProperties } from 'react';
import type { Card } from '../../shared/types';
import { CARD_COLOR_HEX, CARD_COLOR_LABEL } from '../utils/cardStyles';
import { CardShapeIcon } from './CardShapeIcon';

type PlayingCardProps = {
  card: Card;
  size?: 'lab' | 'medium' | 'mini' | 'tiny';
  selected?: boolean;
  rotationDeg?: number;
  zIndex?: number;
  onClick?: () => void;
  ariaLabel?: string;
};

type LabCardCssVars = CSSProperties & {
  '--card-y'?: string;
  '--card-rot'?: string;
  '--card-scale'?: string;
};

export const PlayingCard = ({
  card,
  size = 'lab',
  selected = false,
  rotationDeg = 0,
  zIndex = 1,
  onClick,
  ariaLabel,
}: PlayingCardProps) => {
  const bgHex = CARD_COLOR_HEX[card.color];

  if (size === 'tiny') {
    return (
      <div
        className="relative flex flex-col items-center justify-center rounded-[7px] select-none shrink-0"
        style={{
          width: '28px',
          height: '38px',
          backgroundColor: bgHex,
          border: '2px solid #141619',
          boxShadow: '0 2px 0 #141619',
        }}
        aria-label={
          ariaLabel ?? `${card.color} ${card.shape} ${card.number}`
        }
      >
        <span className="card-digit-outline-sm text-[11px] leading-none">
          {card.number}
        </span>
        <CardShapeIcon shape={card.shape} size={14} className="mt-0.5" />
      </div>
    );
  }

  if (size === 'mini') {
    return (
      <div
        className="relative flex items-center justify-center rounded-[10px] select-none shrink-0"
        style={{
          width: '40px',
          height: '56px',
          backgroundColor: bgHex,
          border: '2px solid #141619',
          boxShadow: '0 2.5px 0 #141619',
        }}
        aria-label={
          ariaLabel ?? `${card.color} ${card.shape} ${card.number}`
        }
      >
        <span className="card-digit-outline-sm absolute top-[3px] left-[5px] text-[13px] leading-none">
          {card.number}
        </span>
        <CardShapeIcon shape={card.shape} size={20} />
        <span className="card-digit-outline-sm absolute right-[5px] bottom-[3px] rotate-180 text-[13px] leading-none">
          {card.number}
        </span>
      </div>
    );
  }

  if (size === 'medium') {
    return (
      <div
        className="relative flex items-center justify-center rounded-[13px] select-none shrink-0"
        style={{
          width: '66px',
          height: '94px',
          backgroundColor: bgHex,
          border: '2.5px solid #141619',
          boxShadow: '0 3.5px 0 #141619',
          transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
          zIndex,
        }}
        aria-label={
          ariaLabel ?? `${card.color} ${card.shape} ${card.number}`
        }
      >
        <span className="card-digit-outline absolute top-[5px] left-[7px] text-[19px] leading-none">
          {card.number}
        </span>
        <CardShapeIcon shape={card.shape} size={29} />
        <span className="card-digit-outline absolute right-[7px] bottom-[5px] rotate-180 text-[19px] leading-none">
          {card.number}
        </span>
      </div>
    );
  }

  // Keep shadow thickness consistent (4px) so popping out lifts the card and its shadow cleanly together
  const boxShadowValue = selected
    ? '0 4px 0 #141619, 0 0 0 3px #A29BFE'
    : '0 4px 0 #141619';

  const cardStyle: LabCardCssVars = {
    backgroundColor: bgHex,
    border: '2.5px solid #141619',
    boxShadow: boxShadowValue,
    zIndex: selected ? 45 : zIndex,
    '--card-y': selected ? '-8px' : '0px',
    '--card-rot': `${rotationDeg}deg`,
    '--card-scale': selected ? '1.03' : '1',
  };

  if (!onClick) {
    return (
      <div
        aria-label={
          ariaLabel ??
          `Card: ${CARD_COLOR_LABEL[card.color]} ${card.shape} ${card.number}`
        }
        className="lab-card-transform relative flex items-center justify-center w-[76px] h-[108px] sm:w-[82px] sm:h-[116px] rounded-[15px] select-none"
        style={cardStyle}
      >
        <span className="card-digit-outline absolute top-[6px] left-[8px] text-[22px] leading-none">
          {card.number}
        </span>
        <CardShapeIcon shape={card.shape} size={34} />
        <span className="card-digit-outline absolute right-[8px] bottom-[6px] rotate-180 text-[22px] leading-none">
          {card.number}
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={
        ariaLabel ??
        `Card: ${CARD_COLOR_LABEL[card.color]} ${card.shape} ${card.number}`
      }
      className="lab-card-transform lab-card-interactive relative flex items-center justify-center w-[76px] h-[108px] sm:w-[82px] sm:h-[116px] rounded-[15px] cursor-pointer select-none focus:outline-none"
      style={cardStyle}
    >
      <span className="card-digit-outline absolute top-[6px] left-[8px] text-[22px] leading-none">
        {card.number}
      </span>
      <CardShapeIcon shape={card.shape} size={34} />
      <span className="card-digit-outline absolute right-[8px] bottom-[6px] rotate-180 text-[22px] leading-none">
        {card.number}
      </span>
    </button>
  );
};
