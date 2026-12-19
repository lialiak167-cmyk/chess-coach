import { useSettings } from '../store/settings';
import type { Worn } from '../rewards/items';

export type Mood = 'happy' | 'thinking' | 'surprised' | 'proud' | 'waving';

/**
 * Professor Hoot — original cartoon owl. Pure SVG, colours come from design tokens (CSS variables).
 * Moods: happy (good move), thinking (hint / why), surprised (blunder), proud (lesson done), waving (home).
 * The eyes blink on a slow idle loop (see .owl-eyes in styles.css; disabled for reduced-motion).
 */
export function Coach({ size = 56, mood = 'happy', outfit }: { size?: number; mood?: Mood; /** override what the owl wears (previews); default = the player's choice from Settings */ outfit?: Worn }) {
  const mine = useSettings((s) => s.hat + '|' + s.eyes + '|' + s.neck);
  const [hat, eyes, neck] = outfit ? [outfit.hat, outfit.eyes, outfit.neck] : mine.split('|');
  const closed = mood === 'proud';
  const wide = mood === 'surprised';
  const er = wide ? 14.5 : 13; // eye radius
  // pupil offset per mood
  const [px, py] = mood === 'thinking' ? [-3.5, -4] : wide ? [0, 0] : [0, 1];
  const pr = wide ? 4.2 : 7;

  return (
    <svg className={`owl owl-${mood}`} width={size} height={size * 1.1} viewBox="0 0 100 110" role="img" aria-label={`Professor Hoot looks ${mood}`}>
      {/* feet */}
      <g fill="var(--owl-beak)" stroke="var(--owl-line)" strokeWidth="2" strokeLinejoin="round">
        <path d="M30 100h16v4a8 5 0 0 1-16 0z" />
        <path d="M54 100h16v4a8 5 0 0 1-16 0z" />
      </g>

      {/* waving wing sits behind the body */}
      {mood === 'waving' && (
        <g className="owl-wave">
          <path d="M80 62C94 58 100 40 92 26C84 30 78 44 76 58Z" fill="var(--owl-body-dark)" stroke="var(--owl-line)" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      )}

      {/* ear tufts + body */}
      <path d="M20 30L13 8L36 19Z M80 30L87 8L64 19Z" fill="var(--owl-body)" stroke="var(--owl-line)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M50 14C28 14 14 31 14 56C14 84 29 102 50 102C71 102 86 84 86 56C86 31 72 14 50 14Z" fill="var(--owl-body)" stroke="var(--owl-line)" strokeWidth="2.5" />

      {/* belly with feather scallops */}
      <path d="M50 58C34 58 27 72 28 84C29 96 38 100 50 100C62 100 71 96 72 84C73 72 66 58 50 58Z" fill="var(--owl-belly)" />
      <g fill="none" stroke="var(--owl-body)" strokeWidth="2" strokeLinecap="round" opacity=".7">
        <path d="M41 72q4 4 8 0M51 72q4 4 8 0M36 82q4 4 8 0M46 82q4 4 8 0M56 82q4 4 8 0M41 92q4 4 8 0M51 92q4 4 8 0" />
      </g>

      {/* face disc */}
      <path d="M50 28C30 28 16 38 16 51C16 62 30 66 50 66C70 66 84 62 84 51C84 38 70 28 50 28Z" fill="var(--owl-face)" />

      {/* side wings (not for waving right / thinking right) */}
      <path d="M17 60C8 70 10 90 24 94C26 82 24 70 17 60Z" fill="var(--owl-body-dark)" stroke="var(--owl-line)" strokeWidth="2.5" strokeLinejoin="round" />
      {mood !== 'waving' && mood !== 'thinking' && (
        <path d="M83 60C92 70 90 90 76 94C74 82 76 70 83 60Z" fill="var(--owl-body-dark)" stroke="var(--owl-line)" strokeWidth="2.5" strokeLinejoin="round" />
      )}

      {/* blush */}
      {!wide && <g fill="var(--owl-blush)" opacity=".55"><ellipse cx="23" cy="60" rx="5" ry="3" /><ellipse cx="77" cy="60" rx="5" ry="3" /></g>}

      {/* eyes */}
      {closed ? (
        <g fill="none" stroke="var(--owl-pupil)" strokeWidth="4" strokeLinecap="round">
          <path d="M26 50Q36 38 46 50" />
          <path d="M54 50Q64 38 74 50" />
        </g>
      ) : (
        <g className="owl-eyes">
          {[36, 64].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="47" r={er} fill="var(--owl-eye)" stroke="var(--owl-line)" strokeWidth="2.5" />
              <circle cx={cx + px} cy={47 + py} r={pr} fill="var(--owl-pupil)" />
              <circle cx={cx + px + 2.4} cy={47 + py - 2.6} r={wide ? 1.6 : 2.4} fill="#fff" />
            </g>
          ))}
        </g>
      )}

      {/* brows */}
      <g fill="none" stroke="var(--owl-line)" strokeWidth="3" strokeLinecap="round">
        {mood === 'thinking' && (
          <>
            <path d="M23 29Q33 24 43 29" />
            <path d="M57 26Q67 20 77 24" />
          </>
        )}
        {wide && (
          <>
            <path d="M23 26Q35 17 46 26" />
            <path d="M54 26Q65 17 77 26" />
          </>
        )}
      </g>

      {/* beak */}
      {wide ? (
        <g stroke="var(--owl-line)" strokeWidth="2" strokeLinejoin="round">
          <path d="M44 56h12l-6 8z" fill="var(--owl-beak)" />
          <path d="M45 67Q50 78 55 67Z" fill="#c1432b" />
        </g>
      ) : (
        <path d="M44 56h12l-6 10z" fill="var(--owl-beak)" stroke="var(--owl-line)" strokeWidth="2" strokeLinejoin="round" />
      )}

      {/* outfit: glasses and neckwear */}
      {eyes === 'round' && (
        <g fill="var(--gear-glass)" stroke="var(--gear-dark)" strokeWidth="3">
          <circle cx="36" cy="47" r="16" /><circle cx="64" cy="47" r="16" />
          <path d="M20 44L11 40M80 44L89 40" fill="none" strokeLinecap="round" />
        </g>
      )}
      {eyes === 'shades' && (
        <g fill="var(--gear-dark)" stroke="var(--gear-dark)" strokeWidth="2" strokeLinejoin="round">
          <rect x="19" y="38" width="30" height="20" rx="9" /><rect x="51" y="38" width="30" height="20" rx="9" /><rect x="47" y="41" width="6" height="4" />
          <path d="M19 42L11 39M81 42L89 39" fill="none" strokeWidth="3" strokeLinecap="round" />
          <path d="M25 43l7-2M57 43l7-2" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {eyes === 'monocle' && (
        <g>
          <circle cx="64" cy="47" r="16" fill="var(--gear-glass)" stroke="var(--gold)" strokeWidth="3.5" />
          <path d="M64 63Q72 78 60 94" fill="none" stroke="var(--gold-edge)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {neck === 'bow' && (
        <g fill="var(--gear-red)" stroke="var(--gear-red-dark)" strokeWidth="2" strokeLinejoin="round">
          <path d="M50 75L35 66V84Z" /><path d="M50 75L65 66V84Z" />
          <circle cx="50" cy="75" r="4.5" />
        </g>
      )}
      {neck === 'scarf' && (
        <g strokeLinejoin="round" stroke="var(--gear-red-dark)" strokeWidth="2">
          <path d="M57 79L68 102L57 104L51 82Z" fill="var(--gear-red)" />
          <path d="M24 66Q50 80 76 66L78 76Q50 92 22 76Z" fill="var(--gear-red)" />
          <path d="M33 75l-1 7M45 80l-1 7M57 80l1 6" stroke="var(--gold)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* mood extras */}
      {mood === 'thinking' && (
        <>
          {/* wing raised to the chin */}
          <path d="M84 64C86 78 74 84 62 78C62 70 70 62 84 64Z" fill="var(--owl-body-dark)" stroke="var(--owl-line)" strokeWidth="2.5" strokeLinejoin="round" />
          <g fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth="1.5">
            <circle cx="88" cy="22" r="3" />
            <circle cx="93" cy="12" r="4" />
            <circle cx="95" cy="2" r="5" />
          </g>
        </>
      )}
      {wide && (
        <path d="M90 22q-5 8 0 11q5-3 0-11z" fill="var(--info)" stroke="#2c7fb8" strokeWidth="1.5" />
      )}
      {mood === 'proud' && (
        <>
          {/* gold medal */}
          <path d="M43 71l2 6M57 71l-2 6" stroke="var(--bad)" strokeWidth="4" />
          <circle cx="50" cy="82" r="9" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth="2.5" />
          <path d="M50 76l2.1 4.3 4.7.6-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.6z" fill="var(--gold-ink)" />
          <g fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth="1">
            <path d="M8 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
            <path d="M92 36l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
          </g>
        </>
      )}

      {/* outfit: hats (drawn last so they sit on top of the ear tufts) */}
      {hat === 'cap' && (
        <g strokeLinejoin="round" stroke="var(--gear-dark)" strokeWidth="2">
          <path d="M33 16V28Q50 36 67 28V16Z" fill="var(--gear-dark)" />
          <path d="M18 14L50 1L82 14L50 27Z" fill="var(--gear-dark)" />
          <path d="M50 14L76 18V30" fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="76" cy="32" r="3.5" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth="1.5" />
        </g>
      )}
      {hat === 'party' && (
        <g strokeLinejoin="round" stroke="var(--gear-red-dark)" strokeWidth="2">
          <path d="M34 22L50 -14L66 22Z" fill="var(--gear-pink)" />
          <path d="M40 8L60 8M37 15L63 15" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="50" cy="-15" r="5" fill="var(--gold)" stroke="var(--gold-edge)" strokeWidth="1.5" />
        </g>
      )}
      {hat === 'wizard' && (
        <g strokeLinejoin="round" stroke="var(--gear-dark)" strokeWidth="2">
          <path d="M33 18Q44 -4 60 -26Q64 0 68 18Z" fill="var(--gear-purple)" />
          <ellipse cx="50" cy="18" rx="33" ry="7" fill="var(--gear-purple-hi)" />
          <path d="M33 12Q50 19 68 12" fill="none" stroke="var(--gold)" strokeWidth="3.5" />
          <path d="M52 -4l1.8 4 4 .6-3 2.8.8 4-3.6-2-3.6 2 .8-4-3-2.8 4-.6z" fill="var(--gold)" stroke="none" />
        </g>
      )}
      {hat === 'crown' && (
        <g strokeLinejoin="round" stroke="var(--gold-edge)" strokeWidth="2.5">
          <path d="M28 20L31 0L41 11L50 -4L59 11L69 0L72 20Z" fill="var(--gold)" />
          <path d="M28 20H72" stroke="var(--gold-edge)" />
          <circle cx="50" cy="12" r="3" fill="var(--bad)" stroke="none" /><circle cx="38" cy="15" r="2.2" fill="var(--info)" stroke="none" /><circle cx="62" cy="15" r="2.2" fill="var(--info)" stroke="none" />
        </g>
      )}
    </svg>
  );
}
