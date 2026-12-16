
"use client";

import { useEffect, useMemo, useState } from "react";

type Game = {
  id: string;
  title: string;
  emoji: string;
  category: string;
  description: string;
  difficulty: string;
  xp: number;
  time: string;
  objective: string;
};

const GAMES: Game[] = [
  { id: "caesar", title: "Caesar Cipher", emoji: "🏛️", category: "Clasice", description: "Criptează mesaje prin deplasarea literelor alfabetului.", difficulty: "Începător", xp: 100, time: "10 min", objective: "Aplică o deplasare numerică pentru a transforma fiecare literă a mesajului." },
  { id: "vigenere", title: "Vigenère Cipher", emoji: "🔑", category: "Clasice", description: "Descoperă criptarea polialfabetică folosind o cheie.", difficulty: "Intermediar", xp: 150, time: "15 min", objective: "Folosește o cheie secretă pentru a cripta și decripta un mesaj." },
  { id: "playfair", title: "Playfair Cipher", emoji: "🔠", category: "Clasice", description: "Explorează criptarea folosind o matrice de 5 × 5.", difficulty: "Intermediar", xp: 150, time: "15 min", objective: "Învață regulile de criptare a perechilor de litere într-o matrice." },
  { id: "enigma", title: "Enigma Machine", emoji: "⚙️", category: "Clasice", description: "Explorează mecanismul mașinii Enigma și rotoarele sale.", difficulty: "Avansat", xp: 250, time: "20 min", objective: "Înțelege rolul rotoarelor, reflectorului și configurației mașinii Enigma." },
  { id: "aes", title: "AES Encryption", emoji: "🛡️", category: "Simetrice", description: "Descoperă transformările din algoritmul AES.", difficulty: "Avansat", xp: 250, time: "25 min", objective: "Explorează SubBytes, ShiftRows, MixColumns și AddRoundKey." },
  { id: "des", title: "DES / 3DES", emoji: "🔐", category: "Simetrice", description: "Analizează structura Feistel și rundele DES.", difficulty: "Avansat", xp: 200, time: "20 min", objective: "Studiază permutările, subcheile și rundele algoritmului DES." },
  { id: "sha", title: "SHA-256", emoji: "🧬", category: "Hash", description: "Generează hash-uri și verifică integritatea datelor.", difficulty: "Intermediar", xp: 150, time: "15 min", objective: "Generează amprenta digitală SHA-256 a unui mesaj." },
  { id: "md5", title: "MD5 Challenge", emoji: "🔬", category: "Hash", description: "Analizează amprente digitale și vulnerabilități MD5.", difficulty: "Intermediar", xp: 150, time: "15 min", objective: "Explorează funcția hash MD5 și limitele sale de securitate." },
  { id: "rsa", title: "RSA Cryptography", emoji: "🗝️", category: "Asimetrice", description: "Descoperă criptarea cu chei publice și private.", difficulty: "Avansat", xp: 250, time: "25 min", objective: "Înțelege generarea cheilor și operațiile matematice RSA." },
  { id: "dh", title: "Diffie-Hellman", emoji: "🤝", category: "Asimetrice", description: "Stabilește o cheie secretă printr-un canal public.", difficulty: "Avansat", xp: 200, time: "20 min", objective: "Explorează schimbul de chei între două entități." },
  { id: "mitm", title: "Man-in-the-Middle", emoji: "🕵️", category: "Securitate", description: "Identifică interceptarea unei conexiuni securizate.", difficulty: "Avansat", xp: 300, time: "20 min", objective: "Identifică riscurile unui atac de tip Man-in-the-Middle." },
  { id: "ctf", title: "Crypto CTF", emoji: "🏆", category: "Securitate", description: "Rezolvă provocări criptografice și găsește mesajul secret.", difficulty: "Expert", xp: 350, time: "30 min", objective: "Aplică metode de analiză și decriptare pentru a descoperi flag-ul." },
];

const CATEGORIES = ["Toate", "Clasice", "Simetrice", "Hash", "Asimetrice", "Securitate"];

export default function Home() {
  const [category, setCategory] = useState("Toate");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Game | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [started, setStarted] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [secretKey, setSecretKey] = useState("3");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"Misiune" | "Teorie">("Misiune");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCompleted = JSON.parse(localStorage.getItem("cryptolab-completed") || "[]");
      const savedStarted = JSON.parse(localStorage.getItem("cryptolab-started") || "[]");

      setCompleted(Array.isArray(savedCompleted) ? savedCompleted : []);
      setStarted(Array.isArray(savedStarted) ? savedStarted : []);
    } catch {
      setCompleted([]);
      setStarted([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem("cryptolab-completed", JSON.stringify(completed));
    localStorage.setItem("cryptolab-started", JSON.stringify(started));
  }, [completed, started, loaded]);

  const filteredGames = useMemo(() => {
    const query = search.trim().toLowerCase();

    return GAMES.filter((game) => {
      const matchesCategory = category === "Toate" || game.category === category;
      const matchesSearch =
        game.title.toLowerCase().includes(query) ||
        game.description.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

  const earnedXP = GAMES
    .filter((game) => completed.includes(game.id))
    .reduce((total, game) => total + game.xp, 0);

  const progress = Math.round((completed.length / GAMES.length) * 100);
  const level = Math.floor(earnedXP / 300) + 1;
  const levelProgress = (earnedXP % 300) / 3;
  const nextLevelXP = 300 - (earnedXP % 300);

  function openGame(game: Game) {
    setSelected(game);
    setMessage("");
    setSecretKey(game.id === "caesar" ? "3" : "");
    setResult("");
    setError("");
    setTab("Misiune");
    setStarted((previous) =>
      previous.includes(game.id) ? previous : [...previous, game.id]
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goHome() {
    setSelected(null);
    setResult("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function caesarCipher(direction: 1 | -1) {
    const shift = Number(secretKey);

    if (!message.trim()) {
      setError("Introdu un mesaj înainte de a continua.");
      setResult("");
      return;
    }

    if (!Number.isInteger(shift) || shift < 0 || shift > 25) {
      setError("Cheia trebuie să fie un număr între 0 și 25.");
      setResult("");
      return;
    }

    const output = message.replace(/[a-z]/gi, (char) => {
      const base = char === char.toUpperCase() ? 65 : 97;
      const position = char.charCodeAt(0) - base;
      const transformed = (position + direction * shift + 26) % 26;
      return String.fromCharCode(base + transformed);
    });

    setResult(output);
    setError("");
  }

  function vigenereCipher(direction: 1 | -1) {
    const key = secretKey.toUpperCase().replace(/[^A-Z]/g, "");

    if (!message.trim()) {
      setError("Introdu un mesaj înainte de a continua.");
      setResult("");
      return;
    }

    if (!key) {
      setError("Introdu o cheie formată din litere.");
      setResult("");
      return;
    }

    let index = 0;

    const output = message.replace(/[a-z]/gi, (char) => {
      const base = char === char.toUpperCase() ? 65 : 97;
      const shift = key.charCodeAt(index % key.length) - 65;
      index += 1;

      const position = char.charCodeAt(0) - base;
      const transformed = (position + direction * shift + 26) % 26;

      return String.fromCharCode(base + transformed);
    });

    setResult(output);
    setError("");
  }

  async function generateHash() {
    if (!message.trim()) {
      setError("Introdu textul pentru generarea hash-ului.");
      setResult("");
      return;
    }

    if (!globalThis.crypto?.subtle) {
      setError("SHA-256 necesită un browser securizat (HTTPS sau localhost).");
      setResult("");
      return;
    }

    try {
      const data = new TextEncoder().encode(message);
      const digest = await globalThis.crypto.subtle.digest("SHA-256", data);

      const hash = Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      setResult(hash);
      setError("");
    } catch {
      setError("Nu s-a putut genera hash-ul. Încearcă din nou.");
      setResult("");
    }
  }

  function finishGame() {
    if (!selected || completed.includes(selected.id)) return;

    setCompleted((previous) => [...previous, selected.id]);
  }

  async function copyResult() {
    if (!result) return;

    try {
      await navigator.clipboard.writeText(result);
      setError("Rezultatul a fost copiat.");
    } catch {
      setError("Copierea nu este disponibilă în acest browser.");
    }
  }

  function resetProgress() {
    const confirmed = window.confirm("Vrei să ștergi tot progresul salvat?");
    if (!confirmed) return;

    setCompleted([]);
    setStarted([]);
    setSelected(null);
  }

  return (
    <main className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">C</div>
          <div>
            <b>CRYPTOLAB</b>
            <small>PLAY · LEARN · DECRYPT</small>
          </div>
        </div>

        <div className="nav-label">PLATFORMĂ</div>
        <button className={!selected ? "nav active" : "nav"} onClick={goHome}>
          <span>⌂</span> Acasă
        </button>
        <button className="nav" onClick={() => { goHome(); setCategory("Toate"); }}>
          <span>🎮</span> Toate jocurile
        </button>
        <button className="nav" onClick={() => { goHome(); setCategory("Securitate"); }}>
          <span>🛡️</span> Cyber challenges
        </button>
        <button className="nav" onClick={() => { goHome(); setCategory("Hash"); }}>
          <span>🧬</span> Hash Lab
        </button>

        <div className="nav-label profile-label">PROGRESUL MEU</div>
        <div className="level-card">
          <div className="level-head">
            <span>PLAYER LEVEL</span>
            <b>LVL {level}</b>
          </div>
          <strong>{String(level).padStart(2, "0")}</strong>
          <div className="level-track">
            <span style={{ width: `${levelProgress}%` }} />
          </div>
          <div className="level-foot">
            <span>{earnedXP} XP</span>
            <span>{nextLevelXP} XP până la nivelul următor</span>
          </div>
        </div>

        <div className="side-bottom">
          <span className="online" />
          <div>
            <b>Crypto Explorer</b>
            <small>Learning mode active</small>
          </div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <div className="breadcrumb">
            CRYPTOLAB <span>/</span> {selected ? selected.title.toUpperCase() : "DASHBOARD"}
          </div>
          <div className="top-right">
            <div className="xp-pill">✦ {earnedXP} XP</div>
            <div className="avatar">P</div>
          </div>
        </header>

        <div className="content">
          {!selected ? (
            <>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow"><span /> CRYPTOGRAPHY GAME PLATFORM</div>
                  <h1>Descifrează.<br /><em>Depășește limitele.</em></h1>
                  <p>
                    Intră în lumea criptografiei. Rezolvă misiuni, descoperă
                    algoritmi și învață mecanismele din spatele securității digitale.
                  </p>
                  <button
                    className="primary"
                    onClick={() => document.getElementById("games")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    Explorează jocurile <span>↗</span>
                  </button>
                  <div className="hero-points">
                    <span>🎮 12 jocuri</span>
                    <span>🔐 5 categorii</span>
                    <span>🏆 XP & niveluri</span>
                  </div>
                </div>

                <div className="hero-art">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="hero-core">
                    <span>🔐</span>
                    <small>SECURE ACCESS</small>
                    <b>01001011 · 01000101</b>
                  </div>
                  <div className="float-tag tag-a">AES · 256</div>
                  <div className="float-tag tag-b">RSA / SHA</div>
                  <div className="float-tag tag-c">ENCRYPTION ACTIVE</div>
                </div>
              </section>

              <section className="stats">
                <div><small>JOCURI DISPONIBILE</small><b>12</b><span>misiuni de explorat</span></div>
                <div><small>ÎNCEPUTE</small><b>{started.length.toString().padStart(2, "0")}</b><span>misiuni accesate</span></div>
                <div><small>FINALIZATE</small><b>{completed.length.toString().padStart(2, "0")}</b><span>misiuni completate</span></div>
                <div><small>PROGRES GENERAL</small><b>{progress}%</b><span>evoluția ta</span></div>
              </section>

              <section className="progress-section">
                <div className="progress-heading">
                  <div>
                    <div className="eyebrow small">EVOLUȚIA TA</div>
                    <h2>Drumul spre expert</h2>
                  </div>
                  <strong>{progress}%</strong>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="progress-foot">
                  <span>{completed.length} din {GAMES.length} jocuri finalizate</span>
                  <span>{earnedXP} XP câștigați</span>
                </div>
              </section>

              <section className="games-section" id="games">
                <div className="section-head">
                  <div>
                    <div className="eyebrow small">ALEGE-ȚI URMĂTOAREA MISIUNE</div>
                    <h2>Explorează jocurile</h2>
                    <p>Învață prin practică. Avansează la fiecare provocare.</p>
                  </div>
                  <div className="search">
                    <span>⌕</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Caută un joc..."
                    />
                  </div>
                </div>

                <div className="filters">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item}
                      className={category === item ? "filter chosen" : "filter"}
                      onClick={() => setCategory(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="game-grid">
                  {filteredGames.map((game) => (
                    <article className="game-card" key={game.id}>
                      <button
                        className={`game-art ${game.category.toLowerCase()}`}
                        onClick={() => openGame(game)}
                        aria-label={`Deschide ${game.title}`}
                      >
                        <span className="game-emoji">{game.emoji}</span>
                        <span className="game-number">
                          {String(GAMES.indexOf(game) + 1).padStart(2, "0")}
                        </span>
                        <span className="play">JOACĂ ↗</span>
                        {completed.includes(game.id) && <span className="done">✓ COMPLETAT</span>}
                      </button>

                      <div className="game-info">
                        <div className="game-meta">
                          {game.category.toUpperCase()} <span>·</span> {game.difficulty.toUpperCase()}
                        </div>
                        <h3>{game.emoji} {game.title}</h3>
                        <p>{game.description}</p>
                        <div className="game-footer">
                          <span className="reward">✦ {game.xp} XP</span>
                          <span className="duration">◷ {game.time}</span>
                          <button onClick={() => openGame(game)}>Joacă →</button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {filteredGames.length === 0 && (
                  <div className="empty">Nu am găsit jocuri pentru această căutare.</div>
                )}
              </section>

              <section className="history-section">
                <div className="section-head">
                  <div>
                    <div className="eyebrow small">ACTIVITATEA TA</div>
                    <h2>Istoric și progres</h2>
                  </div>
                  <button className="reset" onClick={resetProgress}>Resetează progresul</button>
                </div>

                <div className="history-list">
                  {started.length === 0 ? (
                    <p className="no-history">Nu ai început încă nicio misiune. Alege un joc pentru a începe!</p>
                  ) : (
                    GAMES.filter((game) => started.includes(game.id)).map((game) => (
                      <div className="history-item" key={game.id}>
                        <span className="history-emoji">{game.emoji}</span>
                        <div className="history-name">
                          <b>{game.title}</b>
                          <small>{game.category} · {game.difficulty}</small>
                        </div>
                        <span className={completed.includes(game.id) ? "status finished" : "status"}>
                          {completed.includes(game.id) ? "✓ Finalizat" : "În desfășurare"}
                        </span>
                        <button onClick={() => openGame(game)}>Continuă →</button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          ) : (
            <>
              <button className="back" onClick={goHome}>← Înapoi la jocuri</button>

              <section className="detail-hero">
                <div className="detail-emoji">{selected.emoji}</div>
                <div className="detail-copy">
                  <div className="eyebrow small">
                    MISIUNEA {GAMES.indexOf(selected) + 1} / {selected.category.toUpperCase()}
                  </div>
                  <h1>{selected.title}</h1>
                  <p>{selected.description}</p>
                  <div className="detail-badges">
                    <span>{selected.difficulty}</span>
                    <span>✦ {selected.xp} XP</span>
                    <span>◷ {selected.time}</span>
                  </div>
                  <div className="objective">
                    <small>🎯 OBIECTIVUL MISIUNII</small>
                    <p>{selected.objective}</p>
                  </div>
                </div>
              </section>

              <div className="tabs">
                <button className={tab === "Misiune" ? "tab active-tab" : "tab"} onClick={() => setTab("Misiune")}>🧪 Misiune</button>
                <button className={tab === "Teorie" ? "tab active-tab" : "tab"} onClick={() => setTab("Teorie")}>📚 Cum funcționează</button>
              </div>

              <section className="challenge">
                {tab === "Teorie" ? (
                  <>
                    <div className="eyebrow small">LEARN THE CONCEPT</div>
                    <h2>Înțelege algoritmul</h2>
                    <p>{selected.objective}</p>
                    <p>
                      Criptografia folosește algoritmi matematici pentru a proteja
                      informațiile. În funcție de algoritm, securitatea poate depinde
                      de o cheie secretă, de o pereche de chei sau de o funcție hash.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="challenge-top">
                      <span><i /> INTERACTIVE CHALLENGE</span>
                      <span>LAB / 01</span>
                    </div>
                    <h2>Testează-ți abilitățile</h2>

                    {selected.id === "caesar" && (
                      <>
                        <label>MESAJUL TĂU</label>
                        <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Scrie mesajul aici..." />
                        <label>CHEIA DE DEPLASARE (0–25)</label>
                        <input className="key-input" type="number" min="0" max="25" value={secretKey} onChange={(event) => setSecretKey(event.target.value)} />
                        <div className="actions">
                          <button className="primary" onClick={() => caesarCipher(1)}>Criptează ↗</button>
                          <button className="secondary" onClick={() => caesarCipher(-1)}>Decriptează</button>
                        </div>
                      </>
                    )}

                    {selected.id === "vigenere" && (
                      <>
                        <label>MESAJUL TĂU</label>
                        <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Scrie mesajul aici..." />
                        <label>CHEIE SECRETĂ</label>
                        <input className="key-input" value={secretKey} onChange={(event) => setSecretKey(event.target.value)} placeholder="Ex: SECRET" />
                        <div className="actions">
                          <button className="primary" onClick={() => vigenereCipher(1)}>Criptează ↗</button>
                          <button className="secondary" onClick={() => vigenereCipher(-1)}>Decriptează</button>
                        </div>
                      </>
                    )}

                    {selected.id === "sha" && (
                      <>
                        <label>TEXT PENTRU HASH</label>
                        <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Introdu textul..." />
                        <button className="primary" onClick={generateHash}>Generează SHA-256 ↗</button>
                      </>
                    )}

                    {!["caesar", "vigenere", "sha"].includes(selected.id) && (
                      <div className="coming">
                        <span>🚧 MODUL ÎN DEZVOLTARE</span>
                        <h3>Simulatorul se pregătește.</h3>
                        <p>
                          Modulul este prezent în platformă, dar simulatorul interactiv
                          specific acestui algoritm nu este încă implementat.
                        </p>
                      </div>
                    )}

                    {error && <div className="error">{error}</div>}

                    {result && (
                      <div className="result">
                        <div>
                          <b>REZULTAT</b>
                          <button onClick={copyResult}>Copiază</button>
                        </div>
                        <p>{result}</p>
                      </div>
                    )}

                    <div className="mission-bottom">
                      <div>
                        <small>RECOMPENSĂ</small>
                        <b>✦ {selected.xp} XP</b>
                      </div>
                      <button
                        className="complete"
                        onClick={finishGame}
                        disabled={completed.includes(selected.id)}
                      >
                        {completed.includes(selected.id) ? "✓ Misiune completată" : "Marchează misiunea completă"}
                      </button>
                    </div>
                  </>
                )}
              </section>
            </>
          )}

          <footer>
            <b>CRYPTOLAB</b>
            <span>LEARN THE CODE. MASTER THE GAME.</span>
            <span>2026</span>
          </footer>
        </div>
      </section>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap');

        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; width: 100%; }
        body { margin: 0; width: 100%; max-width: 100%; overflow-x: hidden; background: #f7f8ff; color: #292a50; font-family: 'DM Sans', sans-serif; }
        button { font: inherit; cursor: pointer; }
        button:disabled { cursor: default; opacity: .7; }

        .app { display: flex; min-height: 100vh; width: 100%; overflow: hidden; background: radial-gradient(ellipse at 75% 0%, #eeeaff 0%, transparent 35%), #f8f9ff; }
        .sidebar { width: 235px; flex: 0 0 235px; min-height: 100vh; background: #fff; border-right: 1px solid #ececf5; padding: 26px 17px; display: flex; flex-direction: column; }
        .brand { display: flex; align-items: center; gap: 11px; padding: 0 6px 45px; }
        .brand-mark { width: 39px; height: 39px; display: grid; place-items: center; border-radius: 11px; background: linear-gradient(135deg,#6739e8,#a25bef); color: #fff; font: 700 23px 'Space Grotesk'; }
        .brand b { display: block; font: 700 15px 'Space Grotesk'; letter-spacing: 1.6px; color: #292a50; }
        .brand small { display: block; font-size: 7px; color: #a0a0b7; letter-spacing: 1.1px; margin-top: 4px; }
        .nav-label { color: #a0a0b8; font-size: 8px; letter-spacing: 1.5px; font-weight: 800; padding: 0 9px 12px; }
        .nav { width: 100%; border: 0; background: transparent; padding: 12px; border-radius: 9px; text-align: left; color: #777995; font-size: 11px; margin-bottom: 5px; }
        .nav span { display: inline-block; width: 22px; }
        .nav.active { background: linear-gradient(100deg,#713de8,#9951ee); color: white; }
        .nav:hover:not(.active) { background: #f5f1ff; color: #7541dc; }
        .profile-label { margin-top: 33px; }
        .level-card { padding: 15px; background: linear-gradient(145deg,#f6f0ff,#eef5ff); border: 1px solid #ece5ff; border-radius: 12px; }
        .level-head { display: flex; justify-content: space-between; color: #8281a0; font-size: 8px; }
        .level-head b { color: #7744df; }
        .level-card > strong { display: block; font: 700 35px 'Space Grotesk'; color: #6939c9; margin: 9px 0; }
        .level-track,.progress-track { height: 6px; background: #e9e3f6; border-radius: 9px; overflow: hidden; }
        .level-track span,.progress-track span { display: block; height: 100%; background: linear-gradient(90deg,#7642e8,#42c4ed); border-radius: 9px; transition: width .3s; }
        .level-foot { display: flex; justify-content: space-between; gap: 4px; color: #9795ad; font-size: 7px; margin-top: 9px; }
        .side-bottom { display: flex; align-items: center; gap: 10px; margin-top: auto; padding: 17px 4px 0; border-top: 1px solid #efeff5; }
        .online { width: 8px; height: 8px; background: #49b58c; border-radius: 50%; }
        .side-bottom b,.side-bottom small { display: block; }
        .side-bottom b { font-size: 9px; color: #4b4c70; }
        .side-bottom small { color: #a0a0b5; font-size: 8px; margin-top: 3px; }

        .main { flex: 1; min-width: 0; }
        .topbar { height: 66px; padding: 0 4%; display: flex; justify-content: space-between; align-items: center; background: #ffffffdc; border-bottom: 1px solid #ededf6; }
        .breadcrumb { color: #9293ad; font-size: 8px; font-weight: 800; letter-spacing: 1.3px; }
        .breadcrumb span { color: #c5c4d6; padding: 0 8px; }
        .top-right { display: flex; align-items: center; gap: 13px; }
        .xp-pill { padding: 9px 13px; border-radius: 20px; background: #f1eaff; color: #713ed7; font-size: 9px; font-weight: 800; }
        .avatar { width: 31px; height: 31px; border-radius: 50%; display: grid; place-items: center; color: white; background: linear-gradient(135deg,#7141e7,#b25bf0); font-size: 11px; font-weight: 700; }
        .content { width: 100%; max-width: 1450px; margin: auto; padding: 29px 4% 0; min-width: 0; }

        .hero { display: grid; grid-template-columns: 1fr .95fr; min-height: 290px; overflow: hidden; border: 1px solid #e9e6f8; border-radius: 17px; background: linear-gradient(110deg,#fff,#f2efff 56%,#e8f4ff); }
        .hero-copy { padding: 35px 36px 25px; }
        .eyebrow { color: #8a64d5; font-size: 8px; font-weight: 800; letter-spacing: 1.6px; }
        .eyebrow > span { display: inline-block; width: 17px; height: 2px; margin-right: 7px; background: #8d5be9; vertical-align: middle; }
        .hero h1 { margin: 20px 0 13px; color: #27294e; font: 700 clamp(32px,3.2vw,45px)/1.12 'Space Grotesk'; letter-spacing: -1.9px; }
        .hero h1 em { color: #8045e8; font-style: normal; }
        .hero-copy p { max-width: 430px; color: #7e819e; font-size: 11px; line-height: 1.8; }
        .primary { border: 0; border-radius: 8px; padding: 12px 17px; margin-top: 12px; color: white; background: linear-gradient(100deg,#713be6,#9b53ed); font-size: 9px; font-weight: 800; }
        .primary:hover { filter: brightness(1.07); }
        .hero-points { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 24px; color: #9695ad; font-size: 8px; }
        .hero-art { position: relative; min-height: 290px; overflow: hidden; background: radial-gradient(ellipse at 50% 50%,#fff 0%,#e7e1ff 37%,#dceeff 70%,#f8f7ff 100%); }
        .hero-art:before,.hero-art:after { content: ""; position: absolute; width: 300px; height: 300px; left: 50%; top: 50%; transform: translate(-50%,-50%) rotate(-25deg); border: 1px solid #9c7ae744; border-radius: 50%; }
        .hero-art:after { width: 380px; height: 170px; transform: translate(-50%,-50%) rotate(35deg); border-color: #57bfe944; }
        .orbit { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); border: 1px solid #9875e75c; border-radius: 50%; }
        .orbit-one { width: 220px; height: 220px; }
        .orbit-two { width: 160px; height: 160px; border-color: #5abfe966; }
        .hero-core { position: absolute; z-index: 2; width: 180px; height: 180px; left: 50%; top: 50%; transform: translate(-50%,-50%) rotate(-5deg); border: 1px solid white; border-radius: 21px; background: linear-gradient(145deg,#ffffffdf,#e4e6ffc9); box-shadow: 0 20px 45px #5544a42b; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
        .hero-core > span { font-size: 65px; }
        .hero-core small { color: #5a9c9b; font-size: 7px; letter-spacing: 1.3px; }
        .hero-core b { color: #7084b8; font: 7px monospace; }
        .float-tag { position: absolute; z-index: 3; padding: 9px 12px; border-radius: 8px; background: #ffffffdf; border: 1px solid white; color: #6543ba; font-size: 8px; font-weight: 800; }
        .tag-a { top: 20%; left: 10%; transform: rotate(-8deg); }
        .tag-b { right: 8%; top: 27%; transform: rotate(7deg); }
        .tag-c { bottom: 16%; left: 12%; color: #3d9b91; transform: rotate(5deg); }

        .stats { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); margin-top: 14px; border: 1px solid #eeedf5; border-radius: 12px; background: white; }
        .stats > div { padding: 16px 19px; border-right: 1px solid #f0eff5; min-width: 0; }
        .stats > div:last-child { border: 0; }
        .stats small,.stats span { display: block; color: #a0a0b6; font-size: 7px; letter-spacing: .9px; }
        .stats b { display: block; color: #35345f; font: 700 25px 'Space Grotesk'; margin: 6px 0 2px; }
        .progress-section { margin-top: 16px; padding: 20px; background: #fff; border: 1px solid #eeedf5; border-radius: 12px; }
        .progress-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
        .progress-heading h2 { font: 700 18px 'Space Grotesk'; margin: 6px 0 0; color: #292a50; }
        .progress-heading > strong { color: #7944df; font: 700 23px 'Space Grotesk'; }
        .progress-foot { display: flex; justify-content: space-between; margin-top: 9px; color: #9292aa; font-size: 8px; }

        .games-section,.history-section { padding-top: 40px; }
        .section-head { display: flex; justify-content: space-between; align-items: end; gap: 20px; }
        .eyebrow.small { font-size: 8px; }
        .section-head h2 { color: #292a50; font: 700 25px 'Space Grotesk'; margin: 8px 0 5px; }
        .section-head p { color: #8c8da8; font-size: 10px; margin: 0; }
        .search { height: 38px; width: 225px; display: flex; align-items: center; gap: 9px; padding: 0 12px; border: 1px solid #e8e7f2; border-radius: 9px; background: white; color: #8b8ba8; }
        .search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: #34365b; font-size: 9px; }
        .filters { display: flex; flex-wrap: wrap; gap: 7px; margin: 20px 0 17px; }
        .filter { border: 1px solid #e8e6f2; background: white; color: #81819e; padding: 9px 13px; border-radius: 8px; font-size: 9px; }
        .filter.chosen { background: #7541e8; color: white; border-color: #7541e8; }
        .game-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 17px; width: 100%; }
        .game-card { min-width: 0; overflow: hidden; border: 1px solid #eae8f3; background: white; border-radius: 13px; transition: transform .2s,box-shadow .2s; }
        .game-card:hover { transform: translateY(-4px); box-shadow: 0 15px 28px #51458c17; }
        .game-art { position: relative; display: grid; place-items: center; width: 100%; height: 165px; padding: 0; overflow: hidden; border: 0; background: linear-gradient(135deg,#f0e9ff,#dceaff); }
        .game-art.clasice { background: linear-gradient(135deg,#f0e9ff,#dceaff); }
        .game-art.simetrice { background: linear-gradient(135deg,#e1f7f6,#e2eaff); }
        .game-art.hash { background: linear-gradient(135deg,#e4edff,#d7f0ff); }
        .game-art.asimetrice { background: linear-gradient(135deg,#f8f0df,#e9e8fa); }
        .game-art.securitate { background: linear-gradient(135deg,#f9eaff,#e6e5ff); }
        .game-emoji { font-size: 72px; filter: drop-shadow(0 12px 12px #45416b25); transition: transform .25s; }
        .game-card:hover .game-emoji { transform: scale(1.12) rotate(-5deg); }
        .game-number { position: absolute; top: 10px; left: 10px; background: #ffffffdf; color: #6545ba; padding: 6px 8px; border-radius: 6px; font-size: 8px; font-weight: 800; }
        .play { position: absolute; right: 11px; bottom: 11px; padding: 7px 10px; border-radius: 20px; background: white; color: #6838d3; font-size: 8px; font-weight: 800; }
        .done { position: absolute; top: 10px; right: 10px; padding: 6px 8px; border-radius: 6px; background: #e5fff2; color: #26865f; font-size: 7px; font-weight: 800; }
        .game-info { padding: 14px 15px 13px; }
        .game-meta { display: flex; gap: 7px; color: #9474cf; font-size: 7px; font-weight: 800; letter-spacing: .8px; }
        .game-meta span { color: #c4bfd2; }
        .game-info h3 { margin: 8px 0 5px; color: #2d2e55; font: 700 16px 'Space Grotesk'; }
        .game-info p { min-height: 31px; margin: 0; color: #898ba5; font-size: 9px; line-height: 1.7; }
        .game-footer { display: flex; align-items: center; gap: 10px; border-top: 1px solid #f0eff5; margin-top: 12px; padding-top: 11px; }
        .reward { color: #8857d9; font-size: 8px; font-weight: 800; }
        .duration { color: #a0a1b4; font-size: 8px; }
        .game-footer button { margin-left: auto; border: 0; background: #f1eaff; color: #6f3bd9; border-radius: 7px; padding: 8px 11px; font-size: 8px; font-weight: 800; }
        .game-footer button:hover { background: #7541e8; color: white; }
        .empty { background: white; border: 1px solid #eee; padding: 30px; text-align: center; color: #8889a4; border-radius: 10px; font-size: 11px; }

        .reset { border: 1px solid #e8e3f2; background: white; color: #8a729e; padding: 9px 12px; border-radius: 8px; font-size: 9px; }
        .history-list { margin-top: 16px; padding: 4px 17px; background: white; border: 1px solid #eeedf5; border-radius: 12px; }
        .history-item { display: flex; align-items: center; gap: 13px; padding: 13px 0; border-bottom: 1px solid #f1eff6; }
        .history-item:last-child { border-bottom: 0; }
        .history-emoji { width: 38px; height: 38px; display: grid; place-items: center; background: #f3efff; border-radius: 10px; font-size: 20px; }
        .history-name { flex: 1; min-width: 0; }
        .history-name b,.history-name small { display: block; }
        .history-name b { color: #414166; font-size: 10px; }
        .history-name small { margin-top: 4px; color: #9a99ae; font-size: 8px; }
        .status { color: #aa8849; background: #fff7e6; border-radius: 20px; padding: 6px 9px; font-size: 8px; }
        .status.finished { color: #328361; background: #eaf8f1; }
        .history-item > button { border: 0; background: transparent; color: #7644d4; font-size: 9px; font-weight: 700; }
        .no-history { color: #9695ac; font-size: 10px; padding: 15px 0; }

        .back { border: 0; background: transparent; color: #7650c5; font-size: 10px; padding: 10px 0 20px; }
        .detail-hero { display: grid; grid-template-columns: 180px 1fr; gap: 24px; align-items: center; padding: 23px; background: white; border: 1px solid #eae8f3; border-radius: 15px; }
        .detail-emoji { width: 170px; height: 170px; display: grid; place-items: center; background: linear-gradient(135deg,#f0e9ff,#dceeff); border-radius: 15px; font-size: 83px; }
        .detail-copy h1 { font: 700 34px 'Space Grotesk'; color: #292a50; margin: 13px 0; }
        .detail-copy > p { color: #8586a1; font-size: 11px; line-height: 1.8; }
        .detail-badges { display: flex; gap: 8px; flex-wrap: wrap; margin: 17px 0; }
        .detail-badges span { padding: 8px 10px; border-radius: 7px; background: #f3efff; color: #7243ce; font-size: 8px; font-weight: 700; }
        .objective { padding: 14px; border-radius: 9px; background: #f7f6ff; border: 1px solid #eeeaff; }
        .objective small { color: #8b6bc9; font-size: 8px; letter-spacing: 1px; font-weight: 800; }
        .objective p { color: #767894; font-size: 10px; line-height: 1.7; margin: 7px 0 0; }
        .tabs { display: flex; gap: 20px; border-bottom: 1px solid #e9e7f1; margin-top: 27px; }
        .tab { border: 0; background: transparent; padding: 13px 4px; color: #9292aa; font-size: 10px; }
        .active-tab { color: #713fe0; border-bottom: 2px solid #7946e9; font-weight: 800; }
        .challenge { margin-top: 17px; padding: 23px; background: white; border: 1px solid #eae8f3; border-radius: 13px; }
        .challenge-top { display: flex; justify-content: space-between; color: #9292aa; font-size: 8px; letter-spacing: 1.2px; font-weight: 800; }
        .challenge-top i { display: inline-block; width: 6px; height: 6px; background: #47b58a; border-radius: 50%; margin-right: 6px; }
        .challenge h2 { font: 700 21px 'Space Grotesk'; color: #2c2d53; margin: 17px 0; }
        .challenge > p { max-width: 800px; color: #8586a0; font-size: 11px; line-height: 1.9; }
        .challenge label { display: block; margin: 16px 0 8px; color: #8586a2; font-size: 8px; letter-spacing: 1px; font-weight: 800; }
        .challenge textarea { width: 100%; min-height: 105px; padding: 12px; border: 1px solid #e3e1ee; border-radius: 8px; outline: 0; resize: vertical; font: 11px 'DM Sans'; color: #343657; background: #fdfdff; }
        .key-input { width: 100%; padding: 11px; border: 1px solid #e3e1ee; border-radius: 8px; outline: 0; color: #343657; }
        .challenge textarea:focus,.key-input:focus { border-color: #9a7ce0; }
        .actions { display: flex; flex-wrap: wrap; gap: 9px; }
        .secondary { border: 0; border-radius: 8px; padding: 12px 17px; margin-top: 12px; color: #7042d2; background: #f0eaff; font-size: 9px; font-weight: 800; }
        .coming { margin-top: 20px; padding: 22px; background: linear-gradient(120deg,#f8f5ff,#f0f8ff); border: 1px solid #ece7fc; border-radius: 10px; }
        .coming span { color: #8b5ae6; font-size: 8px; letter-spacing: 1.4px; font-weight: 800; }
        .coming h3 { font: 700 17px 'Space Grotesk'; color: #35345c; }
        .coming p { color: #8586a0; font-size: 10px; line-height: 1.8; }
        .error { margin-top: 12px; color: #c14f69; font-size: 10px; }
        .result { margin-top: 17px; padding: 14px; background: #f5f3ff; border: 1px solid #e8e1ff; border-radius: 9px; }
        .result > div { display: flex; justify-content: space-between; color: #8062c0; font-size: 8px; letter-spacing: 1px; }
        .result button { border: 0; background: transparent; color: #7042d2; font-size: 8px; }
        .result p { color: #42416d; font: 11px monospace; overflow-wrap: anywhere; line-height: 1.7; }
        .mission-bottom { display: flex; align-items: center; justify-content: space-between; gap: 15px; margin-top: 23px; padding-top: 17px; border-top: 1px solid #efedf5; }
        .mission-bottom small,.mission-bottom b { display: block; }
        .mission-bottom small { color: #a1a0b5; font-size: 7px; letter-spacing: 1px; }
        .mission-bottom b { color: #814be0; font-size: 12px; margin-top: 5px; }
        .complete { border: 0; border-radius: 8px; padding: 12px 15px; background: #eaf8f1; color: #328361; font-size: 9px; font-weight: 800; }
        footer { display: flex; align-items: center; gap: 12px; padding: 35px 0 22px; color: #a2a2b7; font-size: 7px; letter-spacing: 1.1px; }
        footer b { color: #7650c8; letter-spacing: 2px; font-size: 9px; }
        footer span:last-child { margin-left: auto; }

        @media(max-width:1100px) {
          .sidebar { width: 195px; flex-basis: 195px; }
          .game-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .hero-copy { padding: 28px 24px; }
        }

        @media(max-width:760px) {
          .sidebar { display: none; }
          .content { padding: 17px 13px 0; }
          .topbar { padding: 0 13px; }
          .hero { grid-template-columns: 1fr; }
          .hero-art { min-height: 250px; }
          .stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .stats > div:nth-child(2) { border-right: 0; }
          .stats > div:nth-child(-n+2) { border-bottom: 1px solid #f0eff5; }
          .section-head { align-items: stretch; flex-direction: column; }
          .search { width: 100%; }
          .game-grid { grid-template-columns: 1fr; }
          .detail-hero { grid-template-columns: 1fr; }
          .detail-emoji { width: 100%; height: 150px; }
          .history-item { flex-wrap: wrap; }
          .history-item > button { margin-left: auto; }
          .mission-bottom { align-items: stretch; flex-direction: column; }
        }
      `}</style>
    </main>
  );
}
