import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { db } from "../lib/firebase";
import { ref, get, set, update } from "firebase/database";
import { buildBoard } from "../lib/game";

export default function Join() {
  const router = useRouter();
  const [joinPin, setJoinPin] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const joinGame = async () => {
    setError("");
    if (!joinPin || joinPin.length !== 6) { setError("❌ Enter a 6-digit PIN."); return; }
    if (!nickname.trim()) { setError("❌ Please enter a nickname."); return; }
    setLoading(true);

    try {
      const roomSnap = await get(ref(db, `rooms/${joinPin}`));
      if (!roomSnap.exists()) { setError("❌ Room not found. Check the PIN!"); setLoading(false); return; }

      const room = roomSnap.val();
      if (room.status === "ended") { setError("❌ This game has already ended."); setLoading(false); return; }

      const name = nickname.trim();
      const playerSnap = await get(ref(db, `rooms/${joinPin}/players/${name}`));
      if (playerSnap.exists()) { setError("❌ That nickname is taken!"); setLoading(false); return; }

      const board = buildBoard(room.prompts, room.boardSize);

      await set(ref(db, `rooms/${joinPin}/players/${name}`), {
        name,
        board,
        lines: 0,
        score: 0,
        joinedAt: Date.now(),
      });

      router.push(`/game?pin=${joinPin}&name=${encodeURIComponent(name)}`);
    } catch (err) {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div style={{ maxWidth: 400, width: "100%" }}>
        <Link href="/" className="back-btn">← Back</Link>
        <div className="fredoka" style={{ fontSize: "2.2rem", marginBottom: 4 }}>Join a Game</div>
        <div className="muted mt4 mb20">Enter the PIN your teacher shared.</div>

        <div className="card">
          <label className="label">Game PIN</label>
          <input
            className="input"
            style={{ fontSize: "1.8rem", fontFamily: "'Fredoka One'", letterSpacing: ".1em", textAlign: "center" }}
            placeholder="000000"
            value={joinPin}
            onChange={(e) => setJoinPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
          />

          <div className="mt16" />
          <label className="label">Your Nickname</label>
          <input
            className="input"
            placeholder="e.g. Ying, Alex, Kai…"
            value={nickname}
            onChange={(e) => setNickname(e.target.value.slice(0, 20))}
            onKeyDown={(e) => e.key === "Enter" && joinGame()}
          />

          {error && <div className="error-msg">{error}</div>}

          <div className="mt16" />
          <button className="btn btn-success btn-full" onClick={joinGame} disabled={loading}>
            {loading ? "Joining…" : "Join Game →"}
          </button>
        </div>
      </div>
    </div>
  );
}
