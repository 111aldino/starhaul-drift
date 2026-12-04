// log.js — the discovery log: every find the Meridian records in Veyra Reach.
export class DiscoveryLog {
  constructor() {
    this.entries = [];
    this.discoveries = [];
  }
  note(text, kind = 'info') {
    this.entries.push({ text, kind });
    if (this.entries.length > 40) this.entries.shift();
  }
  recordDiscovery(planet) {
    const line = `${planet.name}: ${planet.biome}, ${planet.find}`;
    this.discoveries.push({ name: planet.name, line, samples: planet.samples, credits: planet.credits });
    this.note(line, 'find');
    this.note(`+${planet.samples} samples, +${planet.credits} salvage credits`, 'gain');
  }
  recent(count) {
    return this.entries.slice(-count);
  }
}
