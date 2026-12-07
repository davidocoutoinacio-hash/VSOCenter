const PALETTE: [string, string][] = [
  ["#FEE2E2", "#B91C1C"],
  ["#FEF3C7", "#B45309"],
  ["#D1FAE5", "#047857"],
  ["#DBEAFE", "#1D4ED8"],
  ["#EDE9FE", "#6D28D9"],
  ["#FCE7F3", "#BE185D"],
  ["#E0E7FF", "#4338CA"],
  ["#CCFBF1", "#0F766E"],
];

function colorFor(name: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
};

export default function Avatar({
  name,
  url,
  size = "sm",
}: {
  name: string;
  url?: string | null;
  size?: keyof typeof SIZES;
}) {
  const dim = SIZES[size];
  if (url) {
    return <img src={url} alt={name} className={`${dim} flex-shrink-0 rounded-full object-cover`} />;
  }
  const [bg, fg] = colorFor(name || "?");
  return (
    <span
      className={`flex ${dim} flex-shrink-0 items-center justify-center rounded-full font-semibold`}
      style={{ background: bg, color: fg }}
    >
      {initials(name || "?")}
    </span>
  );
}
