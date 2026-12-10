import { decodeItemId, getGameVersion } from 'config/gameVersions';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface WowheadLinkProps {
  itemId: number;
  children?: React.ReactNode;
  region?: 'eu' | 'us' | 'kr' | 'tw';
  itemLevel?: number;
  enableLink?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Simple Wowhead tooltip component
 * Uses Wowhead's automatic tooltip system
 * By default, only shows tooltip without navigating to Wowhead
 *
 * `itemId` est l'id interne (items.id). Pour une version autre que Retail, il
 * est dans la plage réservée de la version (WoW Forever : 1 000 000 000 + id
 * Blizzard) : le lien et l'infobulle utilisent l'id Blizzard et
 * l'environnement Wowhead de la version (`forever`, déclaré par tooltips.js).
 */
export const WowheadLink: React.FC<WowheadLinkProps> = ({
  itemId,
  children,
  region = 'eu',
  itemLevel,
  enableLink = false,
  className,
  style,
}) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language.split('-')[0];

  const domainMap: Record<string, string> = {
    eu: 'www',
    us: 'www',
    kr: 'ko',
    tw: 'cn',
  };

  let domain = domainMap[region] || 'www';

  if (currentLang === 'fr') {
    domain = 'fr';
  }

  const { gameVersion, blizzardId } = decodeItemId(itemId);
  const segment = getGameVersion(gameVersion).wowheadSegment;

  const href = segment
    ? `https://www.wowhead.com/${segment}/item=${blizzardId}`
    : `https://${domain}.wowhead.com/item=${blizzardId}`;

  let dataWowhead = itemLevel ? `item=${blizzardId}&ilvl=${itemLevel}` : `item=${blizzardId}`;

  if (segment) {
    dataWowhead += currentLang === 'fr' ? `&domain=fr.${segment}` : `&domain=${segment}`;
  } else if (currentLang === 'fr') {
    dataWowhead += '&domain=fr';
  }

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!enableLink) {
      if (e.target === e.currentTarget) {
        e.preventDefault();
      }
    }
  };

  return (
    <a
      href={href}
      data-wowhead={dataWowhead}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={className}
      style={{
        display: 'inline',
        textDecoration: 'none',
        cursor: enableLink ? 'pointer' : 'inherit',
        ...style,
      }}
    >
      {children || `Item ${blizzardId}`}
    </a>
  );
};
