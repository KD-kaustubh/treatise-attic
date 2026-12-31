import { ListTree, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { stillness } from "./Shelf";
import type { ShelfInfo } from "./shelves";

type Entry = { shelf: ShelfInfo; count: number };

/** The board by the door: every shelf, how many books it holds, and the one you are standing at. */
export function Directory({ entries }: { entries: Entry[] }) {
  const [here, setHere] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);
  const slugs = entries.map((e) => e.shelf.slug).join();

  useEffect(() => {
    const watcher = new IntersectionObserver(
      (seen) => seen.forEach((s) => s.isIntersecting && setHere(s.target.id)),
      { rootMargin: "-25% 0px -70% 0px" },
    );
    document.querySelectorAll(".bay").forEach((bay) => watcher.observe(bay));
    return () => watcher.disconnect();
  }, [slugs]);

  const list = (
    <ul>
      {entries.map(({ shelf, count }) => (
        <li key={shelf.slug}>
          <a
            href={`#${shelf.slug}`}
            className={`cloth-${shelf.cloth}`}
            aria-current={here === shelf.slug ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              dialog.current?.close();
              const bay = document.getElementById(shelf.slug);
              bay?.scrollIntoView({ behavior: stillness() ? "instant" : "smooth" });
              bay?.querySelector("h2")?.focus({ preventScroll: true });
            }}
          >
            <span>{shelf.name}</span> <span className="directory__count">{count}</span>
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <nav className="directory" aria-label="Shelves">
        {list}
      </nav>
      <div className="jump">
        <button className="btn btn--quiet" onClick={() => dialog.current?.showModal()}>
          <ListTree aria-hidden="true" size={20} /> Jump to a shelf
        </button>
      </div>
      <dialog className="sheet" ref={dialog} aria-label="Shelves" onClick={(e) => e.target === dialog.current && dialog.current.close()}>
        <div className="sheet__body">
          <button className="icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" size={22} />
          </button>
          <nav className="directory directory--sheet" aria-label="Shelves">
            {list}
          </nav>
        </div>
      </dialog>
    </>
  );
}
