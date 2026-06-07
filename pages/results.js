import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { db } from "../lib/firebase";
import { ref, onValue, off } from "firebase/database";
import Confetti from "../components/Confetti";

export default function Results() {
  const router = useRouter();
  const { pin, winner, name } = router.query;
  const [winners, setWinners] = useState([]);
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    if (!pin) return;
    const winnersRef = ref(db, `rooms/${pin}/winners`);
    const unsub = onValue(winnersRef, (snap) => {
      if (snap.exists()) setWinners(Object.values(snap.val()).sort((a, b) => a.time - b.time));
    });
    return () => off(winnersRef);
  }, [pin]);

  useEffect(() => {
    if (!pin) return;
    const playersRef = ref(db, `rooms/${pin}/players`);
    const unsub = onValue(playersRef, (snap) => {
      if (snap.exists()) {
        setPlayers(Object.values(snap.val()).sort((a, b) => (b.score || 0) - (a.score || 0)));
      }
    });
    return () => off(playersRef);
  }, [pin]);

  const isWinner = winner === "1";

  return (
    <div className="app">
      {isWinner && <Confetti />}
      <div style={{ textAlign: "center", maxWidth: 480, width: "100%" }}>
        <span className="winner-emoji">{isWinner ? "🎊" : "🏁"}</span>
        <div className="winner-title">{isWinner ? "BINGO!" : "Game Over!"}</div>
        {isWinner && <div className="winner-name">{name}</div>}

        {winners.length > 0 && (
          <div className="card mb20">
            <div className="section-title">🏆 Winners</div>
            <div className="scoreboard">
              {winners.slice(0, 3).map((w, i) => (
                <div key={i} className="score-row">
                  <span className={`score-rank ${i === 0 ? "gold" : i === 1 ? "silver" : "bronze"}`}>
                    {["🥇", "🥈", "🥉"][i]}
                  </span>
                  <span className="score-name">{w.name}</span>
                  <span className="score-pts">{w.score} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {players.length > 0 && (
          <div className="card mb20">
            <div className="section-title">Full Scoreboard</div>
            <div className="scoreboard">
              {players.slice(0, 10).map((p, i) => (
                <div key={p.name} className="score-row">
                  <span className={`score-rank ${i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : ""}`}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                  </span>
                  <span className="score-name">{p.name}</span>
                  <span style={{ fontSize: ".8rem", color: "var(--muted)" }}>{p.lines || 0} lines</span>
                  <span className="score-pts">{p.score || 0} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <Link href="/" className="btn btn-primary btn-full">
          🏠 Back to Home
        </Link>
      </div>
    </div>
  );
}
