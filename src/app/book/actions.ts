"use server";

import { redirect } from "next/navigation";
import { getSupabase, UNIQUE_VIOLATION } from "@/lib/supabase-server";
import {
  checkDate,
  isSlotInPast,
  isValidPhone,
  isValidSlotTime,
  normalizePhone,
} from "@/lib/slots";

export type BookingState = {
  /** "taken" = someone else got this slot first (the database said no). */
  status: "idle" | "invalid" | "taken" | "error";
  message?: string;
  fields?: { name: string; phone: string };
};

export async function bookSlot(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phone = normalizePhone(rawPhone);
  const fields = { name, phone: rawPhone };
  const now = new Date();

  // Never trust the browser: re-check everything here.
  if (!checkDate(date, now).ok || !isValidSlotTime(time) || isSlotInPast(date, time, now)) {
    return {
      status: "taken",
      message: "That time is no longer available. Please pick another.",
      fields,
    };
  }
  if (name.length < 1 || name.length > 100) {
    return { status: "invalid", message: "Please enter your name.", fields };
  }
  if (!isValidPhone(phone)) {
    return {
      status: "invalid",
      message: "Please enter a phone number with 10 to 15 digits.",
      fields,
    };
  }

  const { data, error } = await getSupabase()
    .from("bookings")
    .insert({ slot_date: date, slot_time: time, patient_name: name, phone })
    .select("id")
    .single();

  if (error) {
    if (error.code === UNIQUE_VIOLATION) {
      // The UNIQUE (slot_date, slot_time) constraint rejected a double booking.
      return {
        status: "taken",
        message: "Sorry, someone just booked that time. Please pick another.",
        fields,
      };
    }
    console.error("bookSlot insert failed", error.code, error.message);
    return {
      status: "error",
      message: "Something went wrong saving your booking. Please try again.",
      fields,
    };
  }

  redirect(`/booked/${data.id}`);
}
