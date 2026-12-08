export type PlaceId =
  | "seattle"
  | "bellevue"
  | "redmond"
  | "tacoma"
  | "everett"
  | "portland";
export type Topic =
  | "All stories"
  | "City hall"
  | "Getting around"
  | "Community"
  | "Business"
  | "Outdoors";
export type Source = {
  id: string;
  name: string;
  url: string;
  feed: string;
  places: PlaceId[];
  kind: "Independent" | "Official";
  topic?: Topic;
  localTerms?: string[];
  description: string;
};
export const PLACES: {
  id: PlaceId;
  name: string;
  state: string;
  note: string;
  color: string;
}[] = [
  {
    id: "seattle",
    name: "Seattle",
    state: "WA",
    note: "City life, neighborhoods & the Puget Sound region",
    color: "#176b57",
  },
  {
    id: "bellevue",
    name: "Bellevue",
    state: "WA",
    note: "Downtown, development & the Eastside",
    color: "#67589a",
  },
  {
    id: "redmond",
    name: "Redmond",
    state: "WA",
    note: "Updates directly from your city",
    color: "#ad653a",
  },
  {
    id: "tacoma",
    name: "Tacoma",
    state: "WA",
    note: "City announcements & public services",
    color: "#44739a",
  },
  {
    id: "everett",
    name: "Everett",
    state: "WA",
    note: "Local reporting & city announcements",
    color: "#9d5476",
  },
  {
    id: "portland",
    name: "Portland",
    state: "OR",
    note: "Cycling, streets & regional public radio",
    color: "#728045",
  },
];
export const TOPICS: Topic[] = [
  "All stories",
  "City hall",
  "Getting around",
  "Community",
  "Business",
  "Outdoors",
];
export const SOURCES: Source[] = [
  {
    id: "chs",
    name: "Capitol Hill Seattle",
    url: "https://www.capitolhillseattle.com/",
    feed: "https://www.capitolhillseattle.com/feed/",
    places: ["seattle"],
    kind: "Independent",
    description:
      "Neighborhood reporting from Capitol Hill and the Central District.",
  },
  {
    id: "wsb",
    name: "West Seattle Blog",
    url: "https://westseattleblog.com/",
    feed: "https://westseattleblog.com/feed/",
    places: ["seattle"],
    kind: "Independent",
    description:
      "Daily reporting, community events, and practical West Seattle updates.",
  },
  {
    id: "sdot",
    name: "Seattle DOT",
    url: "https://sdotblog.seattle.gov/",
    feed: "https://sdotblog.seattle.gov/feed/",
    places: ["seattle"],
    kind: "Official",
    topic: "Getting around",
    description:
      "Street projects and transportation updates directly from Seattle DOT.",
  },
  {
    id: "parks",
    name: "Seattle Parks",
    url: "https://parkways.seattle.gov/",
    feed: "https://parkways.seattle.gov/feed/",
    places: ["seattle"],
    kind: "Official",
    topic: "Outdoors",
    description: "Park news, recreation programs, and facility announcements.",
  },
  {
    id: "neighborhoods",
    name: "Seattle Neighborhoods",
    url: "https://frontporch.seattle.gov/",
    feed: "https://frontporch.seattle.gov/feed/",
    places: ["seattle"],
    kind: "Official",
    topic: "Community",
    description:
      "Community projects and civic participation from the Department of Neighborhoods.",
  },
  {
    id: "urbanist",
    name: "The Urbanist",
    url: "https://www.theurbanist.org/",
    feed: "https://www.theurbanist.org/feed/",
    places: ["seattle"],
    kind: "Independent",
    description:
      "Puget Sound transportation, housing, and urban policy. Includes regional coverage.",
  },
  {
    id: "geekwire",
    localTerms: [
      "Seattle",
      "Bellevue",
      "Redmond",
      "Tacoma",
      "Everett",
      "Puget Sound",
      "Microsoft",
      "Amazon",
      "Boeing",
      "Madrona",
      "University of Washington",
      "Zillow",
      "Expedia",
      "Washington state",
    ],
    name: "GeekWire",
    url: "https://www.geekwire.com/",
    feed: "https://www.geekwire.com/feed/",
    places: ["seattle"],
    kind: "Independent",
    topic: "Business",
    description:
      "Technology and business reporting filtered for the Seattle region and major local employers. Includes company news beyond the region.",
  },
  {
    id: "nwa",
    localTerms: [
      "Seattle",
      "Bellevue",
      "Redmond",
      "Tacoma",
      "Everett",
      "Puget Sound",
      "King County",
      "Snohomish",
      "Washington state",
      "Ferguson",
      "Olympia",
      "Highline",
      "Renton",
      "Kent",
      "Issaquah",
      "CID",
    ],
    name: "Northwest Asian Weekly",
    url: "https://nwasianweekly.com/",
    feed: "https://nwasianweekly.com/feed/",
    places: ["seattle"],
    kind: "Independent",
    topic: "Community",
    description:
      "Asian American community reporting, filtered for Seattle and the surrounding Washington communities.",
  },
  {
    id: "bellevue",
    name: "Downtown Bellevue Network",
    url: "https://downtownbellevue.com/",
    feed: "https://downtownbellevue.com/feed/",
    places: ["bellevue"],
    kind: "Independent",
    description:
      "Local businesses, development, and neighborhood news in Bellevue.",
  },
  {
    id: "bellevue-city",
    name: "City of Bellevue",
    url: "https://bellevuewa.gov/",
    feed: "https://bellevuewa.gov/city-news/articles.xml",
    places: ["bellevue"],
    kind: "Official",
    topic: "City hall",
    description: "Official Bellevue city news and public service updates.",
  },
  {
    id: "redmond",
    name: "City of Redmond",
    url: "https://www.redmond.gov/",
    feed: "https://www.redmond.gov/RSSFeed.aspx?ModID=1&CID=All-0",
    places: ["redmond"],
    kind: "Official",
    topic: "City hall",
    description: "City news releases and public service announcements.",
  },
  {
    id: "tacoma",
    name: "City of Tacoma",
    url: "https://tacoma.gov/",
    feed: "https://tacoma.gov/feed/",
    places: ["tacoma"],
    kind: "Official",
    topic: "City hall",
    description: "Official city news, programs, and public notices.",
  },
  {
    id: "myeverett",
    name: "My Everett News",
    url: "https://myeverettnews.com/",
    feed: "https://myeverettnews.com/feed/",
    places: ["everett"],
    kind: "Independent",
    description:
      "Independent reporting on Everett people, businesses, and civic life.",
  },
  {
    id: "everett",
    name: "City of Everett",
    url: "https://www.everettwa.gov/",
    feed: "https://www.everettwa.gov/RSSFeed.aspx?ModID=1&CID=All-0",
    places: ["everett"],
    kind: "Official",
    topic: "City hall",
    description: "News and announcements directly from the City of Everett.",
  },
  {
    id: "bikeportland",
    name: "BikePortland",
    url: "https://bikeportland.org/",
    feed: "https://bikeportland.org/feed/",
    places: ["portland"],
    kind: "Independent",
    topic: "Getting around",
    description: "Portland streets, cycling, and transportation reporting.",
  },
  {
    id: "portland-city",
    name: "City of Portland",
    url: "https://www.portland.gov/",
    feed: "https://www.portland.gov/news/rss",
    places: ["portland"],
    kind: "Official",
    topic: "City hall",
    description:
      "Official Portland announcements, service updates, and traffic advisories.",
  },
  {
    id: "opb",
    localTerms: [
      "Portland",
      "Multnomah",
      "Beaverton",
      "Gresham",
      "Hillsboro",
      "Clackamas",
      "Tigard",
      "Lake Oswego",
      "Vancouver",
      "TriMet",
      "Metro council",
    ],
    name: "OPB",
    url: "https://www.opb.org/",
    feed: "https://www.opb.org/arc/outboundfeeds/rss/?outputType=xml",
    places: ["portland"],
    kind: "Independent",
    description:
      "Public media reporting, filtered for Portland and nearby communities. Keyword filtering can miss some local stories.",
  },
];
export function parsePlaces(value: string | null): PlaceId[] {
  if (!value) return ["seattle"];
  const ids = [
    ...new Set(
      value.split(",").filter((id) => PLACES.some((p) => p.id === id)),
    ),
  ] as PlaceId[];
  return ids.length ? ids : ["seattle"];
}
