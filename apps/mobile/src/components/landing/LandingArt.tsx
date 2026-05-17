import Svg, {
  Circle,
  Line,
  Path,
  Rect,
} from "react-native-svg";

import { ViridoTheme } from "../../constants/theme";

const { green, cream, ink, orange, yellow } = ViridoTheme;

/**
 * Brand mascot — a friendly green robot head with cream face screen,
 * antenna, side accent blocks, and yellow sparkle stars. Vector port of the
 * design-handoff `ViridoLogo` (see `landing.jsx`).
 */
export function ViridoLogoMark({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Line x1="32" y1="3" x2="32" y2="11" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={32} cy={3.5} r={2.6} fill={ink} />

      <Rect x={4} y={32} width={9} height={14} rx={2.5} fill={cream} stroke={ink} strokeWidth={2.2} />
      <Rect x={4} y={40} width={9} height={6} rx={2} fill={orange} stroke={ink} strokeWidth={2.2} />
      <Rect x={51} y={32} width={9} height={14} rx={2.5} fill={cream} stroke={ink} strokeWidth={2.2} />

      <Rect x={12} y={13} width={40} height={38} rx={11} fill={green} stroke={ink} strokeWidth={2.6} />
      <Rect x={17} y={20} width={30} height={22} rx={7} fill={cream} stroke={ink} strokeWidth={2.4} />

      <Circle cx={26} cy={30} r={2.6} fill={ink} />
      <Circle cx={38} cy={30} r={2.6} fill={ink} />

      <Path d="M26 35 Q32 38 38 35" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />

      <Path
        d="M8 16 l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4z"
        fill={yellow}
        stroke={ink}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <Path
        d="M56 8 l1 2.2 2.2 1 -2.2 1 -1 2.2 -1 -2.2 -2.2 -1 2.2 -1z"
        fill={yellow}
        stroke={ink}
        strokeWidth={1}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Decorative 4-point sparkle star used in the headline gutter. */
export function Sparkle({ size = 14, color = green }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M10 0 L11.6 8.4 L20 10 L11.6 11.6 L10 20 L8.4 11.6 L0 10 L8.4 8.4 Z" fill={color} />
    </Svg>
  );
}

/** Decorative chat bubble nestled between the bowl and pizza. */
export function ChatBubbleDecor({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 46 46">
      <Path
        d="M8 6 H38 a6 6 0 0 1 6 6 V28 a6 6 0 0 1 -6 6 H20 L11 41 V34 H8 a6 6 0 0 1 -6 -6 V12 a6 6 0 0 1 6 -6 z"
        fill={green}
        stroke={ink}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <Path
        d="M17 20 l1.1 2.9 2.9 1.1 -2.9 1.1 -1.1 2.9 -1.1 -2.9 -2.9 -1.1 2.9 -1.1z"
        fill="#fff"
      />
      <Path
        d="M28 16 l0.8 2 2 0.8 -2 0.8 -0.8 2 -0.8 -2 -2 -0.8 2 -0.8z"
        fill="#fff"
      />
      <Circle cx={26} cy={26} r={1.6} fill="#fff" />
    </Svg>
  );
}

export function MagicWandIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Path d="M4 24 L18 10" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M20 4 l0.9 2.4 2.4 0.9 -2.4 0.9 -0.9 2.4 -0.9 -2.4 -2.4 -0.9 2.4 -0.9z" fill="#fff" />
      <Path d="M6 8 l0.6 1.6 1.6 0.6 -1.6 0.6 -0.6 1.6 -0.6 -1.6 -1.6 -0.6 1.6 -0.6z" fill="#fff" />
      <Path d="M24 16 l0.6 1.6 1.6 0.6 -1.6 0.6 -0.6 1.6 -0.6 -1.6 -1.6 -0.6 1.6 -0.6z" fill="#fff" />
    </Svg>
  );
}

export function ScooterIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Circle cx={7} cy={21} r={3.2} stroke="#fff" strokeWidth={2.2} />
      <Circle cx={21} cy={21} r={3.2} stroke="#fff" strokeWidth={2.2} />
      <Path
        d="M10 21 H18 L21 13 H16 L13 8 H8"
        stroke="#fff"
        strokeWidth={2.2}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M3 5 l0.6 1.6 1.6 0.6 -1.6 0.6 -0.6 1.6 -0.6 -1.6 -1.6 -0.6 1.6 -0.6z" fill="#fff" />
    </Svg>
  );
}

export function ShieldIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Path
        d="M14 3 L23 6 V14 C23 19.5 19 23.5 14 25.5 C9 23.5 5 19.5 5 14 V6 Z"
        stroke="#fff"
        strokeWidth={2.2}
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M9.5 14 l3 3 6 -6"
        stroke="#fff"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** Multi-color Google G (4 brand color paths). */
export function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.2 17.6 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.2-.4-4.7H24v9h12.7c-.5 2.9-2.2 5.4-4.7 7l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.2z"
      />
      <Path
        fill="#FBBC05"
        d="M10.4 28.8a14.5 14.5 0 0 1 0-9.6l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.6 2.6 10.8l7.8-6z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.4 0-11.8-3.7-13.6-9.7l-7.8 6C6.5 42.6 14.6 48 24 48z"
      />
    </Svg>
  );
}
