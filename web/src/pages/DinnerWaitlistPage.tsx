import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Asterisk, Checkmark } from "../components/icons";
import { usePageTitle } from "../hooks/usePageTitle";

const ageRanges = ["20-24", "25-29", "30-34", "35-39"];

export const DinnerWaitlistPage = () => {
  const [submitted, setSubmitted] = useState(false);
  const [maxBudget, setMaxBudget] = useState(50);

  usePageTitle("A Pasture Dinner | Pasture");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <main className="dinner-waitlist-page">
      <header className="dinner-waitlist-header">
        <Link className="dinner-waitlist-brand" to="/" aria-label="Pasture home">
          pasture
        </Link>
        <Link className="dinner-waitlist-back" to="/#dinner">
          <ArrowUpRight /> back to next events
        </Link>
      </header>

      <section className="dinner-waitlist-card" aria-labelledby="waitlist-title">
        <div className="dinner-waitlist-kicker">
          <span><Asterisk /></span> next event · date coming soon
        </div>
        <h1 id="waitlist-title">
          A Pasture <em>Dinner.</em>
        </h1>
        <p className="dinner-waitlist-description">
          Tell us a little about yourself and we’ll get in touch with the date
          and dinner plans.
        </p>

        {submitted ? (
          <div className="dinner-waitlist-success" role="status">
            <Checkmark />
            <div>
              <p className="dinner-waitlist-success-kicker">you’re on the list.</p>
              <h2>We’ll be in touch soon.</h2>
              <p>Thanks for your interest in joining us around the table.</p>
            </div>
          </div>
        ) : (
          <form className="dinner-waitlist-form" onSubmit={handleSubmit}>
            <label>
              Your name
              <input name="name" type="text" autoComplete="name" required />
            </label>
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Phone number
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
              />
            </label>
            <label>
              Age range
              <select name="ageRange" defaultValue="" required>
                <option value="" disabled>Select your age range</option>
                {ageRanges.map((range) => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </label>
            <div className="dinner-budget-field">
              <label htmlFor="dinner-max-budget">
                <span>Maximum budget per person</span>
                <output htmlFor="dinner-max-budget">${maxBudget}</output>
              </label>
              <input
                id="dinner-max-budget"
                name="maxBudget"
                type="range"
                min="20"
                max="100"
                step="5"
                value={maxBudget}
                onChange={(event) => setMaxBudget(Number(event.target.value))}
              />
              <div className="dinner-budget-range" aria-hidden="true">
                <span>$20</span><span>$100</span>
              </div>
            </div>
            <button className="dinner-waitlist-submit" type="submit">
              Join the waitlist <ArrowUpRight />
            </button>
          </form>
        )}
      </section>
    </main>
  );
};
