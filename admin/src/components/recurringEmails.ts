export type RecurringEmail = {
  id: string;
  name: string;
  subject: string;
  fields: Record<string, string>;
};

export const recurringEmails: RecurringEmail[] = [
  {
    id: "coffee-community",
    name: "Coffee & Community",
    subject: "Coffee & Community — You're invited",
    fields: {
      Greeting: "Hey, friend!",
      "Event title": "Coffee & Community",
      "Event description":
        "Join me for a slow morning of coffee, faith & community. This is a space to slow down, meet new christian friends and enjoy meaningful conversations.",
      "Event date": "Saturday, January 9",
      "Event time": "10 AM – 11:30 AM",
      Venue: "Medici Roasting",
      Location: "1023 Springdale Rd, Austin, TX",
      "Additional details":
        "Come solo or bring a friend. There’s room for one more at the table. 🫶",
      "Host name": "Christianah",
      "RSVP link": "https://partiful.com/e/03a1UfcYop7lCFiY7jO4",
    },
  },
];
