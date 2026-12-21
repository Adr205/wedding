"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getTimeLeft(targetDate: string): TimeLeft {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
  };
}

type CountdownTimerProps = {
  targetDate: string;
  /** Ya no se usa: la tipografía sale de --inv-heading. Se conserva para no romper llamadas. */
  headingFont?: string;
};

export function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft(targetDate));
  // En el servidor se pinta "00" y en el navegador el tiempo real, sin desajuste de hidratación.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getTimeLeft(targetDate));
    }, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const isPast =
    mounted &&
    timeLeft.days === 0 &&
    timeLeft.hours === 0 &&
    timeLeft.minutes === 0 &&
    timeLeft.seconds === 0;

  if (isPast) {
    return <p className="inv-heading text-[2rem]">¡Hoy es el gran día!</p>;
  }

  const units = [
    { label: "días", value: timeLeft.days },
    { label: "horas", value: timeLeft.hours },
    { label: "minutos", value: timeLeft.minutes },
    { label: "segundos", value: timeLeft.seconds },
  ];

  return (
    <div>
      <p className="inv-label mb-5">Faltan</p>
      <div className="mx-auto grid max-w-md grid-cols-4">
        {units.map(({ label, value }, i) => (
          <div
            key={label}
            className={`flex flex-col items-center px-1 ${i > 0 ? "border-l border-[color-mix(in_srgb,var(--inv-accent)_35%,transparent)]" : ""}`}
          >
            <p className="inv-heading text-[2.6rem] leading-none tabular-nums sm:text-[3.2rem]" suppressHydrationWarning>
              {mounted ? String(value).padStart(2, "0") : "00"}
            </p>
            <p className="inv-soft mt-2 text-sm">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
