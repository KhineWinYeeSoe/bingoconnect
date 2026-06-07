import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { db } from "../lib/firebase";
import { ref, set, onValue, update, remove, push, off } from "firebase/database";
import { generatePin, shuffle, buildBoard, checkLines, getColor, DEFAULT_PROMPTS } from "../lib/game";

export default function Host() {
  const router = useRouter();
  const [step, setStep] = useState("setup"); // setup | lobby | game
  const [boardSize, setBoardSize] = useState(5);
  const [promptsText, setPromptsText] = useState(DEFAULT_PROMPTS.join("\n"));
  const [pin, setPin] = useState("");
  const [players, setPlayers] = useState({});
  const [shuffledPrompts, setShuffledPrompts] = useState([]);
  const [revealedIdx, setRevealedIdx] = useState([]);
  const [currentPromptIdx, setCurrentPromptIdx] = useState(-1);
  const [winners, setWinners] = useState([]);
  const [hostTab, setHostTab] = useState("prompts");

  const prompts = promptsText.split("\n").map((s) => s.trim()).filter(Boolean);
  const needed = boardSize * boardSize - (boardSize === 5 ? 1 : 0);

  // Listen to players from Firebase
  useEffect(() => {
    if (!pin) return;
    const playersRef = ref(db, `rooms/${pin}/players`);
    const unsub = onValue(playersRef, (snap) => {
      setPlayers(snap.val() || {});
    });
    return () => off(playersRef);
  }, [pin]);

  // Listen to winners
  useEffect(() => {
    if (!pin) return;
    const winnersRef = ref(db, `rooms/${pin}/winners`);
    const unsub = onValue(winnersRef, (snap) => {
      const val = snap.val();
      if (val) setWinners(Object.values(val));
    });
    return () => off(winnersRef);
  }, [pin]);

  const createRoom = async () => {
    if (prompts.length < needed) return;
    const newPin = generatePin();
    const sp = shuffle(prompts);
    setPin(newPin);
    setShuffledPrompts(sp);
    setRevealedIdx([]);
    setCurrentPromptIdx(-1);
    setWinners([]);

    await set(ref(db, `rooms/${newPin}`), {
      pin: newPin,
      boardSize,
      prompts: sp,
      status: "lobby",
      currentPromptIdx: -1,
      revealedIdx: [],
      createdAt: Date.now(),
    });

    setStep("lobby");
  };

  const startGame = async () => {
    await update(ref(db, `rooms/${pin}`), { status: "playing" });
    setStep("game");
    setHostTab("prompts");
  };

  const revealPrompt = async (idx) => {
    if (revealedIdx.includes(idx)) return;
    const newRevealed = [...revealedIdx, idx];
    setRevealedIdx(newRevealed);
    setCurrentPromptIdx(idx);
    await update(ref(db, `rooms/${pin}`), {
      currentPromptIdx: idx,
      revealedIdx: newRevealed,
    });
  };

  const kickPlayer = async (name) => {
    await remove(ref(db, `rooms/${pin}/players/${name}`));
  };

  const endGame = async () => {
    await update(ref(db, `rooms/${pin}`), { status: "ended" });
    router.push(`/results?pin=${pin}`);
  };

  const sortedPlayers = Object.values(players).sort((a, b) => b.score - a.score);
  const currentPrompt = shuffledPrompts[currentPromptIdx] || null;

  if (step === "setup") {
    return (
      <div className="app">
        <div style={{ maxWidth: 560, width: "100%" }}>
          <Link href="/" className="back-btn">← Back</Link>
          <div className="fredoka" style={{ fontSize: "2rem", marginBottom: 4 }}>Create Your Bingo Game</div>
          <div className="muted mt4 mb16" style={{ fontSize: ".95rem" }}>Customize prompts and launch your room.</div>

          <div className="card">
            <label className="label">Board Size</label>
            <div className="size-btns">
              {[3, 4, 5].map((s) => (
                <button key={s} className={`size-btn ${boardSize === s ? "active" : ""}`} onClick={() => setBoardSize(s)}>
                  {s}×{s}
                </button>
              ))}
            </div>

            <label className="label">Bingo Prompts (one per line)</label>
            <textarea
              className="textarea"
              value={promptsText}
              onChange={(e) => setPromptsText(e.target.value)}
              placeholder={"Do you have Myanmar friends?\nHave you tried Burmese food?\n..."}
            />
            <div className={`prompt-count ${prompts.length >= needed ? "ok" : "warn"}`}>
              {prompts.length} prompts · Need at least {needed} for a {boardSize}×{boardSize} board
              {prompts.length >= needed ? " ✓" : " — add more!"}
            </div>

            <div className="mt16" />
            <button
              className="btn btn-primary btn-full"
              onClick={createRoom}
              disabled={prompts.length < needed}
            >
              🚀 Create Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "lobby") {
    return (
      <div className="app">
        <div style={{ maxWidth: 540, width: "100%" }}>
          <div className="pin-box">
            <div className="pin-label">Game PIN — Share with students</div>
            <div className="room-code">{pin}</div>
            <div className="mt8" style={{ fontSize: ".85rem", color: "var(--muted)" }}>
              Students join at{" "}
              <strong style={{ color: "var(--accent4)" }}>
                {typeof window !== "undefined" ? window.location.origin : ""}/join
              </strong>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb16">
              <div className="section-title">Players ({Object.keys(players).length})</div>
              <div className="flex gap8">
                <span className="badge badge-green">{boardSize}×{boardSize}</span>
                <span className="badge badge-blue">{prompts.length} prompts</span>
              </div>
            </div>

            <div className="player-list">
              {Object.keys(players).length === 0 && (
                <div className="muted fs14">Waiting for students to join…</div>
              )}
              {Object.values(players).map((p) => (
                <div key={p.name} className="player-chip" style={{ borderLeft: `3px solid ${getColor(p.name)}` }}>
                  {p.name}
                  <button className="kick-btn" onClick={() => kickPlayer(p.name)}>✕</button>
                </div>
              ))}
            </div>

            <div className="divider" />
            <button
              className="btn btn-success btn-full"
              onClick={startGame}
              disabled={Object.keys(players).length === 0}
            >
              {Object.keys(players).length === 0
                ? "⏳ Waiting for players…"
                : `▶ Start Game (${Object.keys(players).length} players)`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game view
  return (
    <div className="app">
      <div style={{ maxWidth: 640, width: "100%" }}>
        <div className="flex items-center justify-between mb16">
          <div className="fredoka" style={{ fontSize: "1.4rem" }}>🎱 Host · PIN: {pin}</div>
          <button className="btn btn-danger btn-sm" onClick={endGame}>End Game</button>
        </div>

        <div className="tabs">
          {["prompts", "players", "scores"].map((t) => (
            <button key={t} className={`tab ${hostTab === t ? "active" : ""}`} onClick={() => setHostTab(t)}>
              {t === "prompts" ? `📣 Prompts` : t === "players" ? `👥 Players (${Object.keys(players).length})` : "🏆 Scores"}
            </button>
          ))}
        </div>

        {hostTab === "prompts" && (
          <div className="card">
            {currentPrompt && (
              <div className="prompt-banner mb16">
                <div className="prompt-label-sm">Current Prompt</div>
                <div className="prompt-text">{currentPrompt}</div>
              </div>
            )}
            <div className="section-title">
              Reveal Prompts ({revealedIdx.length}/{shuffledPrompts.length})
            </div>
            <div className="prompt-queue">
              {shuffledPrompts.map((p, i) => (
                <div
                  key={i}
                  className={`prompt-item ${revealedIdx.includes(i) ? "revealed" : ""} ${currentPromptIdx === i ? "current" : ""}`}
                  onClick={() => revealPrompt(i)}
                >
                  <span style={{ fontSize: ".75rem", color: "var(--muted)", minWidth: 20 }}>{i + 1}</span>
                  <span>{p}</span>
                  {revealedIdx.includes(i) && (
                    <span style={{ marginLeft: "auto", color: "var(--accent3)", fontSize: ".8rem" }}>✓</span>
                  )}
                </div>
              ))}
            </div>
            <div className="info-msg">Click a prompt to reveal it to all players</div>
          </div>
        )}

        {hostTab === "players" && (
          <div className="card">
            <div className="section-title">Connected Players</div>
            {winners.length > 0 && (
              <div style={{ background: "rgba(107,203,119,.12)", border: "1px solid rgba(107,203,119,.3)", borderRadius: 10, padding: "10px 14px", marginBottom: 14 }}>
                <div style={{ fontWeight: 800, color: "var(--accent3)", fontSize: ".9rem" }}>🎉 Winners</div>
                {winners.map((w, i) => (
                  <div key={i} style={{ fontSize: ".9rem", marginTop: 4 }}>
                    {["🥇", "🥈", "🥉"][i] || "🎖"} {w.name}
                  </div>
                ))}
              </div>
            )}
            <div className="player-list">
              {Object.values(players).map((p) => (
                <div key={p.name} className="player-chip" style={{ borderLeft: `3px solid ${getColor(p.name)}` }}>
                  {winners.find((w) => w.name === p.name) ? "🏆 " : ""}{p.name}
                  <span style={{ color: "var(--accent4)", fontSize: ".8rem" }}>{p.lines || 0} lines</span>
                  <button className="kick-btn" onClick={() => kickPlayer(p.name)}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {hostTab === "scores" && (
          <div className="card">
            <div className="section-title">Live Scoreboard</div>
            <div className="scoreboard">
              {sortedPlayers.slice(0, 10).map((p, i) => (
                <div key={p.name} className="score-row">
                  <span className={`score-rank ${i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : ""}`}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                  </span>
                  <span className="score-name">{p.name}</span>
                  <span style={{ fontSize: ".8rem", color: "var(--muted)" }}>{p.lines || 0} lines</span>
                  <span className="score-pts">{p.score || 0} pts</span>
                </div>
              ))}
              {sortedPlayers.length === 0 && <div className="muted fs14">No players yet.</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
