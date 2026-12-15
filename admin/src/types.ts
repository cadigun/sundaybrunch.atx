export type PromptConfig =
  | string
  | {
      template: string;
      options?: Record<string, string[]>;
    };

export type EventConfig = {
  name?: string;
  format?: "challenge" | "question" | "poll";
  participantFields?: ("email" | "instagram" | "first_name")[];
  active?: boolean | null;
  startTime?: string | null;
  endTime?: string | null;
  revealResults?: boolean;
  prompts?: PromptConfig[];
  question?: string;
  options?: string[];
  correctOption?: string;
  maxGuesses?: number;
};

export type Submission = {
  claim_id: string;
  first_name?: string;
  instagram: string;
  email: string;
  prompt: string;
  answer?: string;
  selected_option?: string;
  guess_count?: number;
  correct_at?: string | null;
  vote_updated_at?: string;
  fun_fact?: string;
  status: "claimed" | "completed";
  interest_opt_in: boolean;
  claimed_at: string;
  completed_at: string | null;
};

export type PromptData = {
  id: string;
  config: EventConfig;
  claims: Submission[];
};

export type EventRecord = {
  id: string;
  created_time: string;
  updated_time: string;
  title: string;
  start_time: string;
  location: string;
  region_code: string;
  status: "pending" | "open" | "closed";
  tags: string[];
  url: string;
  url_label: string | null;
};

export type Snapshot = {
  refreshedAt: string;
  source: string;
  events: PromptData[];
  waitlist: WaitlistSignup[];
};

export type WaitlistSignup = {
  email: string;
  kv_key?: string;
  city?: string;
  submitted_at: string;
  instagram?: string;
  source?: string;
};
