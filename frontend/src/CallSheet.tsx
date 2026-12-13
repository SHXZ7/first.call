import { Clock3, MapPin, ArrowUpRight } from "lucide-react";
import { formatDate, formatTime, timeline, type Sheet } from "./sheet";

export default function CallSheet({ sheet }: { sheet: Sheet }) {
  const items = timeline(sheet);
  const cast = [...sheet.cast].sort((a, b) =>
    (a.callTime || "99").localeCompare(b.callTime || "99"),
  );
  return (
    <article className="call-sheet" aria-label="Call sheet">
      <div className="sheet-topline">
        <span>FIRST CALL / PRODUCTION CALL SHEET</span>
        <span>NO. 001</span>
      </div>
      <div className="sheet-title-row">
        <div>
          <span className="section-kicker">PRODUCTION</span>
          <h2>{sheet.title || "Your next great shoot"}</h2>
          <p className="sheet-date">{formatDate(sheet.date)}</p>
        </div>
        <div className="shoot-day">
          <span>SHOOT DAY</span>
          <strong>01</strong>
          <span>OF 01</span>
        </div>
      </div>
      <div className="general-call">
        <div>
          <span>GENERAL CALL TIME</span>
          <strong>{formatTime(sheet.callTime)}</strong>
        </div>
        <div className="call-reminder">
          <Clock3 size={23} />
          <p>
            Be ready. Be on time.
            <br />
            Let’s roll.
          </p>
        </div>
      </div>
      <div className="sheet-location">
        <MapPin size={22} />
        <div>
          <span className="section-kicker">SHOOT LOCATION</span>
          <strong>{sheet.location || "Location to be confirmed"}</strong>
          {sheet.address && <p>{sheet.address}</p>}
          {(sheet.address || sheet.location) && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sheet.address || sheet.location)}`}
              target="_blank"
              rel="noreferrer"
            >
              Get directions <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      </div>
      <section className="sheet-section">
        <div className="sheet-section-heading">
          <h3>Day schedule</h3>
          <span>
            {String(sheet.scenes.length).padStart(2, "0")} SCENES ·{" "}
            {String(sheet.cast.length).padStart(2, "0")} CAST
          </span>
        </div>
        <div className="schedule-head">
          <span>TIME</span>
          <span>SCENE / CALL</span>
        </div>
        {items.length ? (
          <ol className="schedule-list">
            {items.map((item) => (
              <li key={item.id}>
                <time>{formatTime(item.time)}</time>
                <div>
                  <strong>
                    {item.kind === "scene"
                      ? item.detail || "Description to follow"
                      : item.title}
                  </strong>
                  <span>
                    {item.kind === "scene"
                      ? item.title
                      : `CAST CALL · ${item.detail || "Character TBC"}`}
                  </span>
                </div>
                <span className={`schedule-type ${item.kind}`}>
                  {item.kind === "scene" ? "SCENE" : "CAST"}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="sheet-empty">
            Your day takes shape here. Add scenes and cast to get started.
          </p>
        )}
      </section>
      <section className="sheet-section">
        <div className="sheet-section-heading">
          <h3>Cast & call times</h3>
          <span>{String(cast.length).padStart(2, "0")} CAST</span>
        </div>
        <div className="cast-table-head">
          <span>CAST</span>
          <span>CHARACTER</span>
          <span>CALL TIME</span>
        </div>
        {cast.length ? (
          cast.map((person) => (
            <div className="cast-table-row" key={person.id}>
              <strong>{person.name || "Unnamed cast member"}</strong>
              <span>{person.character || "Character TBC"}</span>
              <time>{formatTime(person.callTime)}</time>
            </div>
          ))
        ) : (
          <p className="sheet-empty">
            Your cast’s call times will appear here.
          </p>
        )}
      </section>
      {sheet.notes && (
        <section className="sheet-notes">
          <h3>A note for the crew</h3>
          <p>{sheet.notes}</p>
        </section>
      )}
      <footer className="sheet-footer">
        <span>
          Made with <b>first call.</b>
        </span>
        <span>All times are local to the shoot.</span>
      </footer>
    </article>
  );
}
