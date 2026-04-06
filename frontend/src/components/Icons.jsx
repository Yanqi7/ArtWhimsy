function IconBase({ children, className = 'h-5 w-5', stroke = 1.8 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  )
}

export function SparkIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 2 9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5L12 2Z" />
    </IconBase>
  )
}

export function HomeIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6.5 10.5V19h11v-8.5" />
    </IconBase>
  )
}

export function CalendarIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </IconBase>
  )
}

export function SunIcon(props) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
    </IconBase>
  )
}

export function GiftIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 10h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10Z" />
      <path d="M12 10v12M3 10h18M7.5 10C6 10 5 9 5 7.5S6.2 5 7.8 5c2.5 0 4.2 2.5 4.2 5m-1.5 0C12 10 13.7 7.5 16.2 7.5 17.8 7.5 19 8.7 19 10" />
    </IconBase>
  )
}

export function BrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M14 4c2.8 0 5 2.2 5 5 0 5-4 7-7 10-1 .9-2.2 1.5-3.5 1.5A3.5 3.5 0 0 1 5 17c0-2.5 2.2-4.5 4.6-4.5H12" />
      <path d="m12 12 7-7" />
    </IconBase>
  )
}

export function PencilBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="m5 19 3.5-.7L18.8 8a1.8 1.8 0 0 0 0-2.6l-.9-.9a1.8 1.8 0 0 0-2.6 0L5 14.8 4.3 18.3Z" />
      <path d="m13.5 6.5 4 4" />
    </IconBase>
  )
}

export function CrayonBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M6 16.5 11.5 5h5L21 16.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2.5Z" />
      <path d="M9 12h9" />
    </IconBase>
  )
}

export function WatercolorBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 3c3 4 5 6.6 5 9.4a5 5 0 1 1-10 0C7 9.6 9 7 12 3Z" />
      <path d="M9.5 13.5c.7.8 1.5 1.2 2.5 1.2 1.3 0 2.3-.6 3.1-1.7" />
    </IconBase>
  )
}

export function NeonBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M6 18c1.8-2.8 4.2-4.7 7.2-5.6 1.8-.5 3.4-.6 4.8-.4" />
      <path d="M6.5 10.5c1.5-1.8 3-3 4.5-3.7 1.5-.8 3-.9 4.5-.2" />
      <circle cx="18.5" cy="9" r="1.5" />
    </IconBase>
  )
}

export function DashedBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 16h3" />
      <path d="M10 16h4" />
      <path d="M17 16h3" />
      <path d="M5 9c2.2-2 4.4-3 6.7-3S16.6 7 19 9" />
    </IconBase>
  )
}

export function RainbowBrushIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M5 16a7 7 0 0 1 14 0" />
      <path d="M7.5 16a4.5 4.5 0 0 1 9 0" />
      <path d="M10 16a2 2 0 0 1 4 0" />
    </IconBase>
  )
}

export function RotateIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M19 12a7 7 0 1 1-2-4.9" />
      <path d="M19 4v5h-5" />
    </IconBase>
  )
}

export function ResizeIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M9 15 4 20" />
      <path d="M15 9 20 4" />
      <path d="M14 20h6v-6" />
      <path d="M4 10V4h6" />
    </IconBase>
  )
}

export function EraserIcon(props) {
  return (
    <IconBase {...props}>
      <path d="m7 15 6.5-8a2 2 0 0 1 3 .1l2.5 3a2 2 0 0 1 0 2.4L14 18H9a2 2 0 0 1-2-3Z" />
      <path d="M5 20h10" />
    </IconBase>
  )
}

export function StickerIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M6 4h8a6 6 0 0 1 6 6v8a2 2 0 0 1-2 2h-8a6 6 0 0 1-6-6V6a2 2 0 0 1 2-2Z" />
      <path d="M14 4v4a2 2 0 0 0 2 2h4" />
    </IconBase>
  )
}

export function ChatIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M5 18 3 21v-5a7 7 0 0 1-1-3.7C2 7.7 6.5 4 12 4s10 3.7 10 8.3S17.5 20.6 12 20.6c-1.2 0-2.4-.2-3.5-.6" />
    </IconBase>
  )
}

export function PaperIcon(props) {
  return (
    <IconBase {...props}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </IconBase>
  )
}

export function TrashIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M4 7h16M9 7V4h6v3M7 7l1 12h8l1-12" />
    </IconBase>
  )
}

export function UsersIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M16 21v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" />
      <circle cx="9.5" cy="8" r="3" />
      <path d="M21 21v-1a4 4 0 0 0-3-3.9" />
      <path d="M16.5 5.2a3 3 0 1 1 0 5.6" />
    </IconBase>
  )
}

export function LoginIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M10 17 15 12 10 7" />
      <path d="M15 12H3" />
      <path d="M13 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
    </IconBase>
  )
}

export function PlusIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 5v14M5 12h14" />
    </IconBase>
  )
}

export function HeartIcon(props) {
  return (
    <IconBase {...props}>
      <path d="M12 20s-7-4.7-7-10.2C5 7 7 5 9.7 5c1.5 0 2.8.7 3.3 2 .5-1.3 1.8-2 3.3-2C19 5 21 7 21 9.8 21 15.3 12 20 12 20Z" />
    </IconBase>
  )
}

export function WandIcon(props) {
  return (
    <IconBase {...props}>
      <path d="m4 20 9-9" />
      <path d="m14 5 1.5-3L17 5l3 1.5L17 8l-1.5 3L14 8l-3-1.5L14 5Z" />
      <path d="m18 13 .8-1.8L20.5 13l1.8.8-1.8.7L18.8 16 18 14.5l-1.8-.7L18 13Z" />
    </IconBase>
  )
}

export function ChevronIcon({ open = false, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} transition ${open ? 'rotate-180' : ''}`}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
