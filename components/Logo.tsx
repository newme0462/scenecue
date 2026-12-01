import Link from "next/link";

interface LogoProps {
  className?: string;
  href?: string;
}

export default function Logo({ className = "h-8 md:h-9", href = "/" }: LogoProps) {
  const content = (
    <div className="relative inline-flex items-center">
      {/* Light Mode Logo */}
      <img
        src="/logos/scenecue-light.png"
        alt="SceneCue — Watch the scene. Get the prompt."
        width={1024}
        height={1024}
        className={`${className} w-auto object-contain block dark:hidden transition-opacity`}
        loading="eager"
        decoding="async"
      />
      {/* Dark Mode Logo */}
      <img
        src="/logos/scenecue-dark.png"
        alt="SceneCue — Watch the scene. Get the prompt."
        width={1024}
        height={1024}
        className={`${className} w-auto object-contain hidden dark:block transition-opacity`}
        loading="eager"
        decoding="async"
      />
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
