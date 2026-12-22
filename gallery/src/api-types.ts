/** One row of an API table. */
export interface ApiEntry {
  name: string;
  text: string;
  attribute?: string;
  type?: string;
  default?: string;
  readonly?: boolean;
}

/** An element's API, as its page shows it. */
export interface Api {
  summary: string;
  /** Its name in the React and Vue packages. */
  component: string;
  properties: ApiEntry[];
  methods: ApiEntry[];
  events: ApiEntry[];
  slots: ApiEntry[];
  parts: ApiEntry[];
  states: ApiEntry[];
}
