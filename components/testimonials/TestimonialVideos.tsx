"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

// The client's own reels (Dec 2026), re-encoded to H.264 for the web. Captions are part of the picture.
const videos = [
  { id: "bette", label: "Patient Testimonial", title: "What keeps Bette coming back", length: "1:12" },
  { id: "selenia", label: "Patient Testimonial", title: "Why Selenia trusts Harmony", length: "1:18" },
  { id: "jessica", label: "Meet the Owner", title: "Why Jessica opened Harmony Med Spa", length: "1:04" }
];

export default function TestimonialVideos() {
  const players = useRef<Record<string, HTMLVideoElement | null>>({});
  const [started, setStarted] = useState<Record<string, boolean>>({});

  function handlePlay(id: string) {
    setStarted((current) => ({ ...current, [id]: true }));
    // Only one voice at a time.
    for (const [otherId, player] of Object.entries(players.current)) {
      if (otherId !== id) player?.pause();
    }
  }

  return (
    <ul className="m-0 grid list-none grid-cols-3 gap-[32px] p-0 max-[900px]:gap-[18px] max-[720px]:mx-auto max-[720px]:max-w-[360px] max-[720px]:grid-cols-1 max-[720px]:gap-[36px]">
      {videos.map((video) => (
        <li key={video.id}>
          <div className="relative aspect-[9/16] overflow-hidden rounded-[16px] bg-[#111] shadow-[0_16px_36px_rgba(0,0,0,0.16)]">
            <video
              ref={(element) => {
                players.current[video.id] = element;
              }}
              className="block h-full w-full object-cover"
              src={`/videos/testimonials/${video.id}-testimonial.mp4`}
              poster={`/videos/testimonials/${video.id}-cover.jpg`}
              aria-label={video.title}
              preload="none"
              playsInline
              controls={Boolean(started[video.id])}
              onPlay={() => handlePlay(video.id)}
            />
            {!started[video.id] && (
              <button
                type="button"
                className="group absolute inset-0 grid cursor-pointer place-items-center border-0 bg-transparent p-0 focus-visible:outline-[3px] focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--gold)]"
                aria-label={`Play video: ${video.title}`}
                onClick={() => {
                  void players.current[video.id]?.play().catch(() => undefined);
                  players.current[video.id]?.focus();
                }}
              >
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-[rgba(0,0,0,0.6)] text-[#fff] ring-2 ring-[var(--gold)] transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none">
                  <Play size={30} fill="currentColor" className="ml-[4px]" aria-hidden="true" />
                </span>
              </button>
            )}
          </div>
          <p className="mt-[18px] mb-[4px] text-[length:14px] text-[#6b7480]">
            {video.label} · {video.length}
          </p>
          <h3 className="m-0 text-[length:20px] leading-[1.3] font-normal text-[#1f2933]">{video.title}</h3>
        </li>
      ))}
    </ul>
  );
}
