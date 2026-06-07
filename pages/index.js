import Link from "next/link";

export default function Home() {
  return (
    <div className="app">
      <div style={{ textAlign: "center", maxWidth: 480, width: "100%" }}>
        <div className="logo">🎱 BingoConnect</div>
        <div className="logo-sub">Kahoot-style Cultural Bingo for classrooms</div>
        <div className="flex flex-col gap16">
          <Link href="/host" className="btn btn-primary">
            🎓 I&apos;m a Teacher / Host
          </Link>
          <Link href="/join" className="btn btn-secondary">
            🎮 Join a Game
          </Link>
        </div>
        <div className="mt28" style={{ color: "var(--muted)", fontSize: ".8rem" }}>
          No account required · Works on any device · 100–300 players
        </div>
      </div>
    </div>
  );
}
