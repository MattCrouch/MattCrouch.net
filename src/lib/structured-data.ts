/**
 * schema.org JSON-LD, so search engines and AI tools can tell who wrote what without guessing
 * from the page. Pass the result to Base's `jsonLd` prop. Every page links to the same Person,
 * which ties the blog to the accounts elsewhere.
 */
import { PROFILES } from "#data/site.ts";
import { postPath, toDescription, getSummary, type Post } from "./posts.ts";
import photo from "../assets/about/matt-crouch.jpg";

const SITE = "https://mattcrouch.net";
const PERSON_ID = `${SITE}/#person`;
const WEBSITE_ID = `${SITE}/#website`;

const abs = (path: string) => new URL(path, SITE).href;

const person = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Matt Crouch",
  url: abs("/about"),
  image: abs(photo.src),
  jobTitle: "Senior front end engineer",
  description:
    "A product-minded front end engineer in Poole, UK, building for the web and writing about it since 2009.",
  homeLocation: { "@type": "Place", name: "Poole, United Kingdom" },
  knowsAbout: ["Front end development", "CSS", "JavaScript", "Web browsers", "Web performance", "Accessibility"],
  sameAs: Object.values(PROFILES),
};

const website = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: `${SITE}/`,
  name: "Matt Crouch",
  inLanguage: "en-GB",
  author: { "@id": PERSON_ID },
};

/** The author, inline as well as by @id: some consumers don't follow references. */
const author = { "@type": "Person", "@id": PERSON_ID, name: person.name, url: person.url };

const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });

export const homeJsonLd = () => graph(website, person);

export const aboutJsonLd = () =>
  graph(website, person, {
    "@type": "ProfilePage",
    "@id": `${abs("/about")}#page`,
    url: abs("/about"),
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: { "@id": PERSON_ID },
  });

export const postJsonLd = (post: Post, wordCount: number) => {
  const url = abs(postPath(post));
  return graph(
    {
      "@type": "BlogPosting",
      "@id": `${url}#post`,
      url,
      mainEntityOfPage: url,
      headline: post.data.title,
      description: toDescription(getSummary(post)),
      datePublished: post.data.date.toISOString(),
      image: abs(`/og/${post.id}.png`),
      keywords: post.data.tags,
      wordCount,
      inLanguage: "en-GB",
      author,
      publisher: author,
      isPartOf: { "@id": WEBSITE_ID },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Writing", item: abs("/blog") },
        { "@type": "ListItem", position: 3, name: post.data.title, item: url },
      ],
    },
  );
};
