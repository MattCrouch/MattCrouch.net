"use client";

import { useState, useLayoutEffect, useCallback } from "react";
import styles from "./styles.module.css";

interface Parts {
  [type: string]: string;
}

export const DateOutput = () => {
  const [value, setValue] = useState<Parts | null>(null);

  const calculateDate = useCallback(() => {
    const dateTime = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const parts = dateTime
      .formatToParts()
      .reduce<Parts>(
        (prev, { type, value }) => ({ ...prev, [type]: value }),
        {},
      );

    setValue(parts);
  }, []);

  useLayoutEffect(() => {
    /* Deliberately client-only: server and client render at different
       instants, so the initial value must come from an effect to avoid
       a hydration mismatch. */
    // eslint-disable-next-line react-hooks/set-state-in-effect
    calculateDate();

    const interval = setInterval(() => calculateDate(), 1000);
    return () => {
      clearInterval(interval);
    };
  }, [calculateDate]);

  if (value === null) {
    // Hold the space for the date/time when loaded
    return (
      <>
        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
      </>
    );
  }

  return (
    <>
      {value.weekday} {value.day} {value.month}{" "}
      <time className={styles.time}>
        {value.hour}:{value.minute}/{value.second}
      </time>
    </>
  );
};

export default DateOutput;
