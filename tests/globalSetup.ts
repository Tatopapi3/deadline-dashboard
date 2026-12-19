// Runs in the main process before the test workers start, so every worker inherits this zone.
export default function setup() {
  process.env.TZ ||= "America/New_York";
}
