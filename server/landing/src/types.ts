export type Bindings = {
  DB: D1Database
  PASTURE_LANDING_WAITLIST: KVNamespace
  PASTURE_LANDING_CHALLENGE: KVNamespace
}

export type AppEnv = {
  Bindings: Bindings
}
