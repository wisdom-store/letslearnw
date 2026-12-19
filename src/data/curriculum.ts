import { LessonDefinition, ProjectDefinition, TrackDefinition } from '../types';

export const TRACKS: TrackDefinition[] = [
  {
    id: 'html-foundations',
    number: '01',
    title: 'HTML & Web Foundations',
    shortTitle: 'HTML',
    description: 'Structure accessible, semantic web documents that browsers and screen readers understand.',
    outcome: 'Build clean multi-section pages with forms, landmarks, and media.',
  },
  {
    id: 'css-layout',
    number: '02',
    title: 'CSS, Flexbox & Grid',
    shortTitle: 'CSS & Layout',
    description: 'Control spacing, responsive typography, color systems, and fluid layouts on every screen.',
    outcome: 'Ship mobile-first interfaces without fragile layout hacks.',
  },
  {
    id: 'javascript',
    number: '03',
    title: 'JavaScript Essentials',
    shortTitle: 'JavaScript',
    description: 'Bring pages to life with variables, array transforms, DOM events, and async data fetching.',
    outcome: 'Write interactive browser logic that handles real user state.',
  },
  {
    id: 'react-ts',
    number: '04',
    title: 'React & TypeScript',
    shortTitle: 'React & TS',
    description: 'Compose reusable components with predictable state, hooks, and compile-time type safety.',
    outcome: 'Architect maintainable single-page apps with confidence.',
  },
  {
    id: 'backend-apis',
    number: '05',
    title: 'Node, Express & APIs',
    shortTitle: 'Backend & APIs',
    description: 'Handle HTTP requests, validate payloads, design REST endpoints, and protect private routes.',
    outcome: 'Build reliable server endpoints that power front-end clients.',
  },
  {
    id: 'fullstack-deploy',
    number: '06',
    title: 'Databases & Deployment',
    shortTitle: 'Full-Stack',
    description: 'Persist data securely, track versions with Git & GitHub, and deploy live production builds.',
    outcome: 'Take an idea from local repository to a live URL anyone can use.',
  },
];

export const DAILY_TIPS: { title: string; body: string; track: string }[] = [
  {
    title: 'Build before you feel ready',
    body: 'Reading docs teaches vocabulary, but building a small broken thing and fixing it teaches engineering. Aim for one working commit every study session.',
    track: 'Study habit',
  },
  {
    title: 'Prefer semantic HTML before adding divs',
    body: 'Reach for <header>, <nav>, <main>, <article>, and <button> first. You get keyboard navigation and accessibility without extra JavaScript.',
    track: 'HTML',
  },
  {
    title: 'Debug layout overflow with outline, not border',
    body: 'Adding border shifts element dimensions and hides the cause of overflow. Use outline: 1px solid red to inspect boxes cleanly.',
    track: 'CSS & Layout',
  },
  {
    title: 'Keep async functions predictable',
    body: 'Always handle loading, empty, and error states alongside the happy path whenever you call fetch(). Users experience all four states.',
    track: 'JavaScript',
  },
  {
    title: 'Lift state only as high as needed',
    body: 'If only one component reads a toggle or form value, keep that state inside it. Shared state belongs at the lowest common parent.',
    track: 'React & TS',
  },
  {
    title: 'Write clear commit messages on GitHub',
    body: 'Short, imperative summaries like "Add lesson quiz feedback" make your history easy to review when you return to a project weeks later.',
    track: 'Full-Stack',
  },
];

export const LESSONS: LessonDefinition[] = [
  // ---- Track 01: HTML & Web Foundations ----
  {
    id: 'html-1',
    trackId: 'html-foundations',
    order: 1,
    title: 'How the Web & Browsers Work',
    summary: 'Trace what happens from typing a URL to seeing pixels painted on screen via DNS, HTTP, HTML, and the DOM.',
    estimatedMinutes: 20,
    difficulty: 'Beginner',
    keyPoints: [
      'A URL maps to a server IP via DNS, then the browser opens a secure HTTPS connection.',
      'Servers reply with HTML, CSS, JavaScript, and media assets over HTTP.',
      'The browser parses HTML into the DOM tree and CSS into the CSSOM before rendering.',
    ],
    codeTitle: 'index.html',
    codeLanguage: 'html',
    codeSnippet: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My First Web Page</title>
  </head>
  <body>
    <main>
      <h1>Hello, web.</h1>
      <p>Every website starts with a clean HTML document.</p>
    </main>
  </body>
</html>`,
    resources: [
      { label: 'How the web works', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works', source: 'MDN' },
      { label: 'HTML basics', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Basic_HTML_syntax', source: 'MDN' },
    ],
    quiz: {
      prompt: 'Which meta tag ensures your layout scales properly on mobile screens?',
      options: [
        '<meta charset="UTF-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        '<meta http-equiv="refresh" content="30">',
      ],
      correctIndex: 1,
      explanation: 'The viewport meta tag tells mobile browsers to match the layout width to the device screen width at 1.0 zoom.',
    },
  },
  {
    id: 'html-2',
    trackId: 'html-foundations',
    order: 2,
    title: 'Semantic HTML & Landmarks',
    summary: 'Replace generic div soup with meaningful structural elements like header, nav, main, section, and footer.',
    estimatedMinutes: 25,
    difficulty: 'Beginner',
    keyPoints: [
      'Use exactly one <main> landmark per page for primary content.',
      'Keep heading levels sequential (h1 then h2 then h3) without skipping levels for styling.',
      'Use <button> for actions and <a> for navigation to another URL.',
    ],
    codeTitle: 'semantic-page.html',
    codeLanguage: 'html',
    codeSnippet: `<header>
  <a href="/">Let's Learn</a>
  <nav aria-label="Primary">
    <a href="#roadmap">Roadmap</a>
    <a href="#projects">Projects</a>
  </nav>
</header>
<main>
  <article>
    <h1>Semantic Structure Matters</h1>
    <p>Screen readers rely on landmarks to jump between sections.</p>
  </article>
</main>
<footer>
  <p>Built while learning web development.</p>
</footer>`,
    resources: [
      { label: 'HTML elements reference', url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element', source: 'MDN' },
      { label: 'Semantic HTML guide', url: 'https://web.dev/learn/html/semantic-html', source: 'web.dev' },
    ],
    quiz: {
      prompt: 'Which element should you use for a control that opens a modal dialog without changing the URL?',
      options: ['<div onClick>', '<a href="#">', '<button type="button">'],
      correctIndex: 2,
      explanation: 'Use <button type="button"> for in-page actions. It provides built-in keyboard focus, Enter/Space activation, and proper screen-reader announcements.',
    },
  },
  {
    id: 'html-3',
    trackId: 'html-foundations',
    order: 3,
    title: 'Forms, Labels & Native Validation',
    summary: 'Build accessible sign-in and contact forms with proper labels, input types, and HTML constraint attributes.',
    estimatedMinutes: 30,
    difficulty: 'Beginner',
    keyPoints: [
      'Always connect every <input> to a <label> via matching id and for attributes.',
      'Choose semantic input types (email, password, url, date) for better mobile keyboards.',
      'Native validation helps usability, but always re-validate inputs on the server.',
    ],
    codeTitle: 'login-form.html',
    codeLanguage: 'html',
    codeSnippet: `<form action="/login" method="post">
  <label for="email">Email address</label>
  <input id="email" name="email" type="email" autocomplete="email" required />

  <label for="password">Password</label>
  <input id="password" name="password" type="password" minlength="8" required />

  <button type="submit">Sign in</button>
</form>`,
    resources: [
      { label: 'Web forms guide', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms', source: 'MDN' },
      { label: 'Learn Forms', url: 'https://web.dev/learn/forms', source: 'web.dev' },
    ],
    quiz: {
      prompt: 'Why is connecting a <label for="email"> to an <input id="email"> essential?',
      options: [
        'It makes the input border turn green automatically',
        'It improves screen reader labeling and expands the click/tap target',
        'Without it the browser refuses to submit the form',
      ],
      correctIndex: 1,
      explanation: 'A linked label announces what the field is for assistive technology and lets users click the label text to focus the input.',
    },
  },
  {
    id: 'html-4',
    trackId: 'html-foundations',
    order: 4,
    title: 'Links, Images & Media Performance',
    summary: 'Embed responsive images with alt text, explicit dimensions, and lazy loading to avoid layout shifts.',
    estimatedMinutes: 20,
    difficulty: 'Beginner',
    keyPoints: [
      'Write concise, descriptive alt text for meaningful images; use alt="" for purely decorative ones.',
      'Set width and height attributes or aspect-ratio to prevent cumulative layout shift (CLS).',
      'Use loading="lazy" for below-the-fold images so initial loads stay fast.',
    ],
    codeTitle: 'media.html',
    codeLanguage: 'html',
    codeSnippet: `<figure>
  <img
    src="/images/workspace.jpg"
    alt="Developer desk showing code editor and roadmap notebook"
    width="1200"
    height="675"
    loading="lazy"
  />
  <figcaption>A calm setup keeps long study sessions focused.</figcaption>
</figure>`,
    resources: [
      { label: 'Images in HTML', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_images', source: 'MDN' },
    ],
    quiz: {
      prompt: 'What attribute helps prevent a page from jumping while an image finishes downloading?',
      options: ['loading="eager"', 'Explicit width and height (or aspect ratio)', 'title="image"'],
      correctIndex: 1,
      explanation: 'Giving the browser intrinsic dimensions lets it reserve the exact space before the image arrives.',
    },
  },
  {
    id: 'html-5',
    trackId: 'html-foundations',
    order: 5,
    title: 'Accessibility & Keyboard Checks',
    summary: 'Verify focus order, contrast, and ARIA basics so your site works smoothly without a mouse.',
    estimatedMinutes: 25,
    difficulty: 'Beginner',
    keyPoints: [
      'Test every interactive page by tabbing from top to bottom with the keyboard only.',
      'Never remove focus outlines unless replacing them with an equally clear :focus-visible style.',
      'Follow the first rule of ARIA: prefer native HTML elements over custom ARIA roles.',
    ],
    codeTitle: 'skip-link.html',
    codeLanguage: 'html',
    codeSnippet: `<a href="#main-content" class="sr-only focus:not-sr-only">
  Skip to main content
</a>
<nav aria-label="Main navigation">...</nav>
<main id="main-content" tabindex="-1">
  <h1>Roadmap</h1>
</main>`,
    resources: [
      { label: 'Learn Accessibility', url: 'https://web.dev/learn/accessibility', source: 'web.dev' },
      { label: 'WCAG contrast overview', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Perceivable/Color_contrast', source: 'MDN' },
    ],
    quiz: {
      prompt: 'What is the recommended minimum contrast ratio for normal-sized body text under WCAG AA?',
      options: ['2.0:1', '4.5:1', '12.0:1'],
      correctIndex: 1,
      explanation: 'WCAG AA requires at least 4.5:1 contrast for normal body text and 3:1 for large text (18pt+ or 14pt bold).',
    },
  },

  // ---- Track 02: CSS, Flexbox & Grid ----
  {
    id: 'css-1',
    trackId: 'css-layout',
    order: 1,
    title: 'The Box Model & Sizing Reset',
    summary: 'Master content, padding, border, and margin so element widths match what you design.',
    estimatedMinutes: 20,
    difficulty: 'Beginner',
    keyPoints: [
      'With box-sizing: border-box, padding and border sit inside your declared width.',
      'Use margin for spacing between siblings and padding for breathing room inside containers.',
      'Vertical margins between adjacent blocks collapse; gap in Flex/Grid does not.',
    ],
    codeTitle: 'box-model.css',
    codeLanguage: 'css',
    codeSnippet: `*, *::before, *::after {
  box-sizing: border-box;
}

.card {
  width: 100%;
  max-width: 420px;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}`,
    resources: [
      { label: 'The box model', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model', source: 'MDN' },
    ],
    quiz: {
      prompt: 'With box-sizing: border-box, if a box has width: 200px and padding: 20px on all sides, what is its rendered outer width?',
      options: ['200px', '240px', '220px'],
      correctIndex: 0,
      explanation: 'border-box includes padding and border inside the declared width, keeping the rendered box at exactly 200px.',
    },
  },
  {
    id: 'css-2',
    trackId: 'css-layout',
    order: 2,
    title: 'Flexbox for One-Dimensional Layouts',
    summary: 'Align headers, navigation bars, buttons, and card rows cleanly along a single axis.',
    estimatedMinutes: 30,
    difficulty: 'Beginner',
    keyPoints: [
      'justify-content aligns items along the main axis; align-items aligns along the cross axis.',
      'Use gap instead of brittle margin-right hacks between flex children.',
      'flex-wrap: wrap lets items flow gracefully to a new line on narrower viewports.',
    ],
    codeTitle: 'navbar.css',
    codeLanguage: 'css',
    codeSnippet: `.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 24px;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 20px;
}`,
    resources: [
      { label: 'A complete guide to Flexbox', url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/', source: 'CSS-Tricks' },
      { label: 'MDN Flexbox', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Flexbox', source: 'MDN' },
    ],
    quiz: {
      prompt: 'Which Flexbox property spaces items evenly along the cross axis (vertically in a default row)?',
      options: ['justify-content', 'align-items', 'flex-direction'],
      correctIndex: 1,
      explanation: 'In a row flex container, justify-content controls the horizontal main axis and align-items controls the vertical cross axis.',
    },
  },
  {
    id: 'css-3',
    trackId: 'css-layout',
    order: 3,
    title: 'CSS Grid for Two-Dimensional Pages',
    summary: 'Compose full dashboards, galleries, and responsive card grids with rows and columns together.',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    keyPoints: [
      'Use repeat(auto-fit, minmax(260px, 1fr)) for responsive card grids without extra media queries.',
      'fr units divide remaining available space proportionally.',
      'Combine Grid for overall page structure with Flexbox inside individual components.',
    ],
    codeTitle: 'responsive-grid.css',
    codeLanguage: 'css',
    codeSnippet: `.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 24px;
}

.layout-split {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 32px;
}`,
    resources: [
      { label: 'MDN CSS Grid layout', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Grids', source: 'MDN' },
      { label: 'Grid by Example', url: 'https://gridbyexample.com/', source: 'Grid by Example' },
    ],
    quiz: {
      prompt: 'Why is minmax(0, 1fr) often safer than plain 1fr in split CSS Grid layouts?',
      options: [
        'It centers all text inside the column',
        'It prevents wide code blocks or flex items from forcing the column to overflow',
        'It makes the column fixed to 1px on mobile',
      ],
      correctIndex: 1,
      explanation: 'Grid tracks default to min-width: auto, so long unbreakable content can blow out a 1fr column unless the minimum is set to 0.',
    },
  },
  {
    id: 'css-4',
    trackId: 'css-layout',
    order: 4,
    title: 'Responsive Design & Fluid Type',
    summary: 'Design mobile-first breakpoints and use clamp() so headings scale smoothly across laptops and phones.',
    estimatedMinutes: 25,
    difficulty: 'Intermediate',
    keyPoints: [
      'Start with a clean single-column mobile baseline and add min-width breakpoints upward.',
      'clamp(min, preferred, max) creates smooth typography without jagged breakpoint jumps.',
      'Limit body copy measure to 60–75 characters per line for comfortable reading.',
    ],
    codeTitle: 'responsive.css',
    codeLanguage: 'css',
    codeSnippet: `.hero-title {
  font-size: clamp(2rem, 4vw, 3.5rem);
  line-height: 1.1;
  text-wrap: balance;
}

.prose {
  max-width: 68ch;
  line-height: 1.65;
}`,
    resources: [
      { label: 'Learn Responsive Design', url: 'https://web.dev/learn/design', source: 'web.dev' },
    ],
    quiz: {
      prompt: 'What does text-wrap: balance help prevent on multi-line headlines?',
      options: [
        'Vertical scrollbar flicker',
        'An awkward single orphaned word on the final line',
        'Fonts failing to load from Google Fonts',
      ],
      correctIndex: 1,
      explanation: 'text-wrap: balance distributes headline lines more evenly so a lonely word does not sit on the last line.',
    },
  },
  {
    id: 'css-5',
    trackId: 'css-layout',
    order: 5,
    title: 'Custom Properties & Dark Mode',
    summary: 'Use CSS variables and consistent light/dark surface tokens to maintain themes without overrides.',
    estimatedMinutes: 25,
    difficulty: 'Intermediate',
    keyPoints: [
      'Define semantic surface, border, and ink variables rather than naming variables after raw colors.',
      'Keep dark backgrounds slightly elevated (slate/charcoal) with softer off-white text to reduce glare.',
      'Respect prefers-reduced-motion when adding hover or view transitions.',
    ],
    codeTitle: 'tokens.css',
    codeLanguage: 'css',
    codeSnippet: `:root {
  --surface: #f8fafc;
  --panel: #ffffff;
  --ink: #0f172a;
  --accent: #16a34a;
}

.dark {
  --surface: #0b1117;
  --panel: #131c24;
  --ink: #f1f5f9;
  --accent: #22c55e;
}`,
    resources: [
      { label: 'Using CSS custom properties', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties', source: 'MDN' },
    ],
    quiz: {
      prompt: 'Which naming style scales best for theme custom properties?',
      options: ['--dark-blue-box', '--surface-panel', '--hex-131c24'],
      correctIndex: 1,
      explanation: 'Semantic names describe the role of a color so you can swap light and dark values without renaming CSS across components.',
    },
  },

  // ---- Track 03: JavaScript Essentials ----
  {
    id: 'js-1',
    trackId: 'javascript',
    order: 1,
    title: 'Variables, Types & Functions',
    summary: 'Use const and let properly, understand primitive vs reference values, and write focused arrow functions.',
    estimatedMinutes: 30,
    difficulty: 'Beginner',
    keyPoints: [
      'Default to const; switch to let only when a variable genuinely needs reassignment.',
      'Always compare with strict equality (===) to avoid surprising type coercion.',
      'Keep functions small with clear inputs and return values.',
    ],
    codeTitle: 'functions.js',
    codeLanguage: 'js',
    codeSnippet: `const formatGoal = (minutes) => {
  if (minutes >= 60) {
    const hrs = (minutes / 60).toFixed(1);
    return \`\${hrs} hr daily goal\`;
  }
  return \`\${minutes} min daily goal\`;
};

console.log(formatGoal(45)); // "45 min daily goal"`,
    resources: [
      { label: 'JavaScript fundamentals', url: 'https://javascript.info/first-steps', source: 'javascript.info' },
    ],
    quiz: {
      prompt: 'What does "5" === 5 evaluate to in JavaScript?',
      options: ['true', 'false', 'undefined'],
      correctIndex: 1,
      explanation: 'Strict equality (===) checks both value and type, so a string "5" and number 5 are not equal.',
    },
  },
  {
    id: 'js-2',
    trackId: 'javascript',
    order: 2,
    title: 'Arrays, Objects & Transforms',
    summary: 'Work fluently with map, filter, reduce, destructuring, and immutable object updates.',
    estimatedMinutes: 35,
    difficulty: 'Beginner',
    keyPoints: [
      'map transforms each item into a new array of the same length.',
      'filter keeps items matching a predicate without mutating the source array.',
      'Spread syntax ({ ...obj, status: "done" }) creates clean immutable updates.',
    ],
    codeTitle: 'transforms.js',
    codeLanguage: 'js',
    codeSnippet: `const sessions = [
  { topic: 'HTML', minutes: 25 },
  { topic: 'CSS Grid', minutes: 40 },
  { topic: 'JavaScript', minutes: 35 },
];

const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
const longSessions = sessions.filter((s) => s.minutes >= 30);
console.log(totalMinutes, longSessions.length); // 100 2`,
    resources: [
      { label: 'Array methods', url: 'https://javascript.info/array-methods', source: 'javascript.info' },
    ],
    quiz: {
      prompt: 'Which array method returns a new array containing only items that match a condition?',
      options: ['forEach()', 'filter()', 'push()'],
      correctIndex: 1,
      explanation: 'filter() returns a new array containing every element for which the callback returns true.',
    },
  },
  {
    id: 'js-3',
    trackId: 'javascript',
    order: 3,
    title: 'DOM Selection & Event Listeners',
    summary: 'Query elements safely, listen for clicks and form submits, and update the UI cleanly.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Use textContent instead of innerHTML for user-supplied strings to prevent XSS.',
      'Call event.preventDefault() on form submit when handling submission in JavaScript.',
      'Event delegation attaches one listener on a parent container for dynamic lists.',
    ],
    codeTitle: 'dom-events.js',
    codeLanguage: 'js',
    codeSnippet: `const form = document.querySelector('#goal-form');
const output = document.querySelector('#status');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  output.textContent = \`Saved goal: \${data.get('minutes')} min/day\`;
});`,
    resources: [
      { label: 'Introduction to events', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Events', source: 'MDN' },
    ],
    quiz: {
      prompt: 'Why should you prefer textContent over innerHTML when displaying user input?',
      options: [
        'textContent supports bold and italic tags',
        'textContent treats input as plain text, preventing script injection (XSS)',
        'innerHTML cannot update paragraphs',
      ],
      correctIndex: 1,
      explanation: 'Setting innerHTML parses HTML tags and can run malicious scripts if the string comes from untrusted user input.',
    },
  },
  {
    id: 'js-4',
    trackId: 'javascript',
    order: 4,
    title: 'Promises, Async/Await & Fetch',
    summary: 'Load remote JSON APIs with async/await, handle HTTP status errors, and guard against network failures.',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    keyPoints: [
      'fetch() only rejects on network failures; always check response.ok for 404/500 responses.',
      'Wrap await calls in try/catch/finally so loading indicators always clear.',
      'Use Promise.all() to run independent requests concurrently.',
    ],
    codeTitle: 'fetch-data.js',
    codeLanguage: 'js',
    codeSnippet: `async function loadProfile(username) {
  const res = await fetch(\`https://api.github.com/users/\${encodeURIComponent(username)}\`);
  if (!res.ok) {
    throw new Error(\`Request failed with status \${res.status}\`);
  }
  return res.json();
}`,
    resources: [
      { label: 'Using the Fetch API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch', source: 'MDN' },
      { label: 'Async/await', url: 'https://javascript.info/async-await', source: 'javascript.info' },
    ],
    quiz: {
      prompt: 'Does fetch() automatically throw an error when the server responds with HTTP 404 Not Found?',
      options: [
        'Yes, on every 4xx and 5xx code',
        'No, you must check response.ok yourself',
        'Only inside a try/catch block',
      ],
      correctIndex: 1,
      explanation: 'fetch() resolves on HTTP error responses; checking if (!res.ok) throw ... handles 404 and 500 properly.',
    },
  },
  {
    id: 'js-5',
    trackId: 'javascript',
    order: 5,
    title: 'ES Modules & Browser Storage',
    summary: 'Organize code into clean import/export modules and persist simple preferences with localStorage.',
    estimatedMinutes: 25,
    difficulty: 'Intermediate',
    keyPoints: [
      'Split logic into focused modules with named exports for readability and reuse.',
      'localStorage stores strings only; serialize with JSON.stringify and wrap JSON.parse in try/catch.',
      'Never store sensitive secrets, passwords, or private tokens in localStorage.',
    ],
    codeTitle: 'storage.js',
    codeLanguage: 'js',
    codeSnippet: `export function saveTheme(theme) {
  localStorage.setItem('lets-learn-theme', theme);
}

export function loadTheme() {
  const saved = localStorage.getItem('lets-learn-theme');
  return saved === 'dark' ? 'dark' : 'light';
}`,
    resources: [
      { label: 'JavaScript modules', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules', source: 'MDN' },
    ],
    quiz: {
      prompt: 'What data type does localStorage store directly?',
      options: ['Strings only', 'JavaScript objects and arrays directly', 'Binary SQL tables'],
      correctIndex: 0,
      explanation: 'Web Storage stores string key/value pairs, so structured objects must be serialized as JSON.',
    },
  },

  // ---- Track 04: React & TypeScript ----
  {
    id: 'react-1',
    trackId: 'react-ts',
    order: 1,
    title: 'Components, Props & JSX',
    summary: 'Break UIs into typed, reusable functional components that pass data cleanly downward via props.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Treat props as read-only inputs that describe what a component renders.',
      'Use stable unique keys when rendering lists with map().',
      'Type props with TypeScript interfaces so mistakes surface immediately in the editor.',
    ],
    codeTitle: 'LessonRow.tsx',
    codeLanguage: 'tsx',
    codeSnippet: `interface LessonRowProps {
  title: string;
  minutes: number;
  completed: boolean;
  onSelect: () => void;
}

export function LessonRow({ title, minutes, completed, onSelect }: LessonRowProps) {
  return (
    <button type="button" onClick={onSelect}>
      <span>{title}</span>
      <span>{minutes} min · {completed ? 'Done' : 'Up next'}</span>
    </button>
  );
}`,
    resources: [
      { label: 'Quick Start', url: 'https://react.dev/learn', source: 'React Docs' },
    ],
    quiz: {
      prompt: 'Why should list items rendered in React use a stable unique ID as their key instead of the array index?',
      options: [
        'Indexes are invalid JavaScript syntax',
        'Stable keys help React match state to the right item when lists are filtered or reordered',
        'Keys automatically style active rows',
      ],
      correctIndex: 1,
      explanation: 'If items are added, removed, or reordered, array indexes shift and can mix up component state or DOM focus.',
    },
  },
  {
    id: 'react-2',
    trackId: 'react-ts',
    order: 2,
    title: 'State & Controlled Forms',
    summary: 'Manage interactive UI state with useState and derive computed values instead of duplicating state.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Never mutate state arrays or objects directly; always return a new copy.',
      'Compute totals, percentages, and filtered lists directly during render or with useMemo.',
      'Controlled inputs bind value and onChange to React state for instant validation.',
    ],
    codeTitle: 'QuickNote.tsx',
    codeLanguage: 'tsx',
    codeSnippet: `const [note, setNote] = useState('');
const remaining = 500 - note.length;

return (
  <label>
    Study note ({remaining} chars left)
    <textarea
      value={note}
      maxLength={500}
      onChange={(e) => setNote(e.target.value)}
    />
  </label>
);`,
    resources: [
      { label: 'Managing State', url: 'https://react.dev/learn/managing-state', source: 'React Docs' },
    ],
    quiz: {
      prompt: 'What is the best place to store a filtered list derived from items and searchQuery?',
      options: [
        'A third useState kept in sync with useEffect',
        'Calculated directly during render (or memoized with useMemo)',
        'Inside document.title',
      ],
      correctIndex: 1,
      explanation: 'Deriving values during render avoids stale state bugs and removes unnecessary extra renders.',
    },
  },
  {
    id: 'react-3',
    trackId: 'react-ts',
    order: 3,
    title: 'Effects, Timers & Cleanup',
    summary: 'Synchronize React with external systems like intervals, listeners, and subscriptions safely.',
    estimatedMinutes: 35,
    difficulty: 'Intermediate',
    keyPoints: [
      'Always return a cleanup function from useEffect when setting timers or subscriptions.',
      'Pass every reactive value used inside the effect in the dependency array.',
      'Use functional state updates (prev => prev + 1) inside intervals to avoid stale closures.',
    ],
    codeTitle: 'useTimer.ts',
    codeLanguage: 'ts',
    codeSnippet: `useEffect(() => {
  if (!isRunning) return;
  const id = window.setInterval(() => {
    setSeconds((prev) => prev + 1);
  }, 1000);
  return () => window.clearInterval(id);
}, [isRunning]);`,
    resources: [
      { label: 'Synchronizing with Effects', url: 'https://react.dev/learn/synchronizing-with-effects', source: 'React Docs' },
    ],
    quiz: {
      prompt: 'What happens if you create a setInterval inside useEffect without returning a clearInterval cleanup?',
      options: [
        'React stops rendering automatically',
        'Multiple overlapping intervals leak and tick faster every time dependencies change',
        'The timer pauses itself after 60 seconds',
      ],
      correctIndex: 1,
      explanation: 'Without cleanup, old intervals keep running in memory alongside new ones.',
    },
  },
  {
    id: 'react-4',
    trackId: 'react-ts',
    order: 4,
    title: 'TypeScript Patterns for React',
    summary: 'Use union types, discriminated states, and strict null checks to eliminate whole classes of runtime bugs.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'String literal unions like "not_started" | "in_progress" | "completed" catch typos instantly.',
      'Avoid the any type; narrow unknown values with type guards before using them.',
      'Share entity interfaces across forms, API helpers, and UI views.',
    ],
    codeTitle: 'states.ts',
    codeLanguage: 'ts',
    codeSnippet: `type LessonStatus = 'not_started' | 'in_progress' | 'completed';

const STATUS_LABEL: Record<LessonStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};`,
    resources: [
      { label: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html', source: 'TypeScript' },
    ],
    quiz: {
      prompt: 'What benefit does Record<LessonStatus, string> give you?',
      options: [
        'It makes network requests faster',
        'TypeScript forces you to define a label for every single status value',
        'It replaces CSS styles automatically',
      ],
      correctIndex: 1,
      explanation: 'If you add a new status to the union later, TypeScript flags every missing Record entry at compile time.',
    },
  },
  {
    id: 'react-5',
    trackId: 'react-ts',
    order: 5,
    title: 'Error Boundaries & UI States',
    summary: 'Design resilient interfaces with loading skeletons, helpful empty states, and recovery boundaries.',
    estimatedMinutes: 25,
    difficulty: 'Advanced',
    keyPoints: [
      'Show clear loading placeholders while async data arrives.',
      'Empty states should guide the user toward the very next action.',
      'Wrap the app root in an Error Boundary so unexpected errors stay recoverable.',
    ],
    codeTitle: 'EmptyState.tsx',
    codeLanguage: 'tsx',
    codeSnippet: `export function EmptySessions({ onStart }: { onStart: () => void }) {
  return (
    <div>
      <h3>No study sessions yet</h3>
      <p>Start the focus timer on any lesson or log a completed session.</p>
      <button type="button" onClick={onStart}>Open Study Desk</button>
    </div>
  );
}`,
    resources: [
      { label: 'Error Boundaries', url: 'https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary', source: 'React Docs' },
    ],
    quiz: {
      prompt: 'Which three UI states should accompany any data-fetching view?',
      options: [
        'Loading, empty, and error states',
        'Dark, print, and offline modes',
        'Alpha, beta, and release states',
      ],
      correctIndex: 0,
      explanation: 'Handling loading, empty, and error states ensures users never stare at a confusing blank screen.',
    },
  },

  // ---- Track 05: Node, Express & APIs ----
  {
    id: 'api-1',
    trackId: 'backend-apis',
    order: 1,
    title: 'HTTP Methods & Status Codes',
    summary: 'Design predictable REST APIs using GET, POST, PATCH, DELETE, and accurate HTTP response codes.',
    estimatedMinutes: 25,
    difficulty: 'Intermediate',
    keyPoints: [
      'GET reads data without side effects; POST creates; PATCH updates partially; DELETE removes.',
      '200/201 signal success, 400 invalid input, 401 unauthenticated, 403 forbidden, 404 missing.',
      'Consistent JSON shapes make front-end clients simpler to build and debug.',
    ],
    codeTitle: 'rest-routes.txt',
    codeLanguage: 'text',
    codeSnippet: `GET    /api/sessions          -> 200 OK (list user sessions)
POST   /api/sessions          -> 201 Created
PATCH  /api/sessions/:id      -> 200 OK (update note/duration)
DELETE /api/sessions/:id      -> 204 No Content`,
    resources: [
      { label: 'HTTP overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview', source: 'MDN' },
    ],
    quiz: {
      prompt: 'Which HTTP status code best indicates that the user is signed in but does not have permission to view another user’s resource?',
      options: ['200 OK', '403 Forbidden', '500 Internal Server Error'],
      correctIndex: 1,
      explanation: '401 means unauthenticated (not signed in); 403 means authenticated but denied permission.',
    },
  },
  {
    id: 'api-2',
    trackId: 'backend-apis',
    order: 2,
    title: 'Building an Express Server',
    summary: 'Set up JSON middleware, route handlers, and clean error handling in Node.js with Express.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Register express.json() before routes that read req.body.',
      'Always return early after sending a response so Express does not send headers twice.',
      'Add a centralized error-handling middleware with 4 parameters (err, req, res, next).',
    ],
    codeTitle: 'server.ts',
    codeLanguage: 'ts',
    codeSnippet: `import express from 'express';

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(3000);`,
    resources: [
      { label: 'Express guide', url: 'https://expressjs.com/en/starter/hello-world.html', source: 'Express' },
    ],
    quiz: {
      prompt: 'What happens if you try to read req.body in Express without registering express.json() middleware?',
      options: [
        'req.body is undefined',
        'Express automatically parses JSON anyway',
        'The server restarts',
      ],
      correctIndex: 0,
      explanation: 'Express does not parse JSON request bodies by default until express.json() is mounted.',
    },
  },
  {
    id: 'api-3',
    trackId: 'backend-apis',
    order: 3,
    title: 'Validating Request Payloads',
    summary: 'Never trust client input: check types, string lengths, and allowed fields before saving data.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Allowlist accepted fields explicitly instead of passing raw req.body straight into a database.',
      'Enforce numeric ranges and maximum string lengths to prevent abuse.',
      'Return clear 400 Bad Request errors explaining which field failed.',
    ],
    codeTitle: 'validate.ts',
    codeLanguage: 'ts',
    codeSnippet: `function validateDuration(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < 1 || value > 720) return null;
  return Math.round(value);
}`,
    resources: [
      { label: 'OWASP Input Validation', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html', source: 'OWASP' },
    ],
    quiz: {
      prompt: 'Why should you explicitly pick allowed fields instead of spreading raw req.body into a database write?',
      options: [
        'To reduce RAM by 50%',
        'To stop callers from injecting unexpected privileged fields like isAdmin or another userId',
        'Spreading objects is deprecated in Node.js',
      ],
      correctIndex: 1,
      explanation: 'Mass assignment lets attackers overwrite fields they should not control unless you allowlist fields explicitly.',
    },
  },
  {
    id: 'api-4',
    trackId: 'backend-apis',
    order: 4,
    title: 'Authentication & Ownership Checks',
    summary: 'Verify who is calling every private endpoint and confirm they own the document they request.',
    estimatedMinutes: 35,
    difficulty: 'Advanced',
    keyPoints: [
      'Authentication proves who the user is; authorization decides what they can access.',
      'Derive ownerId from the verified auth token, never from the request body.',
      'Keep private API keys strictly in server environment variables, never in browser code.',
    ],
    codeTitle: 'auth-check.ts',
    codeLanguage: 'ts',
    codeSnippet: `// Always scope queries and writes to the verified user ID
if (sessionDoc.userId !== verifiedAuth.uid) {
  return res.status(403).json({ error: 'Not allowed to access this session.' });
}`,
    resources: [
      { label: 'Firebase Auth concepts', url: 'https://firebase.google.com/docs/auth', source: 'Firebase' },
    ],
    quiz: {
      prompt: 'Where should a backend obtain the user ID when saving a private study note?',
      options: [
        'From a hidden input sent by the client form',
        'From the cryptographically verified authentication token',
        'From the URL query string ?user=...',
      ],
      correctIndex: 1,
      explanation: 'Client-supplied IDs can be forged. Always trust only the verified identity from the auth token.',
    },
  },
  {
    id: 'api-5',
    trackId: 'backend-apis',
    order: 5,
    title: 'Environment Variables & Secrets',
    summary: 'Keep local configs and API keys out of Git repositories using .env files and .env.example templates.',
    estimatedMinutes: 20,
    difficulty: 'Beginner',
    keyPoints: [
      'Always list .env in .gitignore before your very first commit.',
      'Commit a placeholder .env.example so collaborators know which variables are required.',
      'Configure production secrets inside your hosting provider dashboard.',
    ],
    codeTitle: '.env.example',
    codeLanguage: 'text',
    codeSnippet: `# Safe placeholder template committed to GitHub
PORT=3000
APP_URL="https://example.com"
API_SECRET="replace-in-production"`,
    resources: [
      { label: 'Twelve-Factor Config', url: 'https://12factor.net/config', source: '12factor.net' },
    ],
    quiz: {
      prompt: 'Which file is safe to commit to a public GitHub repository?',
      options: ['.env with live secrets', '.env.example with placeholder values', 'service-account.json'],
      correctIndex: 1,
      explanation: '.env.example documents required variable names without exposing real credentials.',
    },
  },

  // ---- Track 06: Databases & Deployment ----
  {
    id: 'full-1',
    trackId: 'fullstack-deploy',
    order: 1,
    title: 'Data Modeling & Subcollections',
    summary: 'Structure user profiles, progress records, and growing logs so queries stay fast and affordable.',
    estimatedMinutes: 30,
    difficulty: 'Intermediate',
    keyPoints: [
      'Store growing lists (like study sessions) as individual documents in a subcollection, not one giant array.',
      'Keep frequently updated documents compact.',
      'Always scope queries by owner and bound list reads with a limit().',
    ],
    codeTitle: 'data-paths.txt',
    codeLanguage: 'text',
    codeSnippet: `/users/{userId}
  /lessonProgress/{lessonId}
  /projectProgress/{projectId}
  /studySessions/{sessionId}`,
    resources: [
      { label: 'Structure Firestore data', url: 'https://firebase.google.com/docs/firestore/manage-data/structure-data', source: 'Firebase' },
    ],
    quiz: {
      prompt: 'Why should an ever-growing list of study sessions be stored as separate documents instead of one array field?',
      options: [
        'Arrays cannot hold dates',
        'Documents stay small, queryable with limit(), and will not hit the 1 MB document limit',
        'Subcollections do not support security rules',
      ],
      correctIndex: 1,
      explanation: 'Separate documents scale gracefully, allow ordered pagination, and avoid rewriting the whole history on every save.',
    },
  },
  {
    id: 'full-2',
    trackId: 'fullstack-deploy',
    order: 2,
    title: 'Security Rules & Least Privilege',
    summary: 'Start from deny-by-default and verify ownership, field shapes, and bounds on every database write.',
    estimatedMinutes: 35,
    difficulty: 'Advanced',
    keyPoints: [
      'Never rely only on client UI hiding buttons — enforce access in database security rules.',
      'Check both required keys and allowed keys to block unexpected shadow fields.',
      'Verify timestamps against server time (request.time) rather than client clocks.',
    ],
    codeTitle: 'firestore.rules',
    codeLanguage: 'text',
    codeSnippet: `match /users/{userId}/studySessions/{sessionId} {
  allow get: if request.auth != null && request.auth.uid == userId;
  allow list: if request.auth != null && resource.data.userId == request.auth.uid;
}`,
    resources: [
      { label: 'Firestore Security Rules', url: 'https://firebase.google.com/docs/firestore/security/get-started', source: 'Firebase' },
    ],
    quiz: {
      prompt: 'What should the default catch-all rule in a secure Firestore rules file do?',
      options: [
        'allow read, write: if true;',
        'allow read, write: if false;',
        'allow read: if true; allow write: if false;',
      ],
      correctIndex: 1,
      explanation: 'Default-deny ensures any new or forgotten collection is protected until you explicitly grant scoped access.',
    },
  },
  {
    id: 'full-3',
    trackId: 'fullstack-deploy',
    order: 3,
    title: 'Git & GitHub Daily Workflow',
    summary: 'Track progress safely with branches, meaningful commits, pull requests, and clean .gitignore files.',
    estimatedMinutes: 25,
    difficulty: 'Beginner',
    keyPoints: [
      'Commit small, focused working changes rather than giant multi-day dumps.',
      'Pull latest changes before starting work when collaborating across devices.',
      'Use branches for risky refactors so main always stays deployable.',
    ],
    codeTitle: 'git-workflow.sh',
    codeLanguage: 'bash',
    codeSnippet: `git status
git add src/components/RoadmapView.tsx
git commit -m "Add track progress filter to roadmap"
git push origin main`,
    resources: [
      { label: 'GitHub Docs: Quickstart', url: 'https://docs.github.com/en/get-started/start-your-journey', source: 'GitHub' },
    ],
    quiz: {
      prompt: 'Which command lets you inspect modified and untracked files before committing?',
      options: ['git push', 'git status', 'git init'],
      correctIndex: 1,
      explanation: 'git status shows staged, unstaged, and untracked files so you never accidentally commit the wrong thing.',
    },
  },
  {
    id: 'full-4',
    trackId: 'fullstack-deploy',
    order: 4,
    title: 'Production Builds & Checks',
    summary: 'Verify TypeScript compilation, linting, and production bundles locally before pushing live.',
    estimatedMinutes: 25,
    difficulty: 'Intermediate',
    keyPoints: [
      'Run type checks and production builds before every deploy.',
      'Test your app on a narrow mobile viewport and a wide desktop screen.',
      'Confirm auth redirect/authorized domains include your live deployed URL.',
    ],
    codeTitle: 'deploy-check.sh',
    codeLanguage: 'bash',
    codeSnippet: `npm run lint
npm run build
# Verify the dist/ output loads cleanly with zero console errors`,
    resources: [
      { label: 'Vite: Building for Production', url: 'https://vite.dev/guide/build', source: 'Vite' },
    ],
    quiz: {
      prompt: 'What is a common reason Google Sign-In works locally but fails after deploying to a new custom domain?',
      options: [
        'CSS variables break on HTTPS',
        'The new live domain has not been added to Authorized Domains in Firebase Auth',
        'Vite removes sign-in buttons during npm run build',
      ],
      correctIndex: 1,
      explanation: 'Firebase Authentication only allows popups/redirects from explicitly allowlisted authorized domains.',
    },
  },
  {
    id: 'full-5',
    trackId: 'fullstack-deploy',
    order: 5,
    title: 'Deploying from GitHub & Iterating',
    summary: 'Connect your GitHub repository to automated hosting, write a clear README, and ship continuous improvements.',
    estimatedMinutes: 25,
    difficulty: 'Beginner',
    keyPoints: [
      'Write a concise README explaining what the app does, how to run it locally, and live links.',
      'Use automated deploys on push to main so fixes reach users in minutes.',
      'Review real user feedback and prioritize small, measurable weekly upgrades.',
    ],
    codeTitle: 'README.md',
    codeLanguage: 'markdown',
    codeSnippet: `# Let's Learn

A step-by-step web development roadmap and study progress tracker.

## Local Development
\`\`\`bash
npm install
npm run dev
\`\`\``,
    resources: [
      { label: 'About GitHub Pages & Deploys', url: 'https://docs.github.com/en/pages', source: 'GitHub' },
    ],
    quiz: {
      prompt: 'What belongs in a helpful project README.md on GitHub?',
      options: [
        'Your database passwords and private keys',
        'Project overview, tech stack, setup steps, and live demo link',
        'A copy of node_modules',
      ],
      correctIndex: 1,
      explanation: 'A clear README helps other developers and future you understand and run the project quickly.',
    },
  },
];

export const PROJECTS: ProjectDefinition[] = [
  {
    id: 'proj-html-portfolio',
    trackId: 'html-foundations',
    title: 'Personal Developer Profile',
    difficulty: 'Beginner',
    estimatedHours: 3,
    summary: 'Build a clean single-page profile using semantic HTML landmarks, an accessible contact form, and a project list.',
    skills: ['Semantic HTML', 'Forms', 'Accessibility'],
    steps: [
      { id: 's1', label: 'Create header, nav, main, and footer landmarks' },
      { id: 's2', label: 'Add bio section with portrait image and alt text' },
      { id: 's3', label: 'List 3 learning goals in a clean section' },
      { id: 's4', label: 'Build a contact form with linked labels and validation' },
      { id: 's5', label: 'Verify full keyboard tab navigation from top to bottom' },
    ],
  },
  {
    id: 'proj-css-landing',
    trackId: 'css-layout',
    title: 'Responsive Roadmap Landing Page',
    difficulty: 'Beginner',
    estimatedHours: 4,
    summary: 'Style a crisp responsive page with CSS Grid, Flexbox navigation, fluid typography, and a light/dark color system.',
    skills: ['CSS Grid', 'Flexbox', 'Responsive Design'],
    steps: [
      { id: 's1', label: 'Define semantic color and spacing custom properties' },
      { id: 's2', label: 'Build a single-line top navigation bar with Flexbox' },
      { id: 's3', label: 'Lay out 6 track cards with responsive CSS Grid' },
      { id: 's4', label: 'Use clamp() for fluid hero and section headings' },
      { id: 's5', label: 'Test cleanly at 375px mobile and 1440px desktop widths' },
    ],
  },
  {
    id: 'proj-js-tasks',
    trackId: 'javascript',
    title: 'Interactive Study Checklist',
    difficulty: 'Intermediate',
    estimatedHours: 5,
    summary: 'Create a task manager in vanilla JavaScript with filters, completion counters, and localStorage persistence.',
    skills: ['DOM Events', 'Array Methods', 'localStorage'],
    steps: [
      { id: 's1', label: 'Render tasks from an array using textContent safely' },
      { id: 's2', label: 'Add form submission to create new tasks' },
      { id: 's3', label: 'Implement All, Active, and Done filter buttons' },
      { id: 's4', label: 'Persist task changes in localStorage' },
      { id: 's5', label: 'Add delete and clear-completed controls' },
    ],
  },
  {
    id: 'proj-react-explorer',
    trackId: 'react-ts',
    title: 'Resource & Course Finder',
    difficulty: 'Intermediate',
    estimatedHours: 6,
    summary: 'Build a typed React app that searches and filters web dev learning resources with saved bookmarks.',
    skills: ['React Hooks', 'TypeScript', 'Async State'],
    steps: [
      { id: 's1', label: 'Define strict TypeScript interfaces for resources' },
      { id: 's2', label: 'Add search input and category filter tabs' },
      { id: 's3', label: 'Handle loading, empty, and error states cleanly' },
      { id: 's4', label: 'Allow bookmarking favorites into state' },
      { id: 's5', label: 'Split card and filter toolbar into reusable components' },
    ],
  },
  {
    id: 'proj-api-notes',
    trackId: 'backend-apis',
    title: 'RESTful Study Notes API',
    difficulty: 'Intermediate',
    estimatedHours: 6,
    summary: 'Build an Express API supporting CRUD endpoints for study notes with payload validation and proper status codes.',
    skills: ['Express', 'REST APIs', 'Validation'],
    steps: [
      { id: 's1', label: 'Set up Express server with JSON parsing and health route' },
      { id: 's2', label: 'Implement GET, POST, PATCH, and DELETE note routes' },
      { id: 's3', label: 'Validate title and body lengths on incoming payloads' },
      { id: 's4', label: 'Return 400 and 404 JSON errors cleanly' },
      { id: 's5', label: 'Document all routes inside README.md' },
    ],
  },
  {
    id: 'proj-fullstack-deploy',
    trackId: 'fullstack-deploy',
    title: 'Ship Your Own Let’s Learn Fork',
    difficulty: 'Advanced',
    estimatedHours: 8,
    summary: 'Customize a full-stack learning app with real authentication, cloud database rules, and a live GitHub deployment.',
    skills: ['Auth', 'Firestore Rules', 'Deployment'],
    steps: [
      { id: 's1', label: 'Push your clean codebase to GitHub with .gitignore' },
      { id: 's2', label: 'Configure Firebase Auth authorized domains' },
      { id: 's3', label: 'Verify database security rules allow owner-only access' },
      { id: 's4', label: 'Run production build and verify zero console errors' },
      { id: 's5', label: 'Deploy live and share the link in your channel' },
    ],
  },
];

export function getLessonsForTrack(trackId: string): LessonDefinition[] {
  return LESSONS.filter((l) => l.trackId === trackId).sort((a, b) => a.order - b.order);
}

export function getTrackById(trackId: string): TrackDefinition {
  return TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
}

export function getDailyTip(): { title: string; body: string; track: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86_400_000);
  return DAILY_TIPS[dayOfYear % DAILY_TIPS.length];
}
