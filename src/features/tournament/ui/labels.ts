import type { Format } from "../model/types.ts";

export const FORMAT_LABEL: Record<Format, string> = {
  single: "Single elim",
  double: "Double elim",
  roundrobin: "Round-robin",
  groups: "Groups + knockout",
  swiss: "Swiss",
};

export const FORMAT_FULL: Record<Format, string> = {
  single: "Single elimination",
  double: "Double elimination",
  roundrobin: "Round-robin",
  groups: "Groups + knockout",
  swiss: "Swiss",
};

export const FORMAT_BLURB: Record<Format, string> = {
  single: "Lose once and you’re out. Fastest to finish.",
  double: "A second chance — out after two losses.",
  roundrobin: "Everyone plays everyone. Most points wins. Draws allowed.",
  groups: "World Cup style: groups play round-robin, the top teams enter a bracket.",
  swiss: "A set number of rounds, paired by record. Nobody is knocked out.",
};

export const FORMAT_SHORT_BLURB: Record<Format, string> = {
  single: "Lose once and you’re out. Fastest to finish.",
  double: "A second chance — out after two losses.",
  roundrobin: "Everyone plays everyone. Most points wins.",
  groups: "World Cup style: groups, then a bracket.",
  swiss: "Set rounds, paired by record. Nobody is knocked out.",
};

export const FORMATS: Format[] = ["single", "double", "roundrobin", "groups", "swiss"];
