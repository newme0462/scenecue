import Link from "next/link";

interface LogoProps {
  className?: string;
  href?: string;
  showSantaHat?: boolean;
  customLogoUrl?: string | null;
}

export default function Logo({
  className = "h-8 md:h-9",
  href = "/",
  showSantaHat = false,
  customLogoUrl = null,
}: LogoProps) {
  const content = (
    <div className="relative inline-flex items-center">
      {customLogoUrl ? (
        <img
          src={customLogoUrl}
          alt="SceneCue — The Creative Hub for AI Animation"
          width={1024}
          height={1024}
          className={`${className} w-auto object-contain transition-opacity`}
          loading="eager"
          decoding="async"
        />
      ) : (
        <>
          {/* Light Mode Logo */}
          <img
            src="/logos/scenecue-light.png"
            alt="SceneCue — The Creative Hub for AI Animation"
            width={1024}
            height={1024}
            className={`${className} w-auto object-contain block dark:hidden transition-opacity`}
            loading="eager"
            decoding="async"
          />
          {/* Dark Mode Logo */}
          <img
            src="/logos/scenecue-dark.png"
            alt="SceneCue — The Creative Hub for AI Animation"
            width={1024}
            height={1024}
            className={`${className} w-auto object-contain hidden dark:block transition-opacity`}
            loading="eager"
            decoding="async"
          />
        </>
      )}

      {showSantaHat && !customLogoUrl && (
        <svg
          viewBox="0 0 40 32"
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 -left-2 h-5 w-6 -rotate-12 drop-shadow-sm select-none"
        >
          {/* Classic refined Santa hat */}
          <path
            d="M8 21 C10 10, 21 5, 31 11 C27 14, 24 18, 24 21 Z"
            fill="#b91c1c"
          />
          <path
            d="M12 19 C15 11, 22 8, 29 11"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="0.8"
            strokeOpacity="0.45"
          />
          <rect x="6" y="19.5" width="20" height="5" rx="2.5" fill="#f8fafc" />
          <circle cx="32.5" cy="12" r="3.2" fill="#f8fafc" />
        </svg>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none" aria-label="SceneCue Home">
        {content}
      </Link>
    );
  }

  return content;
}
