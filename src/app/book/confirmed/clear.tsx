"use client";

import { useEffect } from "react";

/** The booking is done, so forget the in-progress form. */
export function ClearSavedBooking() {
  useEffect(() => {
    try {
      sessionStorage.removeItem("bakery-booking-v1");
    } catch {}
  }, []);
  return null;
}
