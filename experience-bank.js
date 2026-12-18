// experience, top to bottom
//
// role / when: optional, leave "" to hide
// lat / long:  where the globe flies when you click it
// text:        blank line = new paragraph
//              lines starting with "- " become bullets
//              [words](https://link) makes a link
// pics:        optional [file, caption] pairs, shown as a row of photos under the text

const JOBS = [
  {
    name: "Janata Lab UC Davis",
    place: "Davis, California, USA",
    role: "",
    when: "",
    lat: 38.54, long: -121.76,
    text: `
I was a research assistant at Janata Lab as an undergrad at UC Davis, where I helped with the development and research for various projects about the Psychology of Music. I worked on the initial prototyping for a visual novel experiment to test the effect of music on memory (mainly short-term). Mainly worked in Python. It was my first time making software that a research question depends on, and it's where my interest in cognitive science and code started to overlap.
`,
  },
  {
    name: "Gallows AI",
    place: "Tokyo, Japan",
    role: "",
    when: "June - September 2025",
    lat: 35.68, long: 139.65,
    text: `
This was my first internship, and I spent it on voice AI. I built the FastAPI endpoints and Pydantic models behind production apps. I also wired up Gmail, Google Calendar, Twilio, VAPI, SignalWire, and Whisper for automated customer calls. The voice work covered speech-to-text, text-to-speech, sentiment analysis, and two-way streaming. I also wrote PRDs and turned them into structured prompts and working code.
`,
  },
  {
    name: "Terano AI",
    place: "Tokyo, Japan",
    role: "",
    when: "September - November 2025",
    lat: 35.68, long: 139.65,
    text: `
I interned in Tokyo on a multilingual AI real-estate platform. I analyzed Japanese real-estate text data with custom NLP pipelines, built a scraper for SUUMO listings, and wrote an email-matching system that pulls criteria out of customer inquiries. My data validation work helped the team get ready for launch.
`,
  },
  {
    name: "Zen X",
    place: "(Remote) Dubai, UAE",
    role: "",
    when: "September 2025 - August 2026",
    lat: 25.2, long: 55.27,
    text: `
At ZenX I built the frontend of Imagika, an AI image platform, and worked across the stack. It pulls in 5+ generative models for creating, editing, and analyzing images. I made the Fabric.js canvas editor (layers, undo/redo, templates), plus inpainting and outpainting with a custom mask-selection tool. I also built the gallery, with live job progress through Socket.IO. On the backend side I worked on model routing by request type and cost, automatic retries, and a content-safety pipeline. I also moved production from AWS to Azure, set up CI/CD, and added Stripe billing.
`,
    pics: [
      ["experience/zen/cognition-overview.jpg", "cognition: overview"],
      ["experience/zen/cognition-map.jpg", "cognition: the map"],
      ["experience/zen/cognition-modules.jpg", "cognition: modules"],
      ["experience/zen/cognition-attention.jpg", "cognition: attention"],
      ["experience/zen/cognition-reflexes.jpg", "cognition: reflexes"],
      ["experience/zen/cognition-memory.jpg", "cognition: memory"],
      ["experience/zen/utterance-listen.jpg", "utterance: listen"],
      ["experience/zen/utterance-stream.jpg", "utterance: the stream"],
      ["experience/zen/utterance-diagram.jpg", "utterance: the diagram"],
      ["experience/zen/utterance-chronicle.jpg", "utterance: the chronicle"],
    ],
  },
  {
    name: "Arqence AI",
    place: "San Francisco, California, USA",
    role: "",
    when: "",
    lat: 37.77, long: -122.42,
    text: `
I designed and built the first mobile app for Arqence's AI orchestration platform, using React Native, Expo, and TypeScript. The desktop product was dense, so I boiled it down to three tabs and swapped the internal jargon for plain language. I started with a 13-screen working prototype, then mapped 30+ backend endpoints to individual screens so the path to production was clear. I made two versions of mobile apps and helped with data visualization screens. I also helped with the marketing site, the brand assets, and how the product talks to customers.
`,
    pics: [
      ["experience/arqence/orchestrator.jpg", "orchestrator"],
      ["experience/arqence/portfolios.jpg", "portfolios"],
      ["experience/arqence/enterprise-map.jpg", "enterprise map"],
      ["experience/arqence/product.jpg", "a product"],
      ["experience/arqence/document.jpg", "a document"],
    ],
  },
];
