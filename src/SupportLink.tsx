import { ExternalLink, Heart } from 'lucide-react';

export function SupportLink({ placement }: { placement: 'header' | 'controls' | 'tour' }) {
  const header = placement === 'header';
  return (
    <a
      className={placement === 'controls' ? 'choice' : 'support-link'}
      href="https://ko-fi.com/doomiestdoom"
      target="_blank"
      rel="noopener noreferrer"
      title="Support the developer on Ko-fi (opens in a new tab)"
      aria-label={header ? 'Support the developer on Ko-fi' : undefined}
      data-guide={header ? 'Open DoomiestDoom’s Ko-fi page in a new tab to leave an optional tip.' : undefined}
    >
      <Heart />
      {header && <span>Support</span>}
      {placement === 'controls' && (
        <span>
          Support the developer
          <small>DoomiestDoom on Ko-fi</small>
        </span>
      )}
      {placement === 'tour' && <span>Support Orbitona on Ko-fi</span>}
      {!header && <ExternalLink />}
    </a>
  );
}
