import { Coach } from '../components/Coach';
import { Medal } from '../components/Medal';
import { MEDALS } from '../progress/medals';
import { BADGES, levelOf } from '../progress/xp';
import { BOARDS, NO_OUTFIT, OUTFIT, SLOTS, SLOT_LABEL } from '../rewards/items';
import { useProgress } from '../store/progress';

/** Profile → Collection: medals (badges) and every unlockable, locked ones show the level that opens them. */
export function Collection({ onSettings }: { onSettings: () => void }) {
  const { badges, xp } = useProgress();
  const level = levelOf(xp).level;
  const items = SLOTS.flatMap((s) => OUTFIT[s].map((o) => ({ ...o, slot: s })));
  const gotItems = items.filter((o) => o.level <= level).length + BOARDS.filter((b) => b.level <= level).length;

  return (
    <>
      <h2>Medals {badges.length}/{BADGES.length}</h2>
      <div className="medals">
        {BADGES.map((b) => {
          const got = badges.includes(b.id);
          const m = MEDALS[b.id];
          return (
            <div key={b.id} className={`medal-card ${got ? 'got' : ''}`}>
              <Medal glyph={m.glyph} tier={m.tier} got={got} />
              <b>{b.title}</b>
              <small>{got ? b.text : `🔒 ${b.text}`}</small>
            </div>
          );
        })}
      </div>

      <h2>Rewards {gotItems}/{items.length + BOARDS.length}</h2>
      <p className="muted">You are level {level}. Earn XP to level up and unlock more.</p>
      <h3 className="sub">Board themes</h3>
      <div className="reward-grid">
        {BOARDS.map((b) => (
          <div key={b.id} className={`reward ${b.level <= level ? 'got' : 'off'}`}>
            <span className="swatch" data-board={b.id} />
            <b>{b.name}</b>
            <small>{b.level <= level ? 'Unlocked' : `🔒 Level ${b.level}`}</small>
          </div>
        ))}
      </div>
      <h3 className="sub">Owl outfits</h3>
      <div className="reward-grid">
        {items.map((o) => (
          <div key={o.slot + o.id} className={`reward ${o.level <= level ? 'got' : 'off'}`}>
            <Coach size={52} outfit={{ ...NO_OUTFIT, [o.slot]: o.id }} />
            <b>{o.name}</b>
            <small>{o.level <= level ? SLOT_LABEL[o.slot] : `🔒 Level ${o.level}`}</small>
          </div>
        ))}
      </div>
      <button className="cta alt" onClick={onSettings}>Choose in Settings</button>
    </>
  );
}
