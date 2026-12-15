import { useEffect } from "react";
import { BallSplit, ballTitleClass } from "@/components/ball-split";
import { buttonClass } from "@/components/controls";
import { PlayerBadge, playerColour } from "@/components/player-badge";
import { SignOutIcon, useSignOut } from "@/components/sign-out";
import { apiFetch } from "@/lib/api";
import { messages } from "../../shared/i18n";

const t = messages({
  en: {
    waiting: "Waiting for an admin",
    signOut: "Sign out",
  },
  es: {
    waiting: "Esperando a un admin",
    signOut: "Cerrar sesión",
  },
});

export function WaitingPage({ player }: { player: { name: string } }) {
  const { signingOut, signOut } = useSignOut();
  useEffect(() => {
    void apiFetch("/join", { method: "POST" });
  }, []);
  return (
    <BallSplit title={<span className={ballTitleClass}>pkmn</span>} className="px-6 pb-9 sm:pb-12">
      <div className="flex flex-col items-center gap-4 sm:gap-5">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <PlayerBadge name={player.name} colour={playerColour(player.name)} />
          <span className="font-heading text-2xl text-white">{player.name}</span>
        </div>
        <h1 className="m-0 text-center font-heading text-4xl leading-[0.9] font-normal text-white sm:text-6xl">{t.waiting}</h1>
        <button type="button" disabled={signingOut} onClick={signOut} className={buttonClass}>
          <SignOutIcon className="size-4.5" />
          {t.signOut}
        </button>
      </div>
    </BallSplit>
  );
}
