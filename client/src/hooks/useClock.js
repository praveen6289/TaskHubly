import { useEffect, useState } from "react";

export default function useClock(interval = 30000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(Date.now());
    }, interval);

    return () => window.clearInterval(timerId);
  }, [interval]);

  return now;
}
