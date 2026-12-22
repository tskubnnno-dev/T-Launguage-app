import React from 'react';
import { AvatarId } from '../data/signLibrary';

interface AvatarPortraitProps {
  avatarId: AvatarId;
  framing?: 'full' | 'portrait' | 'widget';
  className?: string;
}

/**
 * Frames the Male (left) or Female (right) character directly from
 * the supplied reference sheet (/assets/aistudio/IMG_1521_34fa5a45.jpeg)
 * without cropping artifacts or external image URLs.
 */
export const AvatarPortrait: React.FC<AvatarPortraitProps> = ({
  avatarId,
  framing = 'full',
  className = '',
}) => {
  const isMale = avatarId === 'male';

  const imgStyle: React.CSSProperties =
    framing === 'widget'
      ? {
          width: '255%',
          maxWidth: 'none',
          height: 'auto',
          transform: isMale
            ? 'translate(-4%, -13%)'
            : 'translate(-49.5%, -15%)',
        }
      : framing === 'portrait'
        ? {
            width: '225%',
            maxWidth: 'none',
            height: 'auto',
            transform: isMale
              ? 'translate(-3%, -10%)'
              : 'translate(-49.5%, -12%)',
          }
        : {
            width: '205%',
            maxWidth: 'none',
            height: 'auto',
            transform: isMale
              ? 'translate(-2%, -5%)'
              : 'translate(-49.2%, -6%)',
          };

  return (
    <div
      className={`relative overflow-hidden bg-[#1a2433] select-none ${className}`}
    >
      <img
        src="/assets/aistudio/IMG_1521_34fa5a45.jpeg"
        alt={
          isMale
            ? 'Male 3D sign language avatar in navy zip hoodie and jeans'
            : 'Female 3D sign language avatar in terracotta knit sweater and charcoal jeans'
        }
        referrerPolicy="no-referrer"
        draggable={false}
        style={imgStyle}
        className="pointer-events-none block"
      />
    </div>
  );
};
