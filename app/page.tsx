import Image from "next/image";
import { SnowGlobe } from "./components/SnowGlobe";
import Link from "next/link";
import { HomeEventsPreview } from "./components/HomeEventsPreview";
import { ChristmasTrackList } from "./components/ChristmasTrackList";
import { MAIMAI_LOCATIONS } from "./lib/locations";
import styles from "./holiday.module.css";

export default function Home() {
  return (
    <main className={styles.home}>
      <section className={styles.hero}>
        <div className={styles.spread}>
          <div className={styles.intro}>
            <h1>
              Christmas
              <br />
              <em>Mixtape</em>
            </h1>
            <p>
              One more song before the year turns. From Christmas bells to the New Year countdown, there’s a spot at the next cabinet for you.
            </p>
            <a className={styles.cta} href="#mixtape">
              Pick a track <span aria-hidden="true">↓</span>
            </a>
          </div>
          <SnowGlobe />
        </div>
      </section>
      <div className={styles.wrap}>
        <section className={styles.tape} aria-labelledby="mixtape">
          <div className={styles.sleeve}>
            <Image
              src="/assets/images/3d_glove_pink.png"
              width={120}
              height={120}
              alt=""
            />
            <h2 id="mixtape">
              Five tracks
              <br />
              <em>for Christmas.</em>
            </h2>
            <p>
              Picked by DMMC for your next maimai session. Select a track to open the video player.
            </p>
          </div>
          <ChristmasTrackList />
        </section>
        <section className={styles.community}>
          <h2>Meet us at the arcade.</h2>
          <p>
            First credit or chasing SSS+? Meet more than 100 maimai players across Bali.
          </p>
          <div className={styles.links}>
            <a href="https://chat.whatsapp.com/KuYiYLO2OxgIY3EEQLCt7p">
              Join WhatsApp ↗
            </a>
            <Link href="/rules">Arcade etiquette →</Link>
          </div>
          <h3>Where we play</h3>
          <div className={styles.locations}>
            {MAIMAI_LOCATIONS.map((loc) => (
              <a key={loc.id} href={loc.googleMapURL}>
                <strong>{loc.name} ↗</strong>
                <small>{loc.address}</small>
              </a>
            ))}
          </div>
          <h3>Upcoming meetups</h3>
          <HomeEventsPreview />
          <div className={styles.links}>
            <Link href="/events">All events →</Link>
            <Link href="/tournament">Run a tournament →</Link>
            <Link href="/songs">Song library →</Link>
            <Link href="/bookmarklets">Import scores →</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
