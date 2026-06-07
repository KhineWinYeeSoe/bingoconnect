import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { db } from "../lib/firebase";
import { ref, onValue, update, off, push } from "firebase/database";
import { checkLines, getColor } from "../lib/game";

export default function Game() {
  const router = useRouter();
  const { pin, name } = router.query;

  const [room, setRoom] = useState(null);
  const [board, setBoard] = useState([]);
  const [lines, setLines] = useState([]);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState("lobby");
  const [currentPrompt, setCurrentPrompt] = useState(null);
  const [won, setWon] = useState(false);

  // Listen to room state
  useEffect(() => {
    if (!pin) return;
    const roomRef = ref(db, `rooms/${pin}`);
    const unsub = onValue(roomRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.val();
      setRoom(data);
      setStatus(data.status);
      if (data.status === "ended") {
        router.push(`/results?pin=${pin}`);
      }
      if (data.currentPromptIdx >= 0 && data.prompts) {
        setCurrentPrompt(data.prompts[data.currentPromptIdx]);
      }
    });
    return () => off(roomRef);
  }, [pin]);

  // Listen to own board
  useEffect(() => {
    if (!pin || !name) return;
    const playerRef = ref(db, `rooms/${pin}/players/${name}`);
    const unsub = onValue(playerRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.val();
      setBoard(data.board || []);
      setLines(data.lines || 0);
      setScore(data.score || 0);
    });
    return () => off(playerRef);
  }, [pin, name]);

  const toggleCell = async (idx) => {
    if (!board[idx] || board[idx].free) return;
    const nb = board.map((c, i) =>
      i === idx ? { ...c, marked: !c.marked } : c
    );
    const completedLines = checkLines(nb, room?.boardSize || 5);
    const newLineCount = completedLines.length;

    // Mark winning cells
    completedLines.forEach((line) =>
      line.forEach((i) => { nb[i] = { ...nb[i], winning: true }; })
    );

    let newScore = score;
    let isWinner = false;
    if (newLineCount >= 2 && lines < 2) {
      newScore += 100;
      isWinner = true;
    }

    await update(ref(db, `rooms/${pin}/players/${name}`), {
      board: nb,
      lines: newLineCount,
      score: newScore,
    });

    if (isWinner && !won) {
      setWon(true);
      await push(ref(db, `rooms/${pin}/winners`), { name, score: newScore, time: Date.now() });
      router.push(`/results?pin=${pin}&winner=1&name=${encodeURIComponent(name)}`);
    }
  };

  const size = room?.boardSize || 5;

  if (status === "lobby") {
    return (
      <div className="app">
        <div style={{ textAlign: "center", maxWidth: 400, width: "100%" }}>
          <div className="fredoka" style={{ fontSize: "2rem", marginBottom: 8 }}>Hey, {name}! 👋</div>
          <div className="muted mb20">Waiting for the host to start the game…</div>
          <div className="card mb16">
            <div className="flex items-center justify-between">
              <div>
                <div className="label">Game PIN</div>
                <div className="fredoka" style={{ fontSize: "2rem", color: "var(--accent2)" }}>{pin}</div>
              </div>
              <div>
                <div className="label">Status</div>
                <div style={{ fontWeight: 800, color: "var(--accent3)" }}>⏳ Waiting</div>
              </div>
            </div>
          </div>
          <div className="info-msg">This page will automatically update when the host starts</div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <div style={{ maxWidth: 640, width: "100%" }}>
        <div className="flex items-center justify-between mb16">
          <div style={{ fontWeight: 800, fontSize: "1.05rem" }}>
            🎮 {name}
          </div>
          <div style={{ background: "var(--card2)", padding: "6px 14px", borderRadius: 50, fontWeight: 700, fontSize: ".9rem", color: "var(--accent2)" }}>
            {score} pts
          </div>
        </div>

        <div className="prompt-banner">
          <div className="prompt-label-sm">Current Prompt</div>
          <div className={`prompt-text ${!currentPrompt ? "none" : ""}`}>
            {currentPrompt || "Waiting for host to reveal a prompt…"}
          </div>
        </div>

        <div className="lines-indicator">
          <div className={`line-dot ${lines >= 1 ? "complete" : ""}`} />
          <div className={`line-dot ${lines >= 2 ? "complete" : ""}`} />
          <div style={{ fontSize: ".85rem", color: "var(--muted)", fontWeight: 600 }}>
            {lines < 2 ? `${lines}/2 lines — keep going!` : "🎉 BINGO! 2 lines complete!"}
          </div>
        </div>

        <div className={`bingo-grid grid${size}`}>
          {board.map((cell, idx) => (
            <div
              key={idx}
              className={`bingo-cell ${cell.free ? "free" : ""} ${cell.marked && !cell.free ? "marked" : ""} ${cell.winning ? "winning" : ""}`}
              onClick={() => toggleCell(idx)}
            >
              {cell.text}
            </div>
          ))}
        </div>

        <div style={{ fontSize: ".8rem", color: "var(--muted)", textAlign: "center" }}>
          Tap a square if it applies to you · Get 2 lines to win 🎯
        </div>
      </div>
    </div>
  );
}
