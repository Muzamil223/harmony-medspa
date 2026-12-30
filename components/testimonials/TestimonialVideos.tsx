"use client";

import { useRef, useState } from "react";
import { Play } from "lucide-react";

// The client's own reels (Dec 2026), re-encoded to H.264 for the web. Captions are part of the picture.
const videos = [
  { id: "bette", name: "Bette", role: "Patient", title: "What keeps Bette coming back", length: "1:12" },
  { id: "selenia", name: "Selenia", role: "Patient", title: "Why Selenia trusts Harmony", length: "1:18" },
  { id: "jessica", name: "Jessica", role: "Owner", title: "Why Jessica opened Harmony Med Spa", length: "1:04" }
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
    <ul className="m-0 grid list-none grid-cols-3 gap-[32px] p-0 max-[900px]:gap-[18px] max-[720px]:mx-auto max-[720px]:max-w-[330px] max-[720px]:grid-cols-1 max-[720px]:gap-[36px]">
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
                className="group absolute inset-0 flex cursor-pointer items-end justify-center border-0 bg-transparent px-0 pt-0 pb-[5%] focus-visible:outline-[3px] focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--gold)]"
                aria-label={`Play video: ${video.title}`}
                onClick={() => {
                  void players.current[video.id]?.play().catch(() => undefined);
                  players.current[video.id]?.focus();
                }}
              >
                <span className="inline-flex min-h-[50px] items-center gap-[10px] rounded-full bg-[#f3c46b] px-[24px] text-[length:17px] font-semibold text-[#1f2933] shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition-colors duration-200 group-hover:bg-[#fff] max-[900px]:px-[18px] max-[900px]:text-[length:15px] max-[720px]:px-[24px] max-[720px]:text-[length:17px]">
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                  Watch · {video.length}
                </span>
              </button>
            )}
          </div>
          <h3 className="mt-[18px] mb-0 text-center text-[length:22px] leading-[1.3] font-medium text-[#1f2933]">{video.name}</h3>
          <p className="mt-[2px] mb-0 text-center text-[length:16px] text-[#4f5966]">{video.role}</p>
        </li>
      ))}
    </ul>
  );
}
