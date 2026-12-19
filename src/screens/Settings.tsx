import { useRef, useState } from 'react';
import { Coach } from '../components/Coach';
import { exportProgress, importProgress, useBackup } from '../store/backup';
import { levelOf } from '../progress/xp';
import { BOARDS, OUTFIT, SLOTS, SLOT_LABEL, type Slot } from '../rewards/items';
import { play } from '../sound/sfx';
import { useProgress } from '../store/progress';
import { useSettings } from '../store/settings';
import { DebugPanel } from '../components/DebugPanel';

/** Profile → Settings: sound, board theme and owl outfit. Rewards you have not unlocked yet are locked. */
export function Settings() {
  const s = useSettings();
  const level = levelOf(useProgress((p) => p.xp)).level;
  const [taps, setTaps] = useState(0);
  const [debug, setDebug] = useState(false);
  const tapVersion = () => {
    if (taps + 1 >= 5) { setTaps(0); setDebug(true); } else setTaps(taps + 1);
  };

  return (
    <>
      <Backup />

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

      <p className="muted small version" onClick={tapVersion}>Chess Coach v{__APP_VERSION__} · {__BUILD_ID__}</p>
      {debug && <DebugPanel onClose={() => setDebug(false)} />}
    </>
  );
}

/** Export / Import progress as a file (Safari can clear website storage; a backup file is the safety net). */
function Backup() {
  const { last, persisted } = useBackup();
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null); // file text waiting for "Replace"
  const input = useRef<HTMLInputElement>(null);
  const days = last ? Math.floor((Date.now() - Date.parse(last)) / 86400000) : null;

  const doExport = async () => {
    setMsg('');
    try {
      const how = await exportProgress();
      setMsg(how === 'cancelled' ? 'Backup cancelled.' : how === 'shared' ? 'Backup ready. Choose “Save to Files” to keep it.' : 'Backup file downloaded.');
    } catch {
      setMsg('Could not create the backup. Please try again.');
    }
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setMsg('');
    setConfirm(await f.text());
    if (input.current) input.current.value = '';
  };
  const doImport = async () => {
    if (confirm === null) return;
    try {
      await importProgress(confirm); // reloads the app
    } catch (e) {
      setConfirm(null);
      setMsg((e as Error).message);
    }
  };

  return (
    <>
      <h2>Backup</h2>
      <div className="card backup">
        <p>
          Your progress lives only on this phone. Save a backup file once a week, and you can bring everything back if the
          browser clears its storage or you get a new phone.
        </p>
        <p className="muted small">
          {last ? `Last backup: ${days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}.` : 'No backup yet.'}
          {persisted === false ? ' Storage is not protected: Safari may clear it if you do not open the app for a while.' : persisted ? ' Storage is protected.' : ''}
        </p>
        <button className="cta" onClick={doExport}>💾 Export progress</button>
        <button className="cta alt" onClick={() => input.current?.click()}>📂 Import progress</button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        {confirm !== null && (
          <div className="confirm">
            <p><b>Replace your current progress with this backup?</b> This cannot be undone.</p>
            <div className="row">
              <button className="mini" onClick={doImport}>Replace</button>
              <button className="mini ghost" onClick={() => setConfirm(null)}>Cancel</button>
            </div>
          </div>
        )}
        {msg && <p className="small" role="status">{msg}</p>}
      </div>
    </>
  );
}
