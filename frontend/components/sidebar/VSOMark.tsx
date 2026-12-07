export default function VSOMark({
  className = "h-9 w-9",
  showLabel = false,
  labelClassName = "text-base",
}: {
  className?: string;
  showLabel?: boolean;
  labelClassName?: string;
}) {
  return (
    <span className="inline-flex flex-shrink-0 items-center gap-2">
      <span
        className={`inline-flex flex-shrink-0 items-center justify-center overflow-hidden rounded-xl ${className}`}
      >
        <img src="/vso-logo.png" alt="VSO" className="h-full w-full object-cover" />
      </span>
      {showLabel && (
        <span
          className={`whitespace-nowrap bg-gradient-to-r from-zdteal to-zdred bg-clip-text font-black italic leading-none tracking-tight text-transparent ${labelClassName}`}
        >
          Center
        </span>
      )}
    </span>
  );
}
