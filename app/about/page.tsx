import Image from "next/image";
import { EditionPage } from "../components/EditionPage";

export default function AboutPage() {
  return (
    <EditionPage>
      <section className="edition-story">
        <div>
          <h1>About DMMC</h1>
          <p>
            We are a passionate collective of rhythm game enthusiasts based
            right here in Denpasar, Bali. Brought together by the flashing
            lights and high-BPM beats of maimai, DMMC was created to connect
            local players of all skill levels. We are an independent community
            with no official partnership. We know that grinding for that SSS+
            rank is always better with friends cheering you on.
          </p>
        </div>
        <div className="edition-portrait">
          <Image
            src="/assets/images/chara.png"
            width={602}
            height={647}
            alt=""
            sizes="(max-width:760px) 85vw, 400px"
          />
        </div>
      </section>

      <section className="edition-notice">
        <h2 className="section-name">Notice &amp; terms</h2>
        <div className="mx-auto max-w-3xl space-y-3 text-sm font-medium leading-7 text-pine/75">
          <p>
            DMMC is an unofficial, fan-made community project and is not
            affiliated with or endorsed by SEGA.
          </p>
          <p>
            All rights to maimai logos, official artwork, and related assets
            belong to SEGA and their respective owners. We do not claim
            ownership of official assets used on this site (I do not own /
            credit to official art).
          </p>
          <p>
            If any rights holder requests edits or takedown, we will comply as
            soon as possible.
          </p>
          <p>
            Takedown contact:{" "}
            <a
              href="mailto:ichinomiya.mori@gmail.com"
              className="font-bold text-berry hover:underline"
            >
              ichinomiya.mori@gmail.com
            </a>
          </p>
        </div>
      </section>
    </EditionPage>
  );
}
