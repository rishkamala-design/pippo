"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Sprite from "./Sprite";
import { icoHome, icoHeart, icoDumb, icoBurger, icoChart, icoTrophy } from "@/lib/sprites";

const items = [
  { href: "/", icon: icoHome, label: "Home" },
  { href: "/check-in", icon: icoHeart, label: "Check" },
  { href: "/workout", icon: icoDumb, label: "Move" },
  { href: "/food", icon: icoBurger, label: "Food" },
  { href: "/summary", icon: icoChart, label: "Week" },
  { href: "/rewards", icon: icoTrophy, label: "Prizes" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="nav">
      <ul>
        {items.map(({ href, icon, label }) => (
          <li key={href}>
            <Link href={href} aria-current={path === href ? "page" : undefined}>
              <Sprite grid={icon()} scale={3} />
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
