import Image from "next/image";
import quorumShot from "../../public/projects/quorum.png";
import { Scene } from "./Scene";

/** Quorum's own screen on a roadside hoarding. */
export function Hoarding() {
  return (
    <Scene as="div" className="scene tone-limit hoarding">
      <figure className="hoarding-pin">
        <div className="hoarding-board">
          <Image
            src={quorumShot}
            alt="Quorum's overview screen: a watchlist of Indian stocks, a candlestick chart of Reliance and an order ticket with a stop and risk per trade"
            sizes="100vw"
            className="block h-auto w-full"
            placeholder="blur"
          />
        </div>
        <div className="hoarding-legs" aria-hidden />
        <figcaption className="bleed relative font-semibold leading-snug">
          The live demo with Yahoo Finance prices. Its free server sleeps, so the first visit can take a minute. Agent research needs your own
          model key and runs locally.
        </figcaption>
      </figure>
    </Scene>
  );
}
