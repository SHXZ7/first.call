import type { ReactNode } from "react";
import {
  Clapperboard,
  Film,
  Users,
  MapPin,
  Plus,
  Trash2,
  ArrowUpRight,
  Check,
} from "lucide-react";
import type { Sheet, Scene, Cast } from "./sheet";
import { createEntryId } from "./sheet";
import SceneImporter from './SceneImporter';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function CardHeading({
  icon,
  title,
  subtitle,
  number,
  count,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  number: string;
  count?: number;
}) {
  return (
    <div className="card-heading">
      <div className="card-icon">{icon}</div>
      <div>
        <h2>
          {title}{" "}
          {count !== undefined && <span className="count-badge">{count}</span>}
        </h2>
        <p>{subtitle}</p>
      </div>
      <span className="card-number">{number}</span>
    </div>
  );
}

export default function Editor({
  sheet,
  update,
  useExample,
  activeSection,
}: {
  sheet: Sheet;
  update: (sheet: Sheet) => void;
  useExample: () => void;
  activeSection: 'shoot' | 'scenes' | 'cast' | 'notes';
}) {
  const field = (
    key: keyof Pick<
      Sheet,
      "title" | "date" | "location" | "address" | "callTime" | "notes"
    >,
    value: string,
  ) => update({ ...sheet, [key]: value });
  const sceneField = (id: string, key: keyof Scene, value: string) =>
    update({
      ...sheet,
      scenes: sheet.scenes.map((s) =>
        s.id === id ? { ...s, [key]: value } : s,
      ),
    });
  const castField = (id: string, key: keyof Cast, value: string) =>
    update({
      ...sheet,
      cast: sheet.cast.map((c) => (c.id === id ? { ...c, [key]: value } : c)),
    });
  return (
    <section className="editor-panel" aria-label="Call sheet editor">
      <section className="editor-card" id="shoot-details" data-mobile-active={activeSection === 'shoot'}>
        <CardHeading
          icon={<Clapperboard size={22} />}
          title="The shoot day"
          subtitle="Start with the where and when."
          number="01"
        />
        <div className="shoot-fields">
          <Field label="Production title">
            <input
              value={sheet.title}
              maxLength={120}
              placeholder="Give your production a name"
              onChange={(e) => field("title", e.target.value)}
            />
          </Field>
          <div className="field-pair">
            <Field label="Shoot date">
              <input
                type="date"
                value={sheet.date}
                onChange={(e) => field("date", e.target.value)}
              />
            </Field>
            <Field label="General call time">
              <input
                type="time"
                value={sheet.callTime}
                onChange={(e) => field("callTime", e.target.value)}
              />
            </Field>
          </div>
          <Field label="Location name">
            <div className="input-icon">
              <MapPin size={18} />
              <input
                value={sheet.location}
                maxLength={300}
                placeholder="Studio, venue or meeting point"
                onChange={(e) => field("location", e.target.value)}
              />
            </div>
          </Field>
          <Field label="Address (optional)">
            <input
              value={sheet.address || ""}
              maxLength={300}
              placeholder="Street address, city, postcode"
              onChange={(e) => field("address", e.target.value)}
            />
          </Field>
        </div>
      </section>
      <section className="editor-card" id="scenes-cast" data-mobile-active={activeSection === 'scenes'}>
        <CardHeading
          icon={<Film size={22} />}
          title="Scene schedule"
          subtitle="A little structure for the story."
          number="02"
          count={sheet.scenes.length}
        />
        <SceneImporter remaining={200 - sheet.scenes.length} onAdd={scenes => update({ ...sheet, scenes: [...sheet.scenes, ...scenes] })} />
        <div className="entry-list">
          {sheet.scenes.map((scene, index) => (
            <div className="scene-entry" key={scene.id}>
              <input
                className="scene-number"
                aria-label={`Scene ${index + 1} number`}
                value={scene.number}
                maxLength={30}
                placeholder="01"
                onChange={(e) => sceneField(scene.id, "number", e.target.value)}
              />
              <div className="entry-main">
                <input
                  aria-label={`Scene ${index + 1} description`}
                  value={scene.description}
                  maxLength={300}
                  placeholder="What happens in this scene?"
                  onChange={(e) =>
                    sceneField(scene.id, "description", e.target.value)
                  }
                />
                <label className="inline-time">
                  <span>Scheduled for</span>
                  <input
                    type="time"
                    aria-label={`Scene ${index + 1} time`}
                    value={scene.time}
                    onChange={(e) =>
                      sceneField(scene.id, "time", e.target.value)
                    }
                  />
                </label>
              </div>
              <button
                className="icon-button delete-button"
                aria-label={`Remove scene ${scene.number || index + 1}`}
                onClick={() =>
                  update({
                    ...sheet,
                    scenes: sheet.scenes.filter((s) => s.id !== scene.id),
                  })
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {!sheet.scenes.length && (
            <p className="empty-editor">
              Every story starts somewhere. Add your first scene.
            </p>
          )}
        </div>
        <button
          className="add-entry"
          disabled={sheet.scenes.length >= 200}
          onClick={() =>
            update({
              ...sheet,
              scenes: [
                ...sheet.scenes,
                {
                  id: createEntryId(),
                  number: "",
                  description: "",
                  time: "",
                },
              ],
            })
          }
        >
          <Plus size={18} /> Add a scene
        </button>
      </section>
      <section className="editor-card" id="cast-calls" data-mobile-active={activeSection === 'cast'}>
        <CardHeading
          icon={<Users size={22} />}
          title="Cast & call times"
          subtitle="The people who bring it to life."
          number="03"
          count={sheet.cast.length}
        />
        <div className="entry-list">
          {sheet.cast.map((person, index) => (
            <div className="cast-entry" key={person.id}>
              <span className={`avatar avatar-${index % 3}`} aria-hidden="true">
                {person.name
                  .split(" ")
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("") || "＋"}
              </span>
              <div className="entry-main">
                <input
                  aria-label={`Cast ${index + 1} name`}
                  value={person.name}
                  maxLength={120}
                  placeholder="Full name"
                  onChange={(e) => castField(person.id, "name", e.target.value)}
                />
                <input
                  className="character-input"
                  aria-label={`Cast ${index + 1} character`}
                  value={person.character}
                  maxLength={120}
                  placeholder="Character"
                  onChange={(e) =>
                    castField(person.id, "character", e.target.value)
                  }
                />
              </div>
              <input
                className="cast-time"
                type="time"
                aria-label={`Cast ${index + 1} call time`}
                value={person.callTime}
                onChange={(e) =>
                  castField(person.id, "callTime", e.target.value)
                }
              />
              <button
                className="icon-button delete-button"
                aria-label={`Remove cast member ${person.name || index + 1}`}
                onClick={() =>
                  update({
                    ...sheet,
                    cast: sheet.cast.filter((c) => c.id !== person.id),
                  })
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {!sheet.cast.length && (
            <p className="empty-editor">
              Who’s coming to set? Give everyone a call time.
            </p>
          )}
        </div>
        <button
          className="add-entry"
          disabled={sheet.cast.length >= 200}
          onClick={() =>
            update({
              ...sheet,
              cast: [
                ...sheet.cast,
                {
                  id: createEntryId(),
                  name: "",
                  character: "",
                  callTime: "",
                },
              ],
            })
          }
        >
          <Plus size={18} /> Add a cast member
        </button>
      </section>
      <section className="editor-card notes-card" id="crew-notes" data-mobile-active={activeSection === 'notes'}>
        <Field label="A note for the crew (optional)">
          <textarea
            rows={4}
            value={sheet.notes}
            maxLength={3000}
            placeholder="Parking, breakfast, what to bring…"
            onChange={(e) => field("notes", e.target.value)}
          />
        </Field>
        <p className="field-help">
          The small details that make the day run smoothly.
        </p>
      </section>
      <div className="editor-footnote">
        <span>
          <Check size={16} /> No accounts. Just a better shoot day.
        </span>
        <button onClick={useExample}>
          Try an example <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  );
}
