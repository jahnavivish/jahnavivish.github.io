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
