interface LogoMarkProps {
  className?: string
}

export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect x="7" y="7" width="30" height="22" rx="3.25" stroke="currentColor" strokeWidth="2.2" />
      <path d="M22 29v9.5M16.5 38.5h11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="17.35" y="9.1" width="9.3" height="12.4" rx="4.65" fill="var(--logo-accent, #f2502c)" />
      <path d="M14.4 19.2v.7a7.6 7.6 0 0 0 15.2 0v-.7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

interface WordmarkProps {
  className?: string
}

export function Wordmark({ className }: WordmarkProps) {
  return (
    <span className={className ? `wordmark ${className}` : 'wordmark'}>
      prompter<span className="wordmark__dot">.</span>
    </span>
  )
}
