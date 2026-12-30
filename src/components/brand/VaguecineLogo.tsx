interface VaguecineLogoProps {
  showTagline?: boolean;
}

export function VaguecineLogo({ showTagline = false }: VaguecineLogoProps) {
  return (
    <span className="inline-flex flex-col select-none">
      <span className="inline-flex items-center gap-2.5">
        <img
          src="/assets/vaguecine-mark.png"
          alt=""
          width={32}
          height={23}
          aria-hidden="true"
          className="w-[32px] h-auto shrink-0 object-contain select-none dark:invert"
        />
        <span className="text-[14px] font-bold tracking-[0.18em] uppercase leading-none whitespace-nowrap text-[#0B0B0B] dark:text-[#F5F5F3]">
          Vaguecine
        </span>
      </span>
      {showTagline && (
        <span className="mt-1.5 pl-[42px] text-[11px] font-medium tracking-[0.01em] text-[#6E6E68] dark:text-[#767671]">
          Stop guessing. Start agreeing.
        </span>
      )}
    </span>
  );
}
