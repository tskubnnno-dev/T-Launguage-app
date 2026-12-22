import React from 'react';
import { WidgetGestureId } from '../data/signLibrary';

interface GestureIllustrationProps {
  gestureId: WidgetGestureId;
  className?: string;
}

/**
 * High-contrast vector handshape & gesture trajectory illustration
 * matching native iOS WidgetKit and Android Glance gesture frame assets.
 */
export const GestureIllustration: React.FC<GestureIllustrationProps> = ({
  gestureId,
  className = 'w-10 h-10',
}) => {
  switch (gestureId) {
    case 'gratitude_chin':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#1C2A3F" />
          <path
            d="M15 24C15 17.5 19.5 13 24 13C28.5 13 33 17.5 33 24"
            stroke="#64748B"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeDasharray="3 3"
          />
          <path
            d="M17 30L25 22M25 22L32 29M25 22V36"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 16L25 11L31 16"
            stroke="#FB923C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'morning_rise':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#1C2A3F" />
          <path
            d="M10 31H38"
            stroke="#94A3B8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M16 31C16 24.5 20.5 19 27 17"
            stroke="#38BDF8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M23 15L28 16.5L26.5 21.5"
            stroke="#FB923C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="14" r="3" fill="#FB923C" fillOpacity="0.85" />
        </svg>
      );

    case 'meet_together':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#1C2A3F" />
          <path
            d="M16 33V20C16 18.3 17.3 17 19 17C20.7 17 22 18.3 22 20V33"
            stroke="#38BDF8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M26 33V20C26 18.3 27.3 17 29 17C30.7 17 32 18.3 32 20V33"
            stroke="#FB923C"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12 25H16M36 25H32"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'help_support':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#1C2A3F" />
          <path
            d="M12 31H34C35.7 31 37 29.7 37 28"
            stroke="#94A3B8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect
            x="19"
            y="18"
            width="10"
            height="10"
            rx="4"
            stroke="#38BDF8"
            strokeWidth="2.2"
          />
          <path
            d="M24 14V10M20.5 13L24 9.5L27.5 13"
            stroke="#FB923C"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'greeting_wave':
    default:
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <rect width="48" height="48" rx="12" fill="#1C2A3F" />
          <path
            d="M18 33V21C18 19.9 18.9 19 20 19C21.1 19 22 19.9 22 21V25M22 21V15C22 13.9 22.9 13 24 13C25.1 13 26 13.9 26 15V25M26 17C26 15.9 26.9 15 28 15C29.1 15 30 15.9 30 17V26M30 20C30 19 30.8 18.2 31.8 18.2C32.8 18.2 33.5 19 33.5 20V29C33.5 33.5 29.8 37 25.2 37C21.2 37 18 34.2 18 30.5"
            stroke="#38BDF8"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 18C13.5 15 15 13.5 17 12.5M36 14C37.5 16 38.2 17.8 38.5 20"
            stroke="#FB923C"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
