// Minimal vanilla replacements for the few lodash helpers this mock used.
//
// `pnpm start` keeps Math.random, so local mock data stays different every
// boot. Playwright sets MOCK_SEED (see playwright.config.ts) and then this
// file uses a seeded PRNG, so e2e runs see the same service list each time.
function hashSeed(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32. Returns a float in [0, 1), same range as Math.random.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mockSeed = process.env.MOCK_SEED;
const random =
  mockSeed != null && mockSeed !== ""
    ? mulberry32(hashSeed(String(mockSeed)))
    : Math.random;

const randomInt = (min, max) => Math.floor(random() * (max - min + 1)) + min;
const randomFloat = (min, max) => random() * (max - min) + min;
const sample = (arr) => arr[Math.floor(random() * arr.length)];
const round = (value, precision = 0) => {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
};

const serviceNamePrefix = [
  "AAC",
  "Discovery",
  "Export",
  "ICPF",
  "Odrive",
  "Team",
  "Up2",
  "Bootstrap",
  "Authentication",
  "Backroom",
  "Domain",
  "Gateway",
  "Internet",
  "File",
  "Transfer",
  "Message",
  "Mail",
  "User",
  "Network",
  "Management",
  "Remote",
  "Job",
  "Entry",
  "Sequential",
  "Resource",
  "Routing",
  "Virtual",
  "Structure",
  "Transmission",
  "Statistics"
];
const serviceNamePostfix = [
  "Service",
  "Analysis",
  "Program",
  "Protocol",
  "System",
  "Channel",
  "Device",
  "Editor",
  "End",
  "Version",
  "Monitoring",
  "Entry",
  "News",
  "Information",
  "Debugger",
  "Measurement",
  "Option",
  "Infrastructure",
  "Application"
];

const generateRandomServiceName = () => {
  let n = randomInt(1, 10);

  // shuffle the array and get n prefixes after the shuffle
  return (
    serviceNamePrefix
      .sort(() => 0.5 - random())
      .slice(0, n)
      .join(" ") +
    " " +
    serviceNamePostfix.sort(() => 0.5 - random()).slice(0, 1)
  );
};

const generateRandomInstanceArray = () => {
  let n = randomInt(0, 5);
  let arr = [];
  for (let i = 0; i < n; i++) {
    arr.push({
      name: Array.from({ length: 21 }, () =>
        Math.floor(random() * 36).toString(36)
      ).join(""),
      start_time: Math.floor(random() * Date.now())
    });
  }
  return arr;
};

const getRandomService = (quantity = 150) => {
  let arr = [];
  // Explicitly add a service that is NOT authorized
  // This is a chips and cheese microservice, nachos!
  arr.push({
    name: "Nachos",
    version: "1.0",
    owner: sample(serviceNamePrefix),
    capability: "Foods",
    minimum: randomInt(1, 5),
    maximum: randomInt(0, 7),
    documentation: "https://www.google.com",
    authorized: false,
    metered: true,
    threaded: true,
    runtime: sample(["JVM", "GO"]),
    instances: [
      {
        name: "ee0fa3669fea7e9a0adea649c46bca56",
        start_time: 1508854912461
      }
    ]
  });
  arr.push({
    name: "Grace Hopper Battleship Control Program",
    version: "1.0",
    owner: sample(serviceNamePrefix),
    capability: "System of Record",
    minimum: 1,
    maximum: randomInt(0, 7),
    documentation: "https://en.wikipedia.org/wiki/Grace_Hopper",
    authorized: true,
    metered: false,
    threaded: false,
    runtime: "COBOL",
    instances: [
      {
        name: "ee0fa3669fea7e9a0adea649c46bca56",
        start_time: 1508854912461
      }
    ]
  });
  arr.push({
    name: "Crashy McCrashface (USA USA)",
    version: "1.0",
    owner: sample(serviceNamePrefix),
    capability: "Foods",
    minimum: randomInt(1, 5),
    maximum: randomInt(0, 7),
    documentation: "https://www.google.com",
    authorized: true,
    metered: true,
    threaded: true,
    runtime: sample(["JVM", "GO"]),
    instances: [
      {
        name: "ee0fa3669fea7e9a0adea649c46bca56",
        start_time: 1508854912461
      }
    ]
  });
  for (let i = 0; i < quantity; i++) {
    arr.push({
      name: generateRandomServiceName(),
      version: round(randomFloat(1.0, 5.1), 1).toString(),
      owner: sample(serviceNamePrefix),
      capability: "Crime Fighting",
      minimum: randomInt(1, 5),
      maximum: randomInt(0, 7),
      documentation: "https://www.google.com",
      authorized: true,
      metered: true,
      threaded: true,
      runtime: sample(["JVM", "GO"]),
      instances: generateRandomInstanceArray()
    });
  }
  return arr;
};

const services = getRandomService();

export { services };
