"use client";

import { useState } from "react";
import { Dialog } from "./Dialog";

type Errors = Partial<Record<"name" | "email" | "phone" | "when", string>>;

function check(f: FormData): Errors {
  const v = (k: string) => String(f.get(k) ?? "").trim();
  const e: Errors = {};
  if (!v("name")) e.name = "Please enter your name.";
  if (!/^\S+@\S+\.\S+$/.test(v("email"))) e.email = "Please enter an email address like name@example.com.";
  if (!/^\+\d[\d\s()-]{6,18}$/.test(v("phone"))) e.phone = "Start with + and your country code, like +44 or +91.";
  if (!v("when")) e.when = "Please choose a day and time.";
  return e;
}

/** The one call to action: a button that stays in reach, and the form it opens. */
export function Booking() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="d1-cta" onClick={() => setOpen(true)}>Book a video call</button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Book a video call" className="d1-booking">
        <Form onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function Form({ onClose }: { onClose: () => void }) {
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const field = (name: keyof Errors, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="d1-field">
      <label htmlFor={`v-${name}`}>{label}</label>
      <input id={`v-${name}`} name={name} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `v-${name}-e` : undefined} {...props} />
      {errors[name] && <p id={`v-${name}-e`} className="d1-error">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="d1-booking-in">
      <div className="d1-booking-head">
        <h2>Walk through it with us, from anywhere.</h2>
        <button type="button" onClick={onClose}>Close</button>
      </div>
      {done ? (
        <p className="d1-done" role="status">This is a demo, so nothing was sent.</p>
      ) : (
        <form
          noValidate
          onSubmit={(ev) => {
            ev.preventDefault();
            const found = check(new FormData(ev.currentTarget));
            setErrors(found);
            const first = Object.keys(found)[0];
            if (first) document.getElementById(`v-${first}`)?.focus();
            else setDone(true);
          }}
        >
          {field("name", "Your name", { type: "text", autoComplete: "name" })}
          {field("email", "Email", { type: "email", autoComplete: "email" })}
          {field("phone", "Phone, with country code", { type: "tel", autoComplete: "tel", placeholder: "+" })}
          {field("when", "Best time to call, where you are", { type: "datetime-local" })}
          <button className="d1-send" type="submit">Ask for a video call</button>
        </form>
      )}
    </div>
  );
}
