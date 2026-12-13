import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function LogoMark({ size = 28, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8.5" fill={inverted ? 'var(--cream)' : 'currentColor'} />
      <path
        d="M11 8.5h11M11 8.5v15M11 15.5h8"
        stroke={inverted ? 'var(--forest)' : 'var(--cream)'}
        strokeWidth="2.3"
        strokeLinecap="square"
      />
      <path d="M11 23.5h5" stroke="var(--accent)" strokeWidth="2.3" strokeLinecap="square" />
    </svg>
  );
}

export function ArrowRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </Icon>
  );
}

export function ArrowUpRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 17 17 7M8 7h9v9" />
    </Icon>
  );
}

export function ChevronRight(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m9 5 7 7-7 7" />
    </Icon>
  );
}

export function Plus(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function Trash(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M9 7V4h6v3M6.5 7l.8 13h9.4l.8-13M10 11v5M14 11v5" />
    </Icon>
  );
}

export function ArrowUp(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </Icon>
  );
}

export function ArrowDown(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </Icon>
  );
}

export function Download(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
    </Icon>
  );
}

export function Upload(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </Icon>
  );
}

export function Check(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function Settings(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" />
      <path d="M19.4 13.5a7.7 7.7 0 0 0 .05-3l1.6-1.25-2-3.46-1.92.77a7.8 7.8 0 0 0-2.6-1.5L14.2 3h-4.4l-.33 2.06a7.8 7.8 0 0 0-2.6 1.5l-1.92-.77-2 3.46L4.55 10.5a7.7 7.7 0 0 0 0 3l-1.6 1.25 2 3.46 1.92-.77a7.8 7.8 0 0 0 2.6 1.5L9.8 21h4.4l.33-2.06a7.8 7.8 0 0 0 2.6-1.5l1.92.77 2-3.46-1.65-1.25Z" />
    </Icon>
  );
}

export function Sparkle(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3.5c.55 4.1 2.4 5.95 6.5 6.5-4.1.55-5.95 2.4-6.5 6.5-.55-4.1-2.4-5.95-6.5-6.5 4.1-.55 5.95-2.4 6.5-6.5Z" />
      <path d="M19 16.5c.23 1.7 1 2.47 2.7 2.7-1.7.23-2.47 1-2.7 2.7-.23-1.7-1-2.47-2.7-2.7 1.7-.23 2.47-1 2.7-2.7Z" />
    </Icon>
  );
}

export function Lock(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
    </Icon>
  );
}

export function ExternalLink(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13 5h6v6M19 5l-9 9" />
      <path d="M17 14v5H5V7h5" />
    </Icon>
  );
}

export function User(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.4-5.5 7-5.5s6.2 1.9 7 5.5" />
    </Icon>
  );
}

export function Users(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19.5c.7-3 2.8-4.6 5.5-4.6" />
      <circle cx="16.5" cy="9" r="2.5" />
      <path d="M12.2 19.5c.6-2.4 2.3-3.7 4.3-3.7 2.2 0 4 1.4 4.7 3.7" />
    </Icon>
  );
}

export function Briefcase(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8v1.7M3.5 12h17M10 12v2.2h4V12" />
    </Icon>
  );
}

export function Clipboard(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="4.5" width="14" height="16" rx="2" />
      <path d="M9 4.5V3h6v1.5M8.5 9h7M8.5 12.5h7M8.5 16h4.5" />
    </Icon>
  );
}

export function FileText(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
      <path d="M13 3.5V9h5M8.5 12.5h7M8.5 16h5" />
    </Icon>
  );
}

export function Refresh(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />
    </Icon>
  );
}

export function Folder(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 7.5A1.8 1.8 0 0 1 5.3 5.7h4l2 2.2h7.4a1.8 1.8 0 0 1 1.8 1.8v7.6a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V7.5Z" />
      <path d="M3.8 10.2h16.4" />
    </Icon>
  );
}

export function GraduationCap(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.8 9.2 12 4.5l9.2 4.7L12 13.9 2.8 9.2Z" />
      <path d="M6.5 11.2v5.1c1.6 1.5 3.4 2.2 5.5 2.2s3.9-.7 5.5-2.2v-5.1M20.5 10v5.2" />
    </Icon>
  );
}

export function Layers(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m12 3.8 8.5 4.4L12 12.6 3.5 8.2 12 3.8Z" />
      <path d="m4.5 12 7.5 4 7.5-4M4.5 15.8l7.5 4 7.5-4" />
    </Icon>
  );
}

export function Award(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="9" r="5.2" />
      <path d="m8.5 13.2-1 6.6 4.5-2.4 4.5 2.4-1-6.6" />
    </Icon>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 13.8a4 4 0 0 0 5.7.1l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.5 1.4" />
      <path d="M14 10.2a4 4 0 0 0-5.7-.1l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.4-1.4" />
    </Icon>
  );
}

export function ShieldCheck(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3.5 19 6v5.4c0 4.4-2.9 7.4-7 9.1-4.1-1.7-7-4.7-7-9.1V6l7-2.5Z" />
      <path d="m8.8 11.7 2.2 2.2 4.4-4.5" />
    </Icon>
  );
}

export function Message(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20.5 12a7.6 7.6 0 0 1-7.7 7.5H5.5l1.8-3.2A7.4 7.4 0 0 1 5 12a7.6 7.6 0 0 1 7.8-7.5c4.2 0 7.7 3.4 7.7 7.5Z" />
      <path d="M9 11.5h.01M12.5 11.5h.01M16 11.5h.01" />
    </Icon>
  );
}

export function Close(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </Icon>
  );
}
