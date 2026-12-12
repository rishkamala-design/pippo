"use client";
import Pippo from "./Pippo";
import PixelBubble from "./PixelBubble";

/** What signed-out visitors see: Pippo asking if they are ready, with sign in / sign up. */
export default function Landing({ onSignIn, onSignUp }: { onSignIn: () => void; onSignUp: () => void }) {
  return (
    <main className="page" style={{ alignItems: "center", textAlign: "center", paddingTop: 36 }}>
      <PixelBubble text="Are you ready to workout? Sign in and let's go!" />
      <Pippo expression="excited" lifting size={228} />
      <h1 style={{ fontSize: 20 }}>Fitness that fits your day</h1>
      <p className="mute" style={{ margin: 0 }}>Check in, move your way, earn badges, unlock gear deals.</p>
      <div className="row wrap" style={{ justifyContent: "center" }}>
        <button className="btn" onClick={onSignIn}>Sign in</button>
        <button className="btn btn-soft" onClick={onSignUp}>Create account</button>
      </div>
    </main>
  );
}
