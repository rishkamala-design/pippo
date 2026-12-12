"use client";
import { useEffect, useMemo, useState } from "react";
import Sprite from "@/components/Sprite";
import Pippo from "@/components/Pippo";
import PixelBubble from "@/components/PixelBubble";
import { api } from "@/lib/api";
import { Rewards, Offer, BadgeInfo } from "@/lib/game";
import * as S from "@/lib/sprites";
import type { Grid } from "@/lib/pixel";

const ICONS: Record<string, () => Grid> = {
  medal_bronze: () => S.medal("bronze"), medal_silver: () => S.medal("silver"), medal_gold: () => S.medal("gold"),
  gem: S.gem, bolt: S.bolt, heart: S.heart, apple: S.apple, star: S.star,
};
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function BadgeCard({ b }: { b: BadgeInfo }) {
  const grid = useMemo(() => (ICONS[b.icon] ?? S.star)(), [b.icon]);
  const status = !b.earned ? "Locked" : b.active ? "Active" : "Paused";
  const earnPct = Math.min(100, (b.have / b.need) * 100);
  const keepPct = Math.min(100, (b.keepHave / b.keepNeed) * 100);
  return (
    <li className={`card ${b.earned ? "" : "dim"}`}>
      <div className="row" style={{ alignItems: "flex-start", gap: 14 }}>
        <div className={b.earned ? "" : "ghost"}><Sprite grid={grid} scale={4} /></div>
        <div className="grow">
          <div className="row-between"><h3>{b.name}</h3><span className={`tag ${b.active ? "tag-mint" : b.earned ? "tag-yellow" : "tag-grey"}`}>{status}</span></div>
          <p className="small" style={{ margin: "8px 0 0" }}><b>Earn:</b> {b.earn}</p>
          {!b.earned && <><div className="meter meter-pink"><i style={{ width: `${earnPct}%` }} /></div><p className="mute small" style={{ margin: 0 }}>{b.have} / {b.need} {b.haveUnit}</p></>}
          <p className="small" style={{ margin: "8px 0 0" }}><b>Keep it:</b> {b.keep}</p>
          {b.earned && <><div className={`meter ${b.active ? "" : "meter-yellow"}`}><i style={{ width: `${keepPct}%` }} /></div><p className="mute small" style={{ margin: 0 }}>{b.keepHave} / {b.keepNeed} {b.keepUnit} {b.active ? "- discounts unlocked" : "- do this to unlock deals again"}</p></>}
        </div>
      </div>
    </li>
  );
}

function OfferCard({ o, onRedeem, busy }: { o: Offer; onRedeem: () => void; busy: boolean }) {
  const grid = useMemo(() => (S.SHOP[o.sprite] ?? S.dumbbell)(), [o.sprite]);
  const [copied, setCopied] = useState(false);
  return (
    <li className="card" style={{ padding: 0, overflow: "visible" }}>
      <div className="shop-tile">
        <span className="tag tag-pink badge-off">{o.discount}% OFF</span>
        <div className={o.unlocked || o.redeemed ? "" : "ghost"}><Sprite grid={grid} scale={5} label={o.title} /></div>
      </div>
      <div style={{ padding: 12 }} className="stack">
        <p style={{ margin: 0, fontSize: 22, lineHeight: 1 }}>{o.title}</p>
        <p className="mute small" style={{ margin: 0 }}>{o.blurb}</p>
        <p style={{ margin: 0 }}><b style={{ fontSize: 26 }}>{inr(o.price)}</b> <span className="strike small">{inr(o.mrp)}</span></p>
        {o.redeemed ? (
          <>
            <div className="code" aria-label={`Coupon code ${o.redeemed}`}>{o.redeemed}</div>
            <button className="btn btn-soft btn-sm" onClick={() => { navigator.clipboard?.writeText(o.redeemed!); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied!" : "Copy code"}</button>
            <p className="mute small" style={{ margin: 0 }}>Redeemed this week. Keep your badge for a fresh code next week.</p>
          </>
        ) : o.unlocked ? (
          <button className="btn btn-mint btn-block" disabled={busy} onClick={onRedeem}>Redeem</button>
        ) : (
          <p className="small" style={{ margin: 0, color: "var(--yellow)" }}>{o.paused ? `Badge paused: keep "${o.badgeName}" active to unlock` : `Needs the "${o.badgeName}" badge`}</p>
        )}
      </div>
    </li>
  );
}

export default function RewardsPage() {
  const [r, setR] = useState<Rewards | null>(null);
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const load = () => api<Rewards>("/api/rewards").then(setR).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function redeem(id: string) {
    setBusy(true); setErr(undefined);
    try { setR(await api<Rewards>("/api/rewards/redeem", { method: "POST", body: JSON.stringify({ offer_id: id }) })); }
    catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  if (!r) return <p className="mute">{err ?? "Loading..."}</p>;
  const active = r.badges.filter((b) => b.active).length;
  const unlocked = r.offers.filter((o) => o.unlocked || o.redeemed).length;

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="stack center" style={{ gap: 4 }}>
        <PixelBubble text={active ? `${active} badge${active > 1 ? "s" : ""} active! Go grab your deals!` : "Win badges to unlock gear discounts!"} />
        <Pippo expression={active ? "proud" : "happy"} size={152} />
        <h1 style={{ marginTop: 8 }}>Prize shop</h1>
        <p className="mute" style={{ margin: 0 }}>{unlocked} of {r.offers.length} deals unlocked · {r.week.workouts} workouts in the last 7 days</p>
      </section>
      {err && <p role="alert" className="card" style={{ color: "var(--pink)" }}>{err}</p>}

      <h2>My badges</h2>
      <p className="mute small" style={{ margin: "-8px 0 0" }}>Earn a badge once, then keep it active each week to keep its discounts.</p>
      <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>{r.badges.map((b) => <BadgeCard key={b.code} b={b} />)}</ul>

      <h2>Gear &amp; protein deals</h2>
      <p className="mute small" style={{ margin: "-8px 0 0" }}>Demo offers: Pippo generates the codes, and no real store is connected yet.</p>
      <ul className="grid2" style={{ listStyle: "none", padding: 0, margin: 0, alignItems: "start" }}>
        {r.offers.map((o) => <OfferCard key={o.id} o={o} busy={busy} onRedeem={() => redeem(o.id)} />)}
      </ul>
    </div>
  );
}
