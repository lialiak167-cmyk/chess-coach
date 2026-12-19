import { Coach } from '../components/Coach';
import { levelOf } from '../progress/xp';
import { BOARDS, OUTFIT, SLOTS, SLOT_LABEL, type Slot } from '../rewards/items';
import { play } from '../sound/sfx';
import { useProgress } from '../store/progress';
import { useSettings } from '../store/settings';

/** Profile → Settings: sound, board theme and owl outfit. Rewards you have not unlocked yet are locked. */
export function Settings() {
  const s = useSettings();
  const level = levelOf(useProgress((p) => p.xp)).level;

  return (
    <>
      <h2>Sound</h2>
      <label className="toggle card">
        <input type="checkbox" checked={s.sound} onChange={(e) => { s.update({ sound: e.target.checked }); if (e.target.checked) setTimeout(() => play('good'), 50); }} />
        <span>Sound effects <small className="muted">{s.sound ? 'on' : 'muted'}</small></span>
      </label>

      <h2>Board colours</h2>
      <div className="reward-grid">
        {BOARDS.map((b) => {
          const ok = b.level <= level;
          return (
            <button key={b.id} className={`reward pick ${s.board === b.id ? 'on' : ''}`} disabled={!ok} onClick={() => s.update({ board: b.id })} aria-pressed={s.board === b.id}>
              <span className="swatch" data-board={b.id} />
              <b>{b.name}</b>
              <small>{ok ? (s.board === b.id ? '✓ In use' : 'Tap to use') : `🔒 Level ${b.level}`}</small>
            </button>
          );
        })}
      </div>

      <h2>Professor Hoot’s outfit</h2>
      <div className="owl-stage"><Coach size={120} mood="happy" /></div>
      {SLOTS.map((slot: Slot) => (
        <div key={slot} className="slot">
          <h3 className="sub">{SLOT_LABEL[slot]}</h3>
          <div className="chips-pick">
            {[{ id: '', name: 'None', level: 1 }, ...OUTFIT[slot]].map((o) => {
              const ok = o.level <= level;
              return (
                <button key={o.id || 'none'} className={`pickchip ${s[slot] === o.id ? 'on' : ''}`} disabled={!ok} onClick={() => s.update({ [slot]: o.id })} aria-pressed={s[slot] === o.id}>
                  {o.name}
                  {!ok && <small>🔒 Lv {o.level}</small>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
