import { EditionPage, EditionTitle } from "../components/EditionPage";
import Image, { StaticImageData } from "next/image";

import gloveImg from "./imgs/rule-glove.png";
import hitImg from "./imgs/rule-hit.png";
import queueImg from "./imgs/rule-queue.png";
import vibeImg from "./imgs/rule-vibe.png";

const rules: {
  title: string;
  tag: string;
  img: StaticImageData;
  body: string;
}[] = [
  {
    title: "Wear Gloves",
    tag: "Equipment",
    img: gloveImg,
    body: "The touchscreen is sensitive to oils and friction. Playing bare-handed not only leaves smudges that affect touch accuracy — it also gets genuinely uncomfortable and hot from the friction, especially mid-session. Gloves keep your hands cool and your inputs clean. We keep extras at the counter if you don't have a pair.",
  },
  {
    title: "Follow the Queue System (Antre)",
    tag: "Fairness",
    img: queueImg,
    body: "Place your token or card on the designated spot to hold your turn. If the cabinet is occupied and others are waiting, keep your run to 1–2 credits before making way. This keeps wait times reasonable and ensures everyone gets their fair share of playtime.",
  },
  {
    title: "Handle the Cabinet With Care",
    tag: "Equipment",
    img: hitImg,
    body: "The buttons and slider are precision components built for responsiveness — not force. Slamming wears them down, leads to missed inputs, and shortens the cabinet's lifespan. A well-maintained machine means fewer technical issues and a consistently good experience for the whole community.",
  },
  {
    title: "Keep the Vibe Positive",
    tag: "Community",
    img: vibeImg,
    body: "This community spans a wide range of skill levels, from complete beginners to veterans. Avoid unsolicited criticism or score commentary. If you want to share tips, ask first — not everyone wants coaching mid-session. Being encouraging costs nothing and makes the space better for everyone, yourself included.",
  },
];

export default function RulesPage() {
  return (
    <EditionPage>
      <EditionTitle description="Keep the cabinet in good shape and the queue welcoming, whether it’s your first credit or your hundredth.">
        Arcade guidelines
      </EditionTitle>
      <ol>
        {rules.map((rule, i) => (
          <li className="guide-row" key={rule.title}>
            <span aria-hidden="true">0{i + 1}</span>
            <Image
              src={rule.img}
              alt=""
              sizes="(max-width:760px) 176px, 256px"
            />
            <article>
              <small>{rule.tag}</small>
              <h2 className="section-name">{rule.title}</h2>
              <p>{rule.body}</p>
            </article>
          </li>
        ))}
      </ol>
      {/* Footer note */}
      <p className="mt-10 text-center text-xs text-pine/75 leading-6">
        Questions or concerns? Reach out to any organizer or drop a message in
        the community group.
      </p>
    </EditionPage>
  );
}
