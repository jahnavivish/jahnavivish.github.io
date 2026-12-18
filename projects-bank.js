// projects, top to bottom
//
// blurb:  one short line under the name
// when:   optional, leave "" to hide
// made:   what it's built with, written however you like
// shot:   a screenshot in the projects/ folder (shown dithered, hover shows the real colours)
// links:  [words, url] pairs, shown as little scribbled links. leave [] for none
// text:   blank line = new paragraph
//         lines starting with "- " become bullets
//         [words](https://link) makes a link

const PROJECTS = [
  {
    name: "jahnrhythm",
    blurb: "record a sound for each part and the song becomes a music video of you",
    when: "",
    made: "react, typescript, vite, web audio, webgl2",
    shot: "projects/jahnrhythm.jpg",
    links: [
      ["try it", "https://jahnavivish.github.io/JahnRhythm/"],
      ["the code", "https://github.com/jahnavivish/JahnRhythm"],
    ],
    text: `
It started as a web rebuild of Harmonix's VidRhythm, an iPad app from 2015 that's long gone from the App Store. Now it's original music I arranged with MIDI files, my layout and my video looks running on that engine. You record one short sound per part on camera, then the whole song plays back built out of your sounds while the video cuts between your clips.

- there's no backing track. every note is one of your recordings, retriggered and pitch shifted
- worked out the original's song and layout format from its content bundles, checked against all 32 songs and 16 styles
- records on the audio clock with an audio worklet, and pitch detection snaps sung takes onto the guide note
- a WebGL2 stage that picks each video frame from the same note the audio plays, so the picture follows the sound
- six songs, made as groovebox loops and compiled into the same format
- looks from my dither lab (bayer dither, halftone, line screen) that kick on every hit
`,
  },
  {
    name: "dream team recommender",
    blurb: "a song recommender for when your playlists get stale",
    when: "ECS 170 group project, UC Davis",
    made: "python, scikit-learn, flask, react, spotify api",
    shot: "projects/dream-team.jpg",
    links: [
      ["try it", "https://jahnavivish.github.io/Spotify-Recommender/"],
      ["the code", "https://github.com/jahnavivish/Spotify-Recommender"],
    ],
    text: `
Spotify's recommendations tend to keep you in a loop of whatever you played last. We wanted something that wanders a little more, so you search for any song and it hands back the five tracks that sound closest to it.

- built the KNN recommender on the Spotify 1M dataset, returning the top 5 most similar tracks by audio features
- built the Flask REST endpoints and the React frontend, with Spotify API search and album art
- compared distance metrics (euclidean vs cosine) and feature scaling to make the picks better
`,
  },
];
