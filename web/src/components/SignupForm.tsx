import { useState, type FormEvent } from "react";
import { apiBaseUrl } from "../api/constant";
import { Checkmark } from "./icons";

const SIGNUP_ENDPOINT = `${apiBaseUrl}/api/v1/signup`;

type SignupEntry = {
  email: string;
  city: string;
  submittedAt: string;
};

const SignupCardCopy = () => (
  <div className="px-0.5 pt-7 pb-3">
    <p className="mb-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#281b37]/60">join the interest list</p>
    <h3 className="m-0 max-w-[250px] text-[clamp(24px,2.5vw,29px)] leading-[0.98] tracking-[-0.07em]">stay in the loop.</h3>
  </div>
);

const SignupForm = () => {
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("saving");

    const entry: SignupEntry = {
      email: email.trim(),
      city: city.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      const response = await fetch(SIGNUP_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });

      if (!response.ok) throw new Error("Signup request failed");

      setEmail("");
      setCity("");
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  if (status === "saved") {
    return (
      <div className="px-0.5 pt-7 pb-3" role="status">
        <p className="mb-2.5 font-mono text-[8px] uppercase tracking-[0.12em] text-[#281b37]/60">you’re on the list.</p>
        <h3 className="m-0 max-w-[250px] text-[29px] leading-[0.98] tracking-[-0.07em]">see you at the table.</h3>
      </div>
    );
  }

  return (
    <>
      <SignupCardCopy />
      <form className="mt-4 grid gap-2" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="signup-email">
          Email address
        </label>
        <input
          className="min-h-12 w-full border border-[#281b37]/25 bg-white/25 px-3.5 text-[11px] text-[#281b37]/65 outline-none placeholder:text-[#281b37]/65 focus:border-[#281b37] focus:ring-2 focus:ring-[#281b37]/10"
          id="signup-email"
          name="email"
          type="email"
          placeholder="email address"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label className="sr-only" htmlFor="signup-city">
          City or area
        </label>
        <input
          className="min-h-12 w-full border border-[#281b37]/25 bg-white/25 px-3.5 text-[11px] text-[#281b37]/65 outline-none placeholder:text-[#281b37]/65 focus:border-[#281b37] focus:ring-2 focus:ring-[#281b37]/10"
          id="signup-city"
          name="city"
          type="text"
          placeholder="city or area (optional)"
          autoComplete="address-level2"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
        <button
          className="flex min-h-12 items-center justify-between border border-[#281b37] bg-[#281b37] px-3.5 font-serif text-lg text-[#fff4e8] disabled:cursor-wait disabled:opacity-70"
          type="submit"
          disabled={status === "saving"}
        >
          {status === "saving" ? "saving…" : "get on the list"}
          <Checkmark />
        </button>
        <p
          className={`m-0 mt-2 font-mono text-[8px] text-[#281b37]/60 ${status === "error" ? "font-bold text-red-700" : ""}`}
          role="status"
        >
          {status === "error" && "Something went wrong. Please try again."}
        </p>
      </form>
    </>
  );
};

export const SignupCard = () => <SignupForm />;
